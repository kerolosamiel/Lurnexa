import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata = {
  title: "Forgot password | Lurnexa Dental Store",
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return (
    <main className="storefront-state-page">
      <section
        aria-labelledby="forgot-password-title"
        className="grid w-full max-w-[48rem] gap-[2.4rem] border border-border bg-card p-[1.6rem] sm:p-[3.2rem]"
      >
        <header className="grid gap-[0.4rem]">
          <p className="text-[1.4rem] font-semibold text-primary">Lurnexa</p>
          <h1
            id="forgot-password-title"
            className="text-[3rem] font-semibold text-primary"
          >
            Forgot password?
          </h1>
          <p className="text-[1.6rem]">
            Enter your email to request password reset instructions.
          </p>
        </header>
        <ForgotPasswordForm />
      </section>
    </main>
  );
}
