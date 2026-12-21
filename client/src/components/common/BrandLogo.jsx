import { cn } from '../../utils/cn';

export function BrandLogo({ compact = false, className }) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-sm">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 12a8 8 0 0 1 16 0v4a2 2 0 0 1-2 2h-1.5a1.5 1.5 0 0 1-1.5-1.5v-3A1.5 1.5 0 0 1 16.5 12H18a6 6 0 0 0-12 0h1.5A1.5 1.5 0 0 1 9 13.5v3A1.5 1.5 0 0 1 7.5 18H6a2 2 0 0 1-2-2v-4Z"
            fill="currentColor"
          />
          <path
            d="M15 20.25c-1.05.5-2.15.75-3.25.75H10"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <span className="text-[15px] font-semibold tracking-tight text-[#0F172A] dark:text-white">
          SupportDesk
        </span>
      )}
    </div>
  );
}
