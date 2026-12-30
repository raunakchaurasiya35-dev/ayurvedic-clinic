import Link from "next/link";
import { ProductGrid } from "@/components/store/ui";
import { getProducts } from "@/lib/store";
export default async function NotFound() {
  const p = (await getProducts()).filter((x) => x.isBestseller).slice(0, 4);
  return (
    <div className="wrap band">
      <h1 className="h-page">We can&apos;t find that page</h1>
      <p className="mt-3 max-w-xl text-lg">The link may be old, or the product may have been taken off the shelf. Search for it, or start from one of these.</p>
      <form action="/search" className="mt-6 flex max-w-xl gap-2"><label htmlFor="nf" className="sr-only">Search</label><input id="nf" name="q" type="search" placeholder="What were you looking for?" className="field" /><button className="btn btn-main">Search</button></form>
      <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2"><Link className="link" href="/shop">All products</Link><Link className="link" href="/blog">Ayurveda guide</Link><Link className="link" href="/track-order">Track order</Link><Link className="link" href="/contact">Contact us</Link></p>
      {p.length > 0 && <div className="mt-12"><h2 className="h-sec mb-6">Bestsellers</h2><ProductGrid items={p} /></div>}
    </div>
  );
}
