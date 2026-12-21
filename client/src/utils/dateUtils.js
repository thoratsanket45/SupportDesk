import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { ACTIVE_STATUSES } from '../constants/ticketConstants';

function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : parseISO(String(value));
  return isValid(date) ? date : null;
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return '—';
  return format(date, 'MMM d, yyyy · h:mm a');
}

export function formatShortDate(value) {
  const date = toDate(value);
  if (!date) return '—';
  return format(date, 'MMM d, yyyy');
}

export function formatRelativeTime(value) {
  const date = toDate(value);
  if (!date) return '—';
  return formatDistanceToNow(date, { addSuffix: true });
}

export function getSlaDisplay(ticket, now = new Date()) {
  const deadline = toDate(ticket?.slaDeadline);
  if (!deadline) {
    return { label: 'No SLA', isOverdue: false, tone: 'neutral' };
  }

  const isActive = ACTIVE_STATUSES.includes(ticket.status);
  if (!isActive) {
    const resolvedAt = toDate(ticket.resolvedAt || ticket.closedAt);
    const met = resolvedAt ? resolvedAt <= deadline : true;
    return {
      label: met ? 'Met SLA' : 'Breached SLA',
      isOverdue: !met,
      tone: met ? 'success' : 'danger',
    };
  }

  const diffMs = deadline.getTime() - now.getTime();
  const absMinutes = Math.floor(Math.abs(diffMs) / 60000);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;

  if (diffMs < 0) {
    const overdueStr = hours > 0 ? `${hours}h ${minutes}m overdue` : `${minutes}m overdue`;
    return { label: overdueStr, isOverdue: true, tone: 'danger' };
  }

  const remainingStr = hours > 0 ? `${hours}h ${minutes}m left` : `${minutes}m left`;
  const tone = diffMs <= 2 * 60 * 60 * 1000 ? 'warning' : 'success';
  return { label: remainingStr, isOverdue: false, tone };
}
