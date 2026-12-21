import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { notificationService } from '../../services/communicationService';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/StateViews';
import { formatRelativeTime } from '../../utils/dateUtils';
import { cn } from '../../utils/cn';

export function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications', 'page'],
    queryFn: () => notificationService.list({ limit: 50 }),
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationService.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('All notifications marked as read');
    },
  });

  if (isLoading) return <PageLoader label="Loading notifications..." />;
  if (isError) return <ErrorState message={error?.message} onRetry={refetch} />;

  const items = data?.items || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">Notifications</h1>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            className="btn-secondary"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Updates about ticket assignments, agent replies, and status changes will appear here."
        />
      ) : (
        <div className="card-surface divide-y divide-[#E2E8F0] overflow-hidden dark:divide-slate-800">
          {items.map((item) => (
            <div
              key={item._id}
              className={cn(
                'flex items-start justify-between gap-4 p-4',
                !item.isRead && 'bg-indigo-50/40 dark:bg-indigo-950/25'
              )}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!item.isRead && <span className="h-2 w-2 rounded-full bg-[#4F46E5]" />}
                  <p className="text-sm font-medium text-[#0F172A] dark:text-white">{item.title}</p>
                </div>
                <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">{item.message}</p>
                <p className="mt-1.5 text-xs text-[#94A3B8]">
                  {formatRelativeTime(item.createdAt)}
                </p>
              </div>
              {!item.isRead && (
                <button
                  type="button"
                  onClick={() => markReadMutation.mutate(item._id)}
                  className="shrink-0 text-xs font-medium text-[#4F46E5] hover:underline"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
