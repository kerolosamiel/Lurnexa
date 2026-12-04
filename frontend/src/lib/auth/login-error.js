const GENERIC_LOGIN_MESSAGE = "We couldn’t sign you in. Check your details and try again.";

export function getLoginFailure(error) {
  if (error?.status === 401) {
    return { fieldErrors: {}, message: GENERIC_LOGIN_MESSAGE };
  }

  if (error?.status === 429) {
    return {
      fieldErrors: {},
      message: "Too many sign-in attempts. Please wait a few minutes and try again.",
    };
  }

  if (error?.status === 400) {
    const fieldErrors = {};
    for (const item of error.validationErrors ?? []) {
      if ((item.field === "email" || item.field === "password") && item.message) {
        fieldErrors[item.field] = item.message;
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { fieldErrors, message: "" };
    }

    return {
      fieldErrors: {},
      message: "Please check the sign-in information and try again.",
    };
  }

  if (error?.isNetworkError || error?.isTimeout) {
    return {
      fieldErrors: {},
      message: "Unable to reach the sign-in service. Check your connection and try again.",
    };
  }

  if (typeof error?.status === "number" && error.status >= 500) {
    return {
      fieldErrors: {},
      message: "Sign-in is temporarily unavailable. Please try again shortly.",
    };
  }

  return { fieldErrors: {}, message: GENERIC_LOGIN_MESSAGE };
}