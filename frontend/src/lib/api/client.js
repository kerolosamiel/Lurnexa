import { buildUrl } from "./config.js";
import { ApiError, createHttpApiError, normalizeApiError } from "./errors.js";

const SUPPORTED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
const SUPPORTED_CREDENTIALS = new Set(["include", "same-origin", "omit"]);
const ABSOLUTE_URL_PATTERN = /^https?:\/\//i;

function validateMethod(method) {
  if (typeof method !== "string") {
    throw new ApiError("HTTP method must be a string.", {
      status: null,
      code: "CONFIG_ERROR",
    });
  }

  const normalized = method.toUpperCase();
  if (!SUPPORTED_METHODS.has(normalized)) {
    throw new ApiError(`Unsupported HTTP method: "${method}".`, {
      status: null,
      code: "CONFIG_ERROR",
    });
  }

  return normalized;
}

function validateCredentials(credentials) {
  if (typeof credentials !== "string" || !SUPPORTED_CREDENTIALS.has(credentials)) {
    throw new ApiError(
      `Invalid credentials option: "${String(credentials)}". Expected "include", "same-origin", or "omit".`,
      {
        status: null,
        code: "CONFIG_ERROR",
      }
    );
  }

  return credentials;
}

function validateTimeoutMs(timeoutMs) {
  if (timeoutMs === undefined) {
    return undefined;
  }

  if (typeof timeoutMs !== "number" || !Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new ApiError("timeoutMs must be a positive finite number.", {
      status: null,
      code: "CONFIG_ERROR",
    });
  }

  return timeoutMs;
}

function isRawFetchBody(body) {
  if (typeof body === "string") {
    return true;
  }

  if (typeof FormData !== "undefined" && body instanceof FormData) {
    return true;
  }

  if (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) {
    return true;
  }

  if (typeof Blob !== "undefined" && body instanceof Blob) {
    return true;
  }

  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
    return true;
  }

  if (typeof ReadableStream !== "undefined" && body instanceof ReadableStream) {
    return true;
  }

  return false;
}

function prepareRequestBody(body, headers) {
  if (body === undefined || body === null) {
    return undefined;
  }

  if (isRawFetchBody(body)) {
    return body;
  }

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return JSON.stringify(body);
}

