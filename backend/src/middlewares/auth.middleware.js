const { prisma } = require('../config/prisma');
const { verifyAccessToken } = require('../utils/auth');

function extractCookie(req, name) {
  if (req.cookies && req.cookies[name]) {
    return req.cookies[name];
  }

  const rawCookie = req.headers?.cookie;
  if (!rawCookie) return null;

  for (const part of rawCookie.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rest.join('='));
    }
  }

  return null;
}

function extractAccessToken(req) {
  const cookieToken = extractCookie(req, 'accessToken');
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers?.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function requireAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      return next(createHttpError(401, 'Authentication required'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (_err) {
      return next(createHttpError(401, 'Invalid or expired access token'));
    }

    const userId = Number(decoded?.sub);
    if (!userId) {
      return next(createHttpError(401, 'Invalid token payload'));
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        isActive: true,
        role: {
          select: {
            id: true,
            roleName: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return next(createHttpError(401, 'User not found or inactive'));
    }

    req.user = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: [user.firstName, user.lastName].filter(Boolean).join(' '),
      email: user.email,
      isActive: user.isActive,
      role: user.role ? user.role.roleName : 'Customer',
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(...allowedRoles) {
  const normalizedAllowed = allowedRoles.flat().filter(Boolean);

  return (req, _res, next) => {
    if (!req.user) {
      return next(createHttpError(401, 'Authentication required'));
    }

    if (!normalizedAllowed.includes(req.user.role)) {
      return next(createHttpError(403, 'Forbidden: insufficient permissions'));
    }

    return next();
  };
}

function isResourceOwner(user, ownerId, options = {}) {
  if (!user) return false;

  const { allowRoles = [] } = options;
  if (Array.isArray(allowRoles) && allowRoles.includes(user.role)) {
    return true;
  }

  return Number(user.id) === Number(ownerId);
}

function assertOwnership(user, ownerId, options = {}) {
  if (!isResourceOwner(user, ownerId, options)) {
    throw createHttpError(403, options.message || 'Forbidden: you do not own this resource');
  }
}

function requireOwnership(getOwnerId, options = {}) {
  return async (req, _res, next) => {
    try {
      if (!req.user) {
        return next(createHttpError(401, 'Authentication required'));
      }

      const ownerId = await getOwnerId(req);
      assertOwnership(req.user, ownerId, options);
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  requireAuth,
  requireRole,
  isResourceOwner,
  assertOwnership,
  requireOwnership,
};
