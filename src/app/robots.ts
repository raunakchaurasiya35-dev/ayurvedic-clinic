import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";
import { getSettings } from "@/lib/store";
export const revalidate = 3600;
export default async function robots(): Promise<MetadataRoute.Robots> {
  // Cart, checkout, order and search pages carry a noindex tag, so crawlers must be able to open them to see it.
  if (!(await getSettings()).allowIndexing) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }, sitemap: `${SITE}/sitemap.xml`, host: SITE };
}
