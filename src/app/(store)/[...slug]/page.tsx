import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Pic from "@/components/Pic";
import PageHead from "@/components/store/PageHead";
import { Crumbs, Html } from "@/components/store/ui";
import { fmtDate } from "@/lib/format";
import { meta } from "@/lib/seo";
import { getPages, getRedirect } from "@/lib/store";

/** Pages written in the admin (About, policies, anything new) live at /their-address. Old links are redirected; everything else is a 404. */
type P = { params: Promise<{ slug: string[] }> };
export const revalidate = 3600;
export const generateStaticParams = async () => (await getPages()).map((p) => ({ slug: [p.slug] }));
const find = async (slug: string[]) => (slug.length === 1 ? (await getPages()).find((p) => p.slug === slug[0]) : undefined);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await find((await params).slug);
  return p ? meta({ title: p.seoTitle || p.title, description: p.seoDescription || p.intro, path: `/${p.slug}`, image: p.image || undefined }) : { title: "Page not found", robots: { index: false } };
}
export default async function Page({ params }: P) {
  const { slug } = await params;
  const p = await find(slug);
  if (!p) {
    const to = await getRedirect(`/${slug.join("/")}`);
    if (to) permanentRedirect(to);
    notFound();
  }
  return (
    <><Crumbs items={[{ name: p.title, href: `/${p.slug}` }]} /><PageHead title={p.title} intro={p.intro} />
      <div className={`wrap pb-16 ${p.image ? "grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16" : ""}`}>
        <div><Html html={p.body} />{p.footerGroup === "policies" && p.updatedAt && <p className="mt-10 text-soft">Last updated {fmtDate(p.updatedAt)}</p>}</div>
        {p.image && <Pic src={p.image} alt="" width={800} height={1000} sizes="(max-width:1024px) 100vw, 500px" className="order-first aspect-[4/3] w-full rounded-card object-cover lg:order-last lg:aspect-[4/5]" />}
      </div></>
  );
}
