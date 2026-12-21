import { USER_ROLE_LIST } from '../constants/enums.js';
import { AppError } from '../utils/AppError.js';

export function authorize(...allowedRoles) {
  if (allowedRoles.some((role) => !USER_ROLE_LIST.includes(role))) {
    throw new TypeError('authorize received an unsupported user role');
  }

  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    return next();
  };
}

export default authorize;
