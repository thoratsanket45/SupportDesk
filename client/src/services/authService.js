import { apiClient } from './apiClient';
import { IS_DEMO_MODE } from '../config/env';

async function getDemoStore() {
  const { demoStore } = await import('../mocks/demoFixtures');
  return demoStore;
}

export const authService = {
  async getMe() {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).getCurrentUser();
    }
    const { data } = await apiClient.get('/auth/me');
    return data.data.user;
  },

  async login(credentials) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).login(credentials);
    }
    const { data } = await apiClient.post('/auth/login', credentials);
    return data.data.user;
  },

  async register(payload) {
    if (IS_DEMO_MODE) {
      return (await getDemoStore()).register(payload);
    }
    const { data } = await apiClient.post('/auth/register', payload);
    return data.data.user;
  },

  async logout() {
    if (IS_DEMO_MODE) {
      (await getDemoStore()).logout();
      return;
    }
    await apiClient.post('/auth/logout');
  },
};
