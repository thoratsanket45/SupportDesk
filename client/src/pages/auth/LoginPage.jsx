import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { loginSchema } from '../../schemas/authSchemas';
import { useAuth, getHomePathForRole } from '../../context/AuthContext';
import { BrandLogo } from '../../components/common/BrandLogo';
import { IS_DEMO_MODE } from '../../config/env';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name}`);
      const destination = location.state?.from?.pathname || getHomePathForRole(user.role);
      navigate(destination, { replace: true });
    } catch (error) {
      toast.error(error.message || 'Unable to sign in');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12 dark:bg-slate-950">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link to="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="card-surface p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-[#0F172A] dark:text-white">
            Sign in to SupportDesk
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Enter your work or customer email to access your workspace.
          </p>

          {IS_DEMO_MODE && (
            <div className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200">
              <p className="font-medium">Demo Preview Accounts:</p>
              <p className="mt-1">Admin: admin@supportdesk.demo</p>
              <p>Agent: priya@supportdesk.demo</p>
              <p>Customer: ananya@acme.demo</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                className="input-field mt-1.5"
                {...register('email')}
              />
              {errors.email && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                className="input-field mt-1.5"
                {...register('password')}
              />
              {errors.password && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5">
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#64748B] dark:text-slate-400">
            New customer?{' '}
            <Link to="/register" className="font-medium text-[#4F46E5] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
