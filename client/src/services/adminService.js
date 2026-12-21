import { apiClient } from './apiClient';
import { IS_DEMO_MODE } from '../config/env';

async function getDemoStore() {
  const { demoStore } = await import('../mocks/demoFixtures');
  return demoStore;
}

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
}

export const userService = {
  async list(params = {}) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).listUsers(params);
    }
    const { data } = await apiClient.get('/users', { params: cleanParams(params) });
    return data.data;
  },

  async listAgents(params = {}) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).listAgents();
    }
    const { data } = await apiClient.get('/users/agents', { params });
    return data.data.agents;
  },

  async createAgent(payload) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).createAgent(payload);
    }
    const { data } = await apiClient.post('/users/agents', payload);
    return data.data.user;
  },

  async updateStatus(id, isActive) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).toggleUserStatus(id, isActive);
    }
    const { data } = await apiClient.patch(`/users/${id}/status`, { isActive });
    return data.data.user;
  },

  async updateProfile(payload) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).updateProfile(payload);
    }
    const { data } = await apiClient.patch('/users/profile', payload);
    return data.data.user;
  },
};

export const analyticsService = {
  async getDashboard(params = {}) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).getDashboardAnalytics();
    }
    const { data } = await apiClient.get('/analytics/dashboard', { params });
    return data.data;
  },

  async getTrends(params = {}) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).getTrends();
    }
    const { data } = await apiClient.get('/analytics/trends', { params });
    return data.data.trends;
  },

  async getAgents() {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).getAgentWorkload();
    }
    const { data } = await apiClient.get('/analytics/agents');
    return data.data.agents;
  },
};

export const reportService = {
  async exportTicketsCsv(params = {}) {
    if (IS_DEMO_MODE) {
      const { items } = (await getDemoStore()).listTickets({ ...params, limit: 200 });
      const header = 'Ticket Number,Subject,Category,Priority,Status,Customer,Assigned Agent,Created At';
      const rows = items.map((t) =>
        [
          t.ticketNumber,
          `"${String(t.subject).replace(/"/g, '""')}"`,
          t.category,
          t.priority,
          t.status,
          `"${t.customer?.name || ''}"`,
          `"${t.assignedAgent?.name || 'Unassigned'}"`,
          t.createdAt,
        ].join(',')
      );
      return new Blob([`${header}\n${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    }
    const response = await apiClient.get('/reports/tickets/export', {
      params: cleanParams(params),
      responseType: 'blob',
    });
    return response.data;
  },
};
