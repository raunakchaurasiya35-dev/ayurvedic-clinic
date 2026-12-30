"use client";
import { useState } from "react";
import Link from "next/link";
import { inr } from "@/lib/format";
import type { Quote } from "@/lib/pricing";
import { CartLines, FreeShipping, Notices, useCart, useQuote } from "./cart";

export function Totals({ quote, codFee = 0 }: { quote: Quote; codFee?: number }) {
  const saved = quote.mrpTotal - quote.subtotal;
  const row = "flex justify-between gap-4";
  return (
    <dl className="space-y-2 tabular-nums">
      <div className={row}><dt>MRP total</dt><dd>{inr(quote.mrpTotal)}</dd></div>
      {saved > 0 && <div className={`${row} text-leaf`}><dt>Product discount</dt><dd>−{inr(saved)}</dd></div>}
      {quote.couponCode && <div className={`${row} text-leaf`}><dt>{quote.couponLabel}</dt><dd>{quote.discount > 0 ? `−${inr(quote.discount)}` : "Applied"}</dd></div>}
      <div className={row}><dt>Delivery</dt><dd>{quote.shipping ? inr(quote.shipping) : "Free"}</dd></div>
      {codFee > 0 && <div className={row}><dt>Cash handling charge</dt><dd>{inr(codFee)}</dd></div>}
      <div className={`${row} border-t border-line pt-3 text-xl font-bold`}><dt>Total</dt><dd>{inr(quote.total + codFee)}</dd></div>
    </dl>
  );
}

export function CouponBox({ quote }: { quote: Quote }) {
  const { code, setCode } = useCart();
  const [v, setV] = useState(code);
  const on = code && !quote.couponError && quote.couponCode === code.toUpperCase();
  if (on) return <p className="flex items-center justify-between gap-3 rounded-md bg-leaf-soft px-4 py-2.5"><span><strong>{quote.couponCode}</strong> applied</span><button type="button" className="p-1 font-semibold underline underline-offset-4" onClick={() => { setCode(""); setV(""); }}>Remove</button></p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); setCode(v.trim().toUpperCase()); }}>
      <label className="label" htmlFor="coupon">Discount code</label>
      <div className="flex gap-2"><input id="coupon" className="field uppercase" value={v} onChange={(e) => setV(e.target.value)} maxLength={30} autoComplete="off" aria-invalid={!!quote.couponError || undefined} /><button className="btn btn-line" disabled={!v.trim()}>Apply</button></div>
      {quote.couponError && <p role="alert" className="err">{quote.couponError} <button type="button" className="underline" onClick={() => { setCode(""); setV(""); }}>Clear</button></p>}
    </form>
  );
}
export const EmptyCart = () => <div className="rounded-card bg-wash px-6 py-16 text-center"><p className="font-display text-2xl font-semibold">Your cart is empty</p><p className="mt-1 text-soft">Add a product and it will wait for you here.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/bestsellers" className="btn btn-main">See bestsellers</Link><Link href="/shop" className="btn btn-line">All products</Link></div></div>;

export default function CartPage() {
  const { count } = useCart();
  const { quote, error, busy, reload } = useQuote();
  if (error) return <div className="py-12 text-center"><p role="alert">{error}</p><button className="btn btn-line mt-4" onClick={reload}>Try again</button></div>;
  if (!quote) return count ? <p className="py-12 text-soft" role="status">Loading your cart…</p> : <EmptyCart />;
  if (!quote.lines.length) return <><Notices items={quote.notices} /><div className="mt-4"><EmptyCart /></div></>;
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
      <div><Notices items={quote.notices} /><CartLines quote={quote} /><Link href="/shop" className="link mt-4 inline-block">Continue shopping</Link></div>
      <aside className={`space-y-5 rounded-card bg-wash p-6 transition-opacity ${busy ? "opacity-70" : ""}`} aria-label="Order summary">
        <FreeShipping quote={quote} /><CouponBox quote={quote} /><Totals quote={quote} />
        <Link href="/checkout" className="btn btn-main w-full">Go to checkout</Link>
      </aside>
    </div>
  );
}
