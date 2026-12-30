import Link from "next/link";
import { Download } from "lucide-react";
import { Head } from "@/components/admin/Shell";
import { Badge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { col, plain } from "@/lib/db";
import { fmtDateTime, inr, ORDER_STATUSES, STATUS_LABEL } from "@/lib/format";
import type { Order } from "@/lib/types";
const PER = 30;
export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = String(sp.status ?? ""), q = String(sp.q ?? "").trim().slice(0, 60), page = Math.max(1, parseInt(String(sp.page)) || 1);
  const f: Record<string, unknown> = {};
  if (status === "open") f.status = { $in: ["new", "confirmed", "packed"] };
  else if ((ORDER_STATUSES as readonly string[]).includes(status)) f.status = status;
  if (q) { const rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }; f.$or = [{ number: rx }, { "customer.name": rx }, { "customer.phone": { $regex: q.replace(/\D/g, "") || "^$" } }]; }
  const c = await col("orders");
  const [total, rows] = await Promise.all([c.countDocuments(f), c.find(f).sort({ createdAt: -1 }).skip((page - 1) * PER).limit(PER).toArray()]);
  const list = rows.map((d) => plain<Order>(d)!);
  const url = (p: Record<string, string>) => { const u = new URLSearchParams(Object.entries({ status, q, ...p }).filter(([, v]) => v)); return `/admin/orders${u.size ? `?${u}` : ""}`; };
  return (
    <div className="pb-10"><Head title="Orders"><a href="/api/admin/export?what=orders" download className="btn btn-line"><Download size={17} aria-hidden />Download for Excel</a></Head>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form className="flex gap-2">{status && <input type="hidden" name="status" value={status} />}<input name="q" type="search" defaultValue={q} aria-label="Search orders" placeholder="Order number, name or phone" className="field !w-72" /><button className="btn btn-line">Search</button></form>
        <nav aria-label="Filter orders" className="flex flex-wrap gap-1.5">{[["", "All"], ["open", "To ship"], ...ORDER_STATUSES.map((s) => [s, STATUS_LABEL[s]])].map(([v, n]) => <Link key={v} href={url({ status: v, page: "" })} aria-current={v === status ? "page" : undefined} className="flex min-h-9 items-center rounded px-3 font-medium hover:bg-white aria-[current]:bg-maroon aria-[current]:text-white">{n}</Link>)}</nav>
      </div>
      <div className="overflow-x-auto rounded-lg bg-white shadow-[0_1px_3px_rgb(35_24_21/.12)]"><table className="w-full min-w-[46rem] text-left"><thead className="border-b border-line text-soft"><tr>{["Order", "Date", "Customer", "Items", "Total", "Payment", "Status"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{list.map((o) => <tr key={o.id} className="hover:bg-wash/60"><td className="px-4 py-3"><Link href={`/admin/orders/${o.id}`} className="link">{o.number}</Link></td><td className="whitespace-nowrap px-4 py-3">{fmtDateTime(o.createdAt)}</td><td className="px-4 py-3">{o.customer.name}<span className="block text-sm text-soft">{o.customer.city}, {o.customer.phone}</span></td><td className="px-4 py-3">{o.items.reduce((n, i) => n + i.qty, 0)}</td><td className="px-4 py-3 tabular-nums">{inr(o.total)}</td><td className="px-4 py-3">{o.paid ? "Paid" : o.paymentMethod === "cod" ? "Cash" : "To agree"}</td><td className="px-4 py-3"><Badge v={o.status} label={STATUS_LABEL[o.status]} /></td></tr>)}</tbody></table>
        {!list.length && <p className="px-4 py-12 text-center text-soft">{q || status ? "No orders match." : "No orders yet. They will appear here as soon as a customer checks out."}</p>}</div>
      <p className="mt-4 flex items-center gap-4 text-soft"><span>{total} order{total === 1 ? "" : "s"}</span>{page > 1 && <Link className="link" href={url({ page: String(page - 1) })}>Previous</Link>}{page * PER < total && <Link className="link" href={url({ page: String(page + 1) })}>Next</Link>}</p>
    </div>
  );
}
