import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Download, Plus } from "lucide-react";
import Pic from "@/components/Pic";
import { StatusCell, ToggleCell } from "@/components/admin/cells";
import { Head } from "@/components/admin/Shell";
import { resource, type Column, type Resource } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth";
import { col, plain } from "@/lib/db";
import { clip, fmtDate, inr, off } from "@/lib/format";
import type { Img, Variant } from "@/lib/types";
type Row = Record<string, unknown> & { id: string };
const PER = 50;

function Cell({ c, d, r }: { c: Column; d: Row; r: Resource }) {
  const v = d[c.name];
  const what = `${c.label} for ${d[r.titleField]}`;
  if (c.as === "image") { const u = Array.isArray(v) ? (v as Img[])[0]?.url : (v as string); return u ? <Pic src={u} alt="" width={56} height={56} className="size-12 rounded bg-wash object-contain" /> : <span className="block size-12 rounded bg-wash" />; }
  if (c.as === "toggle") return <ToggleCell rkey={r.key} id={d.id} name={c.name} value={!!v} label={what} />;
  if (c.as === "bool") return v ? <Check size={18} className="text-leaf" aria-label="Yes" /> : <span className="text-soft">No</span>;
  if (c.as === "status") { const f = r.fields.find((x) => x.name === c.name); return f?.type === "select" ? <StatusCell rkey={r.key} id={d.id} name={c.name} value={String(v)} options={f.options} label={what} /> : <>{String(v)}</>; }
  if (c.as === "money") { const l = v as Variant[]; const x = l[0]; const o = off(x?.price, x?.mrp); return <span className="whitespace-nowrap tabular-nums">{l.length > 1 && "From "}{inr(Math.min(...l.map((y) => y.price)))}{l.length === 1 && o > 0 && <span className="block text-sm text-leaf">{o}% off</span>}</span>; }
  if (c.as === "stock") { const n = (v as Variant[]).reduce((t, x) => t + x.stock, 0); return <strong className={n ? (n <= 5 ? "text-[#9a5b00]" : "font-normal") : "text-alert"}>{n || "Out"}</strong>; }
  if (c.as === "stars") return <span className="whitespace-nowrap">{String(v)} of 5</span>;
  if (c.as === "date") return <span className="whitespace-nowrap">{fmtDate(v as string)}</span>;
  return <>{clip(String(v ?? ""), c.as === "clip" ? 90 : 60)}</>;
}
export default async function List({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const [{ resource: key }, sp] = await Promise.all([params, searchParams]);
  const r = resource(key);
  if (!r) notFound();
  const q = String(sp.q ?? "").trim().slice(0, 60), fv = String(sp.filter ?? ""), page = Math.max(1, parseInt(String(sp.page)) || 1);
  const f: Record<string, unknown> = {};
  if (r.filters?.options.some(([v]) => v === fv)) f[r.filters.name] = fv;
  if (q) f.$or = [...new Set([r.titleField, ...r.columns.filter((c) => !c.as || c.as === "clip").map((c) => c.name)])].map((n) => ({ [n]: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }));
  const c = await col(key);
  const [total, docs] = await Promise.all([c.countDocuments(f), c.find(f).sort(r.sort).skip((page - 1) * PER).limit(PER).toArray()]);
  const rows = docs.map((d) => plain<Row>(d)!);
  const url = (p: Record<string, string>) => { const u = new URLSearchParams(Object.entries({ filter: fv, q, ...p }).filter(([, v]) => v)); return `/admin/${key}${u.size ? `?${u}` : ""}`; };
  return (
    <div className="pb-10">
      <Head title={r.title} help={r.help}><span className="flex gap-3">{key === "subscribers" && <a href="/api/admin/export?what=subscribers" download className="btn btn-line"><Download size={17} aria-hidden />Download</a>}{r.create !== false && <Link href={`/admin/${key}/new`} className="btn btn-main"><Plus size={18} aria-hidden />Add {r.one.toLowerCase()}</Link>}</span></Head>
      <div className="mb-4 flex flex-wrap gap-3"><form className="flex gap-2">{fv && <input type="hidden" name="filter" value={fv} />}<input name="q" type="search" defaultValue={q} aria-label={`Search ${r.title.toLowerCase()}`} placeholder="Search" className="field !w-64" /><button className="btn btn-line">Search</button></form>
        {r.filters && <nav aria-label="Filter" className="flex flex-wrap gap-1.5">{[["", "All"], ...r.filters.options].map(([v, n]) => <Link key={v} href={url({ filter: v, page: "" })} aria-current={v === fv ? "page" : undefined} className="flex min-h-11 items-center rounded px-3 font-medium hover:bg-white aria-[current]:bg-maroon aria-[current]:text-white">{n}</Link>)}</nav>}</div>
      <div className="overflow-x-auto rounded-lg bg-white shadow-[0_1px_3px_rgb(35_24_21/.12)]"><table className="w-full min-w-[40rem] text-left"><thead className="border-b border-line text-soft"><tr>{r.columns.map((x, i) => <th key={i} className="px-4 py-3 font-semibold">{x.label || <span className="sr-only">Image</span>}</th>)}<th className="px-4"><span className="sr-only">Edit</span></th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((d) => <tr key={d.id} className="hover:bg-wash/60">{r.columns.map((x, i) => <td key={i} className="px-4 py-2.5">{x.name === r.titleField ? <Link href={`/admin/${key}/${d.id}`} className="font-semibold hover:text-maroon hover:underline">{String(d[x.name])}</Link> : <Cell c={x} d={d} r={r} />}</td>)}<td className="px-4 text-right"><Link href={`/admin/${key}/${d.id}`} className="link" aria-label={`Open ${d[r.titleField]}`}>Open</Link></td></tr>)}</tbody></table>
        {!rows.length && <p className="px-4 py-12 text-center text-soft">{q || fv ? "Nothing matches." : key === "reviews" ? "No reviews yet. They arrive from product pages." : key === "enquiries" ? "No messages yet." : `Nothing here yet. Add your first ${r.one.toLowerCase()}.`}</p>}</div>
      <p className="mt-4 flex items-center gap-4 text-soft"><span>{total} in total</span>{page > 1 && <Link className="link" href={url({ page: String(page - 1) })}>Previous</Link>}{page * PER < total && <Link className="link" href={url({ page: String(page + 1) })}>Next</Link>}</p>
    </div>
  );
}
