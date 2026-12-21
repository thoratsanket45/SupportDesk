import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Search,
  Settings,
  Sun,
  Ticket,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { BrandLogo } from '../components/common/BrandLogo';
import { RoleBadge } from '../components/ui/Badges';
import { notificationService } from '../services/communicationService';
import { IS_DEMO_MODE } from '../config/env';
import { formatRelativeTime } from '../utils/dateUtils';
import { cn } from '../utils/cn';

const NAV_BY_ROLE = {
  customer: [
    { label: 'Dashboard', to: '/customer/dashboard', icon: LayoutDashboard },
    { label: 'Create Ticket', to: '/customer/tickets/new', icon: PlusCircle },
    { label: 'My Tickets', to: '/customer/tickets', icon: Ticket },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Profile Settings', to: '/profile', icon: Settings },
  ],
  agent: [
    { label: 'Dashboard', to: '/agent/dashboard', icon: LayoutDashboard },
    { label: 'Assigned Tickets', to: '/agent/tickets', icon: Ticket },
    { label: 'SLA Monitoring', to: '/agent/sla', icon: Clock },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Agent Profile', to: '/profile', icon: Settings },
  ],
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'All Tickets', to: '/admin/tickets', icon: Ticket },
    { label: 'User Management', to: '/admin/users', icon: Users },
    { label: 'Agent Management', to: '/admin/agents', icon: UserCheck },
    { label: 'Analytics & Reports', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Activity Logs', to: '/admin/activity', icon: Activity },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Admin Settings', to: '/admin/settings', icon: Settings },
  ],
};

function buildBreadcrumbs(pathname) {
  const segments = pathname.split('/').filter(Boolean);
  return segments.map((seg, idx) => {
    const isObjectId = /^[a-f0-9]{24}$/i.test(seg);
    const label = isObjectId
      ? 'Details'
      : seg.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      label,
      path: `/${segments.slice(0, idx + 1).join('/')}`,
    };
  });
}

export function DashboardLayout() {
  const { user, logout, switchDemoRole } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const navItems = useMemo(() => NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.customer, [user?.role]);
  const breadcrumbs = useMemo(() => buildBreadcrumbs(location.pathname), [location.pathname]);

  const { data: notifData } = useQuery({
    queryKey: ['notifications', 'header'],
    queryFn: () => notificationService.list({ limit: 6 }),
    refetchInterval: 30000,
    enabled: Boolean(user),
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const unreadCount = notifData?.unreadCount || 0;
  const recentNotifications = notifData?.items || [];

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const target =
      user?.role === 'admin'
        ? '/admin/tickets'
        : user?.role === 'agent'
          ? '/agent/tickets'
          : '/customer/tickets';
    navigate(`${target}?search=${encodeURIComponent(globalSearch.trim())}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleDemoRoleSwitch = (role) => {
    switchDemoRole(role);
    navigate(getHomePathForRole(role));
  };

  const renderSidebarLinks = (onNavigate) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to.endsWith('/tickets') || item.to.endsWith('/dashboard')}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] dark:bg-slate-950">
      {IS_DEMO_MODE && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 bg-indigo-50 px-4 py-2 text-xs text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/80 dark:text-indigo-200">
          <div className="flex items-center gap-2">
            <Headphones className="h-3.5 w-3.5" />
            <span>
              <strong>Development Preview Mode:</strong> Using isolated fixtures while Code0 backend
              activities are pending.
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-indigo-700 dark:text-indigo-300">Switch persona:</span>
            {['customer', 'agent', 'admin'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleDemoRoleSwitch(r)}
                className={cn(
                  'rounded px-2 py-0.5 font-medium capitalize transition-colors',
                  user?.role === r
                    ? 'bg-[#4F46E5] text-white'
                    : 'bg-white text-indigo-700 hover:bg-indigo-100 dark:bg-slate-900 dark:text-indigo-300'
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            'hidden shrink-0 flex-col border-r border-[#E2E8F0] bg-white transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 lg:flex',
            collapsed ? 'w-[72px]' : 'w-64'
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4 dark:border-slate-800">
            <Link to={getHomePathForRole(user?.role)}>
              <BrandLogo compact={collapsed} />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>
          {renderSidebarLinks()}
          <div className="border-t border-[#E2E8F0] p-3 dark:border-slate-800">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[#64748B] transition-colors hover:bg-red-50 hover:text-[#DC2626] dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Sign out</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-64 flex-col bg-white dark:bg-slate-900">
              <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4 dark:border-slate-800">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderSidebarLinks(() => setMobileOpen(false))}
            </aside>
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg p-2 text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 truncate text-xs text-[#64748B] sm:flex">
                {breadcrumbs.map((crumb, idx) => (
                  <span key={crumb.path} className="flex items-center gap-1.5">
                    {idx > 0 && <span>/</span>}
                    <span
                      className={cn(
                        idx === breadcrumbs.length - 1
                          ? 'font-medium text-[#0F172A] dark:text-white'
                          : 'text-[#64748B] dark:text-slate-400'
                      )}
                    >
                      {crumb.label}
                    </span>
                  </span>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search ticket ID or subject..."
                  className="input-field w-64 pl-9 py-1.5 text-xs"
                />
              </form>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="rounded-lg p-2 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Notification Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative rounded-lg p-2 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[10px] font-semibold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-dropdown dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] px-2.5 py-2 dark:border-slate-800">
                      <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => markAllMutation.mutate()}
                          className="text-xs font-medium text-[#4F46E5] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {recentNotifications.length === 0 ? (
                        <p className="px-3 py-6 text-center text-xs text-[#64748B]">
                          You are all caught up.
                        </p>
                      ) : (
                        recentNotifications.map((item) => (
                          <div
                            key={item._id}
                            className={cn(
                              'px-2.5 py-2.5 text-xs',
                              !item.isRead && 'bg-indigo-50/50 dark:bg-indigo-950/30'
                            )}
                          >
                            <p className="font-medium text-[#0F172A] dark:text-white">{item.title}</p>
                            <p className="mt-0.5 text-[#64748B] dark:text-slate-400">{item.message}</p>
                            <p className="mt-1 text-[11px] text-[#94A3B8]">
                              {formatRelativeTime(item.createdAt)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="border-t border-[#E2E8F0] pt-1.5 dark:border-slate-800">
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-lg py-1.5 text-center text-xs font-medium text-[#4F46E5] hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        View all notifications
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-left transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-semibold text-[#4F46E5] dark:bg-indigo-950 dark:text-indigo-300">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="hidden text-xs sm:block">
                    <p className="font-medium text-[#0F172A] dark:text-white">{user?.name}</p>
                    <p className="text-[11px] text-[#64748B] capitalize">{user?.role}</p>
                  </div>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-dropdown dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-[#E2E8F0] px-2.5 py-2 dark:border-slate-800">
                      <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
                        {user?.name}
                      </p>
                      <p className="truncate text-[11px] text-[#64748B]">{user?.email}</p>
                      <div className="mt-1.5">
                        <RoleBadge role={user?.role} />
                      </div>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to={user?.role === 'admin' ? '/admin/settings' : '/profile'}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Profile Settings
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
