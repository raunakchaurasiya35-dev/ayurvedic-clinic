"use client";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Plus, Trash2 } from "lucide-react";
import { deleteResource, duplicateProduct, saveResource, saveSettings, type Result } from "@/app/admin/actions";
import { blank, type Field } from "@/lib/admin/fields";
import { clip, slugify } from "@/lib/format";
import type { Img } from "@/lib/types";
import { ImageInput, ImagesInput } from "./media";
import { Confirm, Switch, useToast } from "./ui";

const RichText = dynamic(() => import("./RichText"), { ssr: false, loading: () => <div className="min-h-72 rounded-md border border-line bg-wash" /> });
export type Options = Record<"products" | "categories" | "concerns", [string, string][]>;
type Doc = Record<string, unknown>;
type InputProps = { f: Field; path: string; value: unknown; set: (v: unknown) => void; errors: Record<string, string>; opts: Options };

const toLocal = (iso: string) => (iso ? new Date(Date.parse(iso) + 5.5 * 3600_000).toISOString().slice(0, 16) : "");
const fromLocal = (s: string) => (s ? new Date(`${s}:00+05:30`).toISOString() : "");

function FieldInput({ f, path, value, set, errors, opts }: InputProps) {
  const id = useId();
  const err = errors[path] || (["images", "list", "relation"].includes(f.type) ? Object.entries(errors).find(([k]) => k.startsWith(`${path}.`))?.[1] : "");
  const a = { id, "aria-invalid": err ? true : undefined, "aria-describedby": `${id}-h`, className: "field" } as const;
  const s = (value ?? "") as string;
  let input: React.ReactNode;
  let labelled = true;
  switch (f.type) {
    case "textarea": input = <textarea {...a} rows={f.max > 600 ? 5 : 3} maxLength={f.max} value={s} onChange={(e) => set(e.target.value)} />; break;
    case "richtext": labelled = false; input = <RichText label={f.label} value={s} onChange={set} />; break;
    case "number": input = <div className="relative">{f.unit && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-soft">{f.unit}</span>}<input {...a} type="number" inputMode="numeric" step={1} min={f.min ?? 0} value={Number.isNaN(value) || value === undefined ? "" : (value as number)} onChange={(e) => set(e.target.value === "" ? NaN : Number(e.target.value))} onWheel={(e) => e.currentTarget.blur()} style={f.unit ? { paddingLeft: "1.9rem" } : undefined} /></div>; break;
    case "select": input = <select {...a} value={s} onChange={(e) => set(e.target.value)}>{f.options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>; break;
    case "color": input = <div className="flex gap-2"><input {...a} type="color" className="h-11 w-16 rounded border border-line p-1" value={s || "#7b1e22"} onChange={(e) => set(e.target.value)} /><input className="field" aria-label={`${f.label} code`} value={s} maxLength={7} onChange={(e) => set(e.target.value)} /></div>; break;
    case "datetime": input = <input {...a} type="datetime-local" value={toLocal(s)} onChange={(e) => set(fromLocal(e.target.value))} />; break;
    case "bool": return <div className="py-1"><div className="flex items-center justify-between gap-4"><span className="font-semibold">{f.label}</span><Switch on={!!value} onChange={set} label={f.label} /></div>{(err || f.help) && <p className={err ? "err" : "mt-0.5 text-sm text-soft"}>{err || f.help}</p>}</div>;
    case "image": input = <ImageInput id={id} label={f.label} value={s} onChange={set} invalid={!!err} />; break;
    case "images": labelled = false; input = <ImagesInput label={f.label} value={(value as Img[]) ?? []} onChange={set} />; break;
    case "list": {
      labelled = false;
      const l = (value as string[]) ?? [];
      input = <div className="space-y-2">{l.map((x, i) => <div key={i} className="flex gap-2"><input className="field" aria-label={`${f.itemLabel} ${i + 1}`} maxLength={f.max} value={x} onChange={(e) => set(l.map((y, k) => (k === i ? e.target.value : y)))} /><button type="button" className="grid size-11 shrink-0 place-items-center text-soft hover:text-alert" aria-label={`Remove ${f.itemLabel.toLowerCase()} ${i + 1}`} onClick={() => set(l.filter((_, k) => k !== i))}><Trash2 size={17} /></button></div>)}<button type="button" className="btn btn-line" onClick={() => set([...l, ""])}><Plus size={17} aria-hidden />Add {f.itemLabel.toLowerCase()}</button></div>;
      break;
    }
    case "relation": {
      const o = opts[f.from];
      if (!f.many) {
        input = <select {...a} value={s} onChange={(e) => set(e.target.value)}><option value="">Choose…</option>{s && !o.some(([v]) => v === s) && <option value={s}>{s} (missing)</option>}{o.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>;
        break;
      }
      labelled = false;
      const l = (value as string[]) ?? [];
      input = <div role="group" aria-label={f.label} className="max-h-60 space-y-0.5 overflow-y-auto rounded-md border-[1.5px] border-[#cbbdb5] p-2">{!o.length && <p className="p-2 text-soft">Nothing to choose from yet.</p>}{o.map(([v, n]) => <label key={v} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded px-2 hover:bg-wash"><input type="checkbox" className="size-4.5 accent-maroon" checked={l.includes(v)} onChange={(e) => set(e.target.checked ? [...l, v] : l.filter((x) => x !== v))} />{n}</label>)}</div>;
      break;
    }
    case "repeater": {
      labelled = false;
      const l = (value as Doc[]) ?? [];
      const mv = (i: number, d: number) => { const c = [...l]; [c[i], c[i + d]] = [c[i + d], c[i]]; set(c); };
      const ic = "grid size-9 place-items-center rounded hover:bg-wash disabled:opacity-30";
      const shown = f.fields.filter((x) => x.name !== "id");
      input = (
        <div className="space-y-3">
          {l.map((row, i) => (
            <div key={i} className="rounded-md border border-line p-3">
              <div className="mb-1 flex items-center justify-between"><p className="font-semibold text-soft">{f.itemLabel} {i + 1}</p><span className="flex"><button type="button" className={ic} disabled={!i} onClick={() => mv(i, -1)} aria-label="Move up"><ArrowUp size={16} /></button><button type="button" className={ic} disabled={i === l.length - 1} onClick={() => mv(i, 1)} aria-label="Move down"><ArrowDown size={16} /></button>{!f.fixed && l.length > (f.min ?? 0) && <button type="button" className={`${ic} hover:text-alert`} onClick={() => set(l.filter((_, k) => k !== i))} aria-label={`Remove ${f.itemLabel.toLowerCase()} ${i + 1}`}><Trash2 size={16} /></button>}</span></div>
              <div className={`grid gap-3 ${shown.some((x) => x.wide) ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>{shown.map((x) => <FieldInput key={x.name} f={x} path={`${path}.${i}.${x.name}`} value={row[x.name]} errors={errors} opts={opts} set={(v) => set(l.map((r, k) => (k === i ? { ...r, [x.name]: v } : r)))} />)}</div>
            </div>
          ))}
          {!f.fixed && l.length < f.max && <button type="button" className="btn btn-line" onClick={() => set([...l, Object.fromEntries(f.fields.map((x) => [x.name, x.name === "price" || x.name === "mrp" ? NaN : blank(x)]))])}><Plus size={17} aria-hidden />Add {f.itemLabel.toLowerCase()}</button>}
        </div>
      );
      break;
    }
    default: input = <input {...a} type={f.type === "email" ? "email" : f.type === "phone" ? "tel" : "text"} maxLength={f.type === "text" ? f.max : 600} value={s} onChange={(e) => set(e.target.value)} />;
  }
  const rec = "rec" in f ? f.rec : undefined;
  return (
    <div className={f.wide ? "sm:col-span-full" : ""} data-error={err ? "" : undefined}>
      {labelled ? <label className="label" htmlFor={id}>{f.label}{f.required && <span className="text-alert" aria-hidden> *</span>}</label> : <p className="label">{f.label}{f.required && <span className="text-alert" aria-hidden> *</span>}</p>}
      {input}
      <div id={`${id}-h`} className="flex justify-between gap-4 text-sm">{err ? <p className="err">{err}</p> : <p className="mt-1 text-soft">{f.help}</p>}{rec && <p className={`mt-1 shrink-0 tabular-nums ${s.length > rec ? "text-alert" : "text-soft"}`}>{s.length} of {rec}</p>}</div>
    </div>
  );
}

function GooglePreview({ doc, titleField, url, brand }: { doc: Doc; titleField: string; url: string; brand: string }) {
  const t = String(doc.seoTitle || doc[titleField] || "Page title");
  const d = String(doc.seoDescription || doc.shortDescription || doc.excerpt || doc.intro || "Add a description so searchers know what this page offers.");
  return <div className="rounded-md border border-line p-4 sm:col-span-full"><p className="mb-2 text-sm text-soft">How it may look on Google</p><p className="truncate text-sm">{url}</p><p className="text-xl leading-snug text-[#1a0dab]">{clip(brand && t.length <= 40 ? `${t} | ${brand}` : t, 62)}</p><p className="text-[.95rem] text-[#4d5156]">{clip(d, 158)}</p></div>;
}

type Props = { mode: "resource" | "settings"; rkey: string; id: string; one: string; titleField: string; fields: Field[]; initial: Doc; opts: Options; site: string; brand: string; pathPrefix?: string };
const SIDE = new Set(["Status", "Where it appears", "Organise", "Look"]);

export default function ResourceForm({ mode, rkey, id, one, titleField, fields, initial, opts, site, brand, pathPrefix }: Props) {
  const start = useMemo(() => Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? blank(f)])), [fields, initial]);
  const [doc, setDoc] = useState<Doc>(start);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [slugTouched, setSlugTouched] = useState(id !== "new");
  const [ask, setAsk] = useState(false);
  const [busy, run] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const root = useRef<HTMLFormElement>(null);
  const hasSlug = fields.some((f) => f.type === "slug");
  const groups = [...new Set(fields.map((f) => f.group ?? "Details"))];
  const main = groups.filter((g) => !SIDE.has(g)), side = groups.filter((g) => SIDE.has(g));

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const set = (name: string) => (v: unknown) => {
    setDirty(true);
    if (name === "slug") setSlugTouched(true);
    setDoc((d) => {
      const n = { ...d, [name]: v };
      if (hasSlug && name === titleField && !slugTouched) n.slug = slugify(String(v));
      return n;
    });
    setErrors((e) => (Object.keys(e).some((k) => k === name || k.startsWith(`${name}.`)) ? Object.fromEntries(Object.entries(e).filter(([k]) => k !== name && !k.startsWith(`${name}.`))) : e));
  };
  const after = (r: Result) => {
    toast(r.message, r.ok);
    if (r.ok) return setDirty(false);
    if (r.errors) {
      setErrors(r.errors);
      requestAnimationFrame(() => root.current?.querySelector("[data-error]")?.scrollIntoView({ block: "center", behavior: "smooth" }));
    }
  };
  const offline = () => toast("Could not reach the server. Your changes are still here. Try again.", false);
  const save = () => run(async () => {
    try {
      if (mode === "settings") return after(await saveSettings(doc));
      const opened = Object.fromEntries(((initial.variants as { id: string; stock: number }[]) ?? []).filter((v) => v.id).map((v) => [v.id, v.stock]));
      const r = await saveResource(rkey, id, doc, opened);
      after(r);
      if (r.ok && id === "new") router.replace(`/admin/${rkey}/${r.id}`);
      else if (r.ok) router.refresh();
    } catch {
      offline();
    }
  });
  const block = (g: string) => (
    <section key={g} className="rounded-lg bg-white p-5 shadow-[0_1px_3px_rgb(35_24_21/.12)] lg:p-6">
      <h2 className="mb-4 text-lg">{g}</h2>
      <div className={`grid gap-5 ${SIDE.has(g) ? "" : "sm:grid-cols-2"}`}>
        {fields.filter((f) => (f.group ?? "Details") === g).map((f) => <FieldInput key={f.name} f={f} path={f.name} value={doc[f.name]} set={set(f.name)} errors={errors} opts={opts} />)}
        {g === "Search engines" && <GooglePreview doc={doc} titleField={titleField} brand={mode === "settings" ? "" : brand} url={`${site.replace(/^https?:\/\//, "")}${pathPrefix ?? ""}${doc.slug ?? ""}`} />}
      </div>
    </section>
  );
  const live = pathPrefix && id !== "new" && doc.slug === initial.slug && (doc.status === undefined || doc.status !== "draft") && doc.active !== false;
  return (
    <form ref={root} noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className={`grid items-start gap-5 ${side.length ? "xl:grid-cols-[1fr_21rem]" : "max-w-5xl"}`}>
        <div className="min-w-0 space-y-5">{main.map(block)}</div>
        {side.length > 0 && <div className="space-y-5">{side.map(block)}</div>}
      </div>
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-line bg-white px-4 py-3 lg:-mx-8 lg:px-8">
        <button className="btn btn-main" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <p className="text-soft" role="status">{dirty ? "You have unsaved changes" : ""}</p>
        <span className="ml-auto flex flex-wrap gap-1">
          {live && <Link href={`${pathPrefix}${initial.slug}`} target="_blank" className="btn text-maroon hover:underline"><ExternalLink size={17} aria-hidden />View on site</Link>}
          {rkey === "products" && id !== "new" && <button type="button" className="btn hover:underline" disabled={busy} onClick={() => run(async () => { try { const r = await duplicateProduct(id); toast(r.message, r.ok); if (r.id) router.push(`/admin/products/${r.id}`); } catch { offline(); } })}><Copy size={17} aria-hidden />Copy</button>}
          {mode === "resource" && id !== "new" && <button type="button" className="btn text-alert hover:underline" disabled={busy} onClick={() => setAsk(true)}><Trash2 size={17} aria-hidden />Delete</button>}
        </span>
      </div>
      {ask && <Confirm title={`Delete this ${one.toLowerCase()}?`} text="This can't be undone. To take it off the site for a while, hide it instead." yes="Delete" busy={busy} onClose={() => setAsk(false)} onYes={() => run(async () => { try { const r = await deleteResource(rkey, id); toast(r.message, r.ok); setAsk(false); if (r.ok) { setDirty(false); router.replace(`/admin/${rkey}`); router.refresh(); } } catch { offline(); } })} />}
    </form>
  );
}
