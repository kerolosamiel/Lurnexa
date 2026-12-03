/**
 * Home adapter for KE-041. The API client, endpoint, response shape, featured
 * selection and order, product route pattern, and approved image sources
 * are unavailable in this checkout.
 *
 * Once confirmed, use the existing client. Map a successful empty result to
 * "empty" and request failures or invalid responses to "error". When MA-023
 * is available, HomeFeaturedProducts should map a nonempty result to keyed
 * Product Card children for FeaturedProducts with status "ready". Use the
 * real product IDs, confirmed routes, and fields supported by both KE-041
 * and MA-023, including approved images with appropriate alt text.
 */
export function getHomeFeaturedProducts() {
  return { status: "unavailable" };
}