async function parseResponseBody(response) {
  if (
    response.status === 204 ||
    response.status === 205 ||
    response.headers.get("content-length") === "0"
  ) {
    return undefined;
  }

  const rawText = await response.text();
  if (!rawText) {
    return undefined;
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  const isJsonContent =
    contentType.includes("application/json") || contentType.includes("+json");

  if (isJsonContent || !contentType) {
    try {
      return JSON.parse(rawText);
    } catch (error) {
      if (response.ok && isJsonContent) {
        throw new ApiError("Failed to parse JSON response from server.", {
          status: response.status,
          code: "PARSE_ERROR",
          details: { rawText },
          cause: error,
        });
      }
      return rawText;
    }
  }

  return rawText;
}

function createRequestSignal(externalSignal, timeoutMs) {
  const hasTimeout = typeof timeoutMs === "number";

  if (!externalSignal && !hasTimeout) {
    return {
      signal: undefined,
      didTimeout: () => false,
      cleanup: () => {},
    };
  }

  if (!hasTimeout && externalSignal) {
    return {
      signal: externalSignal,
      didTimeout: () => false,
      cleanup: () => {},
    };
  }

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timerId = setTimeout(() => {
    timedOut = true;
    const timeoutError =
      typeof DOMException !== "undefined"
        ? new DOMException("The request timed out.", "TimeoutError")
        : Object.assign(new Error("The request timed out."), { name: "TimeoutError" });
    controller.abort(timeoutError);
  }, timeoutMs);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timerId);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

function mergeHeaders(defaultHeaders, requestHeaders) {
  const headers = new Headers({
    Accept: "application/json",
  });

  if (defaultHeaders) {
    new Headers(defaultHeaders).forEach((value, key) => {
      headers.set(key, value);
    });
  }

  if (requestHeaders) {
    new Headers(requestHeaders).forEach((value, key) => {
      headers.set(key, value);
    });
  }

  return headers;
}

/**
 * Creates a centralized, reusable HTTP client backed by `fetch`.
 *
 * Defaults `credentials` to `"include"` so cookie-based authentication works
 * across origins when paired with matching backend CORS configuration.
 */
export function createApiClient(config = {}) {
  const defaultCredentials = validateCredentials(config.credentials ?? "include");
  const defaultTimeoutMs = validateTimeoutMs(config.timeoutMs);
  const refreshSession = config.refreshSession;
  const onRefreshFailure = config.onRefreshFailure;

  if (refreshSession !== undefined && typeof refreshSession !== "function") {
    throw new ApiError("refreshSession must be a function.", {
      status: null,
      code: "CONFIG_ERROR",
    });
  }

  if (onRefreshFailure !== undefined && typeof onRefreshFailure !== "function") {
    throw new ApiError("onRefreshFailure must be a function.", {
      status: null,
      code: "CONFIG_ERROR",
    });
  }

  let refreshPromise = null;

  async function refreshSessionOnce() {
    if (!refreshSession) return false;

    if (!refreshPromise) {
      refreshPromise = (async () => {
        let failure;

        try {
          const result = await refreshSession();
          if (result !== false) return true;
          failure = new Error("Session refresh failed.");
        } catch (error) {
          failure = error;
        }

        try {
          await onRefreshFailure?.(failure);
        } catch {
          // Preserve the original unauthorized response.
        }

        return false;
      })().finally(() => {
        refreshPromise = null;
      });
    }

    return refreshPromise;
  }

  async function request(path, options = {}) {
    const fetchFn = config.fetchImpl ?? globalThis.fetch;
    if (typeof fetchFn !== "function") {
      throw new ApiError("Fetch API is not available in the current runtime.", {
        status: null,
        code: "CONFIG_ERROR",
      });
    }

    const {
      method = "GET",
      body,
      params,
      headers: requestHeaders,
      credentials = defaultCredentials,
      timeoutMs = defaultTimeoutMs,
      baseUrl = config.baseUrl,
      signal: externalSignal,
      _skipAuthRefresh = false,
      ...restInit
    } = options;

    const validatedMethod = validateMethod(method);
    const validatedCredentials = validateCredentials(credentials);
    const validatedTimeoutMs = validateTimeoutMs(timeoutMs);
    const url = buildUrl(path, params, baseUrl);
    if (typeof window === "undefined" && !ABSOLUTE_URL_PATTERN.test(url)) {
      throw new ApiError(
        "Server-side API requests require an absolute http(s) URL.",
        {
          status: null,
          code: "CONFIG_ERROR",
        }
      );
    }
    const headers = mergeHeaders(config.defaultHeaders, requestHeaders);
    const preparedBody =
      validatedMethod === "GET" ? undefined : prepareRequestBody(body, headers);
    const { signal, didTimeout, cleanup } = createRequestSignal(
      externalSignal,
      validatedTimeoutMs
    );

    try {
      const response = await fetchFn(url, {
        ...restInit,
        method: validatedMethod,
        headers,
        credentials: validatedCredentials,
        ...(preparedBody !== undefined ? { body: preparedBody } : {}),
        ...(signal !== undefined ? { signal } : {}),
      });

      const parsedBody = await parseResponseBody(response);

      if (!response.ok) {
        if (response.status === 401 && !_skipAuthRefresh && refreshSession) {
          const refreshed = await refreshSessionOnce();

          if (refreshed) {
            return await request(path, {
              ...options,
              _skipAuthRefresh: true,
            });
          }
        }

        throw createHttpApiError(
          response.status,
          response.statusText,
          parsedBody
        );
      }

      return parsedBody;
    } catch (error) {
      if (didTimeout()) {
        throw new ApiError("The request timed out. Please try again.", {
          status: null,
          code: "TIMEOUT_ERROR",
          isTimeout: true,
          cause: error,
        });
      }

      throw normalizeApiError(error);
    } finally {
      cleanup();
    }
  }

  return {
    request,

    get(path, options = {}) {
      return request(path, { ...options, method: "GET" });
    },

    post(path, body, options = {}) {
      return request(path, { ...options, method: "POST", body });
    },

    put(path, body, options = {}) {
      return request(path, { ...options, method: "PUT", body });
    },

    patch(path, body, options = {}) {
      return request(path, { ...options, method: "PATCH", body });
    },

    delete(path, options = {}) {
      return request(path, { ...options, method: "DELETE" });
    },
  };
}

/**
 * Default shared API client instance configured from environment variables.
 */
export const apiClient = createApiClient();
