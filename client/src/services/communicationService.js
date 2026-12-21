import { apiClient } from './apiClient';
import { IS_DEMO_MODE } from '../config/env';

async function getDemoStore() {
  const { demoStore } = await import('../mocks/demoFixtures');
  return demoStore;
}

export const commentService = {
  async listByTicket(ticketId) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).getComments(ticketId);
    }
    const { data } = await apiClient.get(`/tickets/${ticketId}/comments`);
    return data.data.comments;
  },

  async create(ticketId, payload) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).addComment(ticketId, payload);
    }
    const { data } = await apiClient.post(`/tickets/${ticketId}/comments`, payload);
    return data.data.comment;
  },
};

export const activityService = {
  async listByTicket(ticketId) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).getTicketActivity(ticketId);
    }
    const { data } = await apiClient.get(`/tickets/${ticketId}/activity`);
    return data.data.activities;
  },

  async listAll(params = {}) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).getAllActivity(params);
    }
    const { data } = await apiClient.get('/activity', { params });
    return data.data;
  },
};

export const notificationService = {
  async list(params = {}) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).getNotifications(params);
    }
    const { data } = await apiClient.get('/notifications', { params });
    return data.data;
  },

  async markRead(id) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).markNotificationRead(id);
    }
    const { data } = await apiClient.patch(`/notifications/${id}/read`);
    return data.data.notification;
  },

  async markAllRead() {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).markAllNotificationsRead();
    }
    const { data } = await apiClient.patch('/notifications/read-all');
    return data.data;
  },
};
