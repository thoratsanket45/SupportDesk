import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TicketListSection } from '../components/tickets/TicketListSection';
import { NotificationsPage } from '../pages/shared/NotificationsPage';
import { CustomerDashboardPage } from '../pages/customer/CustomerDashboardPage';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ThemeProvider } from '../context/ThemeContext';

const mockUseAuth = vi.fn();
const mockTicketList = vi.fn();
const mockNotificationsList = vi.fn();
const mockAnalyticsDashboard = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
  getHomePathForRole: (role) => `/${role}/dashboard`,
}));

vi.mock('../services/ticketService', () => ({
  ticketService: {
    list: (...args) => mockTicketList(...args),
  },
}));

vi.mock('../services/communicationService', () => ({
  notificationService: {
    list: (...args) => mockNotificationsList(...args),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  },
}));

vi.mock('../services/adminService', () => ({
  userService: { listAgents: vi.fn().mockResolvedValue([]) },
  analyticsService: { getDashboard: (...args) => mockAnalyticsDashboard(...args) },
  reportService: { exportTicketsCsv: vi.fn() },
}));

function renderWithQuery(ui, initialEntries = ['/']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Ticket List, Notifications, Role Navigation, and Dashboard States', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { _id: 'c1', name: 'Ananya Sharma', email: 'ananya@acme.demo', role: 'customer' },
      logout: vi.fn(),
      switchDemoRole: vi.fn(),
    });
    mockNotificationsList.mockResolvedValue({ items: [], unreadCount: 0, pagination: { total: 0 } });
  });

  it('renders tickets and triggers search & filter queries', async () => {
    const user = userEvent.setup();
    mockTicketList.mockResolvedValue({
      items: [
        {
          _id: 't1',
          ticketNumber: 'TKT-000001',
          subject: 'Login timeout issue',
          category: 'Account Access',
          priority: 'High',
          status: 'Open',
          slaDeadline: new Date(Date.now() + 3600000).toISOString(),
          createdAt: new Date().toISOString(),
        },
      ],
      pagination: { page: 1, totalPages: 1, total: 1 },
    });

    renderWithQuery(<TicketListSection title="My Tickets" />);

    expect(await screen.findAllByText('TKT-000001')).not.toHaveLength(0);
    expect(screen.getAllByText('Login timeout issue').length).toBeGreaterThan(0);

    await user.type(screen.getByLabelText(/search tickets/i), 'timeout');
    await user.selectOptions(screen.getByLabelText(/filter by status/i), 'Open');

    expect(mockTicketList).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'timeout', status: 'Open' })
    );
  });

  it('renders error state when ticket fetch fails', async () => {
    mockTicketList.mockRejectedValue(new Error('Service unavailable'));

    renderWithQuery(<TicketListSection title="My Tickets" />);

    expect(await screen.findByText(/unable to load data/i)).toBeInTheDocument();
    expect(screen.getByText(/service unavailable/i)).toBeInTheDocument();
  });

  it('displays notifications and unread count', async () => {
    mockNotificationsList.mockResolvedValue({
      items: [
        {
          _id: 'n1',
          title: 'New reply on TKT-000001',
          message: 'Priya responded to your ticket.',
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      ],
      unreadCount: 1,
      pagination: { page: 1, totalPages: 1, total: 1 },
    });

    renderWithQuery(<NotificationsPage />);

    expect(await screen.findByText('New reply on TKT-000001')).toBeInTheDocument();
    expect(screen.getByText(/1 unread notification/i)).toBeInTheDocument();
  });

  it('renders empty dashboard state when customer has zero tickets', async () => {
    mockAnalyticsDashboard.mockResolvedValue({
      totalTickets: 0,
      openTickets: 0,
      waitingTickets: 0,
      resolvedTickets: 0,
    });
    mockTicketList.mockResolvedValue({ items: [], pagination: { page: 1, totalPages: 1, total: 0 } });

    renderWithQuery(<CustomerDashboardPage />);

    expect(await screen.findByText(/no support tickets yet/i)).toBeInTheDocument();
  });

  it('renders admin-specific navigation links for admin role', async () => {
    mockUseAuth.mockReturnValue({
      user: { _id: 'a1', name: 'Aarav', email: 'admin@supportdesk.demo', role: 'admin' },
      logout: vi.fn(),
      switchDemoRole: vi.fn(),
    });

    renderWithQuery(
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/admin/dashboard" element={<div>Admin Home</div>} />
        </Route>
      </Routes>,
      ['/admin/dashboard']
    );

    expect(await screen.findByText('User Management')).toBeInTheDocument();
    expect(screen.getByText('Agent Management')).toBeInTheDocument();
    expect(screen.getByText('Analytics & Reports')).toBeInTheDocument();
    expect(screen.getByText('Activity Logs')).toBeInTheDocument();
  });
});
