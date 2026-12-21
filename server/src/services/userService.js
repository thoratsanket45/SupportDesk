import { getModel, loadCode0Module } from '../utils/code0Bridge.js';
import { assertValidObjectId } from '../utils/ticketAccess.js';
import { AppError } from '../utils/AppError.js';
import { ACTIVE_TICKET_STATUSES, USER_ROLES } from '../constants/enums.js';

export async function listUsers({ page = 1, limit = 20, role, isActive, search } = {}) {
  const User = await getModel('User');
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));

  const filter = {};
  if (role) filter.role = role;
  if (isActive === 'true' || isActive === true) filter.isActive = true;
  if (isActive === 'false' || isActive === false) filter.isActive = false;
  if (search) {
    const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function listAgents({ includeInactive = false } = {}) {
  const [User, Ticket] = await Promise.all([getModel('User'), getModel('Ticket')]);
  const filter = { role: USER_ROLES.AGENT };
  if (!(includeInactive === true || includeInactive === 'true')) {
    filter.isActive = true;
  }

  const agents = await User.find(filter).select('-passwordHash').sort({ name: 1 }).lean();
  const agentIds = agents.map((a) => a._id);

  const counts = await Ticket.aggregate([
    {
      $match: {
        assignedAgent: { $in: agentIds },
        status: { $in: ACTIVE_TICKET_STATUSES },
        isDeleted: false,
      },
    },
    { $group: { _id: '$assignedAgent', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return agents.map((agent) => ({
    ...agent,
    activeTicketCount: countMap.get(String(agent._id)) || 0,
  }));
}

export async function createAgentAccount({ name, email, password, department = '', phone = '' }) {
  const User = await getModel('User');
  const authService = await loadCode0Module(
    'services/authService.js',
    'Code0 Activity 2 — Authentication & RBAC'
  );

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await authService.hashPassword(password);
  const agent = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: USER_ROLES.AGENT,
    department,
    phone,
    isActive: true,
  });

  return agent;
}

export async function updateUserStatus(targetUserId, isActive, actorId) {
  assertValidObjectId(targetUserId, 'user ID');
  if (String(targetUserId) === String(actorId) && !isActive) {
    throw new AppError('Administrators cannot deactivate their own account', 400);
  }

  const User = await getModel('User');
  const user = await User.findByIdAndUpdate(
    targetUserId,
    { $set: { isActive: Boolean(isActive) } },
    { new: true, runValidators: true }
  ).select('-passwordHash');

  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
}

export async function updateOwnProfile(userId, { name, department, phone }) {
  const User = await getModel('User');
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (department !== undefined) updates.department = department;
  if (phone !== undefined) updates.phone = phone;

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-passwordHash');

  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
}
