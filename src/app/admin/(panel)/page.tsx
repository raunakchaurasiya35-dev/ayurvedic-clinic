import Link from "next/link";
import { Head } from "@/components/admin/Shell";
import { Badge } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { col, plain } from "@/lib/db";
import { fmtDateTime, inr, STATUS_LABEL } from "@/lib/format";
import { getSettings } from "@/lib/store";
import type { Order, Product } from "@/lib/types";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  await requireAdmin();
  const IST = 5.5 * 3600_000, DAY = 86400_000;
  // eslint-disable-next-line react-hooks/purity -- rendered per request on the server
  const today = Math.floor((Date.now() + IST) / DAY) * DAY - IST;
  const since = new Date(today - 29 * DAY).toISOString();
  const [orders, products, open, s, { denied }] = await Promise.all([
    (await col("orders")).find({ createdAt: { $gte: since } }).sort({ createdAt: -1 }).toArray().then((l) => l.map((d) => plain<Order>(d)!)),
    (await col("products")).find({ status: "active" }).toArray().then((l) => l.map((d) => plain<Product>(d)!)),
    (await col("orders")).countDocuments({ status: { $in: ["new", "confirmed", "packed"] } }),
    getSettings(), searchParams,
  ]);
  const ok = orders.filter((o) => o.status !== "cancelled" && o.status !== "returned");
  const sum = (l: Order[]) => l.reduce((t, o) => t + o.total, 0);
  const t = ok.filter((o) => Date.parse(o.createdAt!) >= today);
  const days = Array.from({ length: 30 }, (_, i) => { const a = today - (29 - i) * DAY; const l = ok.filter((o) => { const x = Date.parse(o.createdAt!); return x >= a && x < a + DAY; }); return { a, n: l.length, v: sum(l) }; });
  const max = Math.max(1, ...days.map((d) => d.v));
  const sold = new Map<string, number>();
  for (const o of ok) for (const i of o.items) sold.set(i.name, (sold.get(i.name) ?? 0) + i.qty);
  const top = [...sold].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const low = products.flatMap((p) => p.variants.filter((v) => v.stock <= 5).map((v) => ({ p, v }))).sort((a, b) => a.v.stock - b.v.stock).slice(0, 8);
  const todo = [
    !process.env.IMAGEKIT_PRIVATE_KEY && ["Connect ImageKit so you can upload photos", "/admin/media"],
    !s.legalName && ["Add your registered business name", "/admin/settings"],
    !s.licenceNo && ["Add your drug or AYUSH licence number", "/admin/settings"],
    !s.grievanceName && ["Name a grievance officer", "/admin/settings"],
    !s.pincode && ["Add your shop's PIN code", "/admin/settings"],
    products.some((p) => p.images.some((i) => i.url.startsWith("/images/products/"))) && ["Replace the illustrated packs with real product photos", "/admin/products"],
    products.some((p) => !p.licenceNo) && ["Add manufacturer and licence details to products", "/admin/products"],
    !s.googleVerification && ["Verify the site in Google Search Console", "/admin/settings"],
  ].filter(Boolean) as [string, string][];
  const card = "rounded-lg bg-white p-5 shadow-[0_1px_3px_rgb(35_24_21/.12)]";
  return (
    <div className="pb-10">
      <Head title="Dashboard" />
      {denied && <p role="alert" className="mb-5 rounded-md bg-[#fbe9e7] px-4 py-3 text-alert">Only the owner can open that page.</p>}
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">{([["Orders today", t.length, "/admin/orders"], ["Order value today", inr(sum(t)), "/admin/orders"], ["Waiting to ship", open, "/admin/orders?status=open"], ["Last 30 days", inr(sum(ok)), "/admin/orders"]] as const).map(([k, v, h]) => <Link key={k} href={h} className={`${card} hover:shadow-md`}><dt className="text-soft">{k}</dt><dd className="mt-1 font-display text-3xl font-bold tabular-nums">{v}</dd></Link>)}</dl>
      <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className={card}><h2 className="text-lg">Order value, last 30 days</h2>
          {ok.length ? <><div className="mt-5 flex h-40 items-end gap-[3px]" role="img" aria-label={`${ok.length} orders worth ${inr(sum(ok))} in the last 30 days`}>{days.map((d) => <div key={d.a} title={`${new Date(d.a + IST).toISOString().slice(8, 10)}/${new Date(d.a + IST).toISOString().slice(5, 7)}: ${d.n} orders, ${inr(d.v)}`} className="flex-1 rounded-t-sm bg-maroon hover:bg-haldi" style={{ height: d.v ? `${Math.max(3, (d.v / max) * 100)}%` : "2px", background: d.v ? undefined : "#e5dcd6" }} />)}</div><p className="mt-2 flex justify-between text-sm text-soft"><span>30 days ago</span><span>Best day {inr(max)}</span><span>Today</span></p></> : <p className="mt-4 text-soft">Your first order will show up here.</p>}
        </section>
        <section className={card}><h2 className="text-lg">Selling most</h2>{top.length ? <ol className="mt-3 space-y-2">{top.map(([n, q]) => <li key={n} className="flex justify-between gap-3"><span>{n}</span><span className="tabular-nums text-soft">{q} sold</span></li>)}</ol> : <p className="mt-3 text-soft">No sales yet.</p>}</section>
        <section className={card}><h2 className="flex justify-between text-lg">Latest orders <Link href="/admin/orders" className="link font-sans text-base">See all</Link></h2>{orders.length ? <ul className="mt-3 divide-y divide-line">{orders.slice(0, 6).map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 hover:text-maroon"><strong>{o.number}</strong><span>{o.customer.name}</span><span className="text-sm text-soft">{fmtDateTime(o.createdAt)}</span><span className="ml-auto tabular-nums">{inr(o.total)}</span><Badge v={o.status} label={STATUS_LABEL[o.status]} /></Link></li>)}</ul> : <p className="mt-3 text-soft">No orders yet.</p>}</section>
        <section className={card}><h2 className="text-lg">Low stock</h2>{low.length ? <ul className="mt-3 space-y-2">{low.map(({ p, v }) => <li key={p.id + v.id} className="flex justify-between gap-3"><Link className="hover:text-maroon hover:underline" href={`/admin/products/${p.id}`}>{p.name}, {v.label}</Link><strong className={v.stock ? "" : "text-alert"}>{v.stock || "Out"}</strong></li>)}</ul> : <p className="mt-3 text-soft">Everything has more than 5 in stock.</p>}</section>
        {todo.length > 0 && <section className={`${card} lg:col-span-2`}><h2 className="text-lg">Finish setting up</h2><ul className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">{todo.map(([x, h]) => <li key={x}><Link href={h} className="link font-medium">{x}</Link></li>)}</ul></section>}
      </div>
    </div>
  );
}
