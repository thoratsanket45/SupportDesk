import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 dark:bg-slate-950">
      <div className="card-surface max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
          <FileQuestion className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-[#0F172A] dark:text-white">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to="/" className="btn-primary">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
