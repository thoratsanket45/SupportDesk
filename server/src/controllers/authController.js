import { asyncHandler, sendSuccess } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { clearAuthCookies, setAuthCookies } from '../utils/tokenUtils.js';
import { getCurrentUser, loginUser, registerCustomer } from '../services/authService.js';

function safeUser(user) {
  if (!user) return user;
  const value = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  delete value.passwordHash;
  delete value.__v;
  return value;
}

export const register = asyncHandler(async (req, res) => {
  const user = await registerCustomer(req.body);
  setAuthCookies(res, user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully',
    data: { user: safeUser(user) },
  });
});

export const login = asyncHandler(async (req, res) => {
  const user = await loginUser(req.body);
  setAuthCookies(res, user);
  return sendSuccess(res, {
    message: 'Logged in successfully',
    data: { user: safeUser(user) },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  return sendSuccess(res, { message: 'Logged out successfully', data: {} });
});

export const getMe = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    throw new AppError('Authentication required', 401);
  }
  const user = await getCurrentUser(req.user._id);
  return sendSuccess(res, { data: { user: safeUser(user) } });
});
