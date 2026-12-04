function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Centralized normalized error thrown by the Lurnexa API client for
 * HTTP failures, network failures, timeouts, aborts, and parse/config errors.
 */
export class ApiError extends Error {
  constructor(message, options = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "ApiError";
    this.status = options.status ?? null;
    this.code = options.code ?? "UNKNOWN_ERROR";
    this.validationErrors = Array.isArray(options.validationErrors)
      ? options.validationErrors
      : [];
    this.details = options.details ?? null;
    this.isNetworkError = Boolean(options.isNetworkError);
    this.isTimeout = Boolean(options.isTimeout);
    this.isAborted = Boolean(options.isAborted);
    this.timestamp = options.timestamp ?? new Date().toISOString();
  }

  /**
   * Returns a plain serializable representation of the normalized error.
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      status: this.status,
      code: this.code,
      validationErrors: this.validationErrors,
      details: this.details,
      isNetworkError: this.isNetworkError,
      isTimeout: this.isTimeout,
      isAborted: this.isAborted,
      timestamp: this.timestamp,
    };
  }
}

/**
 * Checks whether a value is an `ApiError` instance.
 */
export function isApiError(error) {
  return (
    error instanceof ApiError ||
    (isRecord(error) && error.name === "ApiError" && "status" in error)
  );
}

/**
 * Maps an HTTP status code to a normalized machine-readable error code.
 */
export function statusToErrorCode(status, hasValidationErrors = false) {
  if (hasValidationErrors && (status === 400 || status === 422)) {
    return "VALIDATION_ERROR";
  }

  const statusCodeMap = {
    400: "BAD_REQUEST",
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    409: "CONFLICT",
    422: "UNPROCESSABLE_ENTITY",
    429: "RATE_LIMITED",
  };

  if (statusCodeMap[status]) {
    return statusCodeMap[status];
  }

  if (status >= 500 && status <= 599) {
    return "SERVER_ERROR";
  }

  return "HTTP_ERROR";
}

function normalizeValidationArray(items) {
  const normalized = [];

  for (const item of items) {
    if (typeof item === "string" && item.trim()) {
      normalized.push({ message: item.trim() });
      continue;
    }

    if (!isRecord(item)) {
      continue;
    }

    const message =
      typeof item.message === "string" && item.message.trim()
        ? item.message.trim()
        : typeof item.msg === "string" && item.msg.trim()
          ? item.msg.trim()
          : "";

    if (!message) {
      continue;
    }

    let field;
    if (typeof item.field === "string" && item.field.trim()) {
      field = item.field.trim();
    } else if (typeof item.param === "string" && item.param.trim()) {
      field = item.param.trim();
    } else if (Array.isArray(item.path) && item.path.length > 0) {
      field = item.path.map((segment) => String(segment)).join(".");
    }

    const code =
      typeof item.code === "string" && item.code.trim() ? item.code.trim() : undefined;

    normalized.push({
      ...(field !== undefined ? { field } : {}),
      message,
      ...(code !== undefined ? { code } : {}),
    });
  }

  return normalized;
}

function normalizeValidationMap(fieldMap) {
  const normalized = [];

  for (const [field, value] of Object.entries(fieldMap)) {
    if (typeof value === "string" && value.trim()) {
      normalized.push({ field, message: value.trim() });
    } else if (Array.isArray(value)) {
      for (const entry of value) {
        if (typeof entry === "string" && entry.trim()) {
          normalized.push({ field, message: entry.trim() });
        }
      }
    }
  }

  return normalized;
}

/**
 * Extracts normalized validation error entries from common Express, Zod, and REST payloads.
 */
export function extractValidationErrors(payload) {
  if (!isRecord(payload)) {
    return [];
  }

  if (Array.isArray(payload.errors)) {
    return normalizeValidationArray(payload.errors);
  }

  if (Array.isArray(payload.issues)) {
    return normalizeValidationArray(payload.issues);
  }

  if (isRecord(payload.fieldErrors)) {
    return normalizeValidationMap(payload.fieldErrors);
  }

  if (isRecord(payload.errors)) {
    return normalizeValidationMap(payload.errors);
  }

  if (isRecord(payload.error) && Array.isArray(payload.error.issues)) {
    return normalizeValidationArray(payload.error.issues);
  }

  return [];
}

/**
 * Extracts a human-readable error message from a parsed response payload.
 */
export function extractErrorMessage(payload, fallbackMessage, validationErrors = []) {
  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }

