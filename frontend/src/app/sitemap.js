import { getSiteOrigin } from "@/lib/site-origin";

export default function sitemap() {
  const siteOrigin = getSiteOrigin();
  return siteOrigin ? [{ url: new URL("/", siteOrigin).href }] : [];
}
