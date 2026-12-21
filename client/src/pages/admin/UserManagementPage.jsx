import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { userService } from '../../services/adminService';
import { RoleBadge } from '../../components/ui/Badges';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/StateViews';
import { formatShortDate } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['users', { search, role }],
    queryFn: () => userService.list({ search, role }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => userService.updateStatus(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User status updated');
    },
    onError: (err) => toast.error(err.message),
  });

  const users = data?.items || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">User Management</h1>
        <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
          View customer, agent, and administrator accounts and manage account access.
        </p>
      </div>

      <div className="card-surface flex flex-wrap items-center gap-3 p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="input-field pl-9"
          />
        </div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="input-field w-44"
        >
          <option value="">All Roles</option>
          <option value="customer">Customer</option>
          <option value="agent">Support Agent</option>
          <option value="admin">Administrator</option>
        </select>
      </div>

      {isLoading ? (
        <PageLoader label="Loading users..." />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try adjusting your search or role filter." />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-slate-50 text-xs uppercase text-[#64748B] dark:border-slate-800 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3 font-medium text-[#0F172A] dark:text-white">{u.name}</td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">{u.email}</td>
                    <td className="px-4 py-3">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          u.isActive ? 'font-medium text-[#16A34A]' : 'font-medium text-[#DC2626]'
                        }
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">
                      {formatShortDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u._id !== currentUser?._id && (
                        <button
                          type="button"
                          onClick={() =>
                            toggleMutation.mutate({ id: u._id, isActive: !u.isActive })
                          }
                          className="btn-secondary px-3 py-1 text-xs"
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
