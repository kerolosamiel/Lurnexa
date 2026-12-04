const { prisma } = require('../config/prisma');
const { hashPassword, verifyPassword } = require('../utils/auth');

function splitFullName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    firstName: parts[0] || 'Customer',
    lastName: parts.slice(1).join(' ') || null,
  };
}

function formatProfileResponse(userRecord) {
  const fullName = [userRecord.firstName, userRecord.lastName].filter(Boolean).join(' ');
  return {
    id: userRecord.id,
    firstName: userRecord.firstName,
    lastName: userRecord.lastName,
    name: fullName,
    email: userRecord.email,
    role: userRecord.role ? userRecord.role.roleName : 'Customer',
    isActive: userRecord.isActive,
    createdAt: userRecord.createdAt,
    lastLoginAt: userRecord.lastLoginAt,
  };
}

async function updateMyProfile(userId, payload) {
  const existingUser = await prisma.user.findUnique({
    where: { id: Number(userId) },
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

  if (!existingUser || !existingUser.isActive) {
    const err = new Error('User not found or inactive');
    err.statusCode = 404;
    throw err;
  }

  const updateData = {};

  if (typeof payload.name === 'string') {
    const split = splitFullName(payload.name);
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
        const conflictErr = new Error('Email is already in use');
        conflictErr.statusCode = 409;
        throw conflictErr;
      }

      updateData.email = normalizedEmail;
    }
  }

  const updatedUser =
    Object.keys(updateData).length > 0
      ? await prisma.user.update({
          where: { id: existingUser.id },
          data: updateData,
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
        })
      : existingUser;

  return formatProfileResponse(updatedUser);
}

async function changeMyPassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({
    where: { id: Number(userId) },
    select: {
      id: true,
      password: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    const err = new Error('User not found or inactive');
    err.statusCode = 404;
    throw err;
  }

  const isCurrentValid = await verifyPassword(currentPassword, user.password);
  if (!isCurrentValid) {
    const err = new Error('Current password is incorrect');
    err.statusCode = 400;
    throw err;
  }

  const hashedNewPassword = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashedNewPassword },
  });
}

module.exports = {
  updateMyProfile,
  changeMyPassword,
};
