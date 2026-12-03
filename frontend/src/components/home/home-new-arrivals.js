/**
 * KE-041's client, response schema, and creation-time sorting contract are
 * unavailable. Confirm the creation field and its format and nullability,
 * or the server's descending creation-time sort and pagination semantics.
 *
 * Use the existing client when available. Prefer confirmed server ordering
 * so the newest products aren't missed across pages. Otherwise sort by real
 * creation timestamps before taking the display subset. Follow the contract
 * for missing timestamps without inferring dates from other fields.
 *
 * Map successful empty results to "empty" and request or contract failures
 * to "error". Once MA-023 is available, pass keyed Product Card children to
 * NewArrivals with status "ready" in newest-first order, using confirmed
 * product routes and approved imagery with appropriate alt text.
 */
export function getHomeNewArrivals() {
  return { status: "unavailable" };
}
