import bcrypt from 'bcrypt';
import { AppError } from '../utils/AppError.js';
import { getModel } from '../utils/code0Bridge.js';
import { USER_ROLES } from '../constants/enums.js';

const BCRYPT_COST = 12;
const BCRYPT_MAX_BYTES = 72;

function assertBcryptPasswordLength(password) {
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    throw new AppError('Password must not exceed 72 UTF-8 bytes', 400);
  }
}

export async function hashPassword(password) {
  assertBcryptPasswordLength(password);
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function comparePassword(password, passwordHash) {
  assertBcryptPasswordLength(password);
  return bcrypt.compare(password, passwordHash);
}

export async function registerCustomer({ name, email, password }) {
  const User = await getModel('User');
  const passwordHash = await hashPassword(password);

  // The role is assigned server-side; no request field can create a privileged account.
  return User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: USER_ROLES.CUSTOMER,
    isActive: true,
  });
}

export async function loginUser({ email, password }) {
  const User = await getModel('User');
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const passwordMatches = await comparePassword(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.isActive) {
    throw new AppError('This account is inactive', 403);
  }

  return user;
}

export async function getCurrentUser(userId) {
  const User = await getModel('User');
  const user = await User.findById(userId);
  if (!user || !user.isActive) {
    throw new AppError('Authentication required', 401);
  }
  return user;
}
