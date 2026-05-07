import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import apiClient from '../api/apiClient';

export type Role = 'USER' | 'VENDOR' | 'ADMIN';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: Role;
  isApprovedVendor: boolean;
  avatar?: string;
  themePreference: 'light' | 'dark';
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  registerUser: (payload: RegisterPayload) => Promise<void>;
  registerVendor: (payload: RegisterPayload) => Promise<void>;
  refreshMe: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
}

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const normalizeOptionalField = (value?: string) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const normalizeRegisterPayload = (payload: RegisterPayload): RegisterPayload => ({
  name: payload.name.trim(),
  email: normalizeEmail(payload.email),
  password: payload.password,
  phone: normalizeOptionalField(payload.phone),
  address: normalizeOptionalField(payload.address)
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data.user);
    } catch {
      setUser(null);
      localStorage.removeItem('accessToken');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email: normalizeEmail(email), password });
    localStorage.setItem('accessToken', res.data.accessToken);
    setUser(res.data.user);
    return res.data.user as AuthUser;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      localStorage.removeItem('accessToken');
      setUser(null);
    }
  };

  const registerUser = async (payload: RegisterPayload) => {
    await apiClient.post('/auth/register-user', normalizeRegisterPayload(payload));
  };

  const registerVendor = async (payload: RegisterPayload) => {
    await apiClient.post('/auth/register-vendor', normalizeRegisterPayload(payload));
  };

  const value = useMemo(
    () => ({ user, loading, login, logout, registerUser, registerVendor, refreshMe, setUser }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};
