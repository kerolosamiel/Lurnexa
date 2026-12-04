/**
 * Storefront adapter for KE-035. The endpoint, response schema, category
 * route pattern, homepage selection/order, and approved image sources are
 * unavailable in this checkout.
 *
 * Once confirmed, return { status: "ready", categories } with exactly four
 * ordered records. Normalize each to a unique, stable id, the category name,
 * a verified internal href, and an approved imageSrc (a local asset or a
 * validated HTTPS URL). These fields are the view model, not an API schema.
 * Return "empty" for a successful response with no records and "error" for
 * fetch failures or responses that cannot supply the four complete records.
 */
export function getHomeCategories() {
  return { status: "unavailable" };
}
