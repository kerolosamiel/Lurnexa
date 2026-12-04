const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { env } = require('../config/env');

const BCRYPT_SALT_ROUNDS = 10;

const ACCESS_COOKIE_NAME = 'accessToken';
const REFRESH_COOKIE_NAME = 'refreshToken';

const tokenPayloadSchema = z.object({
  sub: z.union([z.string().min(1), z.number().int().positive()]),
  role: z.string().min(1).optional(),
  email: z.string().email().optional(),
});

async function hashPassword(plainPassword) {
  if (typeof plainPassword !== 'string' || plainPassword.length === 0) {
    throw new TypeError('Password must be a non-empty string');
  }
  return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
}

async function verifyPassword(plainPassword, passwordHash) {
  if (
    typeof plainPassword !== 'string' ||
    typeof passwordHash !== 'string' ||
    plainPassword.length === 0 ||
    passwordHash.length === 0
  ) {
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}

function buildNormalizedPayload(rawPayload) {
  const parsed = tokenPayloadSchema.safeParse(rawPayload);
  if (!parsed.success) {
    const err = new Error('Invalid JWT payload');
    err.statusCode = 400;
    err.details = parsed.error.flatten().fieldErrors;
    throw err;
  }
  return {
    sub: String(parsed.data.sub),
    ...(parsed.data.role ? { role: parsed.data.role } : {}),
    ...(parsed.data.email ? { email: parsed.data.email } : {}),
  };
}

function signAccessToken(rawPayload) {
  const payload = buildNormalizedPayload(rawPayload);
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
}

function signRefreshToken(rawPayload) {
  const payload = buildNormalizedPayload(rawPayload);
  return jwt.sign({ ...payload, tokenType: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
}

function verifyAccessToken(token) {
  if (typeof token !== 'string' || token.trim() === '') {
    const err = new Error('Access token is missing or invalid');
    err.statusCode = 401;
    throw err;
  }
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch (error) {
    const err = new Error(
      error.name === 'TokenExpiredError' ? 'Access token has expired' : 'Invalid access token'
    );
    err.statusCode = 401;
    throw err;
  }
}

function verifyRefreshToken(token) {
  if (typeof token !== 'string' || token.trim() === '') {
    const err = new Error('Refresh token is missing or invalid');
    err.statusCode = 401;
    throw err;
  }
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch (error) {
    const err = new Error(
      error.name === 'TokenExpiredError' ? 'Refresh token has expired' : 'Invalid refresh token'
    );
    err.statusCode = 401;
    throw err;
  }
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function getBaseCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: Boolean(env.COOKIE_SECURE),
    sameSite: env.COOKIE_SAME_SITE || 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function setAuthCookies(res, { accessToken, refreshToken }) {
  if (accessToken) {
    res.cookie(ACCESS_COOKIE_NAME, accessToken, getBaseCookieOptions(FIFTEEN_MINUTES_MS));
  }
  if (refreshToken) {
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getBaseCookieOptions(SEVEN_DAYS_MS));
  }
}

function clearAuthCookies(res) {
  const clearOptions = {
    httpOnly: true,
    secure: Boolean(env.COOKIE_SECURE),
    sameSite: env.COOKIE_SAME_SITE || 'lax',
    path: '/',
  };
  res.clearCookie(ACCESS_COOKIE_NAME, clearOptions);
  res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
}

function getCookieValue(req, cookieName) {
  const rawCookie = req.headers?.cookie;
  if (!rawCookie) return null;

  const parts = rawCookie.split(';');
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === cookieName) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

module.exports = {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  setAuthCookies,
  clearAuthCookies,
  getCookieValue,
};
