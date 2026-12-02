import { Suspense } from "react";
import LoginForm from "./LoginForm";

export const metadata = {
  title: "Sign in | Lurnexa Dental Store",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <main className="storefront-state-page">
      <section
        aria-labelledby="login-title"
        className="grid w-full max-w-[48rem] gap-[2.4rem] border border-border bg-card p-[1.6rem] sm:p-[3.2rem]"
      >
        <header className="grid gap-[0.4rem]">
          <p className="text-[1.4rem] font-semibold text-primary">Lurnexa</p>
          <h1
            id="login-title"
            className="text-[3rem] font-semibold text-primary"
          >
            Sign in
          </h1>
        </header>
        <Suspense fallback={<p role="status">Loading sign-in form…</p>}>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
