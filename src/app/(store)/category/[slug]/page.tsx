import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Listing, { isFiltered, pageOf, type SP } from "@/components/store/Listing";
import PageHead from "@/components/store/PageHead";
import { Crumbs, FaqList, Html } from "@/components/store/ui";
import { faqLd, meta } from "@/lib/seo";
import { getCategories, getConcerns, getProducts, getRedirect } from "@/lib/store";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
const find = async (slug: string) => (await getCategories()).find((c) => c.slug === slug);

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const c = await find(slug);
  if (!c) return {};
  const n = pageOf(sp);
  const items = (await getProducts()).filter((x) => x.category === c.slug);
  const title = c.seoTitle || c.name;
  return meta({ title: n > 1 ? `${title}, page ${n}` : title, description: c.seoDescription || c.intro, path: `/category/${slug}${n > 1 ? `?page=${n}` : ""}`, image: items[0]?.images[0]?.url, noindex: isFiltered(sp) || !items.length });
}
export default async function Page({ params, searchParams }: P) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const c = await find(slug);
  if (!c) {
    const to = await getRedirect(`/category/${slug}`);
    if (to) permanentRedirect(to);
    notFound();
  }
  const [products, others] = await Promise.all([getProducts(), getConcerns()]);
  return (
    <>
      <Crumbs items={[{ name: "All products", href: "/shop" }, { name: c.name, href: `/category/${slug}` }]} />
      <PageHead title={c.name} intro={c.intro} />
      <Listing items={products.filter((x) => x.category === c.slug)} sp={sp} path={`/category/${slug}`} name={c.name} intro={c.intro} hide="type" />
      {(c.body || c.faqs.length > 0) && (
        <section className="bg-wash">
          <div className="wrap band grid gap-12 lg:grid-cols-2 lg:gap-16">
            {c.body && <Html html={c.body} />}
            {c.faqs.length > 0 && <div><h2 className="mb-5 text-2xl">Common questions</h2><FaqList items={c.faqs} schema={faqLd(c.faqs)} /></div>}
          </div>
        </section>
      )}
      <nav aria-label="Shop by concern" className="wrap py-12">
        <h2 className="text-xl">Shop by concern</h2>
        <ul className="mt-4 flex flex-wrap gap-3">{others.map((o) => <li key={o.slug}><Link href={`/concern/${o.slug}`} className="inline-flex min-h-11 items-center rounded-md border-[1.5px] border-line px-4 font-semibold hover:border-maroon hover:text-maroon">{o.name}</Link></li>)}</ul>
      </nav>
    </>
  );
}
