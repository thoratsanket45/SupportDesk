export const USER_ROLES = {
  CUSTOMER: 'customer',
  AGENT: 'agent',
  ADMIN: 'admin',
};

export const TICKET_CATEGORIES = [
  'Technical Issue',
  'Billing',
  'Account Access',
  'Product Inquiry',
  'Feature Request',
  'General Support',
  'Other',
];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const TICKET_STATUSES = [
  'Open',
  'In Progress',
  'Waiting for Customer',
  'Resolved',
  'Closed',
  'Reopened',
];

export const ACTIVE_STATUSES = ['Open', 'In Progress', 'Waiting for Customer', 'Reopened'];

export const SLA_HOURS_BY_PRIORITY = {
  Critical: 2,
  High: 8,
  Medium: 24,
  Low: 48,
};

export const PRIORITY_STYLES = {
  Critical:
    'bg-red-50 text-[#DC2626] border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-900',
  High: 'bg-amber-50 text-[#D97706] border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-900',
  Medium:
    'bg-blue-50 text-[#2563EB] border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900',
  Low: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const STATUS_STYLES = {
  Open: 'bg-indigo-50 text-[#4F46E5] border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900',
  'In Progress':
    'bg-blue-50 text-[#2563EB] border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900',
  'Waiting for Customer':
    'bg-amber-50 text-[#D97706] border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
  Resolved:
    'bg-emerald-50 text-[#16A34A] border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
  Closed:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  Reopened:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900',
};

export const ROLE_LABELS = {
  customer: 'Customer',
  agent: 'Support Agent',
  admin: 'Administrator',
};
