import { abs, SITE } from "@/lib/seo";
import { getPosts, getSettings } from "@/lib/store";
import { x, xmlResponse } from "@/lib/xml";
export const revalidate = 3600;
export async function GET() {
  const [s, posts] = await Promise.all([getSettings(), getPosts()]);
  return xmlResponse(`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${x(s.brandName)}: Ayurveda guide</title><link>${SITE}/blog</link><description>${x(s.seoDescription)}</description><language>en-in</language><atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>${posts.slice(0, 30).map((p) => `<item><title>${x(p.title)}</title><link>${abs(`/blog/${p.slug}`)}</link><guid>${abs(`/blog/${p.slug}`)}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><category>${x(p.category)}</category><description>${x(p.excerpt)}</description></item>`).join("")}</channel></rss>`);
}
