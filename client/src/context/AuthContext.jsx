import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from '../services/authService';
import { IS_DEMO_MODE } from '../config/env';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const loggedInUser = await authService.login(credentials);
    setUser(loggedInUser);
    queryClient.clear();
    return loggedInUser;
  };

  const register = async (payload) => {
    const createdUser = await authService.register(payload);
    setUser(createdUser);
    queryClient.clear();
    return createdUser;
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    queryClient.clear();
  };

  const switchDemoRole = async (role) => {
    if (!IS_DEMO_MODE) return null;
    const { demoStore } = await import('../mocks/demoFixtures');
    const nextUser = demoStore.switchDemoRole(role);
    setUser(nextUser ? { ...nextUser } : null);
    queryClient.clear();
    return nextUser;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: loadUser,
        switchDemoRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function getHomePathForRole(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'agent') return '/agent/dashboard';
  return '/customer/dashboard';
}
