"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import Pic from "@/components/Pic";
import { inr, off, waHref } from "@/lib/format";
import type { CartLine } from "@/lib/pricing";
import type { Img, Variant } from "@/lib/types";
import { QtyBox, useCart } from "./cart";

export function AddButton({ line, name, soldOut, options, className = "" }: { line: CartLine; name: string; soldOut: boolean; options: boolean; className?: string }) {
  const { add } = useCart();
  const router = useRouter();
  if (soldOut) return <button type="button" disabled className={`btn btn-line ${className}`}>Sold out</button>;
  if (options) return <button type="button" onClick={() => router.push(`/product/${line.slug}`)} className={`btn btn-line ${className}`}>Choose size<span className="sr-only"> of {name}</span></button>;
  return <button type="button" onClick={() => add(line)} className={`btn btn-line ${className}`}>Add to cart<span className="sr-only">: {name}</span></button>;
}

export function Gallery({ images, name }: { images: Img[]; name: string }) {
  const [i, setI] = useState(0);
  const cur = images[i] ?? images[0] ?? { url: "", alt: name };
  return (
    <div className="lg:sticky lg:top-6">
      <Pic key={cur.url} src={cur.url} alt={cur.alt || name} width={1000} height={1000} priority sizes="(max-width:1024px) 100vw, 600px" className="aspect-square w-full rounded-card bg-wash object-cover" />
      {images.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto p-1">
          {images.map((im, n) => (
            <button key={im.url} type="button" onClick={() => setI(n)} aria-label={`Show image ${n + 1} of ${images.length}`} aria-pressed={n === i} className="shrink-0 overflow-hidden rounded-md border-2 border-transparent aria-pressed:border-maroon">
              <Pic src={im.url} alt="" width={84} height={84} className="size-20 object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function BuyBox({ slug, name, variants, whatsapp, paused }: { slug: string; name: string; variants: Variant[]; whatsapp: string; paused: string }) {
  const { add } = useCart();
  const router = useRouter();
  const [vid, setVid] = useState((variants.find((v) => v.stock > 0) ?? variants[0]).id);
  const [qty, setQty] = useState(1);
  const [stuck, setStuck] = useState(false);
  const main = useRef<HTMLDivElement>(null);
  const v = variants.find((x) => x.id === vid) ?? variants[0];
  const sold = v.stock < 1;
  const d = off(v.price, v.mrp);
  useEffect(() => {
    const el = main.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const line = { slug, variantId: v.id, qty: Math.min(qty, Math.max(v.stock, 1)) };
  const wa = waHref(whatsapp, `Hello, I would like to know more about ${name} (${v.label}, ${inr(v.price)}).`);
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-3 tabular-nums"><span className="font-display text-4xl font-bold">{inr(v.price)}</span>{d > 0 && <><span className="sr-only">was</span><s className="text-xl text-soft">{inr(v.mrp)}</s><span className="rounded bg-leaf-soft px-2 py-0.5 text-lg font-semibold text-leaf">{d}% off</span></>}</p>
      <p className="mt-1 text-[.95rem] text-soft">Price includes all taxes</p>
      <fieldset className="mt-5">
        <legend className="label">Pack size</legend>
        <div className="flex flex-wrap gap-2.5">
          {variants.map((x) => (
            <label key={x.id} className="cursor-pointer rounded-md border-[1.5px] border-[#cbbdb5] px-4 py-2 has-checked:border-maroon has-checked:bg-[#fbf3f2] has-focus-visible:outline-3 has-focus-visible:outline-haldi">
              <input type="radio" name="variant" className="sr-only" checked={x.id === vid} onChange={() => { setVid(x.id); setQty(1); }} />
              <span className="font-semibold">{x.label}</span>
              {variants.length > 1 && <span className="block text-sm text-soft">{x.stock > 0 ? inr(x.price) : "Sold out"}</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <p className={`mt-4 font-semibold ${sold ? "text-alert" : "text-leaf"}`} role="status">{sold ? "Sold out for now" : v.stock <= 5 ? `Only ${v.stock} left` : "In stock"}</p>
      {paused && <p className="mt-3 rounded-md bg-haldi-soft px-4 py-3">{paused}</p>}
      <div ref={main} className="mt-3 flex flex-wrap gap-3">
        {!sold && <QtyBox value={qty} max={v.stock} onChange={setQty} label={name} />}
        <button type="button" disabled={sold} onClick={() => add(line)} className="btn btn-line min-w-40 flex-1">Add to cart</button>
        <button type="button" disabled={sold} onClick={() => { add(line); router.push("/checkout"); }} className="btn btn-main min-w-40 flex-1">Buy now</button>
      </div>
      <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa mt-3 w-full"><MessageCircle size={19} aria-hidden />{sold ? "Ask when it is back" : "Ask about this product"}</a>
      <div className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-4 py-2.5 shadow-[0_-8px_20px_-12px_rgb(35_24_21/.4)] transition-transform lg:hidden ${stuck && !sold ? "" : "translate-y-full"}`} inert={!stuck || sold}>
        <div className="flex items-center justify-between gap-4">
          <p className="min-w-0"><span className="block truncate font-semibold leading-tight">{name}</span><span className="tabular-nums">{inr(v.price)}</span></p>
          <button type="button" onClick={() => add(line)} className="btn btn-main shrink-0">Add to cart</button>
        </div>
      </div>
    </div>
  );
}
