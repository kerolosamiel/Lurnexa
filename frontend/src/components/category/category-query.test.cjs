const assert = require("node:assert/strict");
const test = require("node:test");
const {
  CATEGORY_PAGE_SIZE,
  clearCategoryFilters,
  paginateCategoryProducts,
  readCategoryQuery,
  updateCategoryQuery,
} = require("./category-query.js");
const { filterProducts } = require("./product-filters.js");
const { sortProducts } = require("./product-sorting.js");

test("reads repeated brands, encoded values, decimal prices and valid sort orders", () => {
  const params = new URLSearchParams(
    "brand=North+Star&brand=A%2BB%26Co&brand=%25C3%25A9&brand=North%20Star&brand=%20&minPrice=0&maxPrice=12%2C50&sort=price-desc&page=3",
  );
  assert.deepEqual(readCategoryQuery(params, "USD"), {
    brands: ["North Star", "A+B&Co", "%C3%A9"],
    minPrice: "0",
    maxPrice: "12,50",
    min: 0,
    max: 12.5,
    error: null,
    sort: "price-desc",
    page: 3,
  });

  for (const sort of ["price-asc", "price-desc", "name-asc"]) {
    assert.equal(readCategoryQuery(new URLSearchParams({ sort })).sort, sort);
  }
});

test("defaults missing or invalid sorts and pages to default order and page one", () => {
  const empty = readCategoryQuery(new URLSearchParams(), "USD");
  assert.deepEqual(empty, {
    brands: [],
    minPrice: "",
    maxPrice: "",
    min: null,
    max: null,
    error: null,
    sort: "default",
    page: 1,
  });

  for (const sort of ["", "newest", "constructor", "PRICE-ASC"]) {
    assert.equal(
      readCategoryQuery(new URLSearchParams({ sort })).sort,
      "default",
    );
  }
  for (const page of [
    "",
    "0",
    "-2",
    "2.5",
    "2e1",
    "+2",
    " 2",
    "0x10",
    "9007199254740992",
  ]) {
    assert.equal(readCategoryQuery(new URLSearchParams({ page })).page, 1);
  }
  const page = String(Number.MAX_SAFE_INTEGER);
  assert.equal(
    readCategoryQuery(new URLSearchParams({ page })).page,
    Number(page),
  );
});

test("reuses MA-026 validation for open-ended, invalid and unavailable price bounds", () => {
  const openEnded = readCategoryQuery(
    new URLSearchParams("minPrice=.5"),
    "EUR",
  );
  assert.equal(openEnded.min, 0.5);
  assert.equal(openEnded.max, null);
  assert.equal(openEnded.error, null);

  for (const query of ["minPrice=-1&maxPrice=9", "minPrice=99&maxPrice=9"]) {
    const state = readCategoryQuery(new URLSearchParams(query), "EUR");
    assert.equal(state.min, null);
    assert.equal(state.max, null);
    assert.match(state.error, /price/i);
  }
  const unavailable = readCategoryQuery(
    new URLSearchParams("minPrice=5"),
    null,
  );
  assert.equal(unavailable.minPrice, "5");
  assert.equal(unavailable.min, null);
  assert.equal(unavailable.error, null);
});

test("updates just the requested keys and keeps repeated unrelated parameters", () => {
  const before = new URLSearchParams(
    "brand=Old&minPrice=0&maxPrice=40&sort=name-asc&page=4&tag=x&tag=y",
  );
  const after = updateCategoryQuery(before, {
    brands: ["A+B", "North Star", "A+B", "", null],
    tag: "ignored",
  });

  assert.deepEqual(after.getAll("brand"), ["A+B", "North Star"]);
  assert.match(after.toString(), /brand=A%2BB&brand=North\+Star/);
  assert.deepEqual(after.getAll("tag"), ["x", "y"]);
  assert.equal(after.get("minPrice"), "0");
  assert.equal(after.get("maxPrice"), "40");
  assert.equal(after.get("sort"), "name-asc");
  assert.equal(after.has("page"), false);
  assert.equal(before.get("brand"), "Old");
  assert.equal(before.get("page"), "4");
});

test("resets the page on a price or sort change and omits explicit page one", () => {
  const params = new URLSearchParams(
    "brand=A&minPrice=0&maxPrice=40&sort=name-asc&page=4",
  );
  for (const changes of [
    { minPrice: "5" },
    { maxPrice: "" },
    { sort: "price-asc" },
    { sort: "unknown" },
    { sort: "price-desc", page: 7 },
    { page: 1 },
    { page: -3 },
  ]) {
    assert.equal(updateCategoryQuery(params, changes).has("page"), false);
  }

  assert.equal(
    updateCategoryQuery(params, { maxPrice: "" }).has("maxPrice"),
    false,
  );
  assert.equal(
    updateCategoryQuery(params, { sort: "default" }).has("sort"),
    false,
  );
  assert.equal(
    updateCategoryQuery(params, { sort: "name-asc" }).get("page"),
    "4",
  );
  assert.equal(updateCategoryQuery(params, { page: 2 }).get("page"), "2");
  assert.equal(
    updateCategoryQuery(params, { page: 2 }).get("sort"),
    "name-asc",
  );
});

test("clears only filters and page while preserving sort and unrelated entries", () => {
  const params = new URLSearchParams(
    "brand=A&brand=B&minPrice=0&maxPrice=50&sort=name-asc&page=2&tag=x&tag=y",
  );
  assert.equal(
    clearCategoryFilters(params).toString(),
    "sort=name-asc&tag=x&tag=y",
  );
  assert.deepEqual(params.getAll("brand"), ["A", "B"]);
});

test("clamps oversized pages once the total is known and handles empty results", () => {
  assert.equal(CATEGORY_PAGE_SIZE, 24);
  const products = Array.from({ length: 25 }, (_, index) => index);
  assert.deepEqual(paginateCategoryProducts(products, "99"), {
    page: 2,
    totalPages: 2,
    products: [24],
  });
  assert.equal(paginateCategoryProducts(products, "-9").page, 1);
  assert.equal(
    paginateCategoryProducts(products.slice(0, 24), 2).totalPages,
    1,
  );
  assert.deepEqual(paginateCategoryProducts([], 99), {
    page: 1,
    totalPages: 0,
    products: [],
  });
});

test("slices after filtering and stable sorting across page boundaries", () => {
  const products = Array.from({ length: 52 }, (_, id) => ({
    id,
    brand: id < 50 ? "Keep" : "Exclude",
    price: id === 0 ? 10 : 5,
    currency: "USD",
  }));
  const state = readCategoryQuery(
    new URLSearchParams("brand=Keep&minPrice=5&sort=price-asc&page=2"),
    "USD",
  );
  const sorted = sortProducts(
    filterProducts(products, { ...state, currency: "USD" }),
    state.sort,
  );
  const first = paginateCategoryProducts(sorted, 1);
  const second = paginateCategoryProducts(sorted, state.page);
  const third = paginateCategoryProducts(sorted, 3);

  assert.equal(second.totalPages, 3);
  assert.deepEqual(
    [...first.products, ...second.products, ...third.products].map(
      ({ id }) => id,
    ),
    [...Array.from({ length: 49 }, (_, index) => index + 1), 0],
  );
  assert.equal(first.products.at(-1).id, 24);
  assert.equal(second.products[0].id, 25);
  assert.equal(products[0].id, 0);
});
