import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { userService } from '../../services/adminService';
import { createAgentSchema } from '../../schemas/authSchemas';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/StateViews';

export function AgentManagementPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);

  const { data: agents = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['agents', 'management'],
    queryFn: () => userService.listAgents({ includeInactive: true }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createAgentSchema),
    defaultValues: { name: '', email: '', password: '', department: '', phone: '' },
  });

  const createMutation = useMutation({
    mutationFn: (payload) => userService.createAgent(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      reset();
      setShowForm(false);
      toast.success('Support agent account created');
    },
    onError: (err) => toast.error(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => userService.updateStatus(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      toast.success('Agent availability updated');
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">Agent Management</h1>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            Provision new support agents and monitor active ticket workload per agent.
          </p>
        </div>
        <button type="button" onClick={() => setShowForm((s) => !s)} className="btn-primary">
          <UserPlus className="h-4 w-4" />
          {showForm ? 'Close Form' : 'Add Support Agent'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
          className="card-surface space-y-4 p-6"
        >
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Create Support Agent Account
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Full Name</label>
              <input className="input-field mt-1" {...register('name')} />
              {errors.name && <p className="mt-1 text-xs text-[#DC2626]">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium">Work Email</label>
              <input type="email" className="input-field mt-1" {...register('email')} />
              {errors.email && <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium">Temporary Password</label>
              <input type="password" className="input-field mt-1" {...register('password')} />
              {errors.password && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium">Department</label>
              <input className="input-field mt-1" placeholder="e.g. Cloud Infrastructure" {...register('department')} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary">
              {createMutation.isPending ? 'Creating...' : 'Create Agent'}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <PageLoader label="Loading support agents..." />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : agents.length === 0 ? (
        <EmptyState
          title="No support agents yet"
          description="Add your first support agent to enable automatic ticket assignment."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <div key={agent._id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {agent.name}
                    </h3>
                    <p className="text-xs text-[#64748B]">{agent.email}</p>
                  </div>
                  <span
                    className={
                      agent.isActive
                        ? 'rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }
                  >
                    {agent.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-3 text-xs text-[#64748B]">
                  Department: <span className="font-medium text-[#0F172A] dark:text-slate-200">{agent.department || 'General'}</span>
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Active Workload:{' '}
                  <span className="font-semibold text-[#4F46E5]">
                    {agent.activeTicketCount ?? 0} open tickets
                  </span>
                </p>
              </div>
              <div className="mt-4 border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => toggleMutation.mutate({ id: agent._id, isActive: !agent.isActive })}
                  className="btn-secondary w-full text-xs"
                >
                  {agent.isActive ? 'Deactivate Agent' : 'Activate Agent'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
