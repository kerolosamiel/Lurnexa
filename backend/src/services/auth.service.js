const { prisma } = require('../config/prisma');
const {
  hashPassword,
  verifyPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  verifyAccessToken,
} = require('../utils/auth');
const { sendEmail } = require('./email.service');

const crypto = require('node:crypto');

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes
const passwordResetTokens = new Map(); // tokenHash -> { tokenHash, userId, expiresAt, usedAt }

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function revokeUserResetTokens(userId) {
  const now = new Date();
  for (const [hash, entry] of passwordResetTokens.entries()) {
    if (entry.userId === userId && !entry.usedAt) {
      passwordResetTokens.set(hash, { ...entry, usedAt: now });
    }
  }
}

function splitFullName(input) {
  if (input.firstName && input.lastName) {
    return {
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
    };
  }
  const parts = String(input.name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    firstName: parts[0] || 'Customer',
    lastName: parts.slice(1).join(' ') || null,
  };
}

function formatSafeUser(userRecord) {
  return {
    id: userRecord.id,
    firstName: userRecord.firstName,
    lastName: userRecord.lastName,
    fullName: [userRecord.firstName, userRecord.lastName].filter(Boolean).join(' '),
    email: userRecord.email,
    role: userRecord.role ? userRecord.role.roleName : 'Customer',
    isActive: userRecord.isActive,
    createdAt: userRecord.createdAt,
    lastLoginAt: userRecord.lastLoginAt,
  };
}

function buildTokenPair(user) {
  const tokenPayload = {
    sub: user.id,
    role: user.role,
    email: user.email,
  };

  return {
    accessToken: signAccessToken(tokenPayload),
    refreshToken: signRefreshToken(tokenPayload),
  };
}

async function requestPasswordReset({ email }) {
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      email: true,
      firstName: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    return { resetToken: null };
  }

  revokeUserResetTokens(user.id);

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  passwordResetTokens.set(tokenHash, {
    tokenHash,
    userId: user.id,
    expiresAt,
    usedAt: null,
  });

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: 'Reset your Lurnexa password',
    heading: 'Password Reset Request',
    bodyHtml: `<p>Hello ${user.firstName || 'there'},</p><p>We received a request to reset your password. This link expires in 30 minutes.</p><p>Token: <code>${rawToken}</code></p>`,
    ctaLabel: 'Reset Password',
    ctaUrl: resetUrl,
  });

  const isNonProd = (process.env.NODE_ENV || 'development') !== 'production';
  return {
    resetToken: isNonProd ? rawToken : null,
  };
}

async function resetPasswordWithToken({ token, password }) {
  const tokenHash = hashResetToken(token);
  const entry = passwordResetTokens.get(tokenHash);

  if (!entry || entry.usedAt || new Date(entry.expiresAt) <= new Date()) {
    const err = new Error('Invalid, expired, or already used reset token');
    err.statusCode = 400;
    throw err;
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: entry.userId },
    select: { id: true, isActive: true },
  });

  if (!targetUser || !targetUser.isActive) {
    const err = new Error('User account is inactive or not found');
    err.statusCode = 400;
    throw err;
  }

  const newPasswordHash = await hashPassword(password);

  await prisma.user.update({
    where: { id: entry.userId },
    data: { password: newPasswordHash },
  });

  passwordResetTokens.set(tokenHash, {
    ...entry,
    usedAt: new Date(),
  });
  revokeUserResetTokens(entry.userId);
}

async function registerUser(payload) {
  const existingUser = await prisma.user.findFirst({
    where: { email: payload.email },
    select: { id: true },
  });

  if (existingUser) {
    const conflictError = new Error('Email is already registered');
    conflictError.statusCode = 409;
    throw conflictError;
  }

  let customerRole = await prisma.role.findFirst({
    where: { roleName: 'Customer' },
  });

  if (!customerRole) {
    customerRole = await prisma.role.create({
      data: { roleName: 'Customer' },
    });
  }

  const { firstName, lastName } = splitFullName(payload);
  const hashedPassword = await hashPassword(payload.password);

  const createdUser = await prisma.user.create({
    data: {
      roleId: customerRole.id,
      firstName,
      lastName,
      email: payload.email,
      password: hashedPassword,
      isActive: true,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
      role: {
        select: {
          id: true,
          roleName: true,
        },
      },
    },
  });

  return formatSafeUser(createdUser);
}

async function loginUser({ email, password }) {
  const user = await prisma.user.findFirst({
    where: { email },
    include: {
      role: {
        select: {
          id: true,
          roleName: true,
        },
      },
    },
  });

  const isPasswordValid = user ? await verifyPassword(password, user.password) : false;

  if (!user || !isPasswordValid) {
    const authError = new Error('Invalid email or password');
    authError.statusCode = 401;
    throw authError;
  }

  if (!user.isActive) {
    const inactiveError = new Error('Account is inactive');
    inactiveError.statusCode = 401;
    throw inactiveError;
  }

  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
      role: {
        select: {
          id: true,
          roleName: true,
        },
      },
    },
  });

  const safeUser = formatSafeUser(updatedUser);
  const tokens = buildTokenPair(safeUser);

  return {
    user: safeUser,
    ...tokens,
  };
}

async function refreshSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    const missingError = new Error('Refresh token is required');
    missingError.statusCode = 401;
    throw missingError;
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch (_err) {
    const invalidError = new Error('Invalid or expired refresh token');
    invalidError.statusCode = 401;
    throw invalidError;
  }

  const userId = Number(decoded?.sub);
  if (!userId) {
    const invalidPayloadError = new Error('Invalid refresh token payload');
    invalidPayloadError.statusCode = 401;
    throw invalidPayloadError;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
      role: {
        select: {
          id: true,
          roleName: true,
        },
      },
    },
  });

  if (!user || !user.isActive) {
    const unauthorizedError = new Error('User not found or inactive');
    unauthorizedError.statusCode = 401;
    throw unauthorizedError;
  }

  const safeUser = formatSafeUser(user);
  const tokens = buildTokenPair(safeUser);

  return {
    user: safeUser,
    ...tokens,
  };
}

async function logoutSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    return { revoked: false };
  }

  try {
    verifyRefreshToken(rawRefreshToken);
  } catch (_err) {
    // Ignore invalid/expired token during logout so cookie cleanup still succeeds
  }

  return { revoked: true };
}

async function getCurrentUser(rawAccessToken) {
  if (!rawAccessToken) {
    const missingTokenError = new Error('Authentication required');
    missingTokenError.statusCode = 401;
    throw missingTokenError;
  }

  let decoded;
  try {
    decoded = verifyAccessToken(rawAccessToken);
  } catch (_err) {
    const invalidTokenError = new Error('Invalid or expired access token');
    invalidTokenError.statusCode = 401;
    throw invalidTokenError;
  }

  const userId = Number(decoded?.sub);
  if (!userId) {
    const invalidPayloadError = new Error('Invalid access token payload');
    invalidPayloadError.statusCode = 401;
    throw invalidPayloadError;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
      role: {
        select: {
          id: true,
          roleName: true,
        },
      },
    },
  });

  if (!user || !user.isActive) {
    const unauthorizedError = new Error('User not found or inactive');
    unauthorizedError.statusCode = 401;
    throw unauthorizedError;
  }

  return formatSafeUser(user);
}

module.exports = {
  registerUser,
  loginUser,
  refreshSession,
  logoutSession,
  getCurrentUser,
  requestPasswordReset,
  resetPasswordWithToken,
};
