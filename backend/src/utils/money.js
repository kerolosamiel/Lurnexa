function toNumber(value) {
  if (value === null || value === undefined || value === '') {
    return 0;
  }

  let num;
  if (typeof value === 'object' && typeof value.toNumber === 'function') {
    num = value.toNumber();
  } else if (typeof value === 'object' && typeof value.toString === 'function') {
    num = Number(value.toString());
  } else {
    num = Number(value);
  }

  if (!Number.isFinite(num)) {
    throw new TypeError(`Invalid money value: ${value}`);
  }

  return num;
}

/**
 * Rounds a numeric/string/Decimal value to exactly 2 decimal places.
 */
function roundMoney(value) {
  const num = toNumber(value);
  const normalized = Number(num.toFixed(8));
  return Math.round((normalized + Number.EPSILON) * 100) / 100;
}

/**
 * Formats a money value as a fixed 2-decimal string (e.g., "1450.00").
 */
function formatMoney(value) {
  return roundMoney(value).toFixed(2);
}

/**
 * Safely sums an array of money values and rounds the final total to 2 decimals.
 */
function sumMoney(values = []) {
  const total = values.reduce((acc, item) => acc + toNumber(item), 0);
  return roundMoney(total);
}

module.exports = {
  roundMoney,
  formatMoney,
  sumMoney,
};
