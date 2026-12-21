import mongoose from 'mongoose';
import { getModel, loadCode0Module, loadOptionalCode0Module } from '../utils/code0Bridge.js';
import { AppError } from '../utils/AppError.js';
import { getAuthorizedTicket } from '../utils/ticketAccess.js';
import { recordActivity } from './activityService.js';
import { createNotification } from './notificationService.js';
import {
  ACTIVE_TICKET_STATUSES,
  ACTIVITY_TYPES,
  NOTIFICATION_TYPES,
  TICKET_STATUSES,
  USER_ROLES,
} from '../constants/enums.js';
import { isValidTicketObjectId } from '../validators/ticketValidator.js';

const allowedTransitions = new Map([
  [TICKET_STATUSES.OPEN, new Set([TICKET_STATUSES.IN_PROGRESS, TICKET_STATUSES.WAITING_FOR_CUSTOMER, TICKET_STATUSES.RESOLVED])],
  [TICKET_STATUSES.IN_PROGRESS, new Set([TICKET_STATUSES.WAITING_FOR_CUSTOMER, TICKET_STATUSES.RESOLVED])],
  [TICKET_STATUSES.WAITING_FOR_CUSTOMER, new Set([TICKET_STATUSES.IN_PROGRESS, TICKET_STATUSES.RESOLVED])],
  [TICKET_STATUSES.RESOLVED, new Set([TICKET_STATUSES.CLOSED, TICKET_STATUSES.REOPENED])],
  [TICKET_STATUSES.REOPENED, new Set([TICKET_STATUSES.IN_PROGRESS, TICKET_STATUSES.WAITING_FOR_CUSTOMER, TICKET_STATUSES.RESOLVED])],
  [TICKET_STATUSES.CLOSED, new Set()],
]);

function assertRole(user, roles) {
  if (!user || !roles.includes(user.role)) {
    throw new AppError('You do not have permission to perform this action', 403);
  }
}

async function getSlaService(required = true) {
  if (required) {
    return loadCode0Module('services/slaService.js', 'Code0 Activity 4 — SLA Management');
  }
  return loadOptionalCode0Module('services/slaService.js');
}

async function enrichTicket(ticket) {
  const slaService = await getSlaService(false);
  if (slaService?.enrichTicketWithSla) {
    return slaService.enrichTicketWithSla(ticket);
  }
  return ticket;
}

async function notifyTicketStatus(ticket, actor, status) {
  const isCustomer = actor.role === USER_ROLES.CUSTOMER;
  const recipientId = isCustomer ? ticket.assignedAgent : ticket.customer;
  if (!recipientId) return;

  const typeByStatus = {
    [TICKET_STATUSES.RESOLVED]: NOTIFICATION_TYPES.TICKET_RESOLVED,
    [TICKET_STATUSES.REOPENED]: NOTIFICATION_TYPES.TICKET_REOPENED,
  };
  await createNotification({
    recipientId,
    ticketId: ticket._id,
    type: typeByStatus[status] || NOTIFICATION_TYPES.STATUS_CHANGED,
    title: `Ticket ${ticket.ticketNumber} status updated`,
    message: `${actor.name} changed the status of "${ticket.subject}" to ${status}.`,
  });
}

function populateTicket(query) {
  return query
    .populate('customer', 'name email role')
    .populate('assignedAgent', 'name email role');
}

export async function createTicket(user, input) {
  assertRole(user, [USER_ROLES.CUSTOMER]);
  const [Ticket, slaService, assignmentService] = await Promise.all([
    getModel('Ticket'),
    getSlaService(),
    loadCode0Module('services/assignmentService.js', 'Code0 Activity 4 — Automatic Agent Assignment'),
  ]);

  const createdAt = new Date();
  const slaDeadline = await slaService.calculateSlaDeadline(input.priority, createdAt);
  const assignedAgent = await assignmentService.selectAgentForTicket();
  const ticket = await Ticket.create({
    ...input,
    customer: user._id,
    assignedAgent: assignedAgent?._id || assignedAgent || null,
    slaDeadline,
  });

  await recordActivity({
    ticketId: ticket._id,
    actorId: user._id,
    action: ACTIVITY_TYPES.TICKET_CREATED,
    description: `${user.name} created ${ticket.ticketNumber}`,
  });
  if (ticket.assignedAgent) {
    await recordActivity({
      ticketId: ticket._id,
      actorId: user._id,
      action: ACTIVITY_TYPES.AGENT_ASSIGNED,
      description: `${ticket.ticketNumber} was assigned to an agent`,
      metadata: { agentId: ticket.assignedAgent },
    });
    await createNotification({
      recipientId: ticket.assignedAgent,
      ticketId: ticket._id,
      type: NOTIFICATION_TYPES.TICKET_ASSIGNED,
      title: `New ticket assigned: ${ticket.ticketNumber}`,
      message: `A new ticket, "${ticket.subject}", has been assigned to you.`,
    });
  }

  return enrichTicket(await populateTicket(Ticket.findById(ticket._id)));
}

