import Link from "next/link";
import { notFound } from "next/navigation";
import OrderForm from "@/components/admin/OrderForm";
import { Badge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { col, plain } from "@/lib/db";
import { fmtDateTime, inr, showPhone, STATUS_LABEL, telHref, waHref } from "@/lib/format";
import { abs } from "@/lib/seo";
import { getSettings } from "@/lib/store";
import type { Order } from "@/lib/types";
export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const o = plain<Order>(await (await col("orders")).findOne({ _id: (await params).id }));
  if (!o) notFound();
  const s = await getSettings();
  const say: Record<string, string> = { new: `we have received your order ${o.number} for ${inr(o.total)}. Can you confirm it, please?`, confirmed: `your order ${o.number} is confirmed. We will pack it soon.`, packed: `your order ${o.number} is packed and will be shipped soon.`, shipped: `your order ${o.number} has been shipped${o.courier ? ` with ${o.courier}` : ""}${o.trackingNo ? `, tracking number ${o.trackingNo}` : ""}.`, delivered: `your order ${o.number} has been delivered. Please tell us if anything is not right.`, cancelled: `your order ${o.number} has been cancelled.`, returned: `we have received your return for order ${o.number}.` };
  const wa = waHref(o.customer.phone, `Hello ${o.customer.name.split(" ")[0]}, ${say[o.status]}\n${abs(`/order/${o.number}?t=${o.token}`)}\n${s.brandName}`);
  const card = "rounded-lg bg-white p-5 shadow-[0_1px_3px_rgb(35_24_21/.12)] print:shadow-none print:p-0";
  return (
    <div className="pb-10">
      <Link href="/admin/orders" className="link no-print">All orders</Link>
      <div className="mb-5 mt-2 flex flex-wrap items-center gap-4"><h1 className="text-[1.7rem]">{o.number}</h1><span className="no-print"><Badge v={o.status} label={STATUS_LABEL[o.status]} /></span><p className="text-soft">{fmtDateTime(o.createdAt)}</p></div>
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          <p className="hidden text-lg print:block"><strong>{s.brandName}</strong>, {s.street}, {s.city}. {showPhone(s.phone)}{s.gstin && `. GSTIN ${s.gstin}`}</p>
          <section className={card}><h2 className="text-lg">Items</h2><table className="mt-3 w-full text-left"><thead className="border-b border-line text-soft"><tr><th className="py-2">Product</th><th>Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead><tbody className="divide-y divide-line">{o.items.map((i) => <tr key={i.slug + i.variantId}><td className="py-2.5">{i.name}<span className="block text-sm text-soft">{i.label}</span></td><td>{i.qty}</td><td className="text-right tabular-nums">{inr(i.price)}</td><td className="text-right tabular-nums">{inr(i.price * i.qty)}</td></tr>)}</tbody></table>
            <dl className="ml-auto mt-3 max-w-64 space-y-1 tabular-nums">{([["Subtotal", inr(o.subtotal)], ...(o.discount || o.couponCode ? [[`Discount ${o.couponCode}`, `−${inr(o.discount)}`]] : []), ["Delivery", o.shipping ? inr(o.shipping) : "Free"], ...(o.codFee ? [["Cash handling", inr(o.codFee)]] : [])]).map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd>{v}</dd></div>)}<div className="flex justify-between border-t border-line pt-1.5 text-lg font-bold"><dt>{o.paid ? "Paid" : o.paymentMethod === "cod" ? "Collect" : "Total"}</dt><dd>{inr(o.total)}</dd></div></dl></section>
          <section className={card}><h2 className="text-lg">Customer</h2><address className="mt-2 text-lg not-italic"><strong>{o.customer.name}</strong><br />{o.customer.address}{o.customer.landmark && <><br />Near {o.customer.landmark}</>}<br />{o.customer.city}, {o.customer.state} {o.customer.pincode}<br />{showPhone(o.customer.phone)}</address>{o.customer.email && <p>{o.customer.email}</p>}{o.note && <p className="mt-3 rounded-md bg-haldi-soft px-4 py-3">Customer&apos;s note: {o.note}</p>}<div className="no-print mt-4 flex flex-wrap gap-3"><a className="btn btn-line" href={telHref(o.customer.phone)}>Call</a><a className="btn btn-wa" href={wa} target="_blank" rel="noopener noreferrer">Send update on WhatsApp</a></div></section>
          <section className={`${card} no-print`}><h2 className="text-lg">History</h2><ol className="mt-2 space-y-1">{o.timeline.map((t, i) => <li key={i}>{STATUS_LABEL[t.status]} <span className="text-soft">by {t.by}, {fmtDateTime(t.at)}</span></li>)}</ol></section>
        </div>
        <section className={`${card} no-print`}><h2 className="mb-4 text-lg">Update order</h2><OrderForm key={o.updatedAt} o={o} /></section>
      </div>
    </div>
  );
}
