'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { clearToken, decodeToken, getToken, saveToken } from './api';
import type { Role } from './types';

export interface SessionUser {
  token: string;
  username: string;
  role: Role;
}

interface SessionValue {
  user: SessionUser | null;
  loading: boolean;
  signIn: (token: string) => void;
  signOut: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (token) {
      const payload = decodeToken(token);
      if (payload) {
        setUser({
          token,
          username: payload.username,
          role: payload.role,
        });
      } else {
        clearToken();
      }
    }
    setLoading(false);
  }, []);

  const signIn = useCallback((token: string) => {
    const payload = decodeToken(token);
    if (!payload) throw new Error('Token inválido');
    saveToken(token);
    setUser({ token, username: payload.username, role: payload.role });
  }, []);

  const signOut = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signIn, signOut }),
    [user, loading, signIn, signOut],
  );

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession debe usarse dentro de SessionProvider');
  }
  return context;
}

export function useProtected(requiredRole?: Role) {
  const { user, loading } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (requiredRole && user.role !== requiredRole) {
      router.replace('/products');
    }
  }, [loading, user, requiredRole, router]);

  return { user, loading };
}
