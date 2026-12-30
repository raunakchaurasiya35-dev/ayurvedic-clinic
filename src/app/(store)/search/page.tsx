import type { Metadata } from "next";
import Link from "next/link";
import PageHead from "@/components/store/PageHead";
import { PostCard, ProductGrid, SecHead } from "@/components/store/ui";
import { getPosts, getProducts, searchProducts } from "@/lib/store";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = ((Array.isArray(raw) ? raw[0] : raw) ?? "").trim().slice(0, 80);
  const [hits, posts, all] = await Promise.all([searchProducts(q), getPosts(), getProducts()]);
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const articles = words.length ? posts.filter((p) => words.every((w) => `${p.title} ${p.excerpt} ${p.tags.join(" ")}`.toLowerCase().includes(w))).slice(0, 3) : [];
  return (
    <>
      <PageHead title={q ? `Results for “${q}”` : "Search"} intro={q ? `${hits.length} product${hits.length === 1 ? "" : "s"} found` : "Type a product, herb or concern."}>
        <form action="/search" className="mt-5 flex max-w-xl gap-2"><label htmlFor="q" className="sr-only">Search</label><input id="q" name="q" type="search" defaultValue={q} className="field" /><button className="btn btn-main">Search</button></form>
      </PageHead>
      <div className="wrap pb-14">
        {hits.length > 0 ? <ProductGrid items={hits} as="h2" /> : q ? (
          <><p className="mb-10 max-w-xl">Check the spelling or try a simpler word, such as “amla” or “joint”. You can also <Link href="/consult" className="link">ask us</Link>.</p><SecHead title="Bestsellers" href="/shop" cta="All products" /><ProductGrid items={all.filter((p) => p.isBestseller).slice(0, 4)} /></>
        ) : null}
        {articles.length > 0 && <div className="mt-14"><SecHead title="Articles" /><ul className="grid gap-8 md:grid-cols-3">{articles.map((p) => <li key={p.slug}><PostCard p={p} /></li>)}</ul></div>}
      </div>
    </>
  );
}
