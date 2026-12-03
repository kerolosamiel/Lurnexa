import { getPriceBounds } from "./product-filters.js";

export const CATEGORY_PAGE_SIZE = 24;

const sortOrders = new Set(["price-asc", "price-desc", "name-asc"]);

function normalizeBrands(values) {
  const brands = new Set();
  for (const value of values) {
    if (typeof value !== "string") continue;
    const brand = value.trim();
    if (brand) brands.add(brand);
  }
  return [...brands];
}

function normalizePrice(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeSort(value) {
  return sortOrders.has(value) ? value : "default";
}

function normalizePage(value) {
  const page =
    typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

/** Keep price text for the inputs alongside the bounds MA-026 can apply. */
export function readCategoryQuery(params, currency) {
  const minPrice = normalizePrice(params.get("minPrice"));
  const maxPrice = normalizePrice(params.get("maxPrice"));
  return {
    brands: normalizeBrands(params.getAll("brand")),
    minPrice,
    maxPrice,
    ...getPriceBounds(minPrice, maxPrice, currency),
    sort: normalizeSort(params.get("sort")),
    page: normalizePage(params.get("page")),
  };
}

function setOrDelete(params, key, value) {
  if (value) params.set(key, value);
  else params.delete(key);
}

/** Apply explicit changes to a copy. Filter and sort changes reset the page. */
export function updateCategoryQuery(params, changes) {
  const next = new URLSearchParams(params);
  const current = readCategoryQuery(params);
  let resetPage = false;

  if (Object.hasOwn(changes, "brands")) {
    const brands = normalizeBrands(changes.brands);
    const previous = new Set(current.brands);
    resetPage =
      brands.length !== previous.size ||
      brands.some((brand) => !previous.has(brand));
    next.delete("brand");
    for (const brand of brands) next.append("brand", brand);
  }

  for (const key of ["minPrice", "maxPrice"]) {
    if (!Object.hasOwn(changes, key)) continue;
    const value = normalizePrice(changes[key]);
    resetPage ||= value !== current[key];
    setOrDelete(next, key, value);
  }

  if (Object.hasOwn(changes, "sort")) {
    const sort = normalizeSort(changes.sort);
    resetPage ||= sort !== current.sort;
    setOrDelete(next, "sort", sort === "default" ? "" : sort);
  }

  if (resetPage || Object.hasOwn(changes, "page")) {
    const page = resetPage ? 1 : normalizePage(changes.page);
    setOrDelete(next, "page", page === 1 ? "" : String(page));
  }

  return next;
}

export function clearCategoryFilters(params) {
  return updateCategoryQuery(params, {
    brands: [],
    minPrice: "",
    maxPrice: "",
    page: 1,
  });
}

/** Slice the complete filtered and sorted result without changing its order. */
export function paginateCategoryProducts(products, requestedPage) {
  const totalPages = Math.ceil(products.length / CATEGORY_PAGE_SIZE);
  if (totalPages === 0) return { page: 1, totalPages, products: [] };

  const page = Math.min(normalizePage(requestedPage), totalPages);
  const start = (page - 1) * CATEGORY_PAGE_SIZE;
  return {
    page,
    totalPages,
    products: products.slice(start, start + CATEGORY_PAGE_SIZE),
  };
}
