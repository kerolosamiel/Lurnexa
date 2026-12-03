'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mockAuthAdapter } from '@/lib/auth/auth-adapter.js';

const AuthContext = createContext(null);

// In production, never silently authenticate through the development mock.
const unconfiguredProductionAdapter = Object.freeze({
  async getSession() {
    throw new Error('Authentication is not configured. Connect the real auth adapter.');
  },
  async login() {
    throw new Error('Authentication is not configured. Connect the real auth adapter.');
  },
  async logout() {
    throw new Error('Authentication is not configured. Connect the real auth adapter.');
  },
  async refreshSession() {
    throw new Error('Authentication is not configured. Connect the real auth adapter.');
  },
});

function getUserFromSession(session) {
  return session && session.user && typeof session.user === 'object'
    ? session.user
    : null;
}

function toError(cause, fallbackMessage) {
  return cause instanceof Error ? cause : new Error(fallbackMessage);
}

export function AuthProvider({ children, adapter }) {
  const resolvedAdapter = adapter ?? (
    process.env.NODE_ENV === 'production'
      ? unconfiguredProductionAdapter
      : mockAuthAdapter
  );

  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  // Ensures an older async operation cannot overwrite a newer auth action.
  const operationId = useRef(0);

  useEffect(() => {
    let active = true;
    const currentOperation = ++operationId.current;

    async function initialize() {
      try {
        const session = await resolvedAdapter.getSession();
        if (!active || currentOperation !== operationId.current) return;
        const nextUser = getUserFromSession(session);
        setUser(nextUser);
        setError(null);
        setStatus(nextUser ? 'authenticated' : 'unauthenticated');
      } catch (cause) {
        if (!active || currentOperation !== operationId.current) return;
        setUser(null);
        setError(toError(cause, 'Unable to load session.'));
        setStatus('error');
      }
    }

    initialize();
    return () => {
      active = false;
    };
  }, [resolvedAdapter]);

  const refreshSession = useCallback(async () => {
    const currentOperation = ++operationId.current;
    setStatus('loading');
    setError(null);

    try {
      const session = await resolvedAdapter.refreshSession();
      if (currentOperation !== operationId.current) return getUserFromSession(session);
      const nextUser = getUserFromSession(session);
      setUser(nextUser);
      setStatus(nextUser ? 'authenticated' : 'unauthenticated');
      return nextUser;
    } catch (cause) {
      if (currentOperation === operationId.current) {
        setError(toError(cause, 'Unable to restore session.'));
        setStatus('error');
      }
      throw toError(cause, 'Unable to restore session.');
    }
  }, [resolvedAdapter]);

  const login = useCallback(async (credentials) => {
    const currentOperation = ++operationId.current;
    setStatus('loading');
    setError(null);

    try {
      const session = await resolvedAdapter.login(credentials);
      const nextUser = getUserFromSession(session);
      if (!nextUser) throw new Error('The authentication adapter returned no user.');
      if (currentOperation !== operationId.current) return nextUser;
      setUser(nextUser);
      setStatus('authenticated');
      return nextUser;
    } catch (cause) {
      const nextError = toError(cause, 'Login failed.');
      if (currentOperation === operationId.current) {
        setUser(null);
        setError(nextError);
        setStatus('unauthenticated');
      }
      throw nextError;
    }
  }, [resolvedAdapter]);

  const logout = useCallback(async () => {
    const currentOperation = ++operationId.current;
    setStatus('loading');
    setError(null);

    try {
      await resolvedAdapter.logout();
      if (currentOperation !== operationId.current) return;
      setUser(null);
      setStatus('unauthenticated');
    } catch (cause) {
      const nextError = toError(cause, 'Logout failed.');
      if (currentOperation === operationId.current) {
        setError(nextError);
        setStatus(user ? 'authenticated' : 'error');
      }
      throw nextError;
    }
  }, [resolvedAdapter, user]);

  const value = useMemo(() => ({
    user,
    role: user?.role ?? null,
    isAuthenticated: status === 'authenticated' && Boolean(user),
    isLoading: status === 'loading',
    status,
    error,
    login,
    logout,
    refreshSession,
  }), [user, status, error, login, logout, refreshSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}