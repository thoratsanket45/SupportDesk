import { AlertTriangle, Clock, CheckCircle2 } from 'lucide-react';
import { PRIORITY_STYLES, ROLE_LABELS, STATUS_STYLES } from '../../constants/ticketConstants';
import { getSlaDisplay } from '../../utils/dateUtils';
import { cn } from '../../utils/cn';

export function StatusBadge({ status, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        STATUS_STYLES[status] || STATUS_STYLES.Open,
        className
      )}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium,
        className
      )}
    >
      {priority}
    </span>
  );
}

export function RoleBadge({ role, className }) {
  const styles = {
    admin: 'bg-indigo-50 text-[#4F46E5] border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900',
    agent: 'bg-blue-50 text-[#2563EB] border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900',
    customer: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        styles[role] || styles.customer,
        className
      )}
    >
      {ROLE_LABELS[role] || role}
    </span>
  );
}

export function SlaBadge({ ticket, className }) {
  const sla = getSlaDisplay(ticket);
  const toneClasses = {
    danger: 'bg-red-50 text-[#DC2626] border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-900',
    warning: 'bg-amber-50 text-[#D97706] border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-900',
    success: 'bg-emerald-50 text-[#16A34A] border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-900',
    neutral: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  };

  const Icon = sla.tone === 'danger' ? AlertTriangle : sla.tone === 'success' ? CheckCircle2 : Clock;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium',
        toneClasses[sla.tone],
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{sla.label}</span>
    </span>
  );
}
