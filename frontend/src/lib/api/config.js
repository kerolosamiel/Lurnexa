import { ApiError } from "./errors.js";

const ABSOLUTE_URL_PATTERN = /^https?:\/\//i;

/**
 * Validates an explicit server origin (used only in Node.js/SSR) and returns its origin.
 */
function validateServerOrigin(rawOrigin) {
  if (typeof rawOrigin !== "string" || !rawOrigin.trim()) {
    throw new ApiError("Server origin must be a non-empty http(s) URL.", {
      status: null,
      code: "CONFIG_ERROR",
    });
  }

  const trimmed = rawOrigin.trim();

  if (trimmed.startsWith("//") || /\s/.test(trimmed) || !ABSOLUTE_URL_PATTERN.test(trimmed)) {
    throw new ApiError(
      `Invalid server origin configured: "${rawOrigin}". Expected an http(s) URL.`,
      {
        status: null,
        code: "CONFIG_ERROR",
      }
    );
  }

  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname) {
      throw new Error("Unsupported protocol or missing hostname");
    }
    return parsed.origin;
  } catch (error) {
    throw new ApiError(`Invalid server origin configured: "${rawOrigin}".`, {
      status: null,
      code: "CONFIG_ERROR",
      cause: error,
    });
  }
}

/**
 * Resolves the explicitly configured server origin from server-only environment variables.
 * Never guesses or falls back to a hardcoded origin.
 */
function getConfiguredServerOrigin() {
  if (typeof window !== "undefined") {
    return "";
  }

  const rawOrigin =
    typeof process !== "undefined" && process.env ? process.env.APP_URL : undefined;

  if (typeof rawOrigin !== "string" || !rawOrigin.trim()) {
    throw new ApiError(
      "Cannot resolve root-relative API URL on the server. Set APP_URL (or configure an absolute API_URL / NEXT_PUBLIC_API_URL).",
      {
        status: null,
        code: "CONFIG_ERROR",
      }
    );
  }

  return validateServerOrigin(rawOrigin);
}

/**
 * Validates and normalizes an API base URL (supports http(s) URLs and root-relative paths).
 * Rejects protocol-relative URLs (e.g. `//example.com/api`) and malformed formats.
 */
function validateAndNormalizeBaseUrl(rawUrl) {
  const trimmed = rawUrl.trim();

  if (trimmed.startsWith("//")) {
    throw new ApiError(
      `Invalid API base URL configured: "${rawUrl}". Protocol-relative URLs are not allowed.`,
      {
        status: null,
        code: "CONFIG_ERROR",
      }
    );
  }

  const normalized = trimmed.replace(/\/+$/, "");

  if (trimmed.startsWith("/")) {
    if (!normalized || /\s|\\/.test(normalized) || normalized.includes("?") || normalized.includes("#")) {
      throw new ApiError(
        `Invalid root-relative API base URL configured: "${rawUrl}".`,
        {
          status: null,
          code: "CONFIG_ERROR",
        }
      );
    }

    try {
      const parsed = new URL(normalized, "http://localhost");
      if (parsed.origin !== "http://localhost") {
        throw new Error("Unexpected origin resolution");
      }
      return normalized;
    } catch (error) {
      throw new ApiError(`Invalid API base URL configured: "${rawUrl}".`, {
        status: null,
        code: "CONFIG_ERROR",
        cause: error,
      });
    }
  }

  if (ABSOLUTE_URL_PATTERN.test(normalized) && !/\s/.test(normalized)) {
    try {
      const parsed = new URL(normalized);
      if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname) {
        throw new Error("Unsupported protocol or missing hostname");
      }
      return normalized;
    } catch (error) {
      throw new ApiError(`Invalid API base URL configured: "${rawUrl}".`, {
        status: null,
        code: "CONFIG_ERROR",
        cause: error,
      });
    }
  }

  throw new ApiError(
    `Invalid API base URL configured: "${rawUrl}". Expected an http(s) URL or root-relative path.`,
    {
      status: null,
      code: "CONFIG_ERROR",
    }
  );
}

