import Link from "next/link";
import { notFound } from "next/navigation";
import ResourceForm from "@/components/admin/ResourceForm";
import { telHref, waHref } from "@/lib/format";
import { relationOptions } from "@/lib/admin/options";
import { resource } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth";
import { col, plain } from "@/lib/db";
import { SITE } from "@/lib/seo";
import { getSettings } from "@/lib/store";
export default async function Edit({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const me = await requireAdmin();
  const { resource: key, id } = await params;
  const r = resource(key);
  if (!r || (id === "new" && r.create === false)) notFound();
  const [d, opts, s] = await Promise.all([id === "new" ? null : col(key).then((c) => c.findOne({ _id: id })), relationOptions(), getSettings()]);
  if (id !== "new" && !d) notFound();
  const doc = plain<Record<string, unknown>>(d) ?? { ...r.defaults, ...(key === "posts" ? { author: me.name } : {}) };
  return (
    <div><Link href={`/admin/${key}`} className="link">{r.title}</Link><h1 className="mb-5 mt-2 text-[1.7rem]">{d ? String(doc[r.titleField]) : `Add ${r.one.toLowerCase()}`}</h1>
      {key === "enquiries" && <div className="mb-5 flex gap-3"><a className="btn btn-line" href={telHref(String(doc.phone))}>Call</a><a className="btn btn-wa" target="_blank" rel="noopener noreferrer" href={waHref(String(doc.phone), `Hello ${String(doc.name).split(" ")[0]}, thank you for writing to ${s.brandName}.`)}>Reply on WhatsApp</a></div>}
      <ResourceForm key={`${id}-${doc.updatedAt ?? ""}`} mode="resource" rkey={key} id={id} one={r.one} titleField={r.titleField} fields={r.fields} initial={doc} opts={opts} site={SITE} brand={s.brandName} pathPrefix={r.path?.("")} /></div>
  );
}
