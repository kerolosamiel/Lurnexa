import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/components/providers/auth-provider.jsx';

afterEach(() => cleanup());

function AuthProbe() {
  const auth = useAuth();
  return (
    <section>
      <output data-testid="status">{auth.status}</output>
      <output data-testid="loading">{String(auth.isLoading)}</output>
      <output data-testid="authenticated">{String(auth.isAuthenticated)}</output>
      <output data-testid="user">{auth.user?.email ?? 'none'}</output>
      <output data-testid="role">{auth.role ?? 'none'}</output>
      <output data-testid="error">{auth.error?.message ?? 'none'}</output>
      <button
  onClick={() => {
    void auth.login({
      email: 'learner@example.test',
      password: 'demo',
    }).catch(() => {});
  }}
>
  Login
</button>

<button
  onClick={() => {
    void auth.logout().catch(() => {});
  }}
>
  Logout
</button>

<button
  onClick={() => {
    void auth.refreshSession().catch(() => {});
  }}
>
  Refresh
</button>
    </section>
  );
}

function renderAuth(adapter) {
  return render(<AuthProvider adapter={adapter}><AuthProbe /></AuthProvider>);
}

function createAdapter(overrides = {}) {
  return {
    getSession: vi.fn().mockResolvedValue(null),
    login: vi.fn().mockResolvedValue({ user: { id: 'u-1', email: 'learner@example.test', role: 'student' } }),
    logout: vi.fn().mockResolvedValue(undefined),
    refreshSession: vi.fn().mockResolvedValue(null),
    ...overrides,
  };
}

describe('AuthProvider and useAuth', () => {
  it('restores an existing session and exposes user and role', async () => {
    const adapter = createAdapter({
      getSession: vi.fn().mockResolvedValue({ user: { id: 'u-1', email: 'learner@example.test', role: 'student' } }),
    });
    renderAuth(adapter);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('authenticated'));
    expect(screen.getByTestId('user').textContent).toBe('learner@example.test');
    expect(screen.getByTestId('role').textContent).toBe('student');
    expect(screen.getByTestId('authenticated').textContent).toBe('true');
  });

  it('settles to unauthenticated when no session exists', async () => {
    renderAuth(createAdapter());
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    expect(screen.getByTestId('user').textContent).toBe('none');
    expect(screen.getByTestId('loading').textContent).toBe('false');
  });

  it('logs in and then logs out through the adapter', async () => {
    const adapter = createAdapter();
    renderAuth(adapter);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('authenticated'));
    expect(adapter.login).toHaveBeenCalledWith({ email: 'learner@example.test', password: 'demo' });
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    expect(adapter.logout).toHaveBeenCalledOnce();
  });

  it('exposes initialization errors without inventing a user', async () => {
    const adapter = createAdapter({ getSession: vi.fn().mockRejectedValue(new Error('session unavailable')) });
    renderAuth(adapter);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('error'));
    expect(screen.getByTestId('error').textContent).toBe('session unavailable');
    expect(screen.getByTestId('user').textContent).toBe('none');
  });

  it('exposes login errors and remains unauthenticated', async () => {
    const adapter = createAdapter({ login: vi.fn().mockRejectedValue(new Error('invalid credentials')) });
    renderAuth(adapter);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    await waitFor(() => expect(screen.getByTestId('error').textContent).toBe('invalid credentials'));
    expect(screen.getByTestId('status').textContent).toBe('unauthenticated');
    expect(screen.getByTestId('authenticated').textContent).toBe('false');
  });

  it('refreshes the session and updates the current user', async () => {
    const adapter = createAdapter({
      refreshSession: vi.fn().mockResolvedValue({ user: { id: 'u-2', email: 'refreshed@example.test', role: 'admin' } }),
    });
    renderAuth(adapter);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('refreshed@example.test'));
    expect(screen.getByTestId('role').textContent).toBe('admin');
  });

  it('does not let a late initial session overwrite a newer login', async () => {
    let resolveInitial;
    const initialSession = new Promise((resolve) => { resolveInitial = resolve; });
    const adapter = createAdapter({ getSession: vi.fn(() => initialSession) });
    renderAuth(adapter);
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('authenticated'));
    resolveInitial({ user: { id: 'old', email: 'old@example.test', role: 'guest' } });
    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('learner@example.test'));
    expect(screen.getByTestId('role').textContent).toBe('student');
  });

  it('preserves the authenticated user if logout fails', async () => {
    const adapter = createAdapter({
      getSession: vi.fn().mockResolvedValue({ user: { id: 'u-1', email: 'learner@example.test', role: 'student' } }),
      logout: vi.fn().mockRejectedValue(new Error('logout unavailable')),
    });
    renderAuth(adapter);
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('authenticated'));
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    await waitFor(() => expect(screen.getByTestId('error').textContent).toBe('logout unavailable'));
    expect(screen.getByTestId('status').textContent).toBe('authenticated');
    expect(screen.getByTestId('user').textContent).toBe('learner@example.test');
  });
});