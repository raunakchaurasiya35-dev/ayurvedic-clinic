import Link from "next/link";
import { ChevronDown, Star } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import Pic from "@/components/Pic";
import { crumbsLd, type Crumb } from "@/lib/seo";
import { fmtDate, inr, off } from "@/lib/format";
import type { Faq, Post, Product } from "@/lib/types";
import { AddButton } from "./product";

export function Crumbs({ items }: { items: Crumb[] }) {
  const all = [{ name: "Home", href: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="wrap pt-4 text-[.95rem] text-soft">
      <JsonLd data={crumbsLd(all)} />
      <ol className="flex flex-wrap gap-x-2">
        {all.map((c, i) => (
          <li key={c.href} className="flex gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {i === all.length - 1 ? <span aria-current="page" className="text-ink">{c.name}</span> : <Link href={c.href} className="hover:text-maroon hover:underline">{c.name}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SecHead({ title, text, href, cta }: { title: string; text?: string; href?: string; cta?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
      <div><h2 className="h-sec">{title}</h2>{text && <p className="mt-1.5 text-soft">{text}</p>}</div>
      {href && <Link href={href} className="link">{cta ?? "See all"}</Link>}
    </div>
  );
}

export function Stars({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[.95rem]">
      <span className="inline-flex" role="img" aria-label={`${value} out of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={15} aria-hidden className={n <= Math.round(value) ? "fill-haldi text-[#c98a00]" : "text-[#cbbdb5]"} />)}</span>
      {count !== undefined && <span className="text-soft">{value} ({count})</span>}
    </span>
  );
}

export function Price({ price, mrp, big, from }: { price: number; mrp: number; big?: boolean; from?: boolean }) {
  const d = off(price, mrp);
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 tabular-nums ${big ? "text-3xl" : "text-lg"}`}>
      {from && <span className="text-base text-soft">From</span>}
      <span className="font-display font-bold">{inr(price)}</span>
      {d > 0 && <><span className="sr-only">was</span><s className={`text-soft ${big ? "text-xl" : "text-[.95rem]"}`}>{inr(mrp)}</s><span className={`font-semibold text-leaf ${big ? "text-lg" : "text-[.95rem]"}`}>{d}% off</span></>}
    </p>
  );
}

export function ProductCard({ p, priority, as: H = "h3" }: { p: Product; priority?: boolean; as?: "h2" | "h3" }) {
  const v = p.variants.find((x) => x.stock > 0) ?? p.variants[0];
  const sold = v.stock < 1;
  return (
    <article className="group flex h-full flex-col">
      <Link href={`/product/${p.slug}`} className="relative block overflow-hidden rounded-card bg-wash" tabIndex={-1} aria-hidden>
        <Pic src={p.images[0]?.url ?? ""} alt="" width={600} height={600} priority={priority} sizes="(max-width:640px) 48vw, (max-width:1024px) 33vw, 320px" className={`aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${sold ? "opacity-60 grayscale" : ""}`} />
        {sold ? <Tag>Sold out</Tag> : p.isBestseller ? <Tag gold>Bestseller</Tag> : p.isNew ? <Tag>New</Tag> : null}
      </Link>
      <div className="flex flex-1 flex-col pt-3">
        <H className="text-[1.08rem] font-semibold leading-snug"><Link href={`/product/${p.slug}`} className="hover:text-maroon">{p.name}</Link></H>
        <p className="text-[.95rem] text-soft">{v.label}</p>
        {!!p.ratingCount && <div className="mt-1"><Stars value={p.ratingAvg!} count={p.ratingCount} /></div>}
        <div className="mt-auto pt-2"><Price price={v.price} mrp={v.mrp} from={p.variants.length > 1} /></div>
        <AddButton line={{ slug: p.slug, variantId: v.id, qty: 1 }} name={p.name} soldOut={sold} options={p.variants.length > 1} className="mt-3 w-full" />
      </div>
    </article>
  );
}
const Tag = ({ children, gold }: { children: React.ReactNode; gold?: boolean }) => <span className={`absolute left-2.5 top-2.5 rounded px-2 py-0.5 text-sm font-semibold ${gold ? "bg-haldi text-ink" : "bg-ink text-white"}`}>{children}</span>;

export const ProductGrid = ({ items, as }: { items: Product[]; as?: "h2" | "h3" }) => (
  <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">{items.map((p, i) => <li key={p.slug}><ProductCard p={p} priority={i < 2} as={as} /></li>)}</ul>
);
export const ProductRail = ({ items, label }: { items: Product[]; label: string }) => (
  <ul className="rail" tabIndex={0} aria-label={label}>{items.map((p) => <li key={p.slug}><ProductCard p={p} /></li>)}</ul>
);

export function FaqList({ items, schema }: { items: Faq[]; schema?: object }) {
  return (
    <div className="border-t border-line">
      {schema && <JsonLd data={schema} />}
      {items.map((f, i) => (
        <details key={f.question} open={i === 0} className="group border-b border-line">
          <summary className="flex min-h-14 items-center justify-between gap-4 py-3 text-[1.08rem] font-semibold hover:text-maroon"><h3 className="font-sans text-[1em] font-semibold leading-snug tracking-normal">{f.question}</h3><ChevronDown size={20} aria-hidden className="shrink-0 transition-transform group-open:rotate-180" /></summary>
          <p className="max-w-[44rem] pb-5 text-[#43342f]">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function PostCard({ p, as: H = "h3" }: { p: Post; as?: "h2" | "h3" }) {
  return (
    <article className="group flex h-full flex-col">
      <Link href={`/blog/${p.slug}`} className="overflow-hidden rounded-card bg-wash" tabIndex={-1} aria-hidden>
        <Pic src={p.cover} alt="" width={720} height={450} sizes="(max-width:768px) 100vw, 400px" className="aspect-[8/5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
      </Link>
      <p className="mt-3 text-[.95rem] text-soft">{p.category}, {fmtDate(p.publishedAt)}</p>
      <H className="mt-1 text-xl leading-snug"><Link href={`/blog/${p.slug}`} className="hover:text-maroon">{p.title}</Link></H>
      <p className="mt-2 text-soft">{p.excerpt}</p>
    </article>
  );
}
export const Html = ({ html, className = "" }: { html: string; className?: string }) => <div className={`prose-shop ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
