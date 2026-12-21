import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { analyticsService } from '../../services/adminService';
import { ticketService } from '../../services/ticketService';
import { activityService } from '../../services/communicationService';
import {
  AgentWorkloadChart,
  PriorityDistributionChart,
  StatusDistributionChart,
  TicketTrendChart,
} from '../../components/charts/AnalyticsCharts';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/ui/Badges';
import { ErrorState, SkeletonCards, StatCard } from '../../components/ui/StateViews';
import { formatRelativeTime } from '../../utils/dateUtils';

export function AdminDashboardPage() {
  const [days, setDays] = useState(14);

  const { data: stats, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['analytics', 'admin-dashboard', days],
    queryFn: () => analyticsService.getDashboard({ days }),
  });

  const { data: trends = [] } = useQuery({
    queryKey: ['analytics', 'trends', days],
    queryFn: () => analyticsService.getTrends({ days }),
  });

  const { data: agentWorkload = [] } = useQuery({
    queryKey: ['analytics', 'agents'],
    queryFn: () => analyticsService.getAgents(),
  });

  const { data: recentTicketsData } = useQuery({
    queryKey: ['tickets', 'admin-recent'],
    queryFn: () => ticketService.list({ limit: 5 }),
  });

  const { data: recentActivityData } = useQuery({
    queryKey: ['activity', 'admin-recent'],
    queryFn: () => activityService.listAll({ limit: 6 }),
  });

  const recentTickets = recentTicketsData?.items || [];
  const recentActivities = recentActivityData?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">
            Support Operations Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            Real-time overview of ticket volume, SLA performance, and agent capacity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Date range"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="input-field w-auto min-w-[132px] text-xs"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
          <Link to="/admin/agents" className="btn-secondary">
            Manage Agents
          </Link>
          <Link to="/admin/tickets" className="btn-primary">
            View All Tickets
          </Link>
        </div>
      </div>

      {isLoading ? (
        <SkeletonCards count={6} />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <StatCard label="Total Tickets" value={stats?.totalTickets ?? 0} icon={Ticket} />
          <StatCard label="Open" value={stats?.openTickets ?? 0} icon={Inbox} tone="info" />
          <StatCard label="In Progress" value={stats?.inProgressTickets ?? 0} icon={Clock} tone="warning" />
          <StatCard label="Resolved" value={stats?.resolvedTickets ?? 0} icon={CheckCircle2} tone="success" />
          <StatCard label="Overdue" value={stats?.overdueTickets ?? 0} icon={AlertTriangle} tone="danger" />
          <StatCard
            label="Active Agents"
            value={stats?.activeAgents ?? 0}
            helper={`SLA ${stats?.slaComplianceRate ?? 0}%`}
            icon={UserCheck}
          />
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface min-w-0 overflow-hidden p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Ticket Creation &amp; Resolution Trend
          </h2>
          <div className="mt-4">
            <TicketTrendChart data={trends} />
          </div>
        </div>

        <div className="card-surface min-w-0 overflow-hidden p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Agent Workload Distribution
          </h2>
          <div className="mt-4">
            <AgentWorkloadChart data={agentWorkload} />
          </div>
        </div>

        <div className="card-surface min-w-0 overflow-hidden p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Tickets by Priority
          </h2>
          <div className="mt-4">
            <PriorityDistributionChart data={stats?.byPriority || []} />
          </div>
        </div>

        <div className="card-surface min-w-0 overflow-hidden p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Tickets by Status
          </h2>
          <div className="mt-4">
            <StatusDistributionChart data={stats?.byStatus || []} />
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Tickets + Activity Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card-surface min-w-0 overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">Recent Tickets</h2>
            <Link to="/admin/tickets" className="text-xs font-medium text-[#4F46E5] hover:underline">
              See all
            </Link>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {recentTickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`/admin/tickets/${ticket._id}`}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs font-medium text-[#4F46E5]">
                    {ticket.ticketNumber}
                  </span>
                  <p className="truncate text-sm font-medium text-[#0F172A] dark:text-white">
                    {ticket.subject}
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
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">Recent Activity</h2>
            <Link to="/admin/activity" className="text-xs font-medium text-[#4F46E5] hover:underline">
              Audit log
            </Link>
          </div>
          <ol className="mt-4 space-y-3 border-l border-[#E2E8F0] pl-4 dark:border-slate-800">
            {recentActivities.map((item) => (
              <li key={item._id} className="relative text-xs">
                <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-[#4F46E5]" />
                <p className="font-medium text-[#0F172A] dark:text-slate-200">{item.description}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  {item.actor?.name || 'System'} · {formatRelativeTime(item.createdAt)}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
