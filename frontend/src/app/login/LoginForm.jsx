"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/index.js";
import { getLoginFailure } from "@/lib/auth/login-error.js";
import { safeReturnUrl } from "./return-url";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const inputClass = `min-h-[4.8rem] w-full border border-muted-foreground bg-background px-[1.2rem] py-[0.8rem] text-[1.6rem] text-foreground aria-invalid:border-destructive ${focus}`;
const linkClass = `font-semibold text-primary underline underline-offset-4 ${focus}`;

/**
 * Pass the EB-003 provider's sign-in operation from a Client Component once
 * KE-022 is wired. This UI callback takes the form values, resolves only when
 * the provider has established the session, and rejects on failure. The
 * provider owns request mapping, response validation, and session handling.
 */
export default function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailId = useId();
  const passwordId = useId();
  const pending = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;

    const { email, password } = event.currentTarget.elements;
    const address = email.value.trim();
    const validation = {};
    if (!address) validation.email = "Enter your email address.";
    else if (email.validity.typeMismatch)
      validation.email = "Enter a valid email address.";
    if (!password.value) validation.password = "Enter your password.";

    setErrors(validation);
    setMessage("");
    if (validation.email || validation.password) {
      (validation.email ? email : password).focus();
      return;
    }

    const returnTo = safeReturnUrl(searchParams.get("returnTo"));
    pending.current = true;
    setLoading(true);
    try {
      await login({ email: address, password: password.value });
      router.replace(returnTo);
    } catch (error) {
      const failure = getLoginFailure(error);
      setErrors(failure.fieldErrors);
      setMessage(failure.message);
    } finally {
      pending.current = false;
      setLoading(false);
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
          dir="ltr"
          className={inputClass}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? `${emailId}-error` : undefined}
        />
        {errors.email && (
          <p id={`${emailId}-error`} className="text-[1.4rem] text-destructive">
            {errors.email}
          </p>
        )}
      </div>
      <div className="grid gap-[0.4rem]">
        <label htmlFor={passwordId} className="font-semibold">
          Password
        </label>
        <div className="flex min-w-0">
          <input
            id={passwordId}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            className={`${inputClass} min-w-0`}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={
              errors.password ? `${passwordId}-error` : undefined
            }
          />
          <button
            type="button"
            aria-controls={passwordId}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className={`shrink-0 border border-s-0 border-muted-foreground bg-background px-[1.2rem] font-semibold text-primary hover:underline ${focus}`}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        {errors.password && (
          <p
            id={`${passwordId}-error`}
            className="text-[1.4rem] text-destructive"
          >
            {errors.password}
          </p>
        )}
      </div>

      {message && (
        <p
          role="alert"
          className="text-[1.4rem] font-semibold text-destructive"
        >
          {message}
        </p>
      )}
      <p role="status" className="sr-only">
        {loading ? "Signing in…" : ""}
      </p>
      <button
        type="submit"
        className="storefront-state-action disabled:cursor-not-allowed disabled:bg-muted disabled:text-foreground"
        disabled={loading}
        aria-busy={loading}
      >
        {loading ? "Signing in…" : "Sign in"}
      </button>
      <div className="flex flex-wrap justify-between gap-[0.8rem] text-[1.4rem]">
        <Link href="/register" className={linkClass}>
          Register
        </Link>
        <Link href="/forgot-password" className={linkClass}>
          Forgot password?
        </Link>
      </div>
    </form>
  );
}