export async function listTickets(user, query) {
  const Ticket = await getModel('Ticket');
  const filter = { isDeleted: false };
  if (user.role === USER_ROLES.CUSTOMER) filter.customer = user._id;
  else if (user.role === USER_ROLES.AGENT) filter.assignedAgent = user._id;
  else if (user.role !== USER_ROLES.ADMIN) assertRole(user, []);

  if (query.assignedAgent) {
    assertRole(user, [USER_ROLES.ADMIN]);
    filter.assignedAgent = new mongoose.Types.ObjectId(query.assignedAgent);
  }
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.category) filter.category = query.category;
  if (query.fromDate || query.toDate) {
    filter.createdAt = {};
    if (query.fromDate) filter.createdAt.$gte = query.fromDate;
    if (query.toDate) filter.createdAt.$lte = query.toDate;
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchParts = [
      { ticketNumber: { $regex: escaped, $options: 'i' } },
      { subject: { $regex: escaped, $options: 'i' } },
    ];
    if (isValidTicketObjectId(query.search)) {
      searchParts.push({ _id: new mongoose.Types.ObjectId(query.search) });
    }
    filter.$and = [...(filter.$and || []), { $or: searchParts }];
  }
  if (query.overdue === 'true') {
    filter.status = { ...(typeof filter.status === 'string' ? { $eq: filter.status } : {}), $in: ACTIVE_TICKET_STATUSES };
    filter.slaDeadline = { $lt: new Date() };
  } else if (query.overdue === 'false') {
    filter.$and = [...(filter.$and || []), {
      $or: [
        { status: { $nin: ACTIVE_TICKET_STATUSES } },
        { slaDeadline: { $gte: new Date() } },
      ],
    }];
  }

  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [query.sortBy]: sortDirection, _id: sortDirection };
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    populateTicket(Ticket.find(filter))
      .sort(sort)
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Ticket.countDocuments(filter),
  ]);

  return {
    items: await Promise.all(items.map(enrichTicket)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getTicket(ticketId, user) {
  const ticket = await getAuthorizedTicket(ticketId, user);
  const Ticket = await getModel('Ticket');
  const populated = await populateTicket(Ticket.findById(ticket._id)).lean();
  return enrichTicket(populated);
}

export async function updateTicket(ticketId, user, updates) {
  const ticket = await getAuthorizedTicket(ticketId, user);
  const allowed = user.role === USER_ROLES.CUSTOMER
    ? new Set(['subject', 'description', 'category'])
    : user.role === USER_ROLES.AGENT
      ? new Set(['category', 'resolutionSummary'])
      : new Set(['subject', 'description', 'category', 'resolutionSummary']);
  const fields = Object.keys(updates);
  if (fields.some((field) => !allowed.has(field))) {
    throw new AppError('You are not allowed to update one or more supplied fields', 403);
  }
  if (user.role === USER_ROLES.CUSTOMER && ![TICKET_STATUSES.OPEN, TICKET_STATUSES.REOPENED].includes(ticket.status)) {
    throw new AppError('Customers can only edit open or reopened tickets', 403);
  }

  Object.assign(ticket, updates);
  await ticket.save();
  await recordActivity({
    ticketId: ticket._id,
    actorId: user._id,
    action: ACTIVITY_TYPES.STATUS_CHANGED,
    description: `${user.name} updated ticket details`,
    metadata: { fields },
  });
  const Ticket = await getModel('Ticket');
  return enrichTicket(await populateTicket(Ticket.findById(ticket._id)).lean());
}

export async function softDeleteTicket(ticketId, user) {
  assertRole(user, [USER_ROLES.ADMIN]);
  const ticket = await getAuthorizedTicket(ticketId, user);
  ticket.isDeleted = true;
  ticket.deletedAt = new Date();
  await ticket.save();
  return { id: ticket._id };
}

export async function updateTicketStatus(ticketId, user, { status, resolutionSummary }) {
  const ticket = await getAuthorizedTicket(ticketId, user);
  const transitions = allowedTransitions.get(ticket.status);
  if (!transitions?.has(status)) {
    throw new AppError(`Cannot transition ticket from ${ticket.status} to ${status}`, 400);
  }
  if (user.role === USER_ROLES.CUSTOMER &&
      !(ticket.status === TICKET_STATUSES.RESOLVED &&
        [TICKET_STATUSES.CLOSED, TICKET_STATUSES.REOPENED].includes(status))) {
    throw new AppError('Customers can only close or reopen resolved tickets', 403);
  }
  if (user.role !== USER_ROLES.CUSTOMER && ![USER_ROLES.AGENT, USER_ROLES.ADMIN].includes(user.role)) {
    assertRole(user, []);
  }
  if (status === TICKET_STATUSES.RESOLVED && !resolutionSummary?.trim()) {
    throw new AppError('resolutionSummary is required when resolving a ticket', 400, [
      { field: 'resolutionSummary', message: 'Resolution summary is required' },
    ]);
  }

  const previousStatus = ticket.status;
  const now = new Date();
  ticket.status = status;
  if (status === TICKET_STATUSES.RESOLVED) {
    ticket.resolutionSummary = resolutionSummary.trim();
    ticket.resolvedAt = now;
  } else if (status === TICKET_STATUSES.CLOSED) {
    ticket.closedAt = now;
  } else if (status === TICKET_STATUSES.REOPENED) {
    ticket.resolvedAt = null;
    ticket.closedAt = null;
    const slaService = await getSlaService();
    ticket.slaDeadline = await slaService.calculateSlaDeadline(ticket.priority, now);
  }
  await ticket.save();
  await recordActivity({
    ticketId: ticket._id,
    actorId: user._id,
    action: status === TICKET_STATUSES.RESOLVED
      ? ACTIVITY_TYPES.TICKET_RESOLVED
      : status === TICKET_STATUSES.REOPENED
        ? ACTIVITY_TYPES.TICKET_REOPENED
        : status === TICKET_STATUSES.CLOSED
          ? ACTIVITY_TYPES.TICKET_CLOSED
          : ACTIVITY_TYPES.STATUS_CHANGED,
    description: `${user.name} changed status from ${previousStatus} to ${status}`,
    metadata: { from: previousStatus, to: status },
  });
  await notifyTicketStatus(ticket, user, status);

  const Ticket = await getModel('Ticket');
  return enrichTicket(await populateTicket(Ticket.findById(ticket._id)).lean());
}

export async function updateTicketPriority(ticketId, user, priority) {
  assertRole(user, [USER_ROLES.AGENT, USER_ROLES.ADMIN]);
  const ticket = await getAuthorizedTicket(ticketId, user);
  const previousPriority = ticket.priority;
  const slaService = await getSlaService();
  const fromDate = ticket.status === TICKET_STATUSES.REOPENED ? new Date() : ticket.createdAt;
  ticket.priority = priority;
  ticket.slaDeadline = await slaService.calculateSlaDeadline(priority, fromDate);
  await ticket.save();
  await recordActivity({
    ticketId: ticket._id,
    actorId: user._id,
    action: ACTIVITY_TYPES.PRIORITY_CHANGED,
    description: `${user.name} changed priority from ${previousPriority} to ${priority}`,
    metadata: { from: previousPriority, to: priority },
  });
  const Ticket = await getModel('Ticket');
  return enrichTicket(await populateTicket(Ticket.findById(ticket._id)).lean());
}

export async function assignTicket(ticketId, user, agentId) {
  assertRole(user, [USER_ROLES.ADMIN]);
  const ticket = await getAuthorizedTicket(ticketId, user);
  let nextAgentId = null;
  if (agentId !== null) {
    if (!isValidTicketObjectId(agentId)) throw new AppError('Invalid agent ID format', 400);
    const User = await getModel('User');
    const agent = await User.findOne({ _id: agentId, role: USER_ROLES.AGENT, isActive: true });
    if (!agent) throw new AppError('Active agent not found', 404);
    nextAgentId = agent._id;
  }

  const previousAgentId = ticket.assignedAgent;
  if (String(previousAgentId || '') === String(nextAgentId || '')) {
    const Ticket = await getModel('Ticket');
    return enrichTicket(await populateTicket(Ticket.findById(ticket._id)).lean());
  }

  ticket.assignedAgent = nextAgentId;
  await ticket.save();
  const wasReassigned = Boolean(previousAgentId);
  await recordActivity({
    ticketId: ticket._id,
    actorId: user._id,
    action: wasReassigned ? ACTIVITY_TYPES.AGENT_REASSIGNED : ACTIVITY_TYPES.AGENT_ASSIGNED,
    description: nextAgentId
      ? `${user.name} ${wasReassigned ? 'reassigned' : 'assigned'} ${ticket.ticketNumber}`
      : `${user.name} unassigned ${ticket.ticketNumber}`,
    metadata: { from: previousAgentId, to: nextAgentId },
  });
  if (nextAgentId) {
    await createNotification({
      recipientId: nextAgentId,
      ticketId: ticket._id,
      type: NOTIFICATION_TYPES.TICKET_ASSIGNED,
      title: `Ticket assigned: ${ticket.ticketNumber}`,
      message: `Ticket "${ticket.subject}" has been assigned to you.`,
    });
  }
  const Ticket = await getModel('Ticket');
  return enrichTicket(await populateTicket(Ticket.findById(ticket._id)).lean());
}
