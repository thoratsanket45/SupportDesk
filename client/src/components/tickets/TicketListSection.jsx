import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, FilterX, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { ticketService } from '../../services/ticketService';
import { reportService, userService } from '../../services/adminService';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../../constants/ticketConstants';
import { PriorityBadge, SlaBadge, StatusBadge } from '../ui/Badges';
import { EmptyState, ErrorState, PageLoader } from '../ui/StateViews';
import { formatShortDate } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';

export function TicketListSection({ title, subtitle, defaultOverdue = false }) {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    status: '',
    priority: '',
    category: '',
    assignedAgent: '',
    overdue: defaultOverdue ? 'true' : '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 10,
  });

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setFilters((prev) => ({ ...prev, search: q, page: 1 }));
    }
  }, [searchParams]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => ticketService.list(filters),
  });

  const { data: agents = [] } = useQuery({
    queryKey: ['agents', 'filter'],
    queryFn: () => userService.listAgents(),
    enabled: user?.role === 'admin',
  });

  const tickets = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const ticketBasePath =
    user?.role === 'admin'
      ? '/admin/tickets'
      : user?.role === 'agent'
        ? '/agent/tickets'
        : '/customer/tickets';

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      status: '',
      priority: '',
      category: '',
      assignedAgent: '',
      overdue: defaultOverdue ? 'true' : '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 10,
    });
  };

  const handleExportCsv = async () => {
    try {
      const blob = await reportService.exportTicketsCsv(filters);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'supportdesk-tickets.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV report downloaded');
    } catch (err) {
      toast.error(err.message || 'Export failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">{title}</h1>
          {subtitle && (
            <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {(user?.role === 'admin' || user?.role === 'agent') && (
            <button type="button" onClick={handleExportCsv} className="btn-secondary">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          )}
          {user?.role === 'customer' && (
            <Link to="/customer/tickets/new" className="btn-primary">
              <Plus className="h-4 w-4" />
              New Ticket
            </Link>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="card-surface p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              aria-label="Search tickets"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Search by TKT ID or subject..."
              className="input-field pl-9"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="input-field"
          >
            <option value="">All Statuses</option>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => updateFilter('priority', e.target.value)}
            className="input-field"
          >
            <option value="">All Priorities</option>
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="input-field"
          >
            <option value="">All Categories</option>
            {TICKET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            {user?.role === 'admin' && (
              <select
                aria-label="Filter by agent"
                value={filters.assignedAgent}
                onChange={(e) => updateFilter('assignedAgent', e.target.value)}
                className="input-field"
              >
                <option value="">All Agents</option>
                {agents.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={clearFilters}
              title="Clear filters"
              className="btn-secondary shrink-0 px-3"
            >
              <FilterX className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <PageLoader label="Loading tickets..." />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : tickets.length === 0 ? (
        <EmptyState
          title="No matching tickets"
          description="Try adjusting your search or filter criteria, or create a new support request."
          action={
            user?.role === 'customer' ? (
              <Link to="/customer/tickets/new" className="btn-primary">
                Create Ticket
              </Link>
            ) : null
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="card-surface hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-slate-50 text-xs font-medium uppercase tracking-wide text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">SLA</th>
                    {user?.role !== 'customer' && <th className="px-4 py-3">Customer</th>}
                    {user?.role === 'admin' && <th className="px-4 py-3">Assigned Agent</th>}
                    <th className="px-4 py-3">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {tickets.map((ticket) => (
                    <tr
                      key={ticket._id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5">
                        <Link
                          to={`${ticketBasePath}/${ticket._id}`}
                          className="group block max-w-xs"
                        >
                          <span className="font-mono text-xs font-medium text-[#4F46E5] group-hover:underline">
                            {ticket.ticketNumber}
                          </span>
                          <p className="truncate font-medium text-[#0F172A] dark:text-white">
                            {ticket.subject}
                          </p>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#64748B] dark:text-slate-400">
                        {ticket.category}
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <SlaBadge ticket={ticket} />
                      </td>
                      {user?.role !== 'customer' && (
                        <td className="px-4 py-3.5 text-xs text-[#0F172A] dark:text-slate-200">
                          {ticket.customer?.name || '—'}
                        </td>
                      )}
                      {user?.role === 'admin' && (
                        <td className="px-4 py-3.5 text-xs text-[#64748B] dark:text-slate-400">
                          {ticket.assignedAgent?.name || 'Unassigned'}
                        </td>
                      )}
                      <td className="px-4 py-3.5 text-xs text-[#64748B] dark:text-slate-400">
                        {formatShortDate(ticket.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {tickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`${ticketBasePath}/${ticket._id}`}
                className="card-surface block p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-[#4F46E5]">
                    {ticket.ticketNumber}
                  </span>
                  <SlaBadge ticket={ticket} />
                </div>
                <p className="mt-1.5 text-sm font-medium text-[#0F172A] dark:text-white">
                  {ticket.subject}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={ticket.priority} />
                  <StatusBadge status={ticket.status} />
                  <span className="text-xs text-[#64748B]">{ticket.category}</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
            <span>
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} tickets)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
