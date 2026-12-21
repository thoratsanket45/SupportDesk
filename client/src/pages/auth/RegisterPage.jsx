import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { registerSchema } from '../../schemas/authSchemas';
import { useAuth, getHomePathForRole } from '../../context/AuthContext';
import { BrandLogo } from '../../components/common/BrandLogo';

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    try {
      const user = await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      toast.success('Account created successfully');
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (error) {
      toast.error(error.message || 'Registration failed');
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
            Create your customer account
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Submit support tickets and track resolution updates in one place.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="name" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
                Full name
              </label>
              <input
                id="name"
                type="text"
                placeholder="Ananya Sharma"
                className="input-field mt-1.5"
                {...register('name')}
              />
              {errors.name && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200">
                Email address
              </label>
              <input
                id="email"
                type="email"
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
                placeholder="At least 8 chars, 1 uppercase, 1 number"
                className="input-field mt-1.5"
                {...register('password')}
              />
              {errors.password && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-medium text-[#0F172A] dark:text-slate-200"
              >
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                className="input-field mt-1.5"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p role="alert" className="mt-1 text-xs text-[#DC2626]">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5">
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#64748B] dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#4F46E5] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
