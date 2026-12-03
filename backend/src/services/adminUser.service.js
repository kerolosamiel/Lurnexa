const { prisma } = require('../config/prisma');
const crypto = require('node:crypto');
const { hashPassword } = require('../utils/auth');
const { sendEmail } = require('./email.service');
const { escapeHtml } = require('../templates/emailLayout');

function splitFullName(input) {
  if (input.firstName) {
    return {
      firstName: input.firstName.trim(),
      lastName:
        input.lastName !== undefined
          ? input.lastName
            ? String(input.lastName).trim()
            : null
          : null,
    };
  }

  const parts = String(input.name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    firstName: parts[0] || 'Staff',
    lastName: parts.slice(1).join(' ') || null,
  };
}

function generateTemporaryPassword() {
  const randomPart = crypto.randomBytes(6).toString('base64url');
  return `Lnx#${randomPart}9A`;
}

function parseBooleanFlag(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function formatAdminUser(userRecord) {
  return {
    id: userRecord.id,
    firstName: userRecord.firstName,
    lastName: userRecord.lastName,
    fullName: [userRecord.firstName, userRecord.lastName].filter(Boolean).join(' '),
    email: userRecord.email,
    role: userRecord.role ? userRecord.role.roleName : 'Customer',
    roleId: userRecord.roleId,
    isActive: userRecord.isActive,
    createdAt: userRecord.createdAt,
    lastLoginAt: userRecord.lastLoginAt,
  };
}

function resolveTargetActiveFlag(payload) {
  if (typeof payload.isActive === 'boolean') return payload.isActive;
  if (typeof payload.active === 'boolean') return payload.active;
  if (payload.status === 'active') return true;
  if (payload.status === 'inactive') return false;
  return undefined;
}

async function listUsersForAdmin(query) {
  const searchTerm = (query.search || query.q || '').trim();
  const roleFilter = (query.role || '').trim();
  const activeFlag = parseBooleanFlag(query.isActive !== undefined ? query.isActive : query.active);

  const page = Number(query.page) || 1;
  const limit = Number(query.pageSize || query.limit) || 10;
  const skip = (page - 1) * limit;

  const where = {};

  if (searchTerm) {
    where.OR = [
      { firstName: { contains: searchTerm } },
      { lastName: { contains: searchTerm } },
      { email: { contains: searchTerm } },
    ];
  }

  if (roleFilter) {
    where.role = {
      roleName: roleFilter,
    };
  }

  if (activeFlag !== undefined) {
    where.isActive = activeFlag;
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        roleId: true,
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
    }),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    users: users.map(formatAdminUser),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

async function createStaffUser(payload) {
  const normalizedEmail = payload.email.trim().toLowerCase();

  const existingUser = await prisma.user.findFirst({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existingUser) {
    const conflictError = new Error('Email is already registered');
    conflictError.statusCode = 409;
    throw conflictError;
  }

  let roleRecord = await prisma.role.findFirst({
    where: { roleName: payload.role },
  });

  if (!roleRecord) {
    roleRecord = await prisma.role.create({
      data: { roleName: payload.role },
    });
  }

  const { firstName, lastName } = splitFullName(payload);
  const temporaryPassword = generateTemporaryPassword();
  const hashedPassword = await hashPassword(temporaryPassword);

  const createdUser = await prisma.user.create({
    data: {
      roleId: roleRecord.id,
      firstName,
      lastName,
      email: normalizedEmail,
      password: hashedPassword,
      isActive: true,
    },
    select: {
      id: true,
      roleId: true,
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

  const loginUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/admin/login`;

  await sendEmail({
    to: createdUser.email,
    subject: 'Your Lurnexa Staff Account Credentials',
    heading: 'Welcome to Lurnexa Staff Team',
    bodyHtml: `
      <p>Hello ${escapeHtml(createdUser.firstName)},</p>
      <p>An administrator has created a staff account for you with the role <strong>${escapeHtml(payload.role)}</strong>.</p>
      <p><strong>Email:</strong> ${escapeHtml(createdUser.email)}<br/>
      <strong>Temporary Password:</strong> <code>${escapeHtml(temporaryPassword)}</code></p>
      <p>Please sign in and change your password immediately from your profile settings.</p>
    `,
    ctaLabel: 'Sign In to Admin Panel',
    ctaUrl: loginUrl,
  });

  const isNonProd = (process.env.NODE_ENV || 'development') !== 'production';

  return {
    user: formatAdminUser(createdUser),
    ...(isNonProd ? { temporaryPassword } : {}),
  };
}

async function updateUserByAdmin(targetUserId, payload, actorUserId) {
  const id = Number(targetUserId);
  const actorId = Number(actorUserId);

  const existingUser = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      roleId: true,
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

  if (!existingUser) {
    const notFoundErr = new Error('User not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  const updateData = {};

  if (typeof payload.name === 'string') {
    const split = splitFullName({ name: payload.name });
    updateData.firstName = split.firstName;
    updateData.lastName = split.lastName;
  }

  if (typeof payload.firstName === 'string') {
    updateData.firstName = payload.firstName.trim();
  }

  if (payload.lastName !== undefined) {
    updateData.lastName = payload.lastName ? String(payload.lastName).trim() : null;
  }

  if (typeof payload.email === 'string') {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (normalizedEmail !== existingUser.email.toLowerCase()) {
      const emailOwner = await prisma.user.findFirst({
        where: {
          email: normalizedEmail,
          id: { not: existingUser.id },
        },
        select: { id: true },
      });

      if (emailOwner) {
        const conflictErr = new Error('Email is already registered');
        conflictErr.statusCode = 409;
        throw conflictErr;
      }

      updateData.email = normalizedEmail;
    }
  }

  if (typeof payload.role === 'string') {
    const currentRoleName = existingUser.role ? existingUser.role.roleName : 'Customer';

    if (payload.role !== currentRoleName) {
      if (id === actorId) {
        const selfRoleErr = new Error('You cannot change or demote your own role');
        selfRoleErr.statusCode = 400;
        throw selfRoleErr;
      }

      if (currentRoleName === 'StoreOwner' && payload.role !== 'StoreOwner') {
        const activeStoreOwnersCount = await prisma.user.count({
          where: {
            isActive: true,
            role: {
              roleName: 'StoreOwner',
            },
          },
        });

        if (activeStoreOwnersCount <= 1) {
          const lastOwnerErr = new Error('Cannot demote the last StoreOwner');
          lastOwnerErr.statusCode = 400;
          throw lastOwnerErr;
        }
      }

      let targetRole = await prisma.role.findFirst({
        where: { roleName: payload.role },
      });

      if (!targetRole) {
        targetRole = await prisma.role.create({
          data: { roleName: payload.role },
        });
      }

      updateData.roleId = targetRole.id;
    }
  }

  const updatedUser =
    Object.keys(updateData).length > 0
      ? await prisma.user.update({
          where: { id: existingUser.id },
          data: updateData,
          select: {
            id: true,
            roleId: true,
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
        })
      : existingUser;

  return formatAdminUser(updatedUser);
}

async function revokeUserActiveSessions(userId) {
  const numericUserId = Number(userId);

  if (prisma.refreshToken && typeof prisma.refreshToken.deleteMany === 'function') {
    await prisma.refreshToken.deleteMany({
      where: { userId: numericUserId },
    });
  }

  if (prisma.userSession && typeof prisma.userSession.deleteMany === 'function') {
    await prisma.userSession.deleteMany({
      where: { userId: numericUserId },
    });
  }

  if (prisma.session && typeof prisma.session.deleteMany === 'function') {
    await prisma.session.deleteMany({
      where: { userId: numericUserId },
    });
  }
}

async function updateUserStatusByAdmin(targetUserId, payload, actorUserId) {
  const id = Number(targetUserId);
  const actorId = Number(actorUserId);
  const nextIsActive = resolveTargetActiveFlag(payload);

  const existingUser = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      roleId: true,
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

  if (!existingUser) {
    const notFoundErr = new Error('User not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  const currentRoleName = existingUser.role ? existingUser.role.roleName : 'Customer';

  if (nextIsActive === false) {
    if (id === actorId) {
      const selfDeactivateErr = new Error('You cannot deactivate your own account');
      selfDeactivateErr.statusCode = 400;
      throw selfDeactivateErr;
    }

    if (currentRoleName === 'StoreOwner' && existingUser.isActive) {
      const activeStoreOwnersCount = await prisma.user.count({
        where: {
          isActive: true,
          role: {
            roleName: 'StoreOwner',
          },
        },
      });

      if (activeStoreOwnersCount <= 1) {
        const lastOwnerErr = new Error('Cannot deactivate the last active StoreOwner');
        lastOwnerErr.statusCode = 400;
        throw lastOwnerErr;
      }
    }
  }

  const updatedUser = await prisma.user.update({
    where: { id: existingUser.id },
    data: { isActive: nextIsActive },
    select: {
      id: true,
      roleId: true,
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

  if (nextIsActive === false) {
    await revokeUserActiveSessions(existingUser.id);
  }

  return formatAdminUser(updatedUser);
}

async function resetUserPasswordByAdmin(targetUserId) {
  const id = Number(targetUserId);

  const targetUser = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isActive: true,
    },
  });

  if (!targetUser) {
    const notFoundErr = new Error('User not found');
    notFoundErr.statusCode = 404;
    throw notFoundErr;
  }

  const rawResetToken = crypto.randomBytes(32).toString('hex');
  const hashedResetToken = crypto.createHash('sha256').update(rawResetToken).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  if (prisma.passwordResetToken && typeof prisma.passwordResetToken.create === 'function') {
    await prisma.passwordResetToken.create({
      data: {
        userId: targetUser.id,
        tokenHash: hashedResetToken,
        expiresAt,
      },
    });
  } else if (global.__lurnexaResetTokens instanceof Map) {
    global.__lurnexaResetTokens.set(hashedResetToken, {
      userId: targetUser.id,
      expiresAt: expiresAt.getTime(),
      used: false,
    });
  }

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${rawResetToken}`;

  await sendEmail({
    to: targetUser.email,
    subject: 'Reset Your Lurnexa Account Password',
    heading: 'Password Reset Requested by Store Admin',
    bodyHtml: `
      <p>Hello ${escapeHtml(targetUser.firstName || 'User')},</p>
      <p>A store administrator triggered a password reset for your Lurnexa account.</p>
      <p>Use the link below within 30 minutes to set a new password:</p>
      <p><code>${escapeHtml(rawResetToken)}</code></p>
    `,
    ctaLabel: 'Reset Password',
    ctaUrl: resetUrl,
  });

  const isNonProd = (process.env.NODE_ENV || 'development') !== 'production';

  return {
    userId: targetUser.id,
    email: targetUser.email,
    ...(isNonProd ? { resetToken: rawResetToken } : {}),
  };
}

module.exports = {
  listUsersForAdmin,
  createStaffUser,
  updateUserByAdmin,
  updateUserStatusByAdmin,
  resetUserPasswordByAdmin,
};
