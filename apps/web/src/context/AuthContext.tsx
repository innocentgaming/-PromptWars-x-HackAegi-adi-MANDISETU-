import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { UserRole } from '@mandisetu/shared';
import { apiFetch } from '../lib/apiClient';

export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  preferredLocale: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    phone: string;
    password: string;
    role: UserRole;
    preferredLocale: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('mandisetu_token'));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(localStorage.getItem('mandisetu_token')));

  useEffect(() => {
    let active = true;
    if (!token) {
      setLoading(false);
      return;
    }

    apiFetch<AuthUser>('/auth/me')
      .then((res) => {
        if (active) setUser(res.data);
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem('mandisetu_token');
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const login = useCallback(async (phone: string, password: string): Promise<AuthUser> => {
    const res = await apiFetch<{ user: AuthUser; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    });
    localStorage.setItem('mandisetu_token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      phone: string;
      password: string;
      role: UserRole;
      preferredLocale: string;
    }): Promise<AuthUser> => {
      const res = await apiFetch<{ user: AuthUser; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      localStorage.setItem('mandisetu_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      if (token) {
        await apiFetch('/auth/logout', { method: 'POST' });
      }
    } catch {
      // Ignore logout network errors when clearing local session
    } finally {
      localStorage.removeItem('mandisetu_token');
      setToken(null);
      setUser(null);
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
