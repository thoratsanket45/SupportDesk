import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Lock, RotateCcw, Send, Star } from 'lucide-react';
import { toast } from 'sonner';
import { ticketService } from '../../services/ticketService';
import { activityService, commentService } from '../../services/communicationService';
import { userService } from '../../services/adminService';
import { commentSchema } from '../../schemas/ticketSchemas';
import { TICKET_PRIORITIES, TICKET_STATUSES } from '../../constants/ticketConstants';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/ui/Badges';
import { ErrorState, PageLoader } from '../../components/ui/StateViews';
import { formatDateTime, formatRelativeTime } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';

const VALID_STAFF_TRANSITIONS = {
  Open: ['In Progress', 'Waiting for Customer', 'Resolved'],
  'In Progress': ['Waiting for Customer', 'Resolved'],
  'Waiting for Customer': ['In Progress', 'Resolved'],
  Resolved: ['Closed', 'Reopened'],
  Reopened: ['In Progress', 'Waiting for Customer', 'Resolved'],
  Closed: [],
};

export function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isStaff = user?.role === 'agent' || user?.role === 'admin';

  const [resolutionText, setResolutionText] = useState('');
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingFeedback, setRatingFeedback] = useState('');

  const {
    data: ticket,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => ticketService.getById(id),
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['ticket-comments', id],
    queryFn: () => commentService.listByTicket(id),
    enabled: Boolean(ticket),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['ticket-activity', id],
    queryFn: () => activityService.listByTicket(id),
    enabled: Boolean(ticket),
  });

  const { data: agents = [] } = useQuery({
    queryKey: ['agents', 'assign'],
    queryFn: () => userService.listAgents(),
    enabled: user?.role === 'admin',
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(commentSchema),
    defaultValues: { body: '', isInternal: false },
  });

  const isInternalSelected = watch('isInternal');

  const invalidateTicket = () => {
    queryClient.invalidateQueries({ queryKey: ['ticket', id] });
    queryClient.invalidateQueries({ queryKey: ['ticket-comments', id] });
    queryClient.invalidateQueries({ queryKey: ['ticket-activity', id] });
    queryClient.invalidateQueries({ queryKey: ['tickets'] });
  };

  const commentMutation = useMutation({
    mutationFn: (payload) => commentService.create(id, payload),
    onSuccess: () => {
      reset({ body: '', isInternal: false });
      toast.success(isInternalSelected ? 'Internal note added' : 'Reply posted');
      invalidateTicket();
    },
    onError: (err) => toast.error(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: (payload) => ticketService.updateStatus(id, payload),
    onSuccess: () => {
      setResolutionText('');
      toast.success('Ticket status updated');
      invalidateTicket();
    },
    onError: (err) => toast.error(err.message),
  });

  const priorityMutation = useMutation({
    mutationFn: (priority) => ticketService.updatePriority(id, priority),
    onSuccess: () => {
      toast.success('Priority updated and SLA recalculated');
      invalidateTicket();
    },
    onError: (err) => toast.error(err.message),
  });

  const assignMutation = useMutation({
    mutationFn: (agentId) => ticketService.assignAgent(id, agentId || null),
    onSuccess: () => {
      toast.success('Ticket assignment updated');
      invalidateTicket();
    },
    onError: (err) => toast.error(err.message),
  });

  const ratingMutation = useMutation({
    mutationFn: (payload) => ticketService.submitRating(id, payload),
    onSuccess: () => {
      toast.success('Thank you for your feedback');
      invalidateTicket();
    },
    onError: (err) => toast.error(err.message),
  });

  const backPath =
    user?.role === 'admin'
      ? '/admin/tickets'
      : user?.role === 'agent'
        ? '/agent/tickets'
        : '/customer/tickets';

  if (isLoading) return <PageLoader label="Loading ticket details..." />;
  if (isError) return <ErrorState message={error?.message} onRetry={refetch} />;

  const canCustomerRate =
    user?.role === 'customer' &&
    ['Resolved', 'Closed'].includes(ticket.status) &&
    !ticket.satisfactionRating;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backPath}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to tickets
        </Link>
        <div className="flex items-center gap-2">
          <PriorityBadge priority={ticket.priority} />
          <StatusBadge status={ticket.status} />
          <SlaBadge ticket={ticket} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-5 lg:col-span-2">
          <div className="card-surface p-6">
            <span className="font-mono text-xs font-semibold text-[#4F46E5]">
              {ticket.ticketNumber}
            </span>
            <h1 className="mt-1 text-xl font-semibold text-[#0F172A] dark:text-white">
              {ticket.subject}
            </h1>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#334155] dark:text-slate-300">
              {ticket.description}
            </p>

            {ticket.resolutionSummary && (
              <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#16A34A]">
                  Resolution Summary
                </p>
                <p className="mt-1 text-sm text-emerald-950 dark:text-emerald-200">
                  {ticket.resolutionSummary}
                </p>
              </div>
            )}

            {/* Customer Close / Reopen Actions */}
            {user?.role === 'customer' && ticket.status === 'Resolved' && (
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate({ status: 'Closed' })}
                  className="btn-primary"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm &amp; Close Ticket
                </button>
                <button
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate({ status: 'Reopened' })}
                  className="btn-secondary"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reopen Ticket
                </button>
              </div>
            )}
          </div>

          {/* Customer Satisfaction Rating */}
          {canCustomerRate && (
            <div className="card-surface p-6">
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                Rate Your Support Experience
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Let us know how well this issue was resolved.
              </p>
              <div className="mt-3 flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingScore(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1"
                  >
                    <Star
                      className={cn(
                        'h-6 w-6',
                        star <= ratingScore
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 dark:text-slate-700'
                      )}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={ratingFeedback}
                onChange={(e) => setRatingFeedback(e.target.value)}
                placeholder="Optional feedback..."
                className="input-field mt-3"
              />
              <button
                type="button"
                disabled={ratingMutation.isPending}
                onClick={() =>
                  ratingMutation.mutate({ score: ratingScore, feedback: ratingFeedback })
                }
                className="btn-primary mt-3"
              >
                Submit Rating
              </button>
            </div>
          )}

          {ticket.satisfactionRating && (
            <div className="card-surface p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Customer Satisfaction Rating
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  {ticket.satisfactionRating.score} / 5
                </span>
                {ticket.satisfactionRating.feedback && (
                  <span className="text-sm text-[#64748B] dark:text-slate-400">
                    — {ticket.satisfactionRating.feedback}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Conversation Thread */}
          <div className="card-surface p-6">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Conversation ({comments.length})
            </h2>

            <div className="mt-4 space-y-4">
              {comments.length === 0 ? (
                <p className="text-sm text-[#64748B]">No messages yet. Start the conversation below.</p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment._id}
                    className={cn(
                      'rounded-lg border p-4 text-sm',
                      comment.isInternal
                        ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-950/60'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#0F172A] dark:text-white">
                          {comment.author?.name || 'User'}
                        </span>
                        <span className="text-xs capitalize text-[#64748B]">
                          {comment.author?.role}
                        </span>
                        {comment.isInternal && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                            <Lock className="h-3 w-3" />
                            Internal Note
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[#64748B]">
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-[#334155] dark:text-slate-300">
                      {comment.body}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Reply Form */}
            <form
              onSubmit={handleSubmit((values) => commentMutation.mutate(values))}
              className="mt-6 border-t border-[#E2E8F0] pt-5 dark:border-slate-800"
            >
              <textarea
                rows={3}
                placeholder={
                  isInternalSelected
                    ? 'Write a private internal note (hidden from customer)...'
                    : 'Write a reply...'
                }
                className="input-field"
                {...register('body')}
              />
              {errors.body && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.body.message}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                {isStaff ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-300">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
                      {...register('isInternal')}
                    />
                    Internal staff note (never visible to customer)
                  </label>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={commentMutation.isPending}
                  className="btn-primary"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isInternalSelected ? 'Add Internal Note' : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-5">
          <div className="card-surface space-y-4 p-5 text-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Ticket Properties
            </h2>

            {isStaff && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#64748B]">Status</label>
                  <select
                    value={ticket.status}
                    onChange={(e) => {
                      const next = e.target.value;
                      if (next === 'Resolved' && !resolutionText.trim()) {
                        toast.error('Enter a resolution summary below before resolving.');
                        return;
                      }
                      statusMutation.mutate({
                        status: next,
                        resolutionSummary: resolutionText.trim() || undefined,
                      });
                    }}
                    className="input-field mt-1"
                  >
                    {TICKET_STATUSES.map((s) => {
                      const allowedNext = VALID_STAFF_TRANSITIONS[ticket.status] || [];
                      const isDisabled = s !== ticket.status && !allowedNext.includes(s);
                      return (
                        <option key={s} value={s} disabled={isDisabled}>
                          {s}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#64748B]">
                    Resolution Summary (required when resolving)
                  </label>
                  <textarea
                    rows={2}
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                    placeholder="Summarize how the issue was resolved..."
                    className="input-field mt-1 text-xs"
                  />
                  <button
                    type="button"
                    disabled={
                      !resolutionText.trim() ||
                      statusMutation.isPending ||
                      ['Resolved', 'Closed'].includes(ticket.status)
                    }
                    onClick={() =>
                      statusMutation.mutate({
                        status: 'Resolved',
                        resolutionSummary: resolutionText.trim(),
                      })
                    }
                    className="btn-secondary mt-2 w-full text-xs"
                  >
                    Mark as Resolved
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#64748B]">Priority</label>
                  <select
                    value={ticket.priority}
                    onChange={(e) => priorityMutation.mutate(e.target.value)}
                    className="input-field mt-1"
                  >
                    {TICKET_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {user?.role === 'admin' && (
              <div>
                <label className="block text-xs font-medium text-[#64748B]">Assigned Agent</label>
                <select
                  value={ticket.assignedAgent?._id || ''}
                  onChange={(e) => assignMutation.mutate(e.target.value)}
                  className="input-field mt-1"
                >
                  <option value="">Unassigned</option>
                  {agents.map((agent) => (
                    <option key={agent._id} value={agent._id}>
                      {agent.name} ({agent.activeTicketCount ?? 0} active)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <dl className="space-y-2.5 border-t border-[#E2E8F0] pt-4 text-xs dark:border-slate-800">
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Category</dt>
                <dd className="font-medium text-[#0F172A] dark:text-white">{ticket.category}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Customer</dt>
                <dd className="font-medium text-[#0F172A] dark:text-white">
                  {ticket.customer?.name || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Assigned Agent</dt>
                <dd className="font-medium text-[#0F172A] dark:text-white">
                  {ticket.assignedAgent?.name || 'Unassigned'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">SLA Deadline</dt>
                <dd className="font-medium text-[#0F172A] dark:text-white">
                  {formatDateTime(ticket.slaDeadline)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Created</dt>
                <dd className="text-[#0F172A] dark:text-slate-300">
                  {formatDateTime(ticket.createdAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B]">Updated</dt>
                <dd className="text-[#0F172A] dark:text-slate-300">
                  {formatDateTime(ticket.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Activity History */}
          <div className="card-surface p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Activity History
            </h2>
            <ol className="mt-4 space-y-3 border-l border-[#E2E8F0] pl-4 dark:border-slate-800">
              {activities.length === 0 ? (
                <li className="text-xs text-[#64748B]">No activity recorded yet.</li>
              ) : (
                activities.map((item) => (
                  <li key={item._id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-[#4F46E5]" />
                    <p className="font-medium text-[#0F172A] dark:text-slate-200">
                      {item.description}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {item.actor?.name || 'System'} · {formatRelativeTime(item.createdAt)}
                    </p>
                  </li>
                ))
              )}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
