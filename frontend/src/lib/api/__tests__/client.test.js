import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
  ApiError,
  apiClient,
  buildUrl,
  createApiClient,
  getApiBaseUrl,
  isApiError,
  normalizeApiError,
  serializeQueryParams,
} from "../index.js";

const ORIGINAL_PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL;
const ORIGINAL_SERVER_API_URL = process.env.API_URL;
const ORIGINAL_APP_URL = process.env.APP_URL;
const ORIGINAL_FETCH = globalThis.fetch;
const HAS_ORIGINAL_WINDOW = Object.prototype.hasOwnProperty.call(globalThis, "window");
const ORIGINAL_WINDOW = globalThis.window;

function jsonResponse(body, init = {}) {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return new Response(JSON.stringify(body), {
    ...init,
    headers,
  });
}

afterEach(() => {
  if (ORIGINAL_PUBLIC_API_URL === undefined) {
    delete process.env.NEXT_PUBLIC_API_URL;
  } else {
    process.env.NEXT_PUBLIC_API_URL = ORIGINAL_PUBLIC_API_URL;
  }

  if (ORIGINAL_SERVER_API_URL === undefined) {
    delete process.env.API_URL;
  } else {
    process.env.API_URL = ORIGINAL_SERVER_API_URL;
  }

  if (ORIGINAL_APP_URL === undefined) {
    delete process.env.APP_URL;
  } else {
    process.env.APP_URL = ORIGINAL_APP_URL;
  }

  if (HAS_ORIGINAL_WINDOW) {
    globalThis.window = ORIGINAL_WINDOW;
  } else {
    delete globalThis.window;
  }

  globalThis.fetch = ORIGINAL_FETCH;
});

