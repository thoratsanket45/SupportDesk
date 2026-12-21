import { getModel } from '../utils/code0Bridge.js';
import { USER_ROLES } from '../constants/enums.js';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Prevents spreadsheet CSV formula injection by prefixing dangerous leading characters.
 */
function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function exportTicketsCsv(user, query = {}) {
  const Ticket = await getModel('Ticket');
  const filter = { isDeleted: false };

  if (user.role === USER_ROLES.AGENT) {
    filter.assignedAgent = user._id;
  } else if (user.role === USER_ROLES.ADMIN && query.assignedAgent) {
    filter.assignedAgent = query.assignedAgent;
  }

  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.category) filter.category = query.category;

  if (query.fromDate || query.toDate) {
    filter.createdAt = {};
    if (query.fromDate) filter.createdAt.$gte = new Date(query.fromDate);
    if (query.toDate) filter.createdAt.$lte = new Date(query.toDate);
  }

  const tickets = await Ticket.find(filter)
    .populate('customer', 'name email')
    .populate('assignedAgent', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const headers = [
    'Ticket Number',
    'Subject',
    'Category',
    'Priority',
    'Status',
    'Customer Name',
    'Customer Email',
    'Assigned Agent',
    'SLA Deadline (UTC)',
    'Created At (UTC)',
    'Resolved At (UTC)',
    'Rating',
  ];

  const rows = tickets.map((t) =>
    [
      t.ticketNumber,
      t.subject,
      t.category,
      t.priority,
      t.status,
      t.customer?.name || '',
      t.customer?.email || '',
      t.assignedAgent?.name || 'Unassigned',
      t.slaDeadline ? new Date(t.slaDeadline).toISOString() : '',
      t.createdAt ? new Date(t.createdAt).toISOString() : '',
      t.resolvedAt ? new Date(t.resolvedAt).toISOString() : '',
      t.satisfactionRating?.score ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  // Prefix UTF-8 BOM for clean Excel compatibility.
  return `\uFEFF${headers.map(escapeCsvCell).join(',')}\n${rows.join('\n')}`;
}
