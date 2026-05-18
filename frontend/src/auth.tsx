import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosInstance } from 'axios';

const envBackendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
const BACKEND_URL = envBackendUrl || 'http://127.0.0.1:8000';

if (envBackendUrl) {
  console.info(`Using backend URL: ${envBackendUrl}`);
  if (envBackendUrl.includes('preview.emergentagent.com')) {
    console.warn(
      'EXPO_PUBLIC_BACKEND_URL points to the preview backend; local backend may be required for local sign-in debugging.',
    );
  }
} else {
  console.warn('EXPO_PUBLIC_BACKEND_URL is not set; using fallback http://127.0.0.1:8000');
}

export type Role = 'volunteer' | 'nonprofit';

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  city?: string;
  county?: string;
  state?: string;
  total_hours?: number;
  org_name?: string;
  org_description?: string;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  loading: boolean;
  api: AxiosInstance;
  login: (email: string, password: string) => Promise<User>;
  register: (data: any) => Promise<User>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const api = React.useMemo(() => {
    const backend = `${BACKEND_URL.replace(/\/$/, '')}/api`;
    const instance = axios.create({ baseURL: backend });
    instance.interceptors.request.use(async (config) => {
      const t = await AsyncStorage.getItem('token');
      if (t) {
        config.headers = config.headers || {};
        (config.headers as any).Authorization = `Bearer ${t}`;
      }
      return config;
    });
    return instance;
  }, []);

  const refreshMe = useCallback(async () => {
    const t = await AsyncStorage.getItem('token');
    if (!t) {
      setUser(null);
      setToken(null);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
      setToken(t);
    } catch {
      await AsyncStorage.removeItem('token');
      setUser(null);
      setToken(null);
    }
  }, [api]);

  useEffect(() => {
    (async () => {
      await refreshMe();
      setLoading(false);
    })();
  }, [refreshMe]);

  const login = async (email: string, password: string) => {
    try {
      console.log('🔐 Attempting login for:', email);
      console.log('📡 Backend URL:', `${BACKEND_URL.replace(/\/$/, '')}/api`);
      const { data } = await api.post('/auth/login', { email, password });
      console.log('✅ Login successful, received token:', data.token.substring(0, 20) + '...');
      await AsyncStorage.setItem('token', data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } catch (error: any) {
      console.error('❌ Login error:', error.message);
      console.error('Error details:', error.response?.data || error.config);
      throw error;
    }
  };

  const register = async (payload: any) => {
    const { data } = await api.post('/auth/register', payload);
    await AsyncStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await AsyncStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, api, login, register, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

export const formatApiError = (e: any): string => {
  const detail = e?.response?.data?.detail;
  if (!detail) return e?.message || 'Something went wrong';
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((x: any) => (typeof x?.msg === 'string' ? x.msg : JSON.stringify(x))).join(' ');
  }
  return typeof detail === 'object' ? JSON.stringify(detail) : String(detail);
};
