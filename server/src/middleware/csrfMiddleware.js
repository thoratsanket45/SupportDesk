import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const EXEMPT_PATHS = new Set(['/api/auth/login', '/api/auth/register', '/api/auth/logout']);

/**
 * Double-submit cookie CSRF protection for cookie-authenticated mutations.
 * Skips unauthenticated requests (which will be rejected by authMiddleware if protected)
 * and public auth entrypoints that issue a fresh CSRF cookie.
 */
export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method) || EXEMPT_PATHS.has(req.path)) {
    return next();
  }

  const hasAuthCookie = Boolean(req.cookies?.[env.cookieName]);
  if (!hasAuthCookie) {
    return next();
  }

  const csrfCookie = req.cookies?.[env.csrfCookieName];
  const csrfHeader = req.get('X-CSRF-Token');

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return next(new AppError('Invalid or missing CSRF token', 403));
  }

  return next();
}
