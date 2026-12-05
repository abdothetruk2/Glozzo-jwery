import React, { createContext, useContext, useState, useCallback } from 'react';
import { apiRequest, ApiError, setApiAuthToken } from '../lib/api';
import type { WholesaleUser } from '../types';

interface RegisterPayload {
  name: string;
  companyName: string;
  email: string;
  password: string;
  whatsapp?: string;
  country?: string;
  vatId?: string;
}

interface AuthResult {
  success: boolean;
  message?: string;
}

interface AuthContextValue {
  user: WholesaleUser | null;
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'register';
  setAuthModalTab: (tab: 'login' | 'register') => void;
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (payload: RegisterPayload) => Promise<AuthResult>;
  demoWholesaleLogin: () => Promise<AuthResult>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<WholesaleUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  const openAuthModal = useCallback((tab: 'login' | 'register' = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    setLoading(true);
    try {
      const data = await apiRequest<WholesaleUser & { token: string }>('/auth/login', {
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

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthResult> => {
    setLoading(true);
    try {
      const data = await apiRequest<WholesaleUser & { token: string }>('/auth/register', {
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

  const demoWholesaleLogin = useCallback(async (): Promise<AuthResult> => {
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

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
