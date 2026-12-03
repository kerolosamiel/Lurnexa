"use client";

import { useSearchParams } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import Badge from "../ui/Badge";
import Card from "../ui/Card";
import ProductGrid from "../ui/ProductGrid";
import { ProductSortControl } from "./SortedProductGrid";
import {
  clearCategoryFilters,
  paginateCategoryProducts,
  readCategoryQuery,
  updateCategoryQuery,
} from "./category-query";
import { filterProducts, getProductFilterOptions } from "./product-filters";
import { canSortProductPrices, sortProducts } from "./product-sorting";

const desktopQuery = "(min-width: 64rem)";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const secondaryButton = `min-h-48px rounded-md border border-primary bg-background px-12px text-14px font-semibold text-primary enabled:hover:bg-card disabled:border-border disabled:bg-muted disabled:text-foreground ${focus}`;

function FilterFields({
  options,
  enabled,
  selected,
  minimum,
  maximum,
  error,
  onBrandChange,
  onPriceChange,
  onPriceCommit,
  onClear,
  canClear,
}) {
  const priceErrorId = useId();

  if (!enabled && !canClear) {
    return (
      <p className="text-14px">Filters are available when products load.</p>
    );
  }

  return (
    <div className="grid gap-16px">
      {enabled && (
        <>
          <fieldset className="min-w-0">
            <legend className="font-semibold">Brand</legend>
            {options.brands.length ? (
              <div className="grid gap-4px">
                {options.brands.map((brand) => (
                  <label
                    key={brand}
                    className="flex min-h-32px cursor-pointer items-center gap-8px text-14px wrap-anywhere"
                  >
                    <input
                      type="checkbox"
                      className={`size-16px shrink-0 accent-primary ${focus}`}
                      checked={selected.includes(brand)}
                      onChange={(event) =>
                        onBrandChange(brand, event.target.checked)
                      }
                    />
                    <bdi>{brand}</bdi>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-14px">
                No brands are available for filtering.
              </p>
            )}
          </fieldset>
          <fieldset className="min-w-0" disabled={!options.currency}>
            <legend className="font-semibold">
              {options.currency ? `Price (${options.currency})` : "Price"}
            </legend>
            <div className="grid gap-8px">
              {[
                ["minPrice", "Minimum price", minimum],
                ["maxPrice", "Maximum price", maximum],
              ].map(([name, label, entry]) => (
                <label key={name} className="grid min-w-0 gap-4px text-14px">
                  {label}
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={entry}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? priceErrorId : undefined}
                    className={`min-h-48px w-full min-w-0 rounded-md border border-muted-foreground bg-background px-8px text-16px disabled:border-border disabled:bg-muted aria-invalid:border-primary ${focus}`}
                    onChange={(event) =>
                      onPriceChange(name, event.target.value)
                    }
                    onBlur={() => onPriceCommit(name)}
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" &&
                        !event.nativeEvent.isComposing
                      ) {
                        event.preventDefault();
                        event.currentTarget.blur();
                      }
                    }}
                  />
                </label>
              ))}
              {error && (
                <p
                  id={priceErrorId}
                  role="alert"
                  className="text-14px font-semibold"
                >
                  {error} Price filters are paused.
                </p>
              )}
              {!options.currency && (
                <p className="text-14px">
                  Price filtering requires prices in a single currency.
                </p>
              )}
            </div>
          </fieldset>
        </>
      )}
      <button
        type="button"
        disabled={!canClear}
        onClick={onClear}
        className={`justify-self-start ${secondaryButton}`}
      >
        Clear filters
      </button>
    </div>
  );
}

function FilterDrawer({ activeCount, desktopHeading, fields, resultSummary }) {
  const [open, setOpen] = useState(false);
  const [direction, setDirection] = useState("ltr");
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia(desktopQuery);
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <div className="lg:hidden">
      <Dialog.Root
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen && trigger.current) {
            setDirection(getComputedStyle(trigger.current).direction);
          }
          setOpen(nextOpen);
        }}
      >
        <Dialog.Trigger
          ref={trigger}
          className={`inline-flex items-center gap-8px ${secondaryButton}`}
        >
          Filters
          {activeCount > 0 && <Badge size="sm">{activeCount} active</Badge>}
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-primary/50" />
          <Dialog.Content
            dir={direction}
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => {
              if (window.matchMedia(desktopQuery).matches) {
                event.preventDefault();
                desktopHeading.current?.focus();
              }
            }}
            className="fixed inset-y-0 end-0 z-50 grid w-full max-w-[36rem] content-start gap-16px overflow-y-auto overscroll-contain border-s border-border bg-background p-16px shadow-lg"
          >
            <div className="flex flex-wrap items-center justify-between gap-8px">
              <Dialog.Title className="text-24px font-semibold text-primary">
                Filters
              </Dialog.Title>
              <Dialog.Close className={secondaryButton}>
                Close filters
              </Dialog.Close>
            </div>
            {resultSummary && (
              <p role="status" className="text-14px">
                {resultSummary}
              </p>
            )}
            <FilterFields {...fields} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function readLocationQuery() {
  return new URLSearchParams(window.location.search);
}

function writeQuery(current, next, method = "pushState") {
  const query = next.toString();
  if (query === current.toString()) return;
  const { pathname, hash } = window.location;
  window.history[method](
    null,
    "",
    `${pathname}${query ? `?${query}` : ""}${hash}`,
  );
}

function changeQuery(changes) {
  const current = readLocationQuery();
  writeQuery(current, updateCategoryQuery(current, changes));
}

