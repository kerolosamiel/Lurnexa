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

module.exports = {
  listUsersForAdmin,
  createStaffUser,
};
