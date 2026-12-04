import Link from "next/link";
import EmptyState from "@/components/ui/EmptyState";

export const metadata = {
  title: "Access denied | Lurnexa Storefront",
  robots: { index: false },
};

export default function Forbidden() {
  return (
    <main className="storefront-state-page">
      <EmptyState
        title="403 — Access denied"
        description="You don’t have access to this page. You can return to the storefront."
        action={
          <Link href="/" className="storefront-state-action">
            Back to home
          </Link>
        }
      />
    </main>
  );
}
