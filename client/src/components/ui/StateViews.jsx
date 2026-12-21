import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { cn } from '../../utils/cn';

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-sm text-[#64748B] dark:text-slate-400">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#4F46E5] border-t-transparent" />
      <span>{label}</span>
    </div>
  );
}

export function SkeletonCards({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card-surface animate-pulse p-5">
          <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-3 h-7 w-16 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-2 h-3 w-32 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="card-surface flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#0F172A] dark:text-white">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-[#64748B] dark:text-slate-400">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong while loading data.', onRetry }) {
  return (
    <div className="card-surface flex flex-col items-center justify-center border-red-200 px-6 py-10 text-center dark:border-red-900/60">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] dark:bg-red-950/60 dark:text-red-400">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#0F172A] dark:text-white">
        Unable to load data
      </h3>
      <p className="mt-1 max-w-md text-sm text-[#64748B] dark:text-slate-400">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      )}
    </div>
  );
}

export function StatCard({ label, value, helper, icon: Icon, tone = 'default' }) {
  const iconTone = {
    default: 'bg-indigo-50 text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-400',
    success: 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-400',
    warning: 'bg-amber-50 text-[#D97706] dark:bg-amber-950/60 dark:text-amber-400',
    danger: 'bg-red-50 text-[#DC2626] dark:bg-red-950/60 dark:text-red-400',
    info: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400',
  };

  return (
    <div className="card-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[#64748B] dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', iconTone[tone])}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      {helper && <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">{helper}</p>}
    </div>
  );
}