// Validate before slicing so paging cannot hide a ProductGrid error.
function canPaginate(products) {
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
        !["h2", "h3", "h4", "h5", "h6"].includes(headingAs)) ||
      ids.has(String(id))
    ) {
      return false;
    }
    ids.add(String(id));
  }
  return true;
}

/** The parent supplies the complete normalized listing and owns retrieval. */
export default function CategoryProducts({ status, products, onRetry }) {
  const params = useSearchParams();
  const query = params.toString();
  const [priceDraft, setPriceDraft] = useState(null);
  if (priceDraft && priceDraft.query !== query) setPriceDraft(null);
  const draft = priceDraft?.query === query ? priceDraft : null;
  const desktopHeading = useRef(null);
  const ready = status === "ready" && Array.isArray(products);
  const enabled = ready && products.length > 0;
  const options = getProductFilterOptions(enabled ? products : []);
  const state = readCategoryQuery(params, options.currency);
  const brands = state.brands.filter((brand) => options.brands.includes(brand));
  const filtered = enabled
    ? filterProducts(products, {
        brands,
        currency: options.currency,
        min: state.min,
        max: state.max,
      })
    : products;
  const pageable = ready && canPaginate(filtered);
  const sortable = pageable && filtered.length > 1;
  const priceSortable = sortable && canSortProductPrices(filtered);
  const order =
    !priceSortable &&
    (state.sort === "price-asc" || state.sort === "price-desc")
      ? "default"
      : state.sort;
  const pagination = pageable
    ? paginateCategoryProducts(sortProducts(filtered, order), state.page)
    : null;
  const page = pagination?.page;
  const totalPages = pagination?.totalPages ?? 0;

  useEffect(() => {
    if (page === undefined) return;
    const current = readLocationQuery();
    if (current.toString() !== query) return;
    writeQuery(current, updateCategoryQuery(current, { page }), "replaceState");
  }, [page, query]);

  const activeCount =
    brands.length + Number(state.min !== null) + Number(state.max !== null);
  const resultSummary = enabled
    ? `${filtered.length} ${filtered.length === 1 ? "product" : "products"}`
    : null;
  const fields = {
    options,
    enabled,
    selected: brands,
    minimum: draft?.minPrice ?? state.minPrice,
    maximum: draft?.maxPrice ?? state.maxPrice,
    error: state.error,
    onBrandChange: (brand, checked) => {
      const current = readLocationQuery();
      const { brands: selected } = readCategoryQuery(current);
      const next = checked
        ? [...selected, brand]
        : selected.filter((item) => item !== brand);
      writeQuery(current, updateCategoryQuery(current, { brands: next }));
    },
    onPriceChange: (name, entry) => setPriceDraft({ query, [name]: entry }),
    onPriceCommit: (name) => {
      if (draft?.[name] === undefined) return;
      const current = readLocationQuery();
      setPriceDraft(null);
      if (current.toString() !== draft.query) return;
      writeQuery(
        current,
        updateCategoryQuery(current, { [name]: draft[name] }),
      );
    },
    onClear: () => {
      const current = readLocationQuery();
      setPriceDraft(null);
      writeQuery(current, clearCategoryFilters(current));
    },
    canClear:
      params.has("brand") ||
      params.has("minPrice") ||
      params.has("maxPrice") ||
      Boolean(draft),
  };

  function movePage(offset) {
    const current = readLocationQuery();
    const { page: requestedPage } = readCategoryQuery(current);
    const currentPage = Math.min(totalPages, requestedPage);
    const nextPage = Math.max(1, Math.min(totalPages, currentPage + offset));
    writeQuery(current, updateCategoryQuery(current, { page: nextPage }));
  }

  return (
    <div className="grid min-w-0 items-start gap-16px lg:grid-cols-[24rem_minmax(0,1fr)]">
      <FilterDrawer
        activeCount={activeCount}
        desktopHeading={desktopHeading}
        fields={fields}
        resultSummary={resultSummary}
      />
      <aside aria-label="Product filters" className="hidden min-w-0 lg:block">
        <Card variant="outline">
          <h2
            ref={desktopHeading}
            tabIndex={-1}
            className={`text-24px font-semibold text-primary ${focus}`}
          >
            Filters
          </h2>
          <FilterFields {...fields} />
        </Card>
      </aside>
      <div className="grid min-w-0 gap-8px">
        {enabled && <h2 className="sr-only">Products</h2>}
        {resultSummary && (
          <p role="status" className="text-14px">
            {resultSummary}
          </p>
        )}
        <div className="min-w-0 sm:justify-self-end">
          <ProductSortControl
            value={order}
            onChange={(sort) => changeQuery({ sort })}
            disabled={!sortable}
            priceDisabled={!priceSortable}
          />
          {sortable && !priceSortable && (
            <p className="mt-4px text-14px">
              Price sorting requires prices in a single currency.
            </p>
          )}
        </div>
        <ProductGrid
          products={pagination?.products ?? filtered}
          status={status}
          onRetry={onRetry}
          columns={3}
        />
        {totalPages > 1 && (
          <nav
            aria-label="Product pagination"
            className="flex flex-wrap items-center justify-center gap-8px"
          >
            <button
              type="button"
              className={secondaryButton}
              disabled={page === 1}
              onClick={() => movePage(-1)}
            >
              Previous
            </button>
            <span aria-current="page" role="status">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className={secondaryButton}
              disabled={page === totalPages}
              onClick={() => movePage(1)}
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
