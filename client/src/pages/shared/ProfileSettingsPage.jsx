import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { profileSchema } from '../../schemas/authSchemas';
import { userService } from '../../services/adminService';
import { RoleBadge } from '../../components/ui/Badges';
import { SLA_HOURS_BY_PRIORITY } from '../../constants/ticketConstants';

export function ProfileSettingsPage() {
  const { user, setUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      department: user?.department || '',
      phone: user?.phone || '',
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload) => userService.updateProfile(payload),
    onSuccess: (updated) => {
      setUser(updated);
      toast.success('Profile updated');
    },
    onError: (err) => toast.error(err.message || 'Could not update profile'),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">
          {user?.role === 'admin' ? 'Admin Settings & Profile' : 'Profile Settings'}
        </h1>
        <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
          Manage your personal account details and display preferences.
        </p>
      </div>

      <form
        onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
        className="card-surface space-y-4 p-6"
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4 dark:border-slate-800">
          <div>
            <p className="text-sm font-semibold text-[#0F172A] dark:text-white">{user?.email}</p>
            <p className="text-xs text-[#64748B]">Account email is managed by system authentication.</p>
          </div>
          <RoleBadge role={user?.role} />
        </div>

        <div>
          <label htmlFor="profile-name" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
            Full Name
          </label>
          <input id="profile-name" className="input-field mt-1.5" {...register('name')} />
          {errors.name && <p className="mt-1 text-xs text-[#DC2626]">{errors.name.message}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-dept" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
              Department
            </label>
            <input id="profile-dept" className="input-field mt-1.5" {...register('department')} />
          </div>
          <div>
            <label htmlFor="profile-phone" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
              Phone
            </label>
            <input id="profile-phone" className="input-field mt-1.5" {...register('phone')} />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={updateMutation.isPending} className="btn-primary">
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      <div className="card-surface p-6">
        <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">Appearance</h2>
        <div className="mt-3 flex gap-3">
          {['light', 'dark'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              className={
                theme === mode
                  ? 'btn-primary capitalize'
                  : 'btn-secondary capitalize'
              }
            >
              {mode} mode
            </button>
          ))}
        </div>
      </div>

      {user?.role === 'admin' && (
        <div className="card-surface p-6">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Active SLA Policy (Server-Enforced)
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            SLA targets are evaluated in elapsed UTC clock hours by the backend SLA service.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(SLA_HOURS_BY_PRIORITY).map(([priority, hours]) => (
              <div
                key={priority}
                className="rounded-lg border border-[#E2E8F0] p-3 dark:border-slate-800"
              >
                <p className="text-xs text-[#64748B]">{priority}</p>
                <p className="mt-1 text-base font-semibold text-[#0F172A] dark:text-white">
                  {hours}h
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
