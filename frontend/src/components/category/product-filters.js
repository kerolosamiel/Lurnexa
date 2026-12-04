function getBrand(product) {
  return typeof product?.brand === "string" ? product.brand.trim() : "";
}

function getCurrency(product) {
  if (
    !Number.isFinite(product?.price) ||
    product.price < 0 ||
    typeof product.currency !== "string" ||
    !/^[a-z]{3}$/i.test(product.currency)
  ) {
    return null;
  }
  return product.currency.toUpperCase();
}

/** Derive filter options from normalized ProductCard fields only. */
export function getProductFilterOptions(products) {
  const brands = new Set();
  const currencies = new Set();
  for (const product of products) {
    const brand = getBrand(product);
    const currency = getCurrency(product);
    if (brand) brands.add(brand);
    if (currency) currencies.add(currency);
  }
  return {
    brands: [...brands].sort(),
    currency: currencies.size === 1 ? currencies.values().next().value : null,
  };
}

export function getPriceBounds(minimum, maximum, currency) {
  if (!currency) return { min: null, max: null, error: null };

  const min = parsePrice(minimum);
  const max = parsePrice(maximum);
  if (Number.isNaN(min) || Number.isNaN(max)) {
    return { min: null, max: null, error: "Enter prices of zero or more." };
  }
  if (min !== null && max !== null && min > max) {
    return {
      min: null,
      max: null,
      error: "Minimum price must be less than or equal to maximum price.",
    };
  }
  return { min, max, error: null };
}

function parsePrice(value) {
  const text = value.trim();
  if (!text) return null;
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text)) return NaN;
  const price = Number(text.replace(",", "."));
  return Number.isFinite(price) ? price : NaN;
}

export function filterProducts(products, filters) {
  // Preserve invalid collections for ProductGrid's error handling.
  if (!Array.isArray(products)) return products;

  const { brands, currency, min, max } = filters ?? {};
  const selectedBrands = Array.isArray(brands)
    ? brands.filter((brand) => typeof brand === "string" && brand.trim())
    : [];
  const isValidBound = (value) =>
    value == null || (Number.isFinite(value) && value >= 0);
  const hasPriceBounds =
    (min != null || max != null) &&
    isValidBound(min) &&
    isValidBound(max) &&
    (min == null || max == null || min <= max);
  if (!selectedBrands.length && !hasPriceBounds) return products;

  return products.filter((product) => {
    if (selectedBrands.length && !selectedBrands.includes(getBrand(product))) {
      return false;
    }
    return (
      !hasPriceBounds ||
      (currency != null &&
        getCurrency(product) === currency &&
        (min == null || product.price >= min) &&
        (max == null || product.price <= max))
    );
  });
}
