import { getModel } from '../utils/code0Bridge.js';
import { getAuthorizedTicket } from '../utils/ticketAccess.js';
import { USER_ROLES } from '../constants/enums.js';

/**
 * Reusable activity recorder for both Antigravity modules and Code0's ticketService.
 */
export async function recordActivity({
  ticketId,
  actorId,
  action,
  description,
  metadata = {},
  isInternal = false,
}) {
  const ActivityLog = await getModel('ActivityLog');
  return ActivityLog.create({
    ticket: ticketId,
    actor: actorId,
    action,
    description,
    metadata,
    isInternal: Boolean(isInternal),
  });
}

export async function getTicketActivities(ticketId, user) {
  await getAuthorizedTicket(ticketId, user);
  const ActivityLog = await getModel('ActivityLog');

  const filter = { ticket: ticketId };
  if (user.role === USER_ROLES.CUSTOMER) {
    filter.isInternal = false;
  }

  return ActivityLog.find(filter)
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 })
    .lean();
}

export async function listAllActivities({ page = 1, limit = 20, action, ticketId } = {}) {
  const ActivityLog = await getModel('ActivityLog');
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));

  const filter = {};
  if (action) filter.action = action;
  if (ticketId) filter.ticket = ticketId;

  const [items, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('actor', 'name email role')
      .populate('ticket', 'ticketNumber subject')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    ActivityLog.countDocuments(filter),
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
