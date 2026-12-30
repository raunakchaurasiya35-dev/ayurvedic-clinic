import { inr, showPhone } from "@/lib/format";
import { abs } from "@/lib/seo";
import { getCategories, getConcerns, getPages, getPosts, getProducts, getSettings } from "@/lib/store";
export const revalidate = 3600;
export async function GET() {
  const [s, products, cats, cons, posts, pages] = await Promise.all([getSettings(), getProducts(), getCategories(), getConcerns(), getPosts(), getPages()]);
  const l = (n: string, p: string, d: string) => `- [${n}](${abs(p)}): ${d}`;
  const body = [`# ${s.brandName}`, "", `> ${s.seoDescription}`, "", `Shop address: ${[s.street, s.city, s.state].join(", ")}, India. Phone and WhatsApp: ${showPhone(s.phone)}. ${s.freeShippingAbove ? `Delivery is free on orders of ${inr(s.freeShippingAbove)} and above.` : ""} Delivery time: ${s.deliveryEstimate}.`, "", "## Products", ...products.map((p) => l(p.name, `/product/${p.slug}`, `${p.variants.map((v) => `${v.label} ${inr(v.price)}`).join(", ")}. ${p.shortDescription}`)), "", "## Categories", ...cats.map((c) => l(c.name, `/category/${c.slug}`, c.intro)), "", "## Health concerns", ...cons.map((c) => l(c.name, `/concern/${c.slug}`, c.intro)), "", "## Guides", ...posts.map((p) => l(p.title, `/blog/${p.slug}`, p.excerpt)), "", "## Policies and company", ...pages.map((p) => l(p.title, `/${p.slug}`, p.intro)), ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
