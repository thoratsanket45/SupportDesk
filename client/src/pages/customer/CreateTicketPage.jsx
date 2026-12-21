import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { createTicketSchema } from '../../schemas/ticketSchemas';
import {
  SLA_HOURS_BY_PRIORITY,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from '../../constants/ticketConstants';
import { ticketService } from '../../services/ticketService';

export function CreateTicketPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      subject: '',
      description: '',
      category: 'Technical Issue',
      priority: 'Medium',
    },
  });

  const selectedPriority = watch('priority');

  const createMutation = useMutation({
    mutationFn: (payload) => ticketService.create(payload),
    onSuccess: (ticket) => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success(`Ticket ${ticket.ticketNumber} created`);
      navigate(`/customer/tickets/${ticket._id}`);
    },
    onError: (err) => toast.error(err.message || 'Could not create ticket'),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">
          Create Support Ticket
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Describe your issue clearly so our support team can route and resolve it quickly.
        </p>
      </div>

      <form
        onSubmit={handleSubmit((values) => createMutation.mutate(values))}
        className="card-surface space-y-5 p-6"
        noValidate
      >
        <div>
          <label htmlFor="subject" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
            Subject
          </label>
          <input
            id="subject"
            type="text"
            placeholder="Brief summary of the issue"
            className="input-field mt-1.5"
            {...register('subject')}
          />
          {errors.subject && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.subject.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
              Category
            </label>
            <select id="category" className="input-field mt-1.5" {...register('category')}>
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category && (
              <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                {errors.category.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="priority" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
              Priority
            </label>
            <select id="priority" className="input-field mt-1.5" {...register('priority')}>
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p} ({SLA_HOURS_BY_PRIORITY[p]}h SLA)
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#64748B]">
              Target SLA resolution window: {SLA_HOURS_BY_PRIORITY[selectedPriority]} hours.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="description" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
            Detailed Description
          </label>
          <textarea
            id="description"
            rows={6}
            placeholder="Include steps to reproduce, affected account or URL, and any error messages..."
            className="input-field mt-1.5"
            {...register('description')}
          />
          {errors.description && (
            <p role="alert" className="mt-1 text-xs text-[#DC2626]">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={createMutation.isPending} className="btn-primary">
            {createMutation.isPending ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </div>
      </form>
    </div>
  );
}
