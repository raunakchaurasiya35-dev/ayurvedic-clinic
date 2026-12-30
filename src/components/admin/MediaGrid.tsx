"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";
import Pic from "@/components/Pic";
import { upload, type Media } from "./media";
import { useToast } from "./ui";
export default function MediaGrid({ rows, ready }: { rows: Media[]; ready: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  async function take(files: FileList | null) {
    const l = [...(files ?? [])];
    for (const [i, f] of l.entries()) { setBusy(`Uploading ${i + 1} of ${l.length}…`); try { await upload(f); } catch (e) { toast(`${f.name}: ${(e as Error).message}`, false); } }
    setBusy(""); if (input.current) input.current.value = ""; router.refresh();
  }
  async function del(m: Media) {
    if (!window.confirm(`Delete ${m.name}? This removes it from ImageKit.`)) return;
    const r = await fetch(`/api/admin/upload?id=${m.id}`, { method: "DELETE" }).catch(() => null);
    toast(r?.ok ? "Deleted." : (await r?.json().catch(() => null))?.message ?? "Could not delete it.", !!r?.ok);
    if (r?.ok) router.refresh();
  }
  return (
    <div>
      {!ready && <p className="mb-5 rounded-md bg-haldi-soft px-4 py-3">ImageKit is not connected yet. Add IMAGEKIT_PRIVATE_KEY to your environment to upload photos.</p>}
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" tabIndex={-1} aria-label="Upload photos" onChange={(e) => take(e.target.files)} />
      <button className="btn btn-main" disabled={!!busy || !ready} onClick={() => input.current?.click()}><ImagePlus size={18} aria-hidden />{busy || "Upload photos"}</button>
      {rows.length ? <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{rows.map((m) => <li key={m.id} className="rounded-lg bg-white p-2 shadow-[0_1px_3px_rgb(35_24_21/.12)]"><Pic src={m.url} alt={m.name} width={260} height={260} className="aspect-square w-full rounded object-cover" /><p className="mt-2 truncate text-sm">{m.name}</p><p className="text-sm text-soft">{m.width} × {m.height}, {Math.round(m.size / 1024)} KB</p><div className="flex justify-between py-1 text-sm font-semibold"><button className="underline underline-offset-4" onClick={() => navigator.clipboard.writeText(m.url).then(() => toast("Address copied."))}>Copy address</button><button className="text-alert underline underline-offset-4" onClick={() => del(m)}>Delete</button></div></li>)}</ul> : <p className="mt-8 text-soft">Photos you upload anywhere in the admin appear here.</p>}
    </div>
  );
}
