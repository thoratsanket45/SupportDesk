import { apiClient } from './apiClient';
import { IS_DEMO_MODE } from '../config/env';
import { demoStore } from '../mocks/demoFixtures';

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
}

export const ticketService = {
  async list(params = {}) {
    if (IS_DEMO_MODE) {
      return demoStore.listTickets(params);
    }
    const { data } = await apiClient.get('/tickets', { params: cleanParams(params) });
    return data.data;
  },

  async getById(id) {
    if (IS_DEMO_MODE) {
      return demoStore.getTicketById(id);
    }
    const { data } = await apiClient.get(`/tickets/${id}`);
    return data.data.ticket;
  },

  async create(payload) {
    if (IS_DEMO_MODE) {
      return demoStore.createTicket(payload);
    }
    const { data } = await apiClient.post('/tickets', payload);
    return data.data.ticket;
  },

  async updateStatus(id, payload) {
    if (IS_DEMO_MODE) {
      return demoStore.updateTicketStatus(id, payload);
    }
    const { data } = await apiClient.patch(`/tickets/${id}/status`, payload);
    return data.data.ticket;
  },

  async updatePriority(id, priority) {
    if (IS_DEMO_MODE) {
      return demoStore.updateTicketPriority(id, priority);
    }
    const { data } = await apiClient.patch(`/tickets/${id}/priority`, { priority });
    return data.data.ticket;
  },

  async assignAgent(id, agentId) {
    if (IS_DEMO_MODE) {
      return demoStore.assignTicket(id, agentId);
    }
    const { data } = await apiClient.patch(`/tickets/${id}/assign`, { agentId });
    return data.data.ticket;
  },

  async submitRating(id, payload) {
    if (IS_DEMO_MODE) {
      return demoStore.submitRating(id, payload);
    }
    const { data } = await apiClient.post(`/tickets/${id}/rating`, payload);
    return data.data.ticket;
  },
};
