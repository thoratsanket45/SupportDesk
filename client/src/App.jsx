import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LandingPage } from './pages/shared/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { UnauthorizedPage } from './pages/shared/UnauthorizedPage';
import { NotFoundPage } from './pages/shared/NotFoundPage';

import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { CreateTicketPage } from './pages/customer/CreateTicketPage';
import { AgentDashboardPage } from './pages/agent/AgentDashboardPage';
import { SlaMonitoringPage } from './pages/agent/SlaMonitoringPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { UserManagementPage } from './pages/admin/UserManagementPage';
import { AgentManagementPage } from './pages/admin/AgentManagementPage';
import { AnalyticsReportsPage } from './pages/admin/AnalyticsReportsPage';
import { ActivityLogsPage } from './pages/admin/ActivityLogsPage';

import { TicketsPage } from './pages/shared/TicketsPage';
import { TicketDetailPage } from './pages/shared/TicketDetailPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Customer Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['customer']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/customer/dashboard" element={<CustomerDashboardPage />} />
        <Route path="/customer/tickets/new" element={<CreateTicketPage />} />
        <Route path="/customer/tickets" element={<TicketsPage />} />
        <Route path="/customer/tickets/:id" element={<TicketDetailPage />} />
      </Route>

      {/* Agent Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['agent']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/agent/dashboard" element={<AgentDashboardPage />} />
        <Route path="/agent/tickets" element={<TicketsPage />} />
        <Route path="/agent/tickets/:id" element={<TicketDetailPage />} />
        <Route path="/agent/sla" element={<SlaMonitoringPage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/tickets" element={<TicketsPage />} />
        <Route path="/admin/tickets/:id" element={<TicketDetailPage />} />
        <Route path="/admin/users" element={<UserManagementPage />} />
        <Route path="/admin/agents" element={<AgentManagementPage />} />
        <Route path="/admin/analytics" element={<AnalyticsReportsPage />} />
        <Route path="/admin/activity" element={<ActivityLogsPage />} />
        <Route path="/admin/settings" element={<ProfileSettingsPage />} />
      </Route>

      {/* Shared Authenticated Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['customer', 'agent', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfileSettingsPage />} />
      </Route>

      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
            <Toaster position="top-right" richColors closeButton />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
