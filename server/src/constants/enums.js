export const USER_ROLES = Object.freeze({
  CUSTOMER: 'customer',
  AGENT: 'agent',
  ADMIN: 'admin',
});

export const USER_ROLE_LIST = Object.freeze(Object.values(USER_ROLES));

export const TICKET_CATEGORIES = Object.freeze([
  'Technical Issue',
  'Billing',
  'Account Access',
  'Product Inquiry',
  'Feature Request',
  'General Support',
  'Other',
]);

export const TICKET_PRIORITIES = Object.freeze({
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
});

export const TICKET_PRIORITY_LIST = Object.freeze(Object.values(TICKET_PRIORITIES));

export const TICKET_STATUSES = Object.freeze({
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  WAITING_FOR_CUSTOMER: 'Waiting for Customer',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REOPENED: 'Reopened',
});

export const TICKET_STATUS_LIST = Object.freeze(Object.values(TICKET_STATUSES));

export const ACTIVE_TICKET_STATUSES = Object.freeze([
  TICKET_STATUSES.OPEN,
  TICKET_STATUSES.IN_PROGRESS,
  TICKET_STATUSES.WAITING_FOR_CUSTOMER,
  TICKET_STATUSES.REOPENED,
]);

export const SLA_HOURS_BY_PRIORITY = Object.freeze({
  Critical: 2,
  High: 8,
  Medium: 24,
  Low: 48,
});

export const ACTIVITY_TYPES = Object.freeze({
  TICKET_CREATED: 'ticket_created',
  AGENT_ASSIGNED: 'agent_assigned',
  AGENT_REASSIGNED: 'agent_reassigned',
  PRIORITY_CHANGED: 'priority_changed',
  STATUS_CHANGED: 'status_changed',
  COMMENT_ADDED: 'comment_added',
  INTERNAL_NOTE_ADDED: 'internal_note_added',
  TICKET_RESOLVED: 'ticket_resolved',
  TICKET_REOPENED: 'ticket_reopened',
  TICKET_CLOSED: 'ticket_closed',
  TICKET_RATED: 'ticket_rated',
});

export const NOTIFICATION_TYPES = Object.freeze({
  TICKET_ASSIGNED: 'ticket_assigned',
  AGENT_REPLY: 'agent_reply',
  CUSTOMER_REPLY: 'customer_reply',
  TICKET_RESOLVED: 'ticket_resolved',
  TICKET_REOPENED: 'ticket_reopened',
  STATUS_CHANGED: 'status_changed',
});
