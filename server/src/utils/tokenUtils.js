import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

function getJwtSecret() {
  if (typeof env.jwtSecret !== 'string' || Buffer.byteLength(env.jwtSecret, 'utf8') < 32) {
    throw new AppError('JWT_SECRET must be configured with at least 32 characters', 500);
  }
  return env.jwtSecret;
}

export function generateToken(user) {
  return jwt.sign(
    { sub: String(user._id) },
    getJwtSecret(),
    { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' },
  );
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
}

function cookieOptions() {
  return {
    path: '/',
    sameSite: 'lax',
    secure: env.isProduction,
  };
}

export function setAuthCookies(res, user) {
  const token = generateToken(user);
  const payload = jwt.decode(token);
  const maxAge = Math.max(0, payload.exp * 1000 - Date.now());

  res.cookie(env.cookieName, token, {
    ...cookieOptions(),
    httpOnly: true,
    maxAge,
  });

  const csrfToken = randomBytes(32).toString('hex');
  res.cookie(env.csrfCookieName, csrfToken, {
    ...cookieOptions(),
    httpOnly: false,
    maxAge,
  });
  return csrfToken;
}

export function clearAuthCookies(res) {
  res.clearCookie(env.cookieName, { ...cookieOptions(), httpOnly: true });
  res.clearCookie(env.csrfCookieName, { ...cookieOptions(), httpOnly: false });
}
