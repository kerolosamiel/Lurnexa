import assert from "node:assert/strict";
import test from "node:test";
import { createApiClient } from "../../api/client.js";
import { safeReturnUrl } from "../../../app/login/return-url.js";
import { createApiAuthAdapter } from "../api-auth-adapter.js";
import { getLoginFailure } from "../login-error.js";

const user = {
  id: 17,
  firstName: "Test",
  lastName: "User",
  email: "test@example.test",
  role: "Customer",
};
const ok = (data) => ({ success: true, data, message: "ok", errors: null });
const unauthorized = () => Object.assign(new Error("unauthorized"), { status: 401 });

function makeClient(overrides = {}) {
  return {
    get: async () => ok({ user }),
    post: async () => ok({ user }),
    ...overrides,
  };
}

test("login posts email/password with cookie credentials and skips auth retry", async () => {
  const calls = [];
  const client = makeClient({
    post: async (...args) => {
      calls.push(args);
      return ok({ user });
    },
  });

  const session = await createApiAuthAdapter(client).login({
    email: "test@example.test",
    password: "not-stored",
  });

  assert.deepEqual(session, { user });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/auth/login");
  assert.deepEqual(calls[0][1], {
    email: "test@example.test",
    password: "not-stored",
  });
  assert.equal(calls[0][2].credentials, "include");
  assert.equal(calls[0][2]._skipAuthRefresh, true);
});

test("session restore accepts the /auth/me user", async () => {
  const calls = [];
  const client = makeClient({
    get: async (...args) => {
      calls.push(args);
      return ok({ user });
    },
  });

  assert.deepEqual(await createApiAuthAdapter(client).getSession(), { user });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/auth/me");
  assert.equal(calls[0][1].credentials, "include");
});

test("session restore refreshes once after /auth/me returns 401", async () => {
  let getCount = 0;
  const calls = [];
  const client = makeClient({
    get: async () => {
      getCount += 1;
      throw unauthorized();
    },
    post: async (...args) => {
      calls.push(args);
      return ok({ user });
    },
  });

  assert.deepEqual(await createApiAuthAdapter(client).getSession(), { user });
  assert.equal(getCount, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/auth/refresh");
  assert.equal(calls[0][2].credentials, "include");
  assert.equal(calls[0][2]._skipAuthRefresh, true);
});

test("session restore settles unauthenticated after refresh returns 401", async () => {
  let posts = 0;
  const client = makeClient({
    get: async () => {
      throw unauthorized();
    },
    post: async () => {
      posts += 1;
      throw unauthorized();
    },
  });

  assert.equal(await createApiAuthAdapter(client).getSession(), null);
  assert.equal(posts, 1);
});

test("session restore does not refresh after network errors", async () => {
  let posts = 0;
  const client = makeClient({
    get: async () => {
      throw Object.assign(new Error("offline"), { isNetworkError: true });
    },
    post: async () => {
      posts += 1;
      return ok({ user });
    },
  });

  await assert.rejects(createApiAuthAdapter(client).getSession(), /offline/);
  assert.equal(posts, 0);
});

test("explicit refresh makes one request and does not loop", async () => {
  let posts = 0;
  const client = makeClient({
    post: async (...args) => {
      posts += 1;
      assert.equal(args[0], "/auth/refresh");
      throw unauthorized();
    },
  });

  assert.equal(await createApiAuthAdapter(client).refreshSession(), null);
  assert.equal(posts, 1);
});

test("login error mapping covers validation, 401, 429, network, and server", () => {
  assert.deepEqual(
    getLoginFailure({
      status: 400,
      validationErrors: [{ field: "email", message: "Invalid email" }],
    }),
    { fieldErrors: { email: "Invalid email" }, message: "" }
  );
  assert.match(getLoginFailure({ status: 401 }).message, /Check your details/);
  assert.match(getLoginFailure({ status: 429 }).message, /Too many/);
  assert.match(getLoginFailure({ isNetworkError: true }).message, /Unable to reach/);
  assert.match(getLoginFailure({ status: 503 }).message, /temporarily unavailable/);
});

test("existing API client sends login with credentials included", async () => {
  const calls = [];
  const client = createApiClient({
    baseUrl: "http://localhost:4000",
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify(ok({ user })), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    },
  });

  await createApiAuthAdapter(client).login({
    email: "test@example.test",
    password: "not-stored",
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "http://localhost:4000/auth/login");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.credentials, "include");
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    email: "test@example.test",
    password: "not-stored",
  });
});

test("safe return URLs preserve local routes and reject external redirects", () => {
  assert.equal(safeReturnUrl("/products?page=2#top"), "/products?page=2#top");
  assert.equal(safeReturnUrl("https://example.com"), "/");
  assert.equal(safeReturnUrl("//example.com"), "/");
  assert.equal(safeReturnUrl("/%2f%2fevil.example"), "/");
});