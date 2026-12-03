"use client";

import Card from "./Card";
import EmptyState from "./EmptyState";
import ProductCard from "./ProductCard";

const layouts = {
  2: {
    columns: "sm:grid-cols-2 lg:grid-cols-2",
    imageSizes: "(min-width: 40rem) 50vw, 100vw",
  },
  3: {
    columns: "sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3",
    imageSizes: "(min-width: 48rem) 33vw, (min-width: 40rem) 50vw, 100vw",
  },
  4: {
    columns: "sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
    imageSizes:
      "(min-width: 64rem) 25vw, (min-width: 48rem) 33vw, (min-width: 40rem) 50vw, 100vw",
  },
};

function getLayout(columns) {
  return columns === 2 || columns === 3 ? layouts[columns] : layouts[4];
}

function GridList({ columns, children, decorative = false }) {
  return (
    <ul
      role="list"
      aria-hidden={decorative || undefined}
      className={`grid min-w-0 auto-rows-fr grid-cols-1 gap-16px ${getLayout(columns).columns}`}
    >
      {children}
    </ul>
  );
}

/** Render decorative placeholders. Counts outside 1–100 fall back to four. */
export function ProductGridSkeleton({ count = 4, columns = 4 }) {
  const placeholderCount =
    Number.isInteger(count) && count >= 1 && count <= 100 ? count : 4;

  return (
    <>
      <p role="status" className="sr-only">
        Loading products…
      </p>
      <GridList columns={columns} decorative>
        {Array.from({ length: placeholderCount }, (_, index) => (
          <li key={index} className="min-w-0">
            <Card
              variant="outline"
              className="h-full grid-rows-[auto_1fr_auto] motion-safe:[&>div]:animate-pulse"
            >
              <div className="aspect-square w-full rounded-md bg-card" />
              <div className="grid content-start justify-items-start gap-4px">
                <div className="h-24px w-3/4 rounded-sm bg-muted" />
                <div className="h-16px w-1/2 rounded-sm bg-muted" />
                <div className="h-24px w-1/3 rounded-sm bg-muted" />
                <div className="h-16px w-1/4 rounded-sm bg-muted" />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-8px">
                <div className="h-48px rounded-md bg-muted" />
                <div className="size-48px rounded-md bg-muted" />
              </div>
            </Card>
          </li>
        ))}
      </GridList>
    </>
  );
}

function hasValidProducts(products) {
  if (!Array.isArray(products)) return false;

  const ids = new Set();
  for (const product of products) {
    if (!product || typeof product !== "object") return false;
    const { id, name, brand, headingAs } = product;
    const validId =
      (typeof id === "string" && id.trim()) || Number.isSafeInteger(id);
    if (
      !validId ||
      typeof name !== "string" ||
      !name.trim() ||
      (brand != null && typeof brand !== "string") ||
      (headingAs !== undefined &&
        !["h2", "h3", "h4", "h5", "h6"].includes(headingAs))
    ) {
      return false;
    }
    const key = String(id);
    if (ids.has(key)) return false;
    ids.add(key);
  }
  return true;
}

function ProductGridError({ onRetry }) {
  return (
    <EmptyState
      title={<span role="alert">Products could not be loaded</span>}
      description={onRetry ? "Please try again." : "Please check back later."}
      action={
        onRetry && (
          <button
            type="button"
            className="storefront-state-action"
            onClick={() => onRetry()}
          >
            Try again
          </button>
        )
      }
    />
  );
}

/**
 * Ready results require an array of normalized ProductCard props with unique,
 * stable string or integer IDs. An empty array is a successful empty result.
 * The parent owns fetching, status transitions, retry outcomes, and all card
 * callbacks. Pass retry callbacks that handle request failures and update status.
 * Supply function props from a client parent.
 *
 * @param {{
 *   products?: Array<Parameters<typeof ProductCard>[0] & { id: string | number }>,
 *   status?: "ready" | "loading" | "error" | "unavailable",
 *   columns?: 2 | 3 | 4,
 *   skeletonCount?: number,
 *   onRetry?: () => void | Promise<void>,
 * }} props The grid uses one column on mobile, two at sm, up to three at md,
 * and the requested number at lg. Skeleton counts outside 1–100 use four.
 */
export default function ProductGrid({
  products,
  status = "ready",
  columns = 4,
  skeletonCount,
  onRetry,
}) {
  if (status === "loading") {
    return <ProductGridSkeleton count={skeletonCount} columns={columns} />;
  }

  if (status === "unavailable") {
    return (
      <EmptyState
        title="Products unavailable"
        description="Product browsing is currently unavailable."
      />
    );
  }

  if (status !== "ready" || !hasValidProducts(products)) {
    return (
      <ProductGridError
        onRetry={typeof onRetry === "function" ? onRetry : undefined}
      />
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        title="No products found"
        description="There are no products to display right now."
      />
    );
  }

  const { imageSizes } = getLayout(columns);
  return (
    <GridList columns={columns}>
      {products.map(({ id, ...cardProps }) => (
        <li key={id} className="min-w-0">
          <ProductCard imageSizes={imageSizes} {...cardProps} />
        </li>
      ))}
    </GridList>
  );
}
