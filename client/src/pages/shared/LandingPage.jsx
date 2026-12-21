import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { useAuth, getHomePathForRole } from '../../context/AuthContext';

const FEATURES = [
  {
    icon: Ticket,
    title: 'Centralized Ticket Management',
    description:
      'Capture, categorize, prioritize, and resolve customer issues from a single searchable queue.',
  },
  {
    icon: Users,
    title: 'Balanced Agent Assignment',
    description:
      'Automatically route incoming tickets to active agents with the lowest workload while allowing admin overrides.',
  },
  {
    icon: Clock,
    title: 'SLA Deadline Tracking',
    description:
      'Enforce priority-based response targets with live countdowns, overdue flags, and compliance metrics.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    description:
      'Dedicated workspaces for customers, support agents, and administrators with private staff notes.',
  },
  {
    icon: Layers,
    title: 'Complete Resolution History',
    description:
      'Track every assignment, status transition, reply, and resolution note in an auditable timeline.',
  },
  {
    icon: BarChart3,
    title: 'Actionable Support Analytics',
    description:
      'Monitor resolution trends, agent workloads, customer satisfaction ratings, and export filtered CSV reports.',
  },
];

const LIFECYCLE_STEPS = [
  { step: '01', title: 'Submit', desc: 'Customer opens a categorized ticket with priority.' },
  { step: '02', title: 'Assign', desc: 'System assigns the least-loaded active support agent.' },
  { step: '03', title: 'Collaborate', desc: 'Agent replies publicly and logs private staff notes.' },
  { step: '04', title: 'Resolve & Rate', desc: 'Agent resolves the issue; customer closes or reopens.' },
];

const PREVIEW_ROWS = [
  { id: 'TKT-000104', subject: 'Webhook retry delays on production cluster', priority: 'Critical', status: 'In Progress' },
  { id: 'TKT-000105', subject: 'Invoice copy needed for Q4 billing cycle', priority: 'High', status: 'Open' },
  { id: 'TKT-000106', subject: 'SSO role mapping documentation request', priority: 'Medium', status: 'Resolved' },
];

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-slate-950 dark:text-slate-100">
      {/* Navigation */}
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to={getHomePathForRole(user.role)} className="btn-primary">
                Open Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 lg:pt-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-[#4F46E5] dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
            Centralized Customer Support Workspace
          </span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-5xl dark:text-white">
            Customer support, organized.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#64748B] dark:text-slate-400">
            Manage support requests, collaborate with agents and resolve customer issues from one
            centralized workspace.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to={user ? getHomePathForRole(user.role) : '/register'} className="btn-primary px-5 py-2.5">
              {user ? 'Go to Dashboard' : 'Get Started'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="btn-secondary px-5 py-2.5">
              Sign in to Account
            </Link>
          </div>
        </div>

        {/* Live UI Dashboard Preview */}
        <div className="card-surface mx-auto mt-12 max-w-4xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              <span className="ml-2">SupportDesk — Live Queue Preview</span>
            </div>
            <span className="text-xs text-[#64748B]">SLA Monitoring Enabled</span>
          </div>
          <div className="grid grid-cols-3 gap-3 border-b border-[#E2E8F0] p-4 dark:border-slate-800">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-[11px] font-medium uppercase text-[#64748B]">Active Queue</p>
              <p className="mt-1 text-lg font-semibold">Balanced by Load</p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-[11px] font-medium uppercase text-[#64748B]">SLA Targets</p>
              <p className="mt-1 text-lg font-semibold">2h / 8h / 24h / 48h</p>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-950">
              <p className="text-[11px] font-medium uppercase text-[#64748B]">Role Isolation</p>
              <p className="mt-1 text-lg font-semibold">Customer · Agent · Admin</p>
            </div>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {PREVIEW_ROWS.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-medium text-[#4F46E5]">{row.id}</span>
                  <span className="font-medium text-[#0F172A] dark:text-slate-100">{row.subject}</span>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={row.priority} />
                  <StatusBadge status={row.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="border-t border-[#E2E8F0] bg-white py-16 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <h2 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
              Built for accountable support teams
            </h2>
            <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
              Every workflow is designed around clear ticket ownership, transparent communication,
              and measurable SLA performance.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card-surface p-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[#0F172A] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ticket Lifecycle */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
          Simple, auditable ticket lifecycle
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LIFECYCLE_STEPS.map((item) => (
            <div key={item.step} className="card-surface p-5">
              <span className="font-mono text-xs font-semibold text-[#4F46E5]">{item.step}</span>
              <h3 className="mt-2 text-sm font-semibold text-[#0F172A] dark:text-white">
                {item.title}
              </h3>
              <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-[#E2E8F0] bg-white py-14 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white">
              Ready to streamline your support workflow?
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#64748B] dark:text-slate-400">
              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
              Create a customer account or sign in with your team credentials.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/register" className="btn-primary">
              Create Account
            </Link>
            <Link to="/login" className="btn-secondary">
              Log in
            </Link>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E2E8F0] py-6 text-center text-xs text-[#64748B] dark:border-slate-800 dark:text-slate-500">
        SupportDesk — Customer Support &amp; Ticket Management System
      </footer>
    </div>
  );
}
