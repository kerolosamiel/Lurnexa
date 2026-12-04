/**
 * Development-only mock authentication adapter.
 * Replace it with the real backend adapter once the API contract is available.
 * This mock is not authentication and must never be treated as a security boundary.
 */
let mockSession = null;

function createMockUser(email) {
  return {
    id: 'mock-user-1',
    name: email.split('@')[0],
    email,
    // Temporary demo role. The real API must provide the authoritative role.
    role: 'student',
  };
}

function normalizeCredentials(credentials) {
  const email = typeof credentials?.email === 'string' ? credentials.email.trim() : '';
  const password = typeof credentials?.password === 'string' ? credentials.password : '';

  if (!email || !password.trim()) {
    throw new Error('Email and password are required.');
  }
  return { email, password };
}

export const mockAuthAdapter = Object.freeze({
  async getSession() {
    return mockSession;
  },

  async login(credentials) {
    const { email } = normalizeCredentials(credentials);
    mockSession = { user: createMockUser(email) };
    return mockSession;
  },

  async logout() {
    mockSession = null;
  },

  async refreshSession() {
    return mockSession;
  },
});

// Test utility only; no credentials are stored or exposed.
export function resetMockSession() {
  mockSession = null;
}
