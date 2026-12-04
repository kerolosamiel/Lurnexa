/**
 * Adds a number of days to a Date (or current date).
 * @param {number} days
 * @param {Date|string|number} [baseDate=new Date()]
 * @returns {Date}
 */
function addDays(days, baseDate = new Date()) {
  const date = new Date(baseDate);
  date.setUTCDate(date.getUTCDate() + Number(days));
  return date;
}

/**
 * Adds a number of minutes to a Date (or current date).
 * @param {number} minutes
 * @param {Date|string|number} [baseDate=new Date()]
 * @returns {Date}
 */
function addMinutes(minutes, baseDate = new Date()) {
  const date = new Date(baseDate);
  date.setUTCMinutes(date.getUTCMinutes() + Number(minutes));
  return date;
}

/**
 * Checks whether a given date is in the past relative to now.
 * @param {Date|string|number|null|undefined} dateValue
 * @returns {boolean}
 */
function isExpired(dateValue) {
  if (!dateValue) return false;
  const target = new Date(dateValue);
  if (Number.isNaN(target.getTime())) return true;
  return target.getTime() <= Date.now();
}

/**
 * Checks if `targetDate` falls within `[startDate, endDate]` (inclusive).
 * @param {Date|string|number} [targetDate=new Date()]
 * @param {Date|string|number|null} [startDate]
 * @param {Date|string|number|null} [endDate]
 * @returns {boolean}
 */
function isWithinDateRange(targetDate = new Date(), startDate = null, endDate = null) {
  const current = new Date(targetDate).getTime();
  if (Number.isNaN(current)) return false;

  if (startDate !== null && startDate !== undefined) {
    const start = new Date(startDate).getTime();
    if (Number.isNaN(start) || current < start) return false;
  }

  if (endDate !== null && endDate !== undefined) {
    const end = new Date(endDate).getTime();
    if (Number.isNaN(end) || current > end) return false;
  }

  return true;
}

/**
 * Returns ISO string or null if invalid/empty.
 * @param {Date|string|number|null|undefined} dateValue
 * @returns {string|null}
 */
function toIsoStringOrNull(dateValue) {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

module.exports = {
  addDays,
  addMinutes,
  isExpired,
  isWithinDateRange,
  toIsoStringOrNull,
};