describe("API environment configuration and URL builder", () => {
  it("supports absolute HTTP and HTTPS NEXT_PUBLIC_API_URL and trims trailing slashes", () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api///";
    delete process.env.API_URL;
    assert.equal(getApiBaseUrl(), "http://localhost:5000/api");

    process.env.NEXT_PUBLIC_API_URL = "https://api.lurnexa.example/v1///";
    assert.equal(getApiBaseUrl(), "https://api.lurnexa.example/v1");
  });

  it("prefers server-only API_URL when running on the server and ignores it in browser", () => {
    process.env.NEXT_PUBLIC_API_URL = "https://public.lurnexa.example/api";
    process.env.API_URL = "http://backend:5000/api/";

    assert.equal(getApiBaseUrl(), "http://backend:5000/api");

    globalThis.window = {};
    assert.equal(getApiBaseUrl(), "https://public.lurnexa.example/api");
  });

  it("preserves root-relative /api base URL for browser requests", async () => {
    globalThis.window = {};
    process.env.NEXT_PUBLIC_API_URL = "/api/";
    delete process.env.API_URL;
    delete process.env.APP_URL;

    assert.equal(buildUrl("/products"), "/api/products");
    assert.equal(buildUrl("products"), "/api/products");
    assert.equal(buildUrl("/products", { page: 2 }), "/api/products?page=2");

    const calls = [];
    const client = createApiClient({
      fetchImpl: async (url, init) => {
        calls.push({ url: String(url), init });
        return jsonResponse({ items: [] });
      },
    });

    await client.get("/products");
    assert.equal(calls[0].url, "/api/products");
  });

  it("resolves root-relative /api base URL on the server using configured APP_URL origin", async () => {
    delete globalThis.window;
    process.env.NEXT_PUBLIC_API_URL = "/api/";
    delete process.env.API_URL;
    process.env.APP_URL = "https://app.lurnexa.example/";

    assert.equal(getApiBaseUrl(), "https://app.lurnexa.example/api");
    assert.equal(buildUrl("/products"), "https://app.lurnexa.example/api/products");

    const calls = [];
    const client = createApiClient({
      fetchImpl: async (url) => {
        calls.push(String(url));
        return jsonResponse({ items: [] });
      },
    });

    await client.get("/products", { params: { active: true } });
    assert.equal(calls[0], "https://app.lurnexa.example/api/products?active=true");
  });

  it("fails with CONFIG_ERROR on the server when /api is used without a valid APP_URL origin", async () => {
    delete globalThis.window;
    process.env.NEXT_PUBLIC_API_URL = "/api";
    delete process.env.API_URL;
    delete process.env.APP_URL;

    assert.throws(
      () => getApiBaseUrl(),
      (error) => isApiError(error) && error.code === "CONFIG_ERROR" && error.status === null
    );

    const client = createApiClient({
      fetchImpl: async () => jsonResponse({ ok: true }),
    });

    await assert.rejects(
      () => client.get("/products"),
      (error) => isApiError(error) && error.code === "CONFIG_ERROR"
    );

    process.env.APP_URL = "//example.com";
    await assert.rejects(
      () => client.get("/products"),
      (error) => isApiError(error) && error.code === "CONFIG_ERROR"
    );

    process.env.APP_URL = "ftp://example.com";
    await assert.rejects(
      () => client.get("/products"),
      (error) => isApiError(error) && error.code === "CONFIG_ERROR"
    );
  });

  it("throws a CONFIG_ERROR ApiError when no base URL is configured", () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    delete process.env.API_URL;

    assert.throws(
      () => getApiBaseUrl(),
      (error) => isApiError(error) && error.code === "CONFIG_ERROR" && error.status === null
    );
  });

  it("rejects protocol-relative URLs and invalid URL formats with CONFIG_ERROR", () => {
    delete process.env.API_URL;

    for (const invalidBaseUrl of [
      "//example.com/api",
      "///example.com/api",
      "not-a-valid-url",
      "ftp://example.com/api",
      "http://",
      "/",
      "/api?query=1",
      "/api\\evil",
      "https://example.com/has space",
    ]) {
      process.env.NEXT_PUBLIC_API_URL = invalidBaseUrl;
      assert.throws(
        () => getApiBaseUrl(),
        (error) => isApiError(error) && error.code === "CONFIG_ERROR",
        `Expected CONFIG_ERROR for base URL: ${invalidBaseUrl}`
      );
    }

    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";
    for (const invalidPath of [
      "   ",
      "//example.com/api",
      "///example.com/api",
      "/\\example.com/api",
      "http://",
    ]) {
      assert.throws(
        () => buildUrl(invalidPath),
        (error) => isApiError(error) && error.code === "CONFIG_ERROR",
        `Expected CONFIG_ERROR for path: ${invalidPath}`
      );
    }
  });

  it("serializes query parameters and skips nullish values", () => {
    const query = serializeQueryParams({
      page: 2,
      inStock: true,
      category: ["endo", "ortho"],
      ignoredNull: null,
      ignoredUndefined: undefined,
    });

    assert.equal(query, "page=2&inStock=true&category=endo&category=ortho");
  });

  it("builds full URLs without duplicate slashes and preserves existing query strings", () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api/";

    assert.equal(buildUrl("/products"), "http://localhost:5000/api/products");
    assert.equal(buildUrl("products"), "http://localhost:5000/api/products");
    assert.equal(
      buildUrl("products?featured=true", { page: 1 }),
      "http://localhost:5000/api/products?featured=true&page=1"
    );
    assert.equal(
      buildUrl("http://cdn.example.com/health", { ping: 1 }),
      "http://cdn.example.com/health?ping=1"
    );
    assert.equal(
      buildUrl("https://cdn.example.com/health", { ping: 1 }),
      "https://cdn.example.com/health?ping=1"
    );
  });
});

