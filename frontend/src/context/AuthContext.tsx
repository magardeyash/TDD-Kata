import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { getAuthToken, setAuthToken } from '../api/client';
import type { User } from '../types/api';

const USER_STORAGE_KEY = 'stagepass_user';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredSession(): { token: string | null; user: User | null } {
  const token = getAuthToken();
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);
  if (!token || !rawUser) {
    return { token: null, user: null };
  }
  try {
    return { token, user: JSON.parse(rawUser) as User };
  } catch {
    setAuthToken(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{ token: string | null; user: User | null }>(() =>
    readStoredSession()
  );

  const login = useCallback((token: string, user: User) => {
    setAuthToken(token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    setSession({ token, user });
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    localStorage.removeItem(USER_STORAGE_KEY);
    setSession({ token: null, user: null });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session.user,
      token: session.token,
      isAuthenticated: Boolean(session.token && session.user),
      isAdmin: session.user?.role === 'ADMIN',
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
