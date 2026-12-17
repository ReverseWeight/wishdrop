import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ensureCsrfToken } from './api';
import type { User } from './types';

interface AuthState {
  // undefined = still checking, null = logged out
  user: User | null | undefined;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    ensureCsrfToken()
      .then(() => api<User>('/auth/me'))
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  async function login(email: string, password: string) {
    setUser(await api<User>('/auth/login', { method: 'POST', body: { email, password } }));
  }

  async function register(email: string, password: string) {
    setUser(await api<User>('/auth/register', { method: 'POST', body: { email, password } }));
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    // Remove the offline copy of the wishlist, it belongs to this user.
    await caches?.delete('api');
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
