"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";
import Pic from "@/components/Pic";
import type { Img } from "@/lib/types";
import { useToast } from "./ui";

/** Shrinks very large photos in the browser first, so uploads are quick on a phone connection. */
async function shrink(file: File): Promise<File> {
  if (file.size < 1_500_000 || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.88));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, ".webp"), { type: blob.type }) : file;
  } catch {
    return file;
  }
}
export async function upload(file: File): Promise<string> {
  const fd = new FormData();
  fd.set("file", await shrink(file));
  const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || "The upload failed. Try again.");
  return j.url;
}
export type Media = { id: string; url: string; name: string; width: number; height: number; size: number };

export function Library({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const [rows, setRows] = useState<Media[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/admin/upload").then(async (r) => (r.ok ? setRows(await r.json()) : setErr((await r.json()).message))).catch(() => setErr("Could not load your photos."));
  }, []);
  return (
    <dialog ref={(d) => { if (d && !d.open) d.showModal(); }} onClose={onClose} className="m-auto h-[80vh] w-[min(94vw,60rem)] rounded-lg bg-white p-6 text-ink backdrop:bg-black/50">
      <div className="mb-4 flex items-center justify-between"><h2 className="text-xl">Your photos</h2><button type="button" className="btn btn-line" onClick={onClose}>Close</button></div>
      {err ? <p className="text-alert">{err}</p> : !rows ? <p>Loading…</p> : !rows.length ? <p className="text-soft">No photos yet. Upload one first.</p> : (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">{rows.map((m) => <li key={m.id}><button type="button" onClick={() => onPick(m.url)} className="block w-full overflow-hidden rounded-md border-2 border-line hover:border-maroon"><Pic src={m.url} alt={m.name} width={200} height={200} className="aspect-square w-full object-cover" /></button></li>)}</ul>
      )}
    </dialog>
  );
}
function Picker({ onUrl, multiple, label }: { onUrl: (urls: string[]) => void; multiple?: boolean; label: string }) {
  const [busy, setBusy] = useState("");
  const [lib, setLib] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  async function take(files: FileList | null) {
    const list = [...(files ?? [])].slice(0, multiple ? 12 : 1);
    const done: string[] = [];
    for (const [i, f] of list.entries()) {
      setBusy(`Uploading ${i + 1} of ${list.length}…`);
      try {
        done.push(await upload(f));
      } catch (e) {
        toast(`${f.name}: ${(e as Error).message}`, false);
      }
    }
    setBusy("");
    if (input.current) input.current.value = "";
    if (done.length) onUrl(done);
  }
  return (
    <div className="flex flex-wrap items-center gap-3" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void take(e.dataTransfer.files); }}>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple={multiple} className="sr-only" aria-label={label} tabIndex={-1} onChange={(e) => take(e.target.files)} />
      <button type="button" className="btn btn-line" disabled={!!busy} onClick={() => input.current?.click()}><ImagePlus size={18} aria-hidden />{busy || "Upload"}</button>
      <button type="button" className="btn text-maroon hover:underline" onClick={() => setLib(true)}>Choose from your photos</button>
      {lib && <Library onClose={() => setLib(false)} onPick={(u) => { setLib(false); onUrl([u]); }} />}
    </div>
  );
}
export function ImageInput({ id, value, onChange, label, invalid }: { id: string; value: string; onChange: (s: string) => void; label: string; invalid?: boolean }) {
  return (
    <div className="flex flex-wrap items-start gap-4 rounded-md border-[1.5px] border-dashed border-[#cbbdb5] p-3">
      {value ? <Pic src={value} alt="" width={160} height={120} className="h-28 w-36 rounded bg-wash object-contain" /> : <div className="grid h-28 w-36 place-items-center rounded bg-wash text-sm text-soft">No image</div>}
      <div className="min-w-56 flex-1 space-y-2.5">
        <Picker label={label} onUrl={([u]) => onChange(u)} />
        <div className="flex gap-2"><input id={id} className="field text-sm" value={value} onChange={(e) => onChange(e.target.value)} placeholder="or paste an ImageKit address" aria-invalid={invalid || undefined} />{value && <button type="button" className="grid size-11 shrink-0 place-items-center text-soft hover:text-alert" onClick={() => onChange("")} aria-label="Remove image"><Trash2 size={18} /></button>}</div>
      </div>
    </div>
  );
}
export function ImagesInput({ value, onChange, label }: { value: Img[]; onChange: (v: Img[]) => void; label: string }) {
  const move = (i: number, d: number) => {
    const a = [...value];
    [a[i], a[i + d]] = [a[i + d], a[i]];
    onChange(a);
  };
  const ic = "grid size-9 place-items-center rounded hover:bg-wash disabled:opacity-30";
  return (
    <div className="space-y-4 rounded-md border-[1.5px] border-dashed border-[#cbbdb5] p-3">
      {value.length > 0 && <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{value.map((im, i) => (
        <li key={im.url + i} className="rounded-md border border-line p-2">
          <div className="relative"><Pic src={im.url} alt="" width={300} height={300} className="aspect-square w-full rounded bg-wash object-contain" />{i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-haldi px-2 text-sm font-semibold">Main</span>}</div>
          <input className="field mt-2 text-sm" value={im.alt} maxLength={160} placeholder="Describe the photo" aria-label={`Description of photo ${i + 1}`} onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} />
          <div className="mt-1 flex justify-between"><span className="flex"><button type="button" className={ic} disabled={!i} onClick={() => move(i, -1)} aria-label="Move earlier"><ArrowLeft size={17} /></button><button type="button" className={ic} disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move later"><ArrowRight size={17} /></button></span><button type="button" className={`${ic} hover:text-alert`} onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Remove photo"><Trash2 size={17} /></button></div>
        </li>))}</ul>}
      <Picker label={label} multiple onUrl={(u) => onChange([...value, ...u.map((url) => ({ url, alt: "" }))].slice(0, 12))} />
    </div>
  );
}
