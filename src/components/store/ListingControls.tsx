"use client";
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function ListingControls({ count, types, fors }: { count: number; types: string[][]; fors: string[][] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [busy, start] = useTransition();
  const set = (k: string, v: string) => {
    const q = new URLSearchParams(sp);
    if (v) q.set(k, v);
    else q.delete(k);
    q.delete("page");
    start(() => router.replace(`${path}${q.size ? `?${q}` : ""}`, { scroll: false }));
  };
  const Sel = ({ k, label, opts, any }: { k: string; label: string; opts: string[][]; any: string }) => (
    <label className="min-w-0 flex-1 sm:flex-none"><span className="sr-only">{label}</span>
      <select className="field !w-full sm:!w-auto" value={sp.get(k) ?? ""} onChange={(e) => set(k, e.target.value)}><option value="">{any}</option>{opts.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
    </label>
  );
  return (
    <div className="mb-7 grid grid-cols-2 items-center gap-3 border-y border-line py-3 sm:flex sm:flex-wrap">
      {types.length > 1 && Sel({ k: "type", label: "Product type", opts: types, any: "All types" })}
      {fors.length > 1 && Sel({ k: "for", label: "Concern", opts: fors, any: "All concerns" })}
      {Sel({ k: "max", label: "Price", any: "Any price", opts: [["200", "Under ₹200"], ["300", "Under ₹300"], ["500", "Under ₹500"], ["1000", "Under ₹1,000"]] })}
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-maroon" checked={sp.get("stock") === "1"} onChange={(e) => set("stock", e.target.checked ? "1" : "")} />In stock only</label>
      <p role="status" className="order-last text-soft sm:order-none sm:ml-auto">{busy ? "Updating…" : `${count} product${count === 1 ? "" : "s"}`}</p>
      {Sel({ k: "sort", label: "Sort by", any: "Recommended", opts: [["low", "Price: low to high"], ["high", "Price: high to low"], ["discount", "Biggest discount"], ["new", "Newest"], ["rating", "Top rated"]] })}
    </div>
  );
}
