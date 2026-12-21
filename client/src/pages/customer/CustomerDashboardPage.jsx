import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Inbox, Plus, Ticket } from 'lucide-react';
import { analyticsService } from '../../services/adminService';
import { ticketService } from '../../services/ticketService';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, SkeletonCards, StatCard } from '../../components/ui/StateViews';
import { formatRelativeTime } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';

export function CustomerDashboardPage() {
  const { user } = useAuth();

  const { data: stats, isLoading: statsLoading, isError, error, refetch } = useQuery({
    queryKey: ['analytics', 'customer'],
    queryFn: () => analyticsService.getDashboard(),
  });

  const { data: ticketsData, isLoading: ticketsLoading } = useQuery({
    queryKey: ['tickets', 'customer-recent'],
    queryFn: () => ticketService.list({ limit: 5 }),
  });

  const recentTickets = ticketsData?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            Track your open requests and latest updates from our support team.
          </p>
        </div>
        <Link to="/customer/tickets/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Create New Ticket
        </Link>
      </div>

      {statsLoading ? (
        <SkeletonCards count={4} />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Tickets" value={stats?.totalTickets ?? 0} icon={Ticket} />
          <StatCard label="Open Tickets" value={stats?.openTickets ?? 0} icon={Inbox} tone="info" />
          <StatCard
            label="Pending Response"
            value={stats?.waitingTickets ?? 0}
            icon={Clock}
            tone="warning"
          />
          <StatCard
            label="Resolved"
            value={stats?.resolvedTickets ?? 0}
            icon={CheckCircle2}
            tone="success"
          />
        </div>
      )}

      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">Recent Tickets</h2>
          <Link to="/customer/tickets" className="text-xs font-medium text-[#4F46E5] hover:underline">
            View all
          </Link>
        </div>

        {ticketsLoading ? (
          <div className="p-6 text-sm text-[#64748B]">Loading recent tickets...</div>
        ) : recentTickets.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No support tickets yet"
              description="Need assistance? Create your first ticket and our support team will respond shortly."
              action={
                <Link to="/customer/tickets/new" className="btn-primary">
                  Create New Ticket
                </Link>
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {recentTickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`/customer/tickets/${ticket._id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium text-[#4F46E5]">
                      {ticket.ticketNumber}
                    </span>
                    <span className="text-xs text-[#64748B]">{ticket.category}</span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-medium text-[#0F172A] dark:text-white">
                    {ticket.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Updated {formatRelativeTime(ticket.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={ticket.priority} />
                  <StatusBadge status={ticket.status} />
                  <SlaBadge ticket={ticket} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
