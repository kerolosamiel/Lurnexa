"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const linkClass = `justify-self-start font-semibold text-primary underline underline-offset-4 ${focus}`;

function validate(password, confirmation) {
  return {
    password: password ? "" : "Enter your new password.",
    confirmation: !confirmation
      ? "Confirm your new password."
      : confirmation !== password
        ? "Passwords don’t match."
        : "",
  };
}

function PasswordField({ name, label, error, readOnly }) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className="grid min-w-0 gap-[0.4rem]">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="flex min-w-0">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required
          readOnly={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`min-h-[4.8rem] w-full min-w-0 border border-muted-foreground bg-background px-[1.2rem] py-[0.8rem] text-foreground aria-invalid:border-destructive ${focus}`}
        />
        <button
          type="button"
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-controls={id}
          className={`shrink-0 border border-s-0 border-muted-foreground bg-background px-[1.2rem] font-semibold text-primary hover:underline ${focus}`}
          onClick={() => setVisible(!visible)}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-[1.4rem] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * KE-027 must supply the link format, token extraction, password policy,
 * endpoint and payload, and success/error semantics before wiring this form.
 * readResetToken(searchParams) returns the opaque token or undefined.
 * resetPassword(token, password) maps the confirmed API outcome to the UI's
 * "changed" or "invalid-link" result (including expired links). It rejects
 * for other failures. These are local adapter values, not API response fields.
 */
export default function ResetPasswordForm({ readResetToken, resetPassword }) {
  const searchParams = useSearchParams();
  const pending = useRef(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const configured = Boolean(readResetToken && resetPassword);
  const token = configured ? readResetToken(searchParams) : undefined;
  const loading = status === "loading";

  async function submit(event) {
    event.preventDefault();
    if (pending.current || !token) return;

    const form = event.currentTarget;
    const password = form.elements.namedItem("password");
    const confirmation = form.elements.namedItem("confirmation");
    const nextErrors = validate(password.value, confirmation.value);
    setErrors(nextErrors);
    if (nextErrors.password || nextErrors.confirmation) {
      setStatus("idle");
      (nextErrors.password ? password : confirmation).focus();
      return;
    }

    pending.current = true;
    setStatus("loading");
    try {
      const outcome = await resetPassword(token, password.value);
      if (outcome === "changed" || outcome === "invalid-link") {
        form.reset();
        setStatus(outcome);
      } else {
        setStatus("failed");
      }
    } catch {
      setStatus("failed");
    } finally {
      pending.current = false;
    }
  }

  if (status === "changed") {
    return (
      <div className="grid gap-[1.6rem] text-[1.6rem]">
        <p role="status">Your password has been changed.</p>
        <Link href="/login" className={linkClass}>
          Back to sign in
        </Link>
      </div>
    );
  }

  if (!configured || !token || status === "invalid-link") {
    const message = !configured
      ? "Password reset is currently unavailable. Please try again later."
      : status === "invalid-link"
        ? "This reset link is invalid or has expired."
        : "This reset link is incomplete.";

    return (
      <div className="grid gap-[1.6rem] text-[1.6rem]">
        <p role="alert">{message}</p>
        <Link href="/forgot-password" className={linkClass}>
          Request a new reset link
        </Link>
      </div>
    );
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={submit}
      className="grid gap-[1.6rem] text-[1.6rem]"
    >
      <PasswordField
        name="password"
        label="New password"
        error={errors.password}
        readOnly={loading}
      />
      <PasswordField
        name="confirmation"
        label="Confirm password"
        error={errors.confirmation}
        readOnly={loading}
      />
      {status === "failed" && (
        <p role="alert" className="text-[1.4rem] text-destructive">
          We couldn’t reset your password. Please try again.
        </p>
      )}
      <p role="status" className="sr-only">
        {loading ? "Resetting password…" : ""}
      </p>
      <button
        type="submit"
        disabled={loading}
        aria-busy={loading}
        className="storefront-state-action disabled:cursor-not-allowed disabled:bg-muted disabled:text-foreground"
      >
        {loading ? "Resetting password…" : "Reset password"}
      </button>
    </form>
  );
}