/**
 * Resolves the API base URL from Next.js environment variables.
 * Uses `API_URL` on the server when provided, falling back to `NEXT_PUBLIC_API_URL`.
 * On the server, root-relative base URLs are resolved against `APP_URL`.
 */
export function getApiBaseUrl(overrideBaseUrl) {
  let normalizedBaseUrl;

  if (overrideBaseUrl !== undefined) {
    if (typeof overrideBaseUrl !== "string" || !overrideBaseUrl.trim()) {
      throw new ApiError("API base URL override must be a non-empty string.", {
        status: null,
        code: "CONFIG_ERROR",
      });
    }
    normalizedBaseUrl = validateAndNormalizeBaseUrl(overrideBaseUrl);
  } else {
    const isServer = typeof window === "undefined";
    const serverBaseUrl =
      isServer && typeof process !== "undefined" && process.env
        ? process.env.API_URL
        : undefined;
    const publicBaseUrl =
      typeof process !== "undefined" && process.env
        ? process.env.NEXT_PUBLIC_API_URL
        : undefined;

    const rawBaseUrl =
      (typeof serverBaseUrl === "string" && serverBaseUrl.trim()) ||
      (typeof publicBaseUrl === "string" && publicBaseUrl.trim()) ||
      "";

    if (!rawBaseUrl) {
      throw new ApiError(
        "API base URL is not configured. Set NEXT_PUBLIC_API_URL in your environment.",
        {
          status: null,
          code: "CONFIG_ERROR",
        }
      );
    }

    normalizedBaseUrl = validateAndNormalizeBaseUrl(rawBaseUrl);
  }

  if (normalizedBaseUrl.startsWith("/") && typeof window === "undefined") {
    return `${getConfiguredServerOrigin()}${normalizedBaseUrl}`;
  }

  return normalizedBaseUrl;
}

/**
 * Serializes query parameters while omitting null and undefined values.
 */
export function serializeQueryParams(params) {
  if (!params) {
    return "";
  }

  if (typeof params !== "object" || Array.isArray(params)) {
    throw new ApiError("Query parameters must be a plain object.", {
      status: null,
      code: "CONFIG_ERROR",
    });
  }

  const searchParams = new URLSearchParams();

  for (const [key, rawValue] of Object.entries(params)) {
    if (rawValue === undefined || rawValue === null) {
      continue;
    }

    if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        if (item !== undefined && item !== null) {
          searchParams.append(key, String(item));
        }
      }
      continue;
    }

    searchParams.append(key, String(rawValue));
  }

  return searchParams.toString();
}

/**
 * Builds the full request URL from a path, optional query parameters, and base URL.
 */
export function buildUrl(path, params, overrideBaseUrl) {
  if (typeof path !== "string" || !path.trim()) {
    throw new ApiError("Request path must be a non-empty string.", {
      status: null,
      code: "CONFIG_ERROR",
    });
  }

  const trimmedPath = path.trim();

  if (trimmedPath.startsWith("//") || /^[\\/]*\\/.test(trimmedPath)) {
    throw new ApiError(
      `Invalid request path: "${path}". Protocol-relative URLs are not allowed.`,
      {
        status: null,
        code: "CONFIG_ERROR",
      }
    );
  }

  let baseTarget;
  if (ABSOLUTE_URL_PATTERN.test(trimmedPath)) {
    try {
      const parsed = new URL(trimmedPath);
      if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname) {
        throw new Error("Unsupported protocol or missing hostname");
      }
      baseTarget = trimmedPath;
    } catch (error) {
      throw new ApiError(`Invalid absolute request URL: "${path}".`, {
        status: null,
        code: "CONFIG_ERROR",
        cause: error,
      });
    }
  } else {
    const resolvedBaseUrl = getApiBaseUrl(overrideBaseUrl);
    const normalizedPath = trimmedPath.startsWith("/") ? trimmedPath : `/${trimmedPath}`;
    baseTarget = `${resolvedBaseUrl}${normalizedPath}`;
  }

  const queryString = serializeQueryParams(params);
  if (!queryString) {
    return baseTarget;
  }

  const separator = baseTarget.includes("?") ? "&" : "?";
  return `${baseTarget}${separator}${queryString}`;
}
