import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, Flame, Ticket } from 'lucide-react';
import { analyticsService } from '../../services/adminService';
import { ticketService } from '../../services/ticketService';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, SkeletonCards, StatCard } from '../../components/ui/StateViews';
import { formatDateTime } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';

export function AgentDashboardPage() {
  const { user } = useAuth();

  const { data: stats, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['analytics', 'agent'],
    queryFn: () => analyticsService.getDashboard(),
  });

  const { data: assignedData } = useQuery({
    queryKey: ['tickets', 'agent-dashboard'],
    queryFn: () => ticketService.list({ limit: 8, sortBy: 'slaDeadline', sortOrder: 'asc' }),
  });

  const tickets = assignedData?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">
            Agent Workspace — {user?.name}
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            Monitor your assigned queue, upcoming SLA deadlines, and resolution progress.
          </p>
        </div>
        <Link to="/agent/sla" className="btn-secondary">
          <Clock className="h-4 w-4" />
          SLA Monitoring
        </Link>
      </div>

      {isLoading ? (
        <SkeletonCards count={5} />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Assigned" value={stats?.totalTickets ?? 0} icon={Ticket} />
          <StatCard label="In Progress" value={stats?.inProgressTickets ?? 0} icon={Clock} tone="info" />
          <StatCard
            label="High Priority"
            value={stats?.highPriorityTickets ?? 0}
            icon={Flame}
            tone="warning"
          />
          <StatCard
            label="Overdue"
            value={stats?.overdueTickets ?? 0}
            icon={AlertTriangle}
            tone="danger"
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
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Upcoming SLA Deadlines
          </h2>
          <Link to="/agent/tickets" className="text-xs font-medium text-[#4F46E5] hover:underline">
            View all assigned
          </Link>
        </div>
        {tickets.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No assigned tickets"
              description="Your support queue is clear. New tickets assigned to you will appear here."
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {tickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`/agent/tickets/${ticket._id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium text-[#4F46E5]">
                      {ticket.ticketNumber}
                    </span>
                    <span className="text-xs text-[#64748B]">
                      {ticket.customer?.name || 'Customer'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-medium text-[#0F172A] dark:text-white">
                    {ticket.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Due {formatDateTime(ticket.slaDeadline)}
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
