import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react';
import { activityService } from '../../services/communicationService';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/StateViews';
import { formatDateTime } from '../../utils/dateUtils';

export function ActivityLogsPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['activity', 'all', page],
    queryFn: () => activityService.listAll({ page, limit: 20 }),
  });

  if (isLoading) return <PageLoader label="Loading activity logs..." />;
  if (isError) return <ErrorState message={error?.message} onRetry={refetch} />;

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">Activity Logs</h1>
        <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
          Complete audit trail of ticket creation, assignments, status changes, and replies.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No activity recorded"
          description="System and user ticket actions will appear here chronologically."
        />
      ) : (
        <div className="card-surface divide-y divide-[#E2E8F0] overflow-hidden dark:divide-slate-800">
          {items.map((entry) => (
            <div key={entry._id} className="flex flex-wrap items-start justify-between gap-2 p-4 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {entry.action}
                  </span>
                  {entry.ticket?.ticketNumber && (
                    <span className="font-mono text-xs font-medium text-[#4F46E5]">
                      {entry.ticket.ticketNumber}
                    </span>
                  )}
                </div>
                <p className="mt-1 font-medium text-[#0F172A] dark:text-white">
                  {entry.description}
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Actor: {entry.actor?.name || 'System'} ({entry.actor?.role || 'system'})
                </p>
              </div>
              <span className="text-xs text-[#64748B]">{formatDateTime(entry.createdAt)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-[#64748B]">
        <span>
          Page {pagination.page} of {pagination.totalPages} ({pagination.total} events)
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
