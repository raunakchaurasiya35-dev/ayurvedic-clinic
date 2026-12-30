import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import Pic from "@/components/Pic";
import Hero from "@/components/store/Hero";
import { FaqList, PostCard, ProductGrid, ProductRail, SecHead, Stars } from "@/components/store/ui";
import { fmtDate } from "@/lib/format";
import { faqLd, meta } from "@/lib/seo";
import { getBanners, getCategories, getConcerns, getFaqs, getPosts, getProducts, getReviews, getSettings } from "@/lib/store";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return meta({ title: s.seoTitle, absolute: true, description: s.seoDescription, path: "/", image: s.ogImage });
}

export default async function Home() {
  const [s, hero, promo, categories, concerns, products, reviews, posts, faqs] = await Promise.all([getSettings(), getBanners("hero"), getBanners("promo"), getCategories(), getConcerns(), getProducts(), getReviews(), getPosts(), getFaqs()]);
  const best = products.filter((p) => p.isBestseller).slice(0, 8);
  const deals = products.filter((p) => p.isDeal).slice(0, 10);
  const shown = new Set([...best, ...deals].map((p) => p.slug));
  const fresh = [...products.filter((p) => p.isNew), ...products.filter((p) => !p.isNew && !shown.has(p.slug))].slice(0, 4);
  const homeFaqs = faqs.filter((f) => f.onHome).slice(0, 8);

  const render: Record<string, (t: string, x: string) => React.ReactNode> = {
    categories: (t, x) => categories.length > 0 && (
      <section className="wrap band">
        <SecHead title={t} text={x} href="/shop" cta="All products" />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`} className="group relative grid aspect-[4/5] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-card p-3 text-white sm:p-4 lg:aspect-[3/5]" style={{ background: c.color }}>
                <div className="relative z-10">
                  <h3 className="break-words text-[clamp(.9rem,4vw,1.15rem)] leading-[1.08]">{c.name}</h3>
                  <p className="mt-1 text-[.85rem] leading-snug text-white/90 sm:text-[.93rem]">{c.tagline}</p>
                </div>
                {c.image && <Pic src={c.image} alt="" width={400} height={600} sizes="(max-width:768px) 40vw, 200px" className={c.image.includes("-cut") ? "h-full w-full object-contain object-bottom transition-transform duration-300 group-hover:-translate-y-2" : "h-full w-full object-cover"} />}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ),
    bestsellers: (t, x) => best.length > 0 && <section className="wrap band"><SecHead title={t} text={x} href="/bestsellers" /><ProductGrid items={best} /></section>,
    concerns: (t, x) => concerns.length > 0 && (
      <section className="bg-wash">
        <div className="wrap band">
          <SecHead title={t} text={x} href="/consult" cta="Not sure? Ask us" />
          <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {concerns.map((c) => (
              <li key={c.slug}>
                <Link href={`/concern/${c.slug}`} className="group block">
                  <div className="grid aspect-[16/9] place-items-center overflow-hidden rounded-card" style={{ background: c.color }}>
                    {c.image && (c.image.includes("-cut")
                      ? <Pic src={c.image} alt="" width={400} height={600} sizes="200px" className="h-44 w-auto object-contain transition-transform duration-300 group-hover:-translate-y-1.5" />
                      : <Pic src={c.image} alt="" width={800} height={450} sizes="(max-width:640px) 100vw, 420px" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />)}
                  </div>
                  <h3 className="mt-3 text-xl group-hover:text-maroon">{c.name}</h3>
                  <p className="text-soft">{c.tagline}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
    promo: () => promo.length > 0 && (
      <section className="wrap band">
        <div className={`grid gap-5 ${promo.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {promo.slice(0, 4).map((b) => (
            <div key={b.id} className={`grid overflow-hidden rounded-card sm:grid-cols-[1.15fr_1fr] ${b.textTone === "light" ? "text-white" : ""}`} style={{ background: b.background }}>
              <div className="flex flex-col items-start p-6 lg:p-8">
                {b.eyebrow && <p className="mb-2 font-semibold">{b.eyebrow}</p>}
                <h2 className="text-[1.7rem] lg:text-[2rem]">{b.title}</h2>
                <p className="mb-6 mt-3">{b.text}</p>
                {b.ctaLabel && <Link href={b.ctaHref} className="btn btn-gold mt-auto">{b.ctaLabel}</Link>}
              </div>
              {b.image && <Pic src={b.image} alt={b.alt} width={700} height={700} sizes="(max-width:640px) 100vw, 320px" className="order-first aspect-[16/9] size-full object-cover sm:order-last sm:aspect-auto" />}
            </div>
          ))}
        </div>
      </section>
    ),
    deals: (t, x) => deals.length > 0 && <section className="bg-haldi-soft"><div className="wrap band"><SecHead title={t} text={x} href="/offers" cta="All offers" />{deals.length > 4 ? <ProductRail items={deals} label={t} /> : <ProductGrid items={deals} />}</div></section>,
    about: () => (
      <section className="wrap band grid items-center gap-8 md:grid-cols-2 lg:gap-16">
        <Pic src={s.aboutImage} alt="" width={1000} height={756} sizes="(max-width:768px) 100vw, 640px" className="aspect-[4/3] w-full rounded-card object-cover" />
        <div><h2 className="h-sec">{s.aboutTitle}</h2><p className="mt-4 max-w-xl text-lg">{s.aboutText}</p><div className="mt-6 flex flex-wrap gap-3"><Link href="/about" className="btn btn-line">About us</Link><Link href="/contact" className="btn text-maroon hover:underline">Find the shop</Link></div></div>
      </section>
    ),
    reviews: (t, x) => reviews.length > 0 && (
      <section className="bg-wash"><div className="wrap band"><SecHead title={t} text={x} />
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reviews.slice(0, 6).map((r) => {
            const p = products.find((y) => y.slug === r.product);
            return <li key={r.id} className="flex flex-col rounded-card bg-white p-6"><Stars value={r.rating} />{r.title && <h3 className="mt-3 text-lg">{r.title}</h3>}<p className="mt-2 line-clamp-6">{r.text}</p><p className="mt-auto pt-4 text-[.95rem] text-soft"><strong className="text-ink">{r.name}</strong>{r.city && `, ${r.city}`}. {fmtDate(r.createdAt)}{p && <><br /><Link className="link" href={`/product/${p.slug}`}>{p.name}</Link></>}</p></li>;
          })}
        </ul></div></section>
    ),
    new: (t, x) => fresh.length > 0 && <section className="wrap band"><SecHead title={t} text={x} href="/shop" cta="All products" /><ProductGrid items={fresh} /></section>,
    blog: (t, x) => posts.length > 0 && <section className="bg-wash"><div className="wrap band"><SecHead title={t} text={x} href="/blog" cta="All articles" /><ul className="grid gap-8 md:grid-cols-3">{posts.slice(0, 3).map((p) => <li key={p.slug}><PostCard p={p} /></li>)}</ul></div></section>,
    faqs: (t, x) => homeFaqs.length > 0 && (
      <section className="wrap band grid gap-6 lg:grid-cols-[1fr_1.9fr] lg:gap-14">
        <div><h2 className="h-sec">{t}</h2><p className="mt-3 text-soft">{x || "Can't find yours? Call or message us and we'll answer."}</p><Link href="/faqs" className="link mt-4 inline-block">All questions</Link></div>
        <FaqList items={homeFaqs} schema={faqLd(homeFaqs)} />
      </section>
    ),
  };

  return (
    <>
      <Hero slides={hero} />
      <section className="border-b border-line">
        <div className="wrap grid gap-6 py-7 lg:grid-cols-[1.1fr_1.6fr] lg:items-center lg:gap-14 lg:py-9">
          <div><h1 className="text-[clamp(1.5rem,2.6vw,2rem)]">{s.homeHeading}</h1><p className="mt-2 text-soft">{s.homeIntro}</p></div>
          {s.usps.length > 0 && <ul className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">{s.usps.slice(0, 4).map((u) => <li key={u.title}><p className="font-display text-[1.08rem] font-semibold leading-tight text-maroon">{u.title}</p><p className="mt-1 text-[.95rem] leading-snug text-soft">{u.text}</p></li>)}</ul>}
        </div>
      </section>
      {s.homeSections.filter((x) => x.enabled && render[x.key]).map((x) => <Fragment key={x.key}>{render[x.key](x.title, x.text)}</Fragment>)}
    </>
  );
}
