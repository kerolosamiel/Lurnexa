import { getSiteOrigin } from "@/lib/site-origin";

export default function robots() {
  const siteOrigin = getSiteOrigin();
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: siteOrigin ? new URL("/sitemap.xml", siteOrigin).href : undefined,
  };
}
