import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { off } from "@/lib/format";
import { listLd } from "@/lib/seo";
import { getCategories, getConcerns } from "@/lib/store";
import type { Product } from "@/lib/types";
import ListingControls from "./ListingControls";
import { ProductGrid } from "./ui";

export type SP = Record<string, string | string[] | undefined>;
const PER = 24;
const one = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? "";
export const isFiltered = (sp: SP) => ["sort", "type", "for", "stock", "max"].some((k) => one(sp[k]));
export const pageOf = (sp: SP) => Math.max(1, Math.min(999, parseInt(one(sp.page)) || 1));

const low = (p: Product) => Math.min(...p.variants.map((v) => v.price));
const best = (p: Product) => Math.max(...p.variants.map((v) => off(v.price, v.mrp)));

export default async function Listing({ items, sp, path, name, intro, hide }: { items: Product[]; sp: SP; path: string; name: string; intro: string; hide?: "type" | "for" }) {
  const [categories, concerns] = await Promise.all([getCategories(), getConcerns()]);
  const f = { type: one(sp.type), for: one(sp.for), stock: one(sp.stock), max: Number(one(sp.max)) || 0, sort: one(sp.sort) };
  const list = items.filter((p) => (!f.type || p.category === f.type) && (!f.for || p.concerns.includes(f.for)) && (!f.stock || p.variants.some((v) => v.stock > 0)) && (!f.max || low(p) <= f.max));
  if (f.sort === "low") list.sort((a, b) => low(a) - low(b));
  if (f.sort === "high") list.sort((a, b) => low(b) - low(a));
  if (f.sort === "discount") list.sort((a, b) => best(b) - best(a));
  if (f.sort === "new") list.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  if (f.sort === "rating") list.sort((a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0));
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const page = Math.min(pageOf(sp), pages);
  const href = (n: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (k !== "page" && one(v)) q.set(k, one(v));
    if (n > 1) q.set("page", String(n));
    return `${path}${q.size ? `?${q}` : ""}`;
  };
  const used = (key: "category" | "concerns", slug: string) => items.some((p) => (key === "category" ? p.category === slug : p.concerns.includes(slug)));
  return (
    <div className="wrap pb-14">
      <JsonLd data={listLd({ name, intro, path }, list)} />
      <ListingControls
        count={list.length}
        types={hide === "type" ? [] : categories.filter((c) => used("category", c.slug)).map((c) => [c.slug, c.name])}
        fors={hide === "for" ? [] : concerns.filter((c) => used("concerns", c.slug)).map((c) => [c.slug, c.name])}
      />
      {list.length ? <ProductGrid items={list.slice((page - 1) * PER, page * PER)} as="h2" /> : (
        <div className="rounded-card bg-wash px-6 py-14 text-center"><p className="font-display text-xl font-semibold">{items.length ? "Nothing matches these filters" : "No products here yet"}</p><p className="mt-1 text-soft">{items.length ? "Clear a filter to see more." : "Please check back soon, or see everything we have."}</p><Link href={items.length ? path : "/shop"} className="btn btn-line mt-5">{items.length ? "Clear filters" : "All products"}</Link></div>
      )}
      {pages > 1 && <nav aria-label="Pages" className="mt-10 flex justify-center gap-2">{Array.from({ length: pages }, (_, i) => <Link key={i} href={href(i + 1)} aria-current={i + 1 === page ? "page" : undefined} className="grid size-11 place-items-center rounded-md border border-line font-semibold aria-[current]:bg-maroon aria-[current]:text-white">{i + 1}</Link>)}</nav>}
    </div>
  );
}