describe("API client HTTP methods, credentials, and runtime validation", () => {
  it("performs GET requests with default credentials='include' and JSON response", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";
    const calls = [];

    const client = createApiClient({
      fetchImpl: async (url, init) => {
        calls.push({ url: String(url), init });
        return jsonResponse({ data: [{ id: "prod_1", name: "Dental Mirror" }] });
      },
    });

    const result = await client.get("/products", { params: { page: 1, limit: 10 } });

    assert.deepEqual(result, { data: [{ id: "prod_1", name: "Dental Mirror" }] });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "http://localhost:5000/api/products?page=1&limit=10");
    assert.equal(calls[0].init?.method, "GET");
    assert.equal(calls[0].init?.credentials, "include");
    assert.equal(new Headers(calls[0].init?.headers).get("Accept"), "application/json");
    assert.equal(calls[0].init?.body, undefined);
  });

  it("allows overriding credentials at client and request levels", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";
    const capturedCredentials = [];

    const client = createApiClient({
      credentials: "same-origin",
      fetchImpl: async (_url, init) => {
        capturedCredentials.push(init?.credentials);
        return jsonResponse({ ok: true });
      },
    });

    await client.get("/public");
    await client.get("/external", { credentials: "omit" });

    assert.deepEqual(capturedCredentials, ["same-origin", "omit"]);
  });

  it("validates unsupported HTTP methods, invalid credentials, and invalid timeoutMs", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    assert.throws(
      () => createApiClient({ credentials: "invalid" }),
      (error) => isApiError(error) && error.code === "CONFIG_ERROR"
    );

    assert.throws(
      () => createApiClient({ timeoutMs: -10 }),
      (error) => isApiError(error) && error.code === "CONFIG_ERROR"
    );

    const client = createApiClient({
      fetchImpl: async () => jsonResponse({ ok: true }),
    });

    await assert.rejects(
      () => client.request("/test", { method: "TRACE" }),
      (error) => isApiError(error) && error.code === "CONFIG_ERROR"
    );
  });

  it("supports POST, PUT, PATCH, and DELETE with JSON bodies and 204 empty responses", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";
    const calls = [];

    const client = createApiClient({
      fetchImpl: async (_url, init) => {
        calls.push({
          method: init?.method,
          body: init?.body,
          contentType: new Headers(init?.headers).get("Content-Type"),
        });

        if (init?.method === "DELETE") {
          return new Response(null, { status: 204 });
        }
        return jsonResponse({ updated: true }, { status: 200 });
      },
    });

    await client.post("/cart", { productId: "p1", quantity: 2 });
    await client.put("/cart/1", { quantity: 3 });
    await client.patch("/cart/1", { quantity: 4 });
    const deleted = await client.delete("/cart/1");

    assert.equal(deleted, undefined);
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].contentType, "application/json");
    assert.equal(calls[0].body, JSON.stringify({ productId: "p1", quantity: 2 }));
    assert.equal(calls[1].method, "PUT");
    assert.equal(calls[2].method, "PATCH");
    assert.equal(calls[3].method, "DELETE");
  });

  it("does not override Content-Type when sending FormData", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";
    let capturedContentType = "unset";
    let capturedBody = null;

    const client = createApiClient({
      fetchImpl: async (_url, init) => {
        capturedContentType = new Headers(init?.headers).get("Content-Type") ?? "none";
        capturedBody = init?.body ?? null;
        return jsonResponse({ uploaded: true });
      },
    });

    const formData = new FormData();
    formData.append("name", "Clinic License");
    await client.post("/uploads", formData);

    assert.equal(capturedContentType, "none");
    assert.ok(capturedBody instanceof FormData);
  });

  it("default apiClient resolves globalThis.fetch dynamically for /products", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url: String(url), method: init?.method });
      return jsonResponse({ items: [{ id: "p1", name: "Dental Probe" }] });
    };

    const data = await apiClient.get("/products");
    assert.deepEqual(data, { items: [{ id: "p1", name: "Dental Probe" }] });
    assert.deepEqual(calls, [
      { url: "http://localhost:5000/api/products", method: "GET" },
    ]);
  });
});

