import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { MessageCircle } from "lucide-react";
import Pic from "@/components/Pic";
import { col, hasDb, plain } from "@/lib/db";
import { fmtDateTime, inr, STATUS_LABEL, waHref } from "@/lib/format";
import { getSettings } from "@/lib/store";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };
const STEPS = ["new", "confirmed", "packed", "shipped", "delivered"];

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string | string[] }> }) {
  const [{ number }, { t }] = await Promise.all([params, searchParams]);
  if (!hasDb() || typeof t !== "string") notFound();
  const o = plain<Order>(await (await col("orders")).findOne({ number }));
  const a = Buffer.from(o?.token ?? ""), b = Buffer.from(t);
  if (!o || a.length !== b.length || !timingSafeEqual(a, b)) notFound();
  const s = await getSettings();
  const at = STEPS.indexOf(o.status);
  const ended = o.status === "cancelled" || o.status === "returned";
  const wa = waHref(s.whatsapp, `Hello, this is about my order ${o.number} (${inr(o.total)}).`);
  const track = /^https:\/\//.test(o.trackingUrl) ? o.trackingUrl : "";
  return (
    <div className="wrap max-w-4xl pb-16 pt-8">
      <h1 className="h-page">{o.status === "new" ? `Thank you, ${o.customer.name.split(" ")[0]}` : STATUS_LABEL[o.status]}</h1>
      <p className="mt-3 text-lg">{o.status === "new" ? (o.paymentMethod === "confirm" ? "We have your order and will call you to confirm it and agree payment." : `We have your order and will pack it soon. Please keep ${inr(o.total)} ready in cash.`) : ended ? "Contact us if you have any questions about this." : o.status === "shipped" ? "Your parcel is on its way." : o.status === "delivered" ? "We hope it suits you. Read the label before you start." : "We are getting your parcel ready."}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-card bg-haldi-soft px-6 py-4"><p>Order number<br /><strong className="font-display text-2xl">{o.number}</strong></p><p>Placed<br /><strong>{fmtDateTime(o.createdAt)}</strong></p><a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa sm:ml-auto"><MessageCircle size={19} aria-hidden />Message us about it</a></div>
      <p className="mt-2 text-[.95rem] text-soft">Save the order number. You can check progress any time on the <Link href="/track-order" className="link">Track order</Link> page.</p>

      {!ended && <ol className="mt-9 grid gap-2 sm:grid-cols-5">{STEPS.map((x, i) => { const when = o.timeline.findLast((l) => l.status === x)?.at; return <li key={x} aria-current={i === at ? "step" : undefined} className={`flex items-center gap-3 border-l-4 py-1 pl-3 sm:block sm:border-l-0 sm:border-t-4 sm:pl-0 sm:pt-3 ${i <= at ? "border-leaf" : "border-line text-soft"}`}><span className="font-semibold">{STATUS_LABEL[x]}</span>{when && <span className="block text-sm text-soft">{fmtDateTime(when)}</span>}</li>; })}</ol>}
      {(o.courier || o.trackingNo) && <p className="mt-6 rounded-md bg-wash px-5 py-4">Courier: <strong>{o.courier || "Partner"}</strong>{o.trackingNo && <>. Tracking number: <strong>{o.trackingNo}</strong></>}{track && <>. <a className="link" href={track} target="_blank" rel="noopener noreferrer">Track with the courier</a></>}</p>}

      <div className="mt-10 grid gap-10 md:grid-cols-[1.5fr_1fr]">
        <section><h2 className="text-2xl">Items</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">{o.items.map((i) => <li key={i.slug + i.variantId} className="flex items-center gap-4 py-3"><Pic src={i.image} alt="" width={64} height={64} className="size-16 rounded object-cover" /><span className="flex-1">{i.name}<span className="block text-soft">{i.label}, quantity {i.qty}</span></span><span className="font-semibold tabular-nums">{inr(i.price * i.qty)}</span></li>)}</ul>
          <dl className="mt-4 space-y-1.5 tabular-nums">{([["Subtotal", o.subtotal], ...(o.discount ? [[`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`, -o.discount]] : []), ["Delivery", o.shipping], ...(o.codFee ? [["Cash handling", o.codFee]] : [])] as [string, number][]).map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd>{k === "Delivery" && !v ? "Free" : v < 0 ? `−${inr(-v)}` : inr(v)}</dd></div>)}<div className="flex justify-between border-t border-line pt-2 text-xl font-bold"><dt>Total</dt><dd>{inr(o.total)}</dd></div></dl>
        </section>
        <section><h2 className="text-2xl">Delivering to</h2><address className="mt-3 not-italic">{o.customer.name}<br />{o.customer.address}{o.customer.landmark && <><br />{o.customer.landmark}</>}<br />{o.customer.city}, {o.customer.state} {o.customer.pincode}<br />{o.customer.phone}</address><h2 className="mt-7 text-2xl">Payment</h2><p className="mt-2">{o.paid ? "Paid" : o.paymentMethod === "cod" ? "Cash on delivery" : "To be agreed on call"}</p></section>
      </div>
    </div>
  );
}
