import { loadCode0Module } from '../utils/code0Bridge.js';

/**
 * Integration boundary that delegates authentication to Code0 Activity 2.
 * Fails closed (503) if authMiddleware.js has not been implemented yet.
 */
export async function requireAuth(req, res, next) {
  try {
    const mod = await loadCode0Module(
      'middleware/authMiddleware.js',
      'Code0 Activity 2 — Authentication & RBAC'
    );
    const authenticate = mod.authenticate || mod.default;
    return authenticate(req, res, next);
  } catch (err) {
    return next(err);
  }
}

/**
 * Integration boundary that delegates role checks to Code0 Activity 2.
 * Fails closed (503) if roleMiddleware.js has not been implemented yet.
 */
export function requireRoles(...allowedRoles) {
  return async (req, res, next) => {
    try {
      const mod = await loadCode0Module(
        'middleware/roleMiddleware.js',
        'Code0 Activity 2 — Authentication & RBAC'
      );
      const authorize = mod.authorize || mod.default;
      const middleware = authorize(...allowedRoles);
      return middleware(req, res, next);
    } catch (err) {
      return next(err);
    }
  };
}
