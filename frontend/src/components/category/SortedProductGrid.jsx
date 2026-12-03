"use client";

import { useState } from "react";
import ProductGrid from "../ui/ProductGrid";
import { canSortProductPrices, sortProducts } from "./product-sorting";

export function ProductSortControl({
  value,
  onChange,
  disabled = false,
  priceDisabled = false,
}) {
  return (
    <label className="grid min-w-0 gap-4px text-14px font-semibold sm:flex sm:items-center sm:gap-8px">
      Sort by
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="min-h-48px w-full min-w-0 rounded-md border border-muted-foreground bg-background px-8px text-16px font-normal text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:border-border disabled:bg-muted sm:w-auto"
      >
        <option value="default">Default order</option>
        <option value="price-asc" disabled={priceDisabled}>
          Price: Low to High
        </option>
        <option value="price-desc" disabled={priceDisabled}>
          Price: High to Low
        </option>
        <option value="newest" disabled>
          Newest (unavailable)
        </option>
        <option value="name-asc">Name</option>
      </select>
    </label>
  );
}

/** Accepts ProductGrid props with the complete normalized listing. */
export default function SortedProductGrid({
  products,
  status = "ready",
  ...gridProps
}) {
  const [selectedOrder, setOrder] = useState("default");
  const sortable =
    status === "ready" && Array.isArray(products) && products.length > 1;
  const priceSortable = sortable && canSortProductPrices(products);
  const order =
    !priceSortable &&
    (selectedOrder === "price-asc" || selectedOrder === "price-desc")
      ? "default"
      : selectedOrder;

  return (
    <div className="grid min-w-0 gap-16px">
      <div className="min-w-0 sm:justify-self-end">
        <ProductSortControl
          value={order}
          onChange={setOrder}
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
        {...gridProps}
        status={status}
        products={sortable ? sortProducts(products, order) : products}
      />
    </div>
  );
}
