import { ACTIVE_TICKET_STATUSES, SLA_HOURS_BY_PRIORITY, TICKET_STATUSES } from '../constants/enums.js';

const COMPLETED_STATUSES = new Set([TICKET_STATUSES.RESOLVED, TICKET_STATUSES.CLOSED]);

function validDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function computeSlaDeadline(priority, fromDate = new Date()) {
  const hours = SLA_HOURS_BY_PRIORITY[priority];
  const start = validDate(fromDate);
  if (!hours) throw new RangeError(`Unsupported ticket priority: ${priority}`);
  if (!start) throw new RangeError('SLA start time must be a valid date');
  return new Date(start.getTime() + hours * 60 * 60 * 1000);
}

export function isTicketOverdue(ticket, now = new Date()) {
  if (!ticket || !ACTIVE_TICKET_STATUSES.includes(ticket.status)) return false;
  const deadline = validDate(ticket.slaDeadline);
  const currentTime = validDate(now);
  return Boolean(deadline && currentTime && currentTime.getTime() > deadline.getTime());
}

export function getRemainingSlaMs(ticket, now = new Date()) {
  if (!ticket || !ACTIVE_TICKET_STATUSES.includes(ticket.status)) return 0;
  const deadline = validDate(ticket.slaDeadline);
  const currentTime = validDate(now);
  if (!deadline || !currentTime) return 0;
  return deadline.getTime() - currentTime.getTime();
}

export function wasResolvedWithinSla(ticket) {
  if (!ticket || !COMPLETED_STATUSES.has(ticket.status)) return null;
  const resolvedAt = validDate(ticket.resolvedAt);
  const deadline = validDate(ticket.slaDeadline);
  if (!resolvedAt || !deadline) return null;
  return resolvedAt.getTime() <= deadline.getTime();
}
