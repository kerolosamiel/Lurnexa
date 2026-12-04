const nameCollator = new Intl.Collator("en", { sensitivity: "accent" });

function getPriceCurrency(product) {
  const currency = product?.currency;
  const price = product?.price;
  return Number.isFinite(price) &&
    price >= 0 &&
    typeof currency === "string" &&
    /^[a-z]{3}$/i.test(currency)
    ? currency.toUpperCase()
    : null;
}

function getPrice(product) {
  return getPriceCurrency(product) ? product.price : null;
}

export function canSortProductPrices(products) {
  if (!Array.isArray(products)) return false;

  let currency = null;
  for (const product of products) {
    const next = getPriceCurrency(product);
    if (next === null) continue;
    if (currency !== null && next !== currency) return false;
    currency = next;
  }
  return currency !== null;
}

function getName(product) {
  return typeof product?.name === "string" ? product.name.trim() || null : null;
}

function compareOptional(left, right, compare) {
  if (left === null) return right === null ? 0 : 1;
  if (right === null) return -1;
  return compare(left, right);
}

/**
 * Sort a complete normalized listing without changing the source array.
 * Price ordering requires one currency. Equal values and missing values
 * retain their relative order from the supplied listing.
 */
export function sortProducts(products, order) {
  if (!Array.isArray(products) || products.length < 2) return products;

  if (order === "price-asc" || order === "price-desc") {
    if (!canSortProductPrices(products)) return products;

    const compare =
      order === "price-asc"
        ? (left, right) => left - right
        : (left, right) => right - left;
    return [...products].sort((a, b) =>
      compareOptional(getPrice(a), getPrice(b), compare),
    );
  }

  switch (order) {
    case "name-asc":
      return [...products].sort((a, b) =>
        compareOptional(getName(a), getName(b), nameCollator.compare),
      );
    default:
      return products;
  }
}
