export function getSiteOrigin() {
  // Set this at build time to the confirmed public production origin.
  const value = process.env.LURNEXA_SITE_URL?.trim();
  if (!value) return undefined;

  // Check the raw shape so URL normalization cannot hide path segments or
  // empty query, fragment, and credential delimiters.
  if (!/^https?:\/\/[^/?#@\\\s]+\/?$/i.test(value)) return undefined;

  try {
    return new URL(value);
  } catch {
    return undefined;
  }
}
