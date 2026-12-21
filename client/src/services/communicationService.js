import { apiClient } from './apiClient';
import { IS_DEMO_MODE } from '../config/env';
import { demoStore } from '../mocks/demoFixtures';

export const commentService = {
  async listByTicket(ticketId) {
    if (IS_DEMO_MODE) {
      return demoStore.getComments(ticketId);
    }
    const { data } = await apiClient.get(`/tickets/${ticketId}/comments`);
    return data.data.comments;
  },

  async create(ticketId, payload) {
    if (IS_DEMO_MODE) {
      return demoStore.addComment(ticketId, payload);
    }
    const { data } = await apiClient.post(`/tickets/${ticketId}/comments`, payload);
    return data.data.comment;
  },
};

export const activityService = {
  async listByTicket(ticketId) {
    if (IS_DEMO_MODE) {
      return demoStore.getTicketActivity(ticketId);
    }
    const { data } = await apiClient.get(`/tickets/${ticketId}/activity`);
    return data.data.activities;
  },

  async listAll(params = {}) {
    if (IS_DEMO_MODE) {
      return demoStore.getAllActivity(params);
    }
    const { data } = await apiClient.get('/activity', { params });
    return data.data;
  },
};

export const notificationService = {
  async list(params = {}) {
    if (IS_DEMO_MODE) {
      return demoStore.getNotifications(params);
    }
    const { data } = await apiClient.get('/notifications', { params });
    return data.data;
  },

  async markRead(id) {
    if (IS_DEMO_MODE) {
      return demoStore.markNotificationRead(id);
    }
    const { data } = await apiClient.patch(`/notifications/${id}/read`);
    return data.data.notification;
  },

  async markAllRead() {
    if (IS_DEMO_MODE) {
      return demoStore.markAllNotificationsRead();
    }
    const { data } = await apiClient.patch('/notifications/read-all');
    return data.data;
  },
};
