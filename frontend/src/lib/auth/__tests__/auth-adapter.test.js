import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { mockAuthAdapter, resetMockSession } from '../auth-adapter.js';

afterEach(() => resetMockSession());

describe('mock authentication adapter (development only)', () => {
  it('starts with no authenticated session', async () => {
    assert.equal(await mockAuthAdapter.getSession(), null);
  });

  it('rejects missing email and password', async () => {
    await assert.rejects(() => mockAuthAdapter.login({ email: '', password: '' }), /required/i);
    await assert.rejects(() => mockAuthAdapter.login({ email: 'learner@example.test', password: '   ' }), /required/i);
  });

  it('trims email and creates a session with a temporary demo role', async () => {
    const session = await mockAuthAdapter.login({ email: ' learner@example.test ', password: 'demo' });
    assert.equal(session.user.email, 'learner@example.test');
    assert.equal(session.user.role, 'student');
    assert.equal((await mockAuthAdapter.getSession()).user.id, 'mock-user-1');
  });

  it('clears the session on logout', async () => {
    await mockAuthAdapter.login({ email: 'learner@example.test', password: 'demo' });
    await mockAuthAdapter.logout();
    assert.equal(await mockAuthAdapter.getSession(), null);
  });

  it('refreshes the current mock session', async () => {
    await mockAuthAdapter.login({ email: 'learner@example.test', password: 'demo' });
    assert.equal((await mockAuthAdapter.refreshSession()).user.email, 'learner@example.test');
  });

  it('does not expose a mutable adapter surface', () => {
    assert.equal(Object.isFrozen(mockAuthAdapter), true);
  });
});