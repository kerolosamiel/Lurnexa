"use client";

import EmptyState from "@/components/ui/EmptyState";

/** @param {{ error: Error & { digest?: string }, reset: () => void }} props */
export default function Error({ reset }) {
  return (
    <main className="storefront-state-page">
      <EmptyState
        title={<span role="alert">Something went wrong</span>}
        description="We couldn’t load this page. Please try again."
        action={
          <button
            type="button"
            className="storefront-state-action"
            onClick={reset}
          >
            Try again
          </button>
        }
      />
    </main>
  );
}
