import { env } from '../config/env.js';
import { getModel } from '../utils/code0Bridge.js';
import { AppError } from '../utils/AppError.js';
import { verifyToken } from '../utils/tokenUtils.js';

export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.[env.cookieName];
    if (!token) {
      throw new AppError('Authentication required', 401);
    }

    const payload = verifyToken(token);
    if (typeof payload.sub !== 'string') {
      throw new AppError('Authentication session is invalid or expired', 401);
    }

    const User = await getModel('User');
    const user = await User.findById(payload.sub);
    if (!user) {
      throw new AppError('Authentication session is invalid or expired', 401);
    }
    if (!user.isActive) {
      throw new AppError('This account is inactive', 403);
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export default authenticate;