describe("API error handling and normalization", () => {
  it("normalizes 400 validation errors from array payloads", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    const client = createApiClient({
      fetchImpl: async () =>
        jsonResponse(
          {
            message: "Validation failed",
            errors: [
              { field: "email", message: "Invalid email address", code: "INVALID_EMAIL" },
              { field: "password", message: "Must be at least 8 characters" },
            ],
          },
          { status: 400, statusText: "Bad Request" }
        ),
    });

    await assert.rejects(
      () => client.post("/auth/register", { email: "bad" }),
      (error) => {
        assert.ok(isApiError(error));
        assert.equal(error.status, 400);
        assert.equal(error.code, "VALIDATION_ERROR");
        assert.equal(error.message, "Validation failed");
        assert.deepEqual(error.validationErrors, [
          { field: "email", message: "Invalid email address", code: "INVALID_EMAIL" },
          { field: "password", message: "Must be at least 8 characters" },
        ]);
        assert.equal(error.isNetworkError, false);
        return true;
      }
    );
  });

  it("normalizes Zod-style issues and fieldErrors maps", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    const zodIssuesClient = createApiClient({
      fetchImpl: async () =>
        jsonResponse(
          {
            issues: [
              { path: ["shipping", "zip"], message: "ZIP code is required", code: "too_small" },
            ],
          },
          { status: 422, statusText: "Unprocessable Entity" }
        ),
    });

    await assert.rejects(
      () => zodIssuesClient.post("/orders", {}),
      (error) => {
        assert.ok(isApiError(error));
        assert.equal(error.status, 422);
        assert.equal(error.code, "VALIDATION_ERROR");
        assert.equal(error.message, "ZIP code is required");
        assert.deepEqual(error.validationErrors, [
          { field: "shipping.zip", message: "ZIP code is required", code: "too_small" },
        ]);
        return true;
      }
    );

    const fieldMapClient = createApiClient({
      fetchImpl: async () =>
        jsonResponse(
          {
            message: "Invalid input",
            fieldErrors: {
              phone: ["Phone number is invalid"],
            },
          },
          { status: 400 }
        ),
    });

    await assert.rejects(
      () => fieldMapClient.post("/profile", {}),
      (error) => {
        assert.ok(isApiError(error));
        assert.deepEqual(error.validationErrors, [
          { field: "phone", message: "Phone number is invalid" },
        ]);
        return true;
      }
    );
  });

  it("normalizes non-JSON 500 server responses", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    const client = createApiClient({
      fetchImpl: async () =>
        new Response("Internal Server Error", {
          status: 500,
          statusText: "Internal Server Error",
          headers: { "Content-Type": "text/plain" },
        }),
    });

    await assert.rejects(
      () => client.get("/boom"),
      (error) => {
        assert.ok(isApiError(error));
        assert.equal(error.status, 500);
        assert.equal(error.code, "SERVER_ERROR");
        assert.equal(error.message, "Internal Server Error");
        return true;
      }
    );
  });

  it("normalizes network failures thrown by fetch", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    const client = createApiClient({
      fetchImpl: async () => {
        throw new TypeError("fetch failed");
      },
    });

    await assert.rejects(
      () => client.get("/products"),
      (error) => {
        assert.ok(isApiError(error));
        assert.equal(error.status, null);
        assert.equal(error.code, "NETWORK_ERROR");
        assert.equal(error.isNetworkError, true);
        assert.equal(error.isTimeout, false);
        assert.equal(error.isAborted, false);
        return true;
      }
    );
  });

  it("normalizes request timeouts into TIMEOUT_ERROR", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    const client = createApiClient({
      timeoutMs: 15,
      fetchImpl: (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(init.signal?.reason ?? new DOMException("Aborted", "AbortError"));
          });
        }),
    });

    await assert.rejects(
      () => client.get("/slow"),
      (error) => {
        assert.ok(isApiError(error));
        assert.equal(error.status, null);
        assert.equal(error.code, "TIMEOUT_ERROR");
        assert.equal(error.isTimeout, true);
        return true;
      }
    );
  });

  it("normalizes caller AbortSignal cancellations into ABORT_ERROR", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";
    const controller = new AbortController();

    const client = createApiClient({
      fetchImpl: (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted by user", "AbortError"));
          });
        }),
    });

    const pending = client.get("/cancellable", { signal: controller.signal });
    controller.abort();

    await assert.rejects(
      () => pending,
      (error) => {
        assert.ok(isApiError(error));
        assert.equal(error.code, "ABORT_ERROR");
        assert.equal(error.isAborted, true);
        assert.equal(error.isTimeout, false);
        return true;
      }
    );
  });

  it("normalizes malformed JSON on 200 responses as PARSE_ERROR", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    const client = createApiClient({
      fetchImpl: async () =>
        new Response("{not-valid-json", {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    });

    await assert.rejects(
      () => client.get("/bad-json"),
      (error) => {
        assert.ok(isApiError(error));
        assert.equal(error.status, 200);
        assert.equal(error.code, "PARSE_ERROR");
        return true;
      }
    );
  });

  it("supports normalizeApiError and ApiError.toJSON()", () => {
    const normalized = normalizeApiError(new Error("Unexpected failure"));
    assert.ok(normalized instanceof ApiError);
    assert.equal(normalized.code, "UNKNOWN_ERROR");
    assert.equal(normalized.message, "Unexpected failure");

    const plain = normalized.toJSON();
    assert.equal(plain.name, "ApiError");
    assert.equal(plain.code, "UNKNOWN_ERROR");
    assert.equal(plain.status, null);
    assert.ok(Array.isArray(plain.validationErrors));
    assert.ok(typeof plain.timestamp === "string");
  });

  describe("API token refresh handling", () => {
  it("refreshes the session once and retries the original request after 401", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    let requestCalls = 0;
    let refreshCalls = 0;

    const client = createApiClient({
      fetchImpl: async () => {
        requestCalls += 1;

        if (requestCalls === 1) {
          return jsonResponse({ message: "Unauthorized" }, { status: 401 });
        }

        return jsonResponse({ data: "success" });
      },
      refreshSession: async () => {
        refreshCalls += 1;
      },
    });

    const result = await client.get("/profile");

    assert.deepEqual(result, { data: "success" });
    assert.equal(requestCalls, 2);
    assert.equal(refreshCalls, 1);
  });

  it("calls the unauthorized handler when refresh fails", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    let refreshCalls = 0;
    let logoutCalls = 0;

    const client = createApiClient({
      fetchImpl: async () =>
        jsonResponse({ message: "Unauthorized" }, { status: 401 }),
      refreshSession: async () => {
        refreshCalls += 1;
        throw new Error("Refresh failed");
      },
      onRefreshFailure: async () => {
        logoutCalls += 1;
      },
    });

    await assert.rejects(
      () => client.get("/profile"),
      (error) => error.status === 401
    );

    assert.equal(refreshCalls, 1);
    assert.equal(logoutCalls, 1);
  });

  it("does not refresh more than once for the same request", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    let requestCalls = 0;
    let refreshCalls = 0;

    const client = createApiClient({
      fetchImpl: async () => {
        requestCalls += 1;
        return jsonResponse({ message: "Unauthorized" }, { status: 401 });
      },
      refreshSession: async () => {
        refreshCalls += 1;
      },
    });

    await assert.rejects(
      () => client.get("/profile"),
      (error) => error.status === 401
    );

    assert.equal(requestCalls, 2);
    assert.equal(refreshCalls, 1);
  });

  it("shares one refresh operation across concurrent 401 responses", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    let requestCalls = 0;
    let refreshCalls = 0;

    const client = createApiClient({
      fetchImpl: async () => {
        requestCalls += 1;

        if (requestCalls <= 3) {
          return jsonResponse({ message: "Unauthorized" }, { status: 401 });
        }

        return jsonResponse({ data: "success" });
      },
      refreshSession: async () => {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
      },
    });

    const results = await Promise.all([
      client.get("/profile"),
      client.get("/settings"),
      client.get("/dashboard"),
    ]);

    assert.equal(results.length, 3);
    assert.equal(requestCalls, 6);
    assert.equal(refreshCalls, 1);
  });

  it("does not refresh the session for 403 responses", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000/api";

    let refreshCalls = 0;

    const client = createApiClient({
      fetchImpl: async () =>
        jsonResponse({ message: "Forbidden" }, { status: 403 }),
      refreshSession: async () => {
        refreshCalls += 1;
      },
    });

    await assert.rejects(
      () => client.get("/admin"),
      (error) => error.status === 403
    );

    assert.equal(refreshCalls, 0);
  });
});

});
