const assert = require("node:assert/strict");
const test = require("node:test");
const {
  filterProducts,
  getPriceBounds,
  getProductFilterOptions,
} = require("./product-filters.js");

const products = [
  { brand: " Alpha ", price: 0, currency: "usd" },
  { brand: "Beta", price: 12.5, currency: "USD" },
  { brand: "Alpha", price: 20, currency: "USD" },
  { brand: "Gamma", price: 9, currency: "USD" },
  { brand: "Beta" },
  { brand: 42, price: -1, currency: "USD" },
  null,
];

test("derives distinct brands and a comparable currency from display fields", () => {
  assert.deepEqual(getProductFilterOptions(products), {
    brands: ["Alpha", "Beta", "Gamma"],
    currency: "USD",
  });
  assert.equal(getProductFilterOptions([]).currency, null);
  assert.equal(
    getProductFilterOptions([...products, { price: 10, currency: "EUR" }])
      .currency,
    null,
  );
});

test("combines multiple brands with inclusive price bounds", () => {
  const currency = "USD";
  const brands = ["Alpha", "Beta"];
  assert.deepEqual(
    filterProducts(products, { brands, currency, min: null, max: null }),
    [products[0], products[1], products[2], products[4]],
  );
  assert.deepEqual(
    filterProducts(products, { brands, currency, min: 0, max: 12.5 }),
    [products[0], products[1]],
  );
  assert.deepEqual(
    filterProducts(products, { brands: [], currency, min: 20, max: null }),
    [products[2]],
  );
  assert.deepEqual(
    filterProducts(products, { brands: [], currency, min: null, max: 0 }),
    [products[0]],
  );
  assert.equal(
    filterProducts(products, { brands: [], currency, min: null, max: null }),
    products,
  );
});

test("accepts open-ended and decimal prices and pauses invalid ranges", () => {
  assert.deepEqual(getPriceBounds("0", "12,5", "USD"), {
    min: 0,
    max: 12.5,
    error: null,
  });
  assert.deepEqual(getPriceBounds("", ".5", "USD"), {
    min: null,
    max: 0.5,
    error: null,
  });
  for (const [min, max] of [
    ["-1", ""],
    ["bad", ""],
    ["9".repeat(400), ""],
    ["20", "10"],
  ]) {
    const bounds = getPriceBounds(min, max, "USD");
    assert.equal(bounds.min, null);
    assert.equal(bounds.max, null);
    assert.ok(bounds.error);
  }
  assert.deepEqual(getPriceBounds("10", "20", null), {
    min: null,
    max: null,
    error: null,
  });
});

test("active price bounds exclude missing prices and invalid or different currencies", () => {
  const items = [
    products[1],
    { brand: "Beta", price: 12.5, currency: "EUR" },
    { brand: "Beta", price: 12.5 },
    { brand: "Beta", price: 12.5, currency: "US" },
    { brand: "Beta", currency: "USD" },
    products[5],
    null,
  ];
  const range = { brands: [], min: 0, max: 12.5 };
  assert.deepEqual(filterProducts(items, { ...range, currency: "USD" }), [
    products[1],
  ]);
  assert.deepEqual(filterProducts(items, { ...range, currency: null }), []);
});

test("brand filtering still applies when invalid ranges or mixed currencies pause price filtering", () => {
  const items = [...products, { brand: "Beta", price: 10, currency: "EUR" }];
  const mixedCurrency = getProductFilterOptions(items).currency;
  for (const [maximum, currency] of [
    ["10", "USD"],
    ["30", mixedCurrency],
  ]) {
    assert.deepEqual(
      filterProducts(items, {
        brands: ["Beta"],
        currency,
        ...getPriceBounds("20", maximum, currency),
      }),
      [products[1], products[4], items.at(-1)],
    );
  }
});

test("preserves invalid collections so the caller can render the error state", () => {
  const inactive = { brands: [], currency: null, min: null, max: null };
  const active = { brands: ["Beta"], currency: "USD", min: 0, max: 12.5 };
  for (const collection of [
    null,
    undefined,
    {},
    "products",
    new Set(products),
  ]) {
    assert.equal(filterProducts(collection, inactive), collection);
    assert.equal(filterProducts(collection, active), collection);
  }
  const empty = [];
  assert.equal(filterProducts(empty, inactive), empty);
  assert.deepEqual(filterProducts(empty, active), []);
});

test("missing and malformed filter options are safe", () => {
  for (const filters of [
    undefined,
    null,
    false,
    "filters",
    {},
    { brands: "Beta" },
    { brands: [null, 42, " "] },
  ]) {
    assert.equal(filterProducts(products, filters), products);
  }
  assert.deepEqual(filterProducts(products, { currency: "USD", max: 0 }), [
    products[0],
  ]);
  for (const bounds of [
    { min: -1, max: 10 },
    { min: NaN, max: 10 },
    { min: "0", max: 10 },
    { min: 20, max: 10 },
    { min: 0, max: Infinity },
  ]) {
    assert.deepEqual(
      filterProducts(products, {
        brands: [false, "Beta"],
        currency: "USD",
        ...bounds,
      }),
      [products[1], products[4]],
    );
  }
});
