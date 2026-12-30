import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Banknote, RotateCcw, Truck } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import { ReviewForm } from "@/components/store/forms";
import { BuyBox, Gallery } from "@/components/store/product";
import { Crumbs, FaqList, Html, PostCard, ProductGrid, SecHead, Stars } from "@/components/store/ui";
import { clip, fmtDate, inr } from "@/lib/format";
import { faqLd, meta, productLd } from "@/lib/seo";
import { getCategories, getConcerns, getPosts, getProduct, getProducts, getRedirect, getReviews, getSettings } from "@/lib/store";

type P = { params: Promise<{ slug: string }> };
export const revalidate = 3600;
export const generateStaticParams = async () => (await getProducts()).map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return meta({ title: p.seoTitle || `${p.name} ${p.variants[0].label}`, description: p.seoDescription || clip(p.shortDescription, 155), path: `/product/${p.slug}`, image: p.images[0]?.url });
}

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) {
    const to = await getRedirect(`/product/${slug}`);
    if (to) permanentRedirect(to);
    notFound();
  }
  const [s, cats, cons, all, posts, reviews] = await Promise.all([getSettings(), getCategories(), getConcerns(), getProducts(), getPosts(), getReviews(slug)]);
  const cat = cats.find((c) => c.slug === p.category);
  const related = [
    ...p.related.map((r) => all.find((x) => x.slug === r)).filter((x) => !!x),
    ...all.filter((x) => !p.related.includes(x.slug) && (x.category === p.category || x.concerns.some((c) => p.concerns.includes(c)))),
    ...all.filter((x) => !p.related.includes(x.slug) && x.category !== p.category && !x.concerns.some((c) => p.concerns.includes(c))),
  ].filter((x) => x.slug !== p.slug).slice(0, 4);
  const about = posts.filter((x) => x.products.includes(p.slug));
  const articles = about.length ? [...about, ...posts.filter((x) => !about.includes(x))].slice(0, 3) : [];
  const facts: [string, string | undefined][] = [["Form", p.form], ["Pack sizes", p.variants.map((v) => v.label).join(", ")], ["Storage", p.storage], ["Manufactured by", p.manufacturer], ["Manufacturing licence", p.licenceNo], ["Country of origin", p.countryOfOrigin], ["Sold by", [s.legalName || s.brandName, s.city].join(", ")], ["Product code", p.variants.map((v) => v.sku).filter(Boolean).join(", ")]];
  const promise = [
    { I: Truck, t: s.freeShippingAbove > 0 ? `Free delivery on orders of ${inr(s.freeShippingAbove)} and above` : `Delivery ${inr(s.shippingFee)}`, x: `Arrives in ${s.deliveryEstimate}` },
    ...(s.codEnabled ? [{ I: Banknote, t: "Cash on delivery", x: s.codFee ? `${inr(s.codFee)} handling charge` : "Pay when the parcel arrives" }] : []),
    ...(s.returnDays ? [{ I: RotateCcw, t: `${s.returnDays}-day returns`, x: "On sealed products, or if anything arrives damaged" }] : []),
  ];
  return (
    <>
      <JsonLd data={productLd(p, s, cat, reviews)} />
      <Crumbs items={[...(cat ? [{ name: cat.name, href: `/category/${cat.slug}` }] : [{ name: "All products", href: "/shop" }]), { name: p.name, href: `/product/${p.slug}` }]} />
      <div className="wrap grid gap-8 pb-12 pt-5 lg:grid-cols-[1.08fr_1fr] lg:gap-14">
        <Gallery images={p.images} name={p.name} />
        <div>
          <h1 className="h-page">{p.name}</h1>
          <p className="mt-2 text-lg text-soft">{p.hindiName && <span lang="hi">{p.hindiName}. </span>}{p.subtitle}</p>
          {!!p.ratingCount && <a href="#reviews" className="mt-2 inline-block hover:underline"><Stars value={p.ratingAvg!} count={p.ratingCount} /></a>}
          <p className="my-5 max-w-xl">{p.shortDescription}</p>
          <BuyBox slug={p.slug} name={p.name} variants={p.variants} whatsapp={s.whatsapp} paused={s.ordersPaused ? s.pausedMessage : ""} />
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {promise.map(({ I, t, x }) => <li key={t} className="flex gap-3.5 py-3"><I size={22} className="mt-0.5 shrink-0 text-maroon" aria-hidden /><p><strong className="font-semibold">{t}</strong><span className="block text-[.95rem] text-soft">{x}</span></p></li>)}
          </ul>
          <p className="mt-4 text-[.95rem]">Good for: {p.concerns.map((c) => cons.find((x) => x.slug === c)).filter((x) => !!x).map((c, i) => <span key={c.slug}>{i > 0 && ", "}<Link href={`/concern/${c.slug}`} className="link">{c.name}</Link></span>)}</p>
        </div>
      </div>

      <section className="bg-wash">
        <div className="wrap band grid gap-6 md:grid-cols-2">
          <div className="rounded-card bg-white p-6 lg:p-8"><h2 className="text-2xl">How to take it</h2><p className="mt-3">{p.dosage}</p></div>
          <div className="rounded-card bg-haldi-soft p-6 lg:p-8"><h2 className="text-2xl">Who should be careful</h2><p className="mt-3">{p.precautions}</p></div>
        </div>
      </section>

      <div className="wrap band grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <div>
          <h2 className="h-sec mb-4">About {p.name}</h2>
          <Html html={p.description} />
          {p.benefits.length > 0 && <><h3 className="mt-9 text-xl">Why people choose it</h3><ul className="mt-3 max-w-[44rem] list-disc space-y-1.5 pl-5 marker:text-maroon">{p.benefits.map((b) => <li key={b}>{b}</li>)}</ul></>}
        </div>
        <div>
          {p.ingredients.length > 0 && <><h2 className="text-2xl">What goes into it</h2><dl className="mt-3 border-t border-line">{p.ingredients.map((i) => <div key={i.name} className="border-b border-line py-3"><dt className="font-semibold">{i.name}</dt>{i.note && <dd className="text-soft">{i.note}</dd>}</div>)}</dl></>}
          <h2 className="mt-9 text-2xl">Product details</h2>
          <dl className="mt-3 border-t border-line text-[.98rem]">{facts.filter((f) => f[1]).map(([k, v]) => <div key={k} className="grid grid-cols-[9.5rem_1fr] gap-3 border-b border-line py-2.5"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </div>

      {p.faqs.length > 0 && <section className="wrap band grid gap-6 !pt-0 lg:grid-cols-[1fr_1.9fr] lg:gap-14"><h2 className="h-sec">Questions about {p.name}</h2><FaqList items={p.faqs} schema={faqLd(p.faqs)} /></section>}

      <section id="reviews" className="scroll-mt-6 border-t border-line">
        <div className="wrap band grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <div>
            <h2 className="h-sec">Reviews</h2>
            {reviews.length ? (
              <><p className="mt-3"><Stars value={p.ratingAvg!} count={p.ratingCount} /></p>
              <ul className="mt-5 divide-y divide-line border-t border-line">{reviews.slice(0, 20).map((r) => <li key={r.id} className="py-5"><Stars value={r.rating} />{r.title && <h3 className="mt-2 text-lg">{r.title}</h3>}<p className="mt-1.5 max-w-[44rem]">{r.text}</p><p className="mt-2 text-[.95rem] text-soft">{r.name}{r.city && `, ${r.city}`}. {fmtDate(r.createdAt)}{r.verified && <strong className="font-semibold text-leaf">. Verified purchase</strong>}</p></li>)}</ul></>
            ) : <p className="mt-3 text-soft">No reviews yet. If you have used {p.name}, yours would be the first.</p>}
          </div>
          <details className="group h-fit rounded-card bg-wash p-6"><summary className="btn btn-line w-full group-open:mb-6">Write a review</summary><ReviewForm product={p.slug} name={p.name} /></details>
        </div>
      </section>

      {articles.length > 0 && <section className="bg-wash"><div className="wrap band"><SecHead title="Read before you buy" /><ul className="grid gap-8 md:grid-cols-3">{articles.map((a) => <li key={a.slug}><PostCard p={a} /></li>)}</ul></div></section>}
      {related.length > 0 && <section className="wrap band"><SecHead title="You may also need" href="/shop" cta="All products" /><ProductGrid items={related} /></section>}
    </>
  );
}
