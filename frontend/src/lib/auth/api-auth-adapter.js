import { apiClient } from "../api/index.js";

function sessionFromResponse(response) {
  const user = response?.data?.user;
  if (!user || typeof user !== "object" || Array.isArray(user)) {
    throw new Error("The authentication response did not include a user.");
  }
  return { user };
}

function isUnauthorized(error) {
  return error?.status === 401;
}

const cookieRequestOptions = Object.freeze({
  credentials: "include",
  _skipAuthRefresh: true,
});

export function createApiAuthAdapter(client = apiClient) {
  if (!client || typeof client.get !== "function" || typeof client.post !== "function") {
    throw new TypeError("An API client with get and post methods is required.");
  }

  async function refresh() {
    const response = await client.post(
      "/auth/refresh",
      undefined,
      cookieRequestOptions
    );
    return sessionFromResponse(response);
  }

  return Object.freeze({
    async getSession() {
      try {
        const response = await client.get("/auth/me", cookieRequestOptions);
        return sessionFromResponse(response);
      } catch (error) {
        if (!isUnauthorized(error)) throw error;
      }

      try {
        return await refresh();
      } catch (error) {
        if (isUnauthorized(error)) return null;
        throw error;
      }
    },

    async login(credentials) {
      const response = await client.post(
        "/auth/login",
        {
          email: credentials.email,
          password: credentials.password,
        },
        cookieRequestOptions
      );
      return sessionFromResponse(response);
    },

    async refreshSession() {
      try {
        return await refresh();
      } catch (error) {
        if (isUnauthorized(error)) return null;
        throw error;
      }
    },

    async logout() {
      throw new Error("Logout is not integrated in the MA-011 login task.");
    },
  });
}

export const apiAuthAdapter = createApiAuthAdapter();