import React, { createContext, useContext, useState, useCallback } from 'react';
import { apiRequest, ApiError, setApiAuthToken } from '../lib/api.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');
  const [loading, setLoading] = useState(false);

  const openAuthModal = useCallback((tab = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setApiAuthToken(data.token);
      setUser(data);
      setIsAuthModalOpen(false);
      return { success: true };
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to sign in right now.';
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload) => {
    setLoading(true);
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setApiAuthToken(data.token);
      setUser(data);
      setIsAuthModalOpen(false);
      return { success: true };
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to register account.';
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  }, []);

  const demoWholesaleLogin = useCallback(async () => {
    return await login('buyer@glozzo.store', 'password123');
  }, [login]);

  const logout = useCallback(() => {
    setApiAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user?.token),
        isAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        demoWholesaleLogin,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
