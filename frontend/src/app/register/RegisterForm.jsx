"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const inputClass = `min-h-[4.8rem] w-full min-w-0 border border-muted-foreground bg-background px-[1.2rem] py-[0.8rem] text-[1.6rem] text-foreground aria-invalid:border-destructive ${focus}`;

function validate(fields) {
  const errors = {};
  if (!fields.fullName.value.trim()) errors.fullName = "Enter your full name.";
  if (!fields.email.value.trim()) errors.email = "Enter your email address.";
  else if (fields.email.validity.typeMismatch)
    errors.email = "Enter a valid email address.";
  if (!fields.phone.value.trim()) errors.phone = "Enter your phone number.";
  if (!fields.password.value) errors.password = "Enter a password.";
  if (!fields.confirmPassword.value)
    errors.confirmPassword = "Confirm your password.";
  else if (fields.confirmPassword.value !== fields.password.value)
    errors.confirmPassword = "Passwords don’t match.";
  return errors;
}

function Field({ label, password = false, error, description, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const describedBy = [
    description && `${id}-description`,
    error && `${id}-error`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="grid min-w-0 gap-[0.4rem]">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {description && (
        <p id={`${id}-description`} className="text-[1.4rem]">
          {description}
        </p>
      )}
      <div className="flex min-w-0">
        <input
          {...props}
          id={id}
          type={password ? (visible ? "text" : "password") : props.type}
          required
          className={inputClass}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
        />
        {password && (
          <button
            type="button"
            aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
            aria-controls={id}
            className={`shrink-0 border border-s-0 border-muted-foreground bg-background px-[1.2rem] font-semibold text-primary hover:underline ${focus}`}
            onClick={() => setVisible(!visible)}
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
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
 * EB-007 supplies registerAccount when KE-021 is available. It receives the
 * UI form values, maps them to the confirmed contract, resolves after account
 * creation, and rejects on failure. Confirm phone and password rules and any
 * verification step with KE-021 before wiring the form. This form neither
 * reads the API response nor establishes a session.
 */
export default function RegisterForm({ registerAccount }) {
  const router = useRouter();
  const pending = useRef(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;

    const fields = event.currentTarget.elements;
    const validation = validate(fields);
    const firstInvalid = Object.keys(validation)[0];
    setErrors(validation);
    setMessage("");
    if (firstInvalid) {
      fields.namedItem(firstInvalid).focus();
      return;
    }
    if (!registerAccount) {
      setMessage(
        "Registration is currently unavailable. Please try again later.",
      );
      return;
    }

    pending.current = true;
    setLoading(true);
    try {
      await registerAccount({
        fullName: fields.fullName.value.trim(),
        email: fields.email.value.trim(),
        phone: fields.phone.value.trim(),
        password: fields.password.value,
      });
      router.replace("/login");
    } catch {
      pending.current = false;
      setLoading(false);
      setMessage("We couldn’t create your account. Please try again.");
    }
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={submit}
      className="grid gap-[1.6rem] text-[1.6rem]"
    >
      <Field
        label="Full name"
        name="fullName"
        autoComplete="name"
        dir="auto"
        error={errors.fullName}
      />
      <Field
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        dir="ltr"
        error={errors.email}
      />
      <Field
        label="Phone number"
        name="phone"
        type="tel"
        autoComplete="tel"
        dir="ltr"
        error={errors.phone}
      />
      <Field
        label="Password"
        name="password"
        autoComplete="new-password"
        password
        description="For a stronger password, use a long, unique passphrase."
        error={errors.password}
      />
      <Field
        label="Confirm password"
        name="confirmPassword"
        autoComplete="new-password"
        password
        error={errors.confirmPassword}
      />
      {message && (
        <p
          role="alert"
          className="text-[1.4rem] font-semibold text-destructive"
        >
          {message}
        </p>
      )}
      <p role="status" className="sr-only">
        {loading ? "Creating your account…" : ""}
      </p>
      <button
        type="submit"
        className="storefront-state-action disabled:cursor-not-allowed disabled:bg-muted disabled:text-foreground"
        disabled={loading}
        aria-busy={loading}
      >
        {loading ? "Creating your account…" : "Create account"}
      </button>
      <p className="text-[1.4rem]">
        Already have an account?{" "}
        <Link
          href="/login"
          className={`font-semibold text-primary underline underline-offset-4 ${focus}`}
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
