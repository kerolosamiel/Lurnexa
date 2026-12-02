import RegisterForm from "./RegisterForm";

export const metadata = {
  title: "Create an account | Lurnexa Dental Store",
  robots: { index: false },
};

export default function RegisterPage() {
  return (
    <main className="storefront-state-page">
      <section
        aria-labelledby="register-title"
        className="grid w-full max-w-[48rem] gap-[2.4rem] border border-border bg-card p-[1.6rem] sm:p-[3.2rem]"
      >
        <header className="grid gap-[0.4rem]">
          <p className="text-[1.4rem] font-semibold text-primary">Lurnexa</p>
          <h1
            id="register-title"
            className="text-[3rem] font-semibold text-primary"
          >
            Create an account
          </h1>
        </header>
        <RegisterForm />
      </section>
    </main>
  );
}