  if (isRecord(payload)) {
    if (typeof payload.message === "string" && payload.message.trim()) {
      return payload.message.trim();
    }

    if (
      isRecord(payload.error) &&
      typeof payload.error.message === "string" &&
      payload.error.message.trim()
    ) {
      return payload.error.message.trim();
    }

    if (typeof payload.error === "string" && payload.error.trim()) {
      return payload.error.trim();
    }

    if (typeof payload.detail === "string" && payload.detail.trim()) {
      return payload.detail.trim();
    }

    if (typeof payload.title === "string" && payload.title.trim()) {
      return payload.title.trim();
    }
  }

  if (validationErrors.length > 0) {
    return validationErrors[0].message;
  }

  return fallbackMessage;
}

/**
 * Builds a normalized `ApiError` from an unsuccessful HTTP response.
 */
export function createHttpApiError(status, statusText, payload) {
  const validationErrors = extractValidationErrors(payload);
  const fallbackMessage = statusText
    ? `Request failed with status ${status} (${statusText})`
    : `Request failed with status ${status}`;
  const message = extractErrorMessage(payload, fallbackMessage, validationErrors);

  let backendCode;
  if (isRecord(payload)) {
    if (typeof payload.code === "string" && payload.code.trim()) {
      backendCode = payload.code.trim();
    } else if (
      isRecord(payload.error) &&
      typeof payload.error.code === "string" &&
      payload.error.code.trim()
    ) {
      backendCode = payload.error.code.trim();
    }
  }

  const code = backendCode ?? statusToErrorCode(status, validationErrors.length > 0);

  return new ApiError(message, {
    status,
    code,
    validationErrors,
    details: payload ?? null,
    isNetworkError: false,
    isTimeout: false,
    isAborted: false,
  });
}

/**
 * Normalizes any thrown error (network failure, timeout, abort, or unexpected error)
 * into an `ApiError` instance.
 */
export function normalizeApiError(error) {
  if (isApiError(error)) {
    return error instanceof ApiError
      ? error
      : new ApiError(error.message, {
          status: error.status,
          code: error.code,
          validationErrors: error.validationErrors,
          details: error.details,
          isNetworkError: error.isNetworkError,
          isTimeout: error.isTimeout,
          isAborted: error.isAborted,
          timestamp: error.timestamp,
          cause: error,
        });
  }

  if (error instanceof Error) {
    if (error.name === "TimeoutError") {
      return new ApiError("The request timed out. Please try again.", {
        status: null,
        code: "TIMEOUT_ERROR",
        isTimeout: true,
        cause: error,
      });
    }

    if (error.name === "AbortError") {
      return new ApiError("The request was cancelled.", {
        status: null,
        code: "ABORT_ERROR",
        isAborted: true,
        cause: error,
      });
    }

    if (error instanceof TypeError) {
      return new ApiError(
        "Unable to reach the server. Please check your network connection.",
        {
          status: null,
          code: "NETWORK_ERROR",
          isNetworkError: true,
          details: { originalMessage: error.message },
          cause: error,
        }
      );
    }

    return new ApiError(error.message || "An unexpected error occurred.", {
      status: null,
      code: "UNKNOWN_ERROR",
      cause: error,
    });
  }

  if (typeof error === "string" && error.trim()) {
    return new ApiError(error.trim(), {
      status: null,
      code: "UNKNOWN_ERROR",
      details: error,
    });
  }

  return new ApiError("An unexpected error occurred.", {
    status: null,
    code: "UNKNOWN_ERROR",
    details: error ?? null,
  });
}
