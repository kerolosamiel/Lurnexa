import { Suspense } from "react";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata = {
  title: "Reset password | Lurnexa Dental Store",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <main className="storefront-state-page">
      <section
        aria-labelledby="reset-password-title"
        className="grid w-full max-w-[48rem] gap-[2.4rem] border border-border bg-card p-[1.6rem] sm:p-[3.2rem]"
      >
        <header className="grid gap-[0.4rem]">
          <p className="text-[1.4rem] font-semibold text-primary">Lurnexa</p>
          <h1
            id="reset-password-title"
            className="text-[3rem] font-semibold text-primary"
          >
            Reset password
          </h1>
        </header>
        <Suspense fallback={<p role="status">Loading password reset…</p>}>
          <ResetPasswordForm />
        </Suspense>
      </section>
    </main>
  );
}
