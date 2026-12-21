import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Star, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { analyticsService, reportService } from '../../services/adminService';
import {
  AgentWorkloadChart,
  PriorityDistributionChart,
  StatusDistributionChart,
  TicketTrendChart,
} from '../../components/charts/AnalyticsCharts';
import { ErrorState, SkeletonCards, StatCard } from '../../components/ui/StateViews';

export function AnalyticsReportsPage() {
  const [days, setDays] = useState(30);

  const { data: stats, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['analytics', 'reports', days],
    queryFn: () => analyticsService.getDashboard({ days }),
  });

  const { data: trends = [] } = useQuery({
    queryKey: ['analytics', 'reports-trends', days],
    queryFn: () => analyticsService.getTrends({ days }),
  });

  const { data: agents = [] } = useQuery({
    queryKey: ['analytics', 'reports-agents'],
    queryFn: () => analyticsService.getAgents(),
  });

  const handleExport = async () => {
    try {
      const blob = await reportService.exportTicketsCsv();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `supportdesk-report-${days}d.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Ticket report exported as CSV');
    } catch (err) {
      toast.error(err.message || 'Export failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">
            Analytics &amp; Reports
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            Performance metrics, SLA compliance, customer satisfaction, and CSV reporting.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="input-field w-auto min-w-[132px] text-xs"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button type="button" onClick={handleExport} className="btn-primary">
            <Download className="h-4 w-4" />
            Export CSV Report
          </button>
        </div>
      </div>

      {isLoading ? (
        <SkeletonCards count={4} />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="SLA Compliance"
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
          <StatCard
            label="Avg Customer Rating"
            value={stats?.averageRating ? `${stats.averageRating} / 5` : 'N/A'}
            icon={Star}
            tone="warning"
          />
          <StatCard
            label="Overdue Active"
            value={stats?.overdueTickets ?? 0}
            icon={AlertTriangle}
            tone="danger"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-surface min-w-0 overflow-hidden p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Created vs. Resolved Tickets
          </h2>
          <div className="mt-4">
            <TicketTrendChart data={trends} />
          </div>
        </div>
        <div className="card-surface min-w-0 overflow-hidden p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">Agent Performance</h2>
          <div className="mt-4">
            <AgentWorkloadChart data={agents} />
          </div>
        </div>
        <div className="card-surface min-w-0 overflow-hidden p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">Priority Breakdown</h2>
          <div className="mt-4">
            <PriorityDistributionChart data={stats?.byPriority || []} />
          </div>
        </div>
        <div className="card-surface min-w-0 overflow-hidden p-5">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">Status Breakdown</h2>
          <div className="mt-4">
            <StatusDistributionChart data={stats?.byStatus || []} />
          </div>
        </div>
      </div>
    </div>
  );
}
