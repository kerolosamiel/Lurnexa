/**
 * KE-037's endpoint, response schema, brand ID and slug fields, logo source
 * field, and brand page route format are unavailable in this checkout.
 *
 * Once confirmed, use the existing API client and map the response to
 * { status: "ready", brands } for a nonempty selection. Each view record
 * needs a unique stable id, display name, verified internal href, and
 * approved logoSrc. Use a local asset or a validated HTTPS URL supplied by
 * the confirmed source. These are view fields and do not define the API.
 *
 * Return "empty" for a successful response with no brands and "error"
 * for request failures or responses that cannot be safely mapped.
 */
export function getHomeBrands() {
  return { status: "unavailable" };
}
