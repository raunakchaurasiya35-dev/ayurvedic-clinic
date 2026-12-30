"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Menu, Package, Phone, Search, ShoppingBag, X } from "lucide-react";
import Pic from "@/components/Pic";
import { inr, showPhone, telHref } from "@/lib/format";
import { useCart } from "./cart";

export type NavLink = { name: string; href: string; tagline: string; image: string; color: string };
type Props = { brand: string; logo: string; phone: string; announcements: string[]; categories: NavLink[]; concerns: NavLink[] };
type Hit = { slug: string; name: string; label: string; price: number; image: string };

function SearchBox({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [show, setShow] = useState(false);
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ac = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ac.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then(setHits)
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [q]);
  const go = () => {
    setShow(false);
    onDone?.();
  };
  const open = show && q.trim().length > 1 && hits.length > 0;
  return (
    <form
      ref={box}
      role="search"
      action="/search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.trim()) return;
        router.push(`/search?q=${encodeURIComponent(q.trim())}`);
        go();
      }}
      onBlur={(e) => !box.current?.contains(e.relatedTarget) && setShow(false)}
      onKeyDown={(e) => e.key === "Escape" && setShow(false)}
    >
      <label className="sr-only" htmlFor={autoFocus ? "q-m" : "q-d"}>Search products</label>
      <input id={autoFocus ? "q-m" : "q-d"} name="q" type="search" autoComplete="off" autoFocus={autoFocus} value={q} onFocus={() => setShow(true)} onChange={(e) => { setQ(e.target.value); setShow(true); }} placeholder="Search triphala, hair oil, digestion…" className="field !rounded-full !pl-5 !pr-12" />
      <button className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-maroon" aria-label="Search"><Search size={20} /></button>
      {open && (
        <ul className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-line bg-white shadow-xl">
          {hits.map((h) => (
            <li key={h.slug}>
              <Link href={`/product/${h.slug}`} onClick={go} className="flex items-center gap-3 px-3 py-2 hover:bg-wash">
                <Pic src={h.image} alt="" width={48} height={48} className="size-12 rounded object-cover" />
                <span className="min-w-0 flex-1 truncate font-medium">{h.name}<span className="block text-sm font-normal text-soft">{h.label}</span></span>
                <span className="font-semibold tabular-nums">{inr(h.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

function Mega({ label, items, all }: { label: string; items: NavLink[]; all: [string, string] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = `menu-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div
      ref={ref}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      onBlur={(e) => !ref.current?.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          ref.current?.querySelector("button")?.focus();
        }
      }}
    >
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 py-3 font-semibold hover:text-maroon">
        {label} <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <div id={id} hidden={!open} className="absolute inset-x-0 top-full z-40 border-t border-line bg-white shadow-[0_18px_30px_-18px_rgb(35_24_21/.35)]">
        <ul className="wrap grid grid-cols-3 gap-x-8 gap-y-1 py-6">
          {items.map((c) => (
            <li key={c.href}>
              <Link href={c.href} onClick={() => setOpen(false)} className="flex items-center gap-4 rounded-md p-2 hover:bg-wash">
                <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-md" style={{ background: c.color }}>
                  <Pic src={c.image} alt="" width={64} height={64} className={c.image.includes("-cut") ? "h-13 w-auto object-contain" : "size-16 object-cover"} />
                </span>
                <span><span className="block font-semibold leading-snug">{c.name}</span><span className="text-[.95rem] text-soft">{c.tagline}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="wrap pb-5"><Link href={all[1]} onClick={() => setOpen(false)} className="link">{all[0]}</Link></div>
      </div>
    </div>
  );
}

const LINKS: [string, string][] = [["Bestsellers", "/bestsellers"], ["Offers", "/offers"], ["Consultation", "/consult"], ["Ayurveda guide", "/blog"], ["About us", "/about"]];

export default function Header({ brand, logo, phone, announcements, categories, concerns }: Props) {
  const { count, setOpen: openCart } = useCart();
  const path = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState(false);
  const close = () => drawer.current?.close();
  const [a, ...b] = brand.split(/ (?=\S+$)/);
  const cartBtn = (
    <button type="button" onClick={() => openCart(true)} className="relative grid size-11 place-items-center hover:text-maroon" aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}>
      <ShoppingBag size={23} />
      {count > 0 && <span className="absolute right-0 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-maroon px-1 text-xs font-bold text-white tabular-nums">{count}</span>}
    </button>
  );
  return (
    <header className="no-print">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      {announcements.length > 0 && (
        <div className="bg-haldi text-ink">
          <ul className="wrap flex justify-center gap-10 py-1.5 text-center text-[.92rem] font-medium">
            {announcements.slice(0, 3).map((t, i) => <li key={t} className={i ? "hidden lg:block" : ""}>{t}</li>)}
          </ul>
        </div>
      )}
      <div className="border-b border-line bg-white">
        <div className="wrap flex items-center gap-3 py-2 lg:gap-8 lg:py-3">
          <button type="button" className="-ml-2 grid size-11 place-items-center lg:hidden" onClick={() => drawer.current?.showModal()} aria-label="Open menu"><Menu /></button>
          <Link href="/" className="flex items-center gap-2.5" aria-label={`${brand}, home`}>
            <Pic src={logo} alt="" width={64} height={64} priority className="size-11 lg:size-16" />
            <span className="font-display font-bold leading-[1.02] text-maroon lg:text-[1.4rem]">{a}<br />{b.join(" ")}</span>
          </Link>
          <div className="mx-auto hidden max-w-xl flex-1 lg:block"><SearchBox /></div>
          <div className="ml-auto flex items-center gap-1 lg:ml-0 lg:gap-4">
            <a href={telHref(phone)} className="hidden items-center gap-2 font-semibold hover:text-maroon xl:flex"><Phone size={19} aria-hidden />{showPhone(phone)}</a>
            <Link href="/track-order" className="hidden items-center gap-2 font-semibold hover:text-maroon lg:flex"><Package size={20} aria-hidden />Track order</Link>
            <button type="button" className="grid size-11 place-items-center lg:hidden" onClick={() => setSearch((s) => !s)} aria-expanded={search} aria-label="Search">{search ? <X /> : <Search size={22} />}</button>
            {cartBtn}
          </div>
        </div>
        {search && <div className="wrap pb-3 lg:hidden"><SearchBox autoFocus onDone={() => setSearch(false)} /></div>}
      </div>
      <nav aria-label="Main" className="relative hidden border-b border-line bg-white lg:block">
        <div className="wrap flex items-center gap-8">
          <Mega label="Shop by type" items={categories} all={["See all products", "/shop"]} />
          <Mega label="Shop by concern" items={concerns} all={["Not sure? Ask us", "/consult"]} />
          {LINKS.map(([n, h]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className="border-b-[3px] border-transparent py-3 font-semibold hover:text-maroon aria-[current]:border-maroon">{n}</Link>)}
        </div>
      </nav>

      <dialog ref={drawer} aria-label="Menu" onClick={(e) => e.target === drawer.current && close()} className="m-0 h-dvh max-h-none w-[88%] max-w-sm bg-white p-0 text-ink backdrop:bg-black/50">
        <div className="flex items-center justify-between border-b border-line px-4 py-2">
          <span className="font-display text-lg font-bold text-maroon">Menu</span>
          <button type="button" onClick={close} className="-mr-2 grid size-11 place-items-center" aria-label="Close menu"><X /></button>
        </div>
        <nav aria-label="Mobile" className="px-4 py-2" onClick={(e) => (e.target as HTMLElement).closest("a") && close()}>
          {([["Shop by type", categories], ["Shop by concern", concerns]] as const).map(([label, items], i) => (
            <details key={label} open={i === 0} className="group border-b border-line">
              <summary className="flex min-h-12 items-center justify-between font-display text-lg font-semibold">{label}<ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden /></summary>
              <ul className="pb-3">
                {items.map((c) => <li key={c.href}><Link href={c.href} className="flex min-h-11 items-center gap-3"><span className="size-3 rounded-full" style={{ background: c.color }} aria-hidden />{c.name}</Link></li>)}
              </ul>
            </details>
          ))}
          {[["All products", "/shop"], ...LINKS, ["Track order", "/track-order"], ["FAQs", "/faqs"], ["Contact", "/contact"]].map(([n, h]) => <Link key={h} href={h} className="flex min-h-12 items-center border-b border-line font-semibold">{n}</Link>)}
          <a href={telHref(phone)} className="btn btn-line my-5 w-full"><Phone size={18} aria-hidden />{showPhone(phone)}</a>
        </nav>
      </dialog>
    </header>
  );
}
