"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const confirmation =
  "If an account exists for that email, you’ll receive password reset instructions.";
const errors = {
  unavailable:
    "Password reset is currently unavailable. Please try again later.",
  failed: "We couldn’t process your request. Please try again.",
};

/**
 * A client adapter supplies requestReset(email) once KE-027 confirms the
 * endpoint, payload, and error semantics. It must resolve identically for
 * known and unknown accounts and reject only on account-independent errors.
 * The form deliberately ignores the callback's response.
 */
export default function ForgotPasswordForm({ requestReset }) {
  const emailId = useId();
  const pending = useRef(false);
  const [validation, setValidation] = useState("");
  const [status, setStatus] = useState("idle");
  const loading = status === "loading";

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;

    const form = event.currentTarget;
    const email = form.elements.namedItem("email");
    const address = email.value.trim();
    const error = !address
      ? "Enter your email address."
      : email.validity.typeMismatch
        ? "Enter a valid email address."
        : "";

    setValidation(error);
    if (error) {
      setStatus("idle");
      email.focus();
      return;
    }
    if (!requestReset) {
      setStatus("unavailable");
      return;
    }

    pending.current = true;
    setStatus("loading");
    try {
      await requestReset(address);
      form.reset();
      setStatus("success");
    } catch {
      setStatus("failed");
    } finally {
      pending.current = false;
    }
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={submit}
      className="grid gap-[1.6rem] text-[1.6rem]"
    >
      <div className="grid gap-[0.4rem]">
        <label htmlFor={emailId} className="font-semibold">
          Email address
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          required
          readOnly={loading}
          dir="ltr"
          aria-invalid={validation ? true : undefined}
          aria-describedby={validation ? `${emailId}-error` : undefined}
          className={`min-h-[4.8rem] w-full min-w-0 border border-muted-foreground bg-background px-[1.2rem] py-[0.8rem] text-foreground aria-invalid:border-destructive ${focus}`}
        />
        {validation && (
          <p id={`${emailId}-error`} className="text-[1.4rem] text-destructive">
            {validation}
          </p>
        )}
      </div>
      {errors[status] && (
        <p role="alert" className="text-[1.4rem] text-destructive">
          {errors[status]}
        </p>
      )}
      <p
        role="status"
        className={status === "success" ? "text-[1.4rem]" : "sr-only"}
      >
        {status === "success"
          ? confirmation
          : loading
            ? "Sending request…"
            : ""}
      </p>
      <button
        type="submit"
        disabled={loading}
        aria-busy={loading}
        className="storefront-state-action disabled:cursor-not-allowed disabled:bg-muted disabled:text-foreground"
      >
        {loading ? "Sending request…" : "Send reset instructions"}
      </button>
      <Link
        href="/login"
        className={`justify-self-start font-semibold text-primary underline underline-offset-4 ${focus}`}
      >
        Back to sign in
      </Link>
    </form>
  );
}
