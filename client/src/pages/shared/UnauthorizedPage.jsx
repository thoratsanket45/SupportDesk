import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth, getHomePathForRole } from '../../context/AuthContext';

export function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 dark:bg-slate-950">
      <div className="card-surface max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] dark:bg-red-950/60 dark:text-red-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-[#0F172A] dark:text-white">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
          Your current role does not have permission to view this page.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={user ? getHomePathForRole(user.role) : '/login'} className="btn-primary">
            Return to Workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
