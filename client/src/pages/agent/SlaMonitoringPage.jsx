import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { analyticsService } from '../../services/adminService';
import { ticketService } from '../../services/ticketService';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, PageLoader, StatCard } from '../../components/ui/StateViews';
import { formatDateTime } from '../../utils/dateUtils';
import { SLA_HOURS_BY_PRIORITY } from '../../constants/ticketConstants';

export function SlaMonitoringPage() {
  const { data: stats } = useQuery({
    queryKey: ['analytics', 'sla-monitoring'],
    queryFn: () => analyticsService.getDashboard(),
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['tickets', 'sla-overdue'],
    queryFn: () => ticketService.list({ overdue: 'true', limit: 25 }),
  });

  const overdueTickets = data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">SLA Monitoring</h1>
        <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
          Track overdue tickets, compliance rate, and priority-based resolution targets.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Overdue Active Tickets"
          value={stats?.overdueTickets ?? overdueTickets.length}
          icon={AlertTriangle}
          tone="danger"
        />
        <StatCard
          label="SLA Compliance Rate"
          value={`${stats?.slaComplianceRate ?? 0}%`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Avg Resolution Time"
          value={`${stats?.avgResolutionHours ?? 0}h`}
          icon={Clock}
          tone="info"
        />
      </div>

      <div className="card-surface p-5">
        <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
          Priority SLA Windows (Elapsed UTC Hours)
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(SLA_HOURS_BY_PRIORITY).map(([priority, hours]) => (
            <div
              key={priority}
              className="rounded-lg border border-[#E2E8F0] p-3 dark:border-slate-800"
            >
              <PriorityBadge priority={priority} />
              <p className="mt-2 text-lg font-semibold text-[#0F172A] dark:text-white">
                {hours} hours
              </p>
            </div>
          ))}
        </div>
      </div>

      {isLoading ? (
        <PageLoader label="Checking overdue tickets..." />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : overdueTickets.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No overdue tickets"
          description="All active tickets in your scope are currently within their SLA window."
        />
      ) : (
        <div className="card-surface divide-y divide-[#E2E8F0] overflow-hidden dark:divide-slate-800">
          {overdueTickets.map((ticket) => (
            <Link
              key={ticket._id}
              to={`/agent/tickets/${ticket._id}`}
              className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            >
              <div>
                <span className="font-mono text-xs font-semibold text-[#DC2626]">
                  {ticket.ticketNumber}
                </span>
                <p className="text-sm font-medium text-[#0F172A] dark:text-white">
                  {ticket.subject}
                </p>
                <p className="text-xs text-[#64748B]">
                  Deadline: {formatDateTime(ticket.slaDeadline)}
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
  );
}
