import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import Pic from "@/components/Pic";
import { Crumbs, FaqList, Html, PostCard, ProductCard, SecHead } from "@/components/store/ui";
import { fmtDate, readMinutes, slugify } from "@/lib/format";
import { withToc } from "@/lib/sanitize";
import { faqLd, meta, postLd } from "@/lib/seo";
import { getPosts, getProducts, getRedirect, getSettings } from "@/lib/store";

type P = { params: Promise<{ slug: string }> };
export const revalidate = 3600;
export const generateStaticParams = async () => (await getPosts()).map((p) => ({ slug: p.slug }));
const find = async (slug: string) => (await getPosts()).find((p) => p.slug === slug);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await find((await params).slug);
  return p ? meta({ title: p.seoTitle || p.title, description: p.seoDescription || p.excerpt, path: `/blog/${p.slug}`, image: p.cover, type: "article", publishedTime: p.publishedAt, modifiedTime: p.updatedAt }) : {};
}
export default async function PostPage({ params }: P) {
  const { slug } = await params;
  const p = await find(slug);
  if (!p) {
    const to = await getRedirect(`/blog/${slug}`);
    if (to) permanentRedirect(to);
    notFound();
  }
  const [s, posts, products] = await Promise.all([getSettings(), getPosts(), getProducts()]);
  const { html, toc } = withToc(p.body);
  const shop = p.products.map((x) => products.find((y) => y.slug === x)).filter((x) => !!x).slice(0, 2);
  const more = [...posts.filter((x) => x.category === p.category), ...posts.filter((x) => x.category !== p.category)].filter((x) => x.slug !== slug).slice(0, 3);
  const updated = p.updatedAt && p.updatedAt.slice(0, 10) > p.publishedAt.slice(0, 10) ? p.updatedAt : "";
  return (
    <>
      <JsonLd data={postLd(p, s)} />
      <Crumbs items={[{ name: "Ayurveda guide", href: "/blog" }, { name: p.title, href: `/blog/${p.slug}` }]} />
      <article className="wrap pb-14 pt-6">
        <header className="max-w-4xl">
          {p.category && <Link href={`/blog/topic/${slugify(p.category)}`} className="link">{p.category}</Link>}
          <h1 className="h-page mt-2">{p.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-[#43342f]">{p.excerpt}</p>
          <p className="mt-4 text-[.95rem] text-soft">By {p.author}{p.reviewer && `, reviewed by ${p.reviewer}`}. <time dateTime={p.publishedAt}>{fmtDate(p.publishedAt)}</time>{updated && <>, updated <time dateTime={updated}>{fmtDate(updated)}</time></>}. {readMinutes(p.body)} min read</p>
        </header>
        {p.cover && <Pic src={p.cover} alt={p.coverAlt} width={1400} height={700} priority sizes="(max-width:1344px) 100vw, 1260px" className="mt-7 aspect-[16/9] w-full rounded-card object-cover lg:aspect-[21/8]" />}
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-16">
          <div>
            {toc.length > 2 && <nav aria-label="On this page" className="mb-8 max-w-[44rem] rounded-card bg-wash p-5"><h2 className="text-lg">On this page</h2><ol className="mt-2 list-decimal space-y-1 pl-5">{toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className="hover:text-maroon hover:underline">{t.text}</a></li>)}</ol></nav>}
            <Html html={html} />
            {p.faqs.length > 0 && <section className="mt-12 max-w-[44rem]"><h2 className="mb-4 text-2xl">Quick answers</h2><FaqList items={p.faqs} schema={faqLd(p.faqs)} /></section>}
            <p className="mt-10 max-w-[44rem] rounded-md bg-haldi-soft px-5 py-4 text-[.98rem]">This article is general information, not medical advice. Read our <Link href="/disclaimer" className="link">health disclaimer</Link> before you start a new product.</p>
          </div>
          {shop.length > 0 && <aside aria-label="Products in this article"><div className="lg:sticky lg:top-6"><h2 className="mb-4 text-xl">In this article</h2><ul className="grid grid-cols-2 gap-5 lg:grid-cols-1">{shop.map((x) => <li key={x.slug}><ProductCard p={x} /></li>)}</ul></div></aside>}
        </div>
      </article>
      {more.length > 0 && <section className="bg-wash"><div className="wrap band"><SecHead title="Read next" href="/blog" cta="All articles" /><ul className="grid gap-8 md:grid-cols-3">{more.map((x) => <li key={x.slug}><PostCard p={x} /></li>)}</ul></div></section>}
    </>
  );
}
