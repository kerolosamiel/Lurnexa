const assert = require("node:assert/strict");
const test = require("node:test");
const { canSortProductPrices, sortProducts } = require("./product-sorting.js");

const products = Object.freeze([
  { name: "zeta", price: 12.5, currency: "USD" },
  { name: "alpha", price: 12.5, currency: "usd" },
  { name: "Beta", price: 0, currency: "USD" },
  { name: "ALPHA", price: 4, currency: "USD" },
]);

test("sorts numeric prices in both directions, with stable ties", () => {
  assert.deepEqual(sortProducts(products, "price-asc"), [
    products[2],
    products[3],
    products[0],
    products[1],
  ]);
  assert.deepEqual(sortProducts(products, "price-desc"), [
    products[0],
    products[1],
    products[3],
    products[2],
  ]);
});

test("places missing and invalid prices last in their original order", () => {
  const invalid = [
    {},
    { price: "1", currency: "USD" },
    { price: -1, currency: "USD" },
    { price: Infinity, currency: "USD" },
    { price: 1 },
    { price: 1, currency: "US" },
    null,
  ];
  const input = [invalid[0], products[0], ...invalid.slice(1), products[2]];
  assert.deepEqual(sortProducts(input, "price-asc"), [
    products[2],
    products[0],
    ...invalid,
  ]);
  assert.deepEqual(sortProducts(input, "price-desc"), [
    products[0],
    products[2],
    ...invalid,
  ]);
});

test("keeps the source order when price comparison is unavailable", () => {
  const mixed = [...products, { name: "gamma", price: 2, currency: "EUR" }];
  const unknown = [{ price: 4 }, { price: 2, currency: "EU" }];
  assert.equal(canSortProductPrices(products), true);
  for (const items of [mixed, unknown]) {
    assert.equal(canSortProductPrices(items), false);
    assert.equal(sortProducts(items, "price-asc"), items);
    assert.equal(sortProducts(items, "price-desc"), items);
  }
  assert.deepEqual(sortProducts(mixed, "name-asc"), [
    products[1],
    products[3],
    products[2],
    mixed[4],
    products[0],
  ]);
});

test("sorts names case-insensitively and keeps missing names last", () => {
  const invalid = [{}, { name: " " }, { name: 12 }, null];
  const input = [invalid[0], ...products, ...invalid.slice(1)];
  assert.deepEqual(sortProducts(input, "name-asc"), [
    products[1],
    products[3],
    products[2],
    products[0],
    ...invalid,
  ]);
});

test("sorting is deterministic and leaves the original array unchanged", () => {
  const input = [...products];
  const first = sortProducts(input, "name-asc");
  assert.notEqual(first, input);
  assert.deepEqual(sortProducts(input, "name-asc"), first);
  assert.deepEqual(input, products);
});

test("preserves empty or invalid collections and unrecognized orders", () => {
  const empty = [];
  assert.equal(sortProducts(empty, "price-asc"), empty);
  assert.equal(sortProducts(null, "name-asc"), null);
  for (const order of [undefined, null, "default", "invalid", "constructor"]) {
    assert.equal(sortProducts(products, order), products);
  }
});
