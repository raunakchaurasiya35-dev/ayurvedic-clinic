import { randomBytes } from "node:crypto";
import { assertAdmin, audit, sameOrigin } from "@/lib/auth";
import { col, plain } from "@/lib/db";
import { slugify } from "@/lib/format";

export const runtime = "nodejs";
const MAX = 10 * 1024 * 1024;
const bad = (message: string, status = 400) => Response.json({ message }, { status });

/** Looks at the file's real first bytes. The name and the type the browser sends can't be trusted. */
function kind(b: Uint8Array) {
  const s = (a: number, z: number) => String.fromCharCode(...b.slice(a, z));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && s(1, 4) === "PNG") return "png";
  if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") return "webp";
  if (s(4, 8) === "ftyp" && /^(avif|avis)/.test(s(8, 12))) return "avif";
  return "";
}

export async function GET() {
  try {
    await assertAdmin();
  } catch {
    return bad("Please sign in again.", 401);
  }
  const rows = await (await col("media")).find({}).sort({ createdAt: -1 }).limit(200).toArray();
  return Response.json(rows.map((r) => plain(r)));
}

export async function POST(req: Request) {
  let admin;
  try {
    admin = await assertAdmin();
  } catch {
    return bad("Your session has ended. Please sign in again.", 401);
  }
  if (!(await sameOrigin())) return bad("Request blocked.", 403);
  const { IMAGEKIT_PRIVATE_KEY: key, IMAGEKIT_FOLDER: folder = "/store" } = process.env;
  if (!key) return bad("ImageKit is not connected. Add IMAGEKIT_PRIVATE_KEY to your environment and restart.", 503);
  if (Number(req.headers.get("content-length") ?? 0) > MAX + 100_000) return bad("This photo is over 10 MB.", 413);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || !file.size) return bad("Choose a photo.");
  if (file.size > MAX) return bad("This photo is over 10 MB.", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = kind(bytes);
  if (!ext) return bad("Use a JPG, PNG, WebP or AVIF photo.", 415);

  const out = new FormData();
  out.set("file", new Blob([bytes], { type: `image/${ext === "jpg" ? "jpeg" : ext}` }));
  out.set("fileName", `${slugify(file.name.replace(/\.[^.]+$/, "")) || "photo"}.${ext}`);
  out.set("folder", folder);
  out.set("useUniqueFileName", "true");
  try {
    const r = await fetch(process.env.IMAGEKIT_UPLOAD_URL || "https://upload.imagekit.io/api/v1/files/upload", { method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}` }, body: out, signal: AbortSignal.timeout(45_000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("[imagekit]", r.status, j?.message);
      return bad(r.status === 401 || r.status === 403 ? "ImageKit rejected the key. Check IMAGEKIT_PRIVATE_KEY." : `ImageKit could not save this photo${j?.message ? `: ${j.message}` : "."}`, 502);
    }
    const row = { _id: randomBytes(12).toString("hex"), url: String(j.url), name: String(j.name), fileId: String(j.fileId), width: Number(j.width) || 0, height: Number(j.height) || 0, size: Number(j.size) || file.size, createdAt: new Date().toISOString() };
    await (await col("media")).insertOne(row);
    await audit(admin, "Uploaded photo", row.name);
    return Response.json({ url: row.url, name: row.name });
  } catch (e) {
    console.error("[imagekit]", e);
    return bad("ImageKit did not respond. Try again in a minute.", 504);
  }
}

export async function DELETE(req: Request) {
  let admin;
  try {
    admin = await assertAdmin();
  } catch {
    return bad("Please sign in again.", 401);
  }
  if (!(await sameOrigin())) return bad("Request blocked.", 403);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const media = await col("media");
  const m = await media.findOne({ _id: id });
  if (!m) return Response.json({ ok: true });
  for (const c of ["products", "posts", "pages", "banners", "categories", "concerns", "settings"]) {
    const rows = await (await col(c)).find({}).toArray();
    const hit = rows.find((r) => JSON.stringify(r).includes(String(m.url)));
    if (hit) return bad(`This photo is used in ${c === "settings" ? "Settings" : `${c}: ${hit.name ?? hit.title ?? ""}`}. Replace it there first.`, 409);
  }
  const auth = `Basic ${Buffer.from(`${process.env.IMAGEKIT_PRIVATE_KEY ?? ""}:`).toString("base64")}`;
  const r = await fetch(`${process.env.IMAGEKIT_API_URL || "https://api.imagekit.io/v1"}/files/${encodeURIComponent(String(m.fileId))}`, { method: "DELETE", headers: { Authorization: auth } }).catch(() => null);
  if (!r || (!r.ok && r.status !== 404)) return bad("ImageKit could not delete this photo. Try again.", 502);
  await media.deleteOne({ _id: id });
  await audit(admin, "Deleted photo", String(m.name));
  return Response.json({ ok: true });
}
