import type { MetadataRoute } from "next";
import { slugify } from "@/lib/format";
import { abs } from "@/lib/seo";
import { getCategories, getConcerns, getPages, getPosts, getProducts, getSettings } from "@/lib/store";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [s, products, cats, cons, posts, pages] = await Promise.all([getSettings(), getProducts(), getCategories(), getConcerns(), getPosts(), getPages()]);
  if (!s.allowIndexing) return [];
  const has = (f: (p: (typeof products)[number]) => boolean) => products.some(f);
  const newest = [...products, ...posts].map((x) => x.updatedAt ?? "").sort().at(-1) || undefined;
  return [
    { url: abs("/"), lastModified: newest },
    ...["/shop", "/bestsellers", "/offers", "/blog", "/consult", "/contact", "/faqs", "/track-order"].map((p) => ({ url: abs(p) })),
    ...cats.filter((c) => has((p) => p.category === c.slug)).map((c) => ({ url: abs(`/category/${c.slug}`), lastModified: c.updatedAt })),
    ...cons.filter((c) => has((p) => p.concerns.includes(c.slug))).map((c) => ({ url: abs(`/concern/${c.slug}`), lastModified: c.updatedAt })),
    ...products.map((p) => ({ url: abs(`/product/${p.slug}`), lastModified: p.updatedAt, images: p.images.map((i) => abs(i.url)) })),
    ...posts.map((p) => ({ url: abs(`/blog/${p.slug}`), lastModified: p.updatedAt, images: p.cover ? [abs(p.cover)] : undefined })),
    ...[...new Set(posts.map((p) => p.category).filter(Boolean))].map((t) => ({ url: abs(`/blog/topic/${slugify(t)}`) })),
    ...pages.map((p) => ({ url: abs(`/${p.slug}`), lastModified: p.updatedAt })),
  ];
}
