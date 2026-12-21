import { apiClient } from './apiClient';
import { IS_DEMO_MODE } from '../config/env';
import { demoStore } from '../mocks/demoFixtures';

export const authService = {
  async getMe() {
    if (IS_DEMO_MODE) {
      return demoStore.getCurrentUser();
    }
    const { data } = await apiClient.get('/auth/me');
    return data.data.user;
  },

  async login(credentials) {
    if (IS_DEMO_MODE) {
      return demoStore.login(credentials);
    }
    const { data } = await apiClient.post('/auth/login', credentials);
    return data.data.user;
  },

  async register(payload) {
    if (IS_DEMO_MODE) {
      return demoStore.register(payload);
    }
    const { data } = await apiClient.post('/auth/register', payload);
    return data.data.user;
  },

  async logout() {
    if (IS_DEMO_MODE) {
      demoStore.logout();
      return;
    }
    await apiClient.post('/auth/logout');
  },
};
