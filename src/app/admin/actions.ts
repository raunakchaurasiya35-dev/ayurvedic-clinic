"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { assertAdmin, audit, endOtherSessions, endSession, startSession, type Admin } from "@/lib/auth";
import { buildSchema } from "@/lib/admin/fields";
import { resource, SETTINGS_FIELDS } from "@/lib/admin/resources";
import { col, hasDb, plain } from "@/lib/db";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/format";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/password";
import { allow, clientIp, peek } from "@/lib/ratelimit";
import { moveStock } from "@/lib/stock";
import { cleanHtml } from "@/lib/sanitize";
import { TAG } from "@/lib/store";
import type { Order } from "@/lib/types";

export type Result = { ok: boolean; message: string; errors?: Record<string, string>; id?: string };
const newId = () => randomBytes(12).toString("hex");
const fail = (e: unknown): Result => ({ ok: false, message: e instanceof Error && !("code" in e) ? e.message : "Something went wrong. Nothing was saved. Please try again." });

export async function login(_: Result, fd: FormData): Promise<Result> {
  if (!hasDb()) return { ok: false, message: "No database is connected. Add MONGODB_URI to .env.local, run “npm run seed”, then restart." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 160);
  const pw = String(fd.get("password") ?? "").slice(0, 300);
  if (!email || !pw) return { ok: false, message: "Enter your email and password." };
  try {
    const ip = await clientIp();
    const wait = { ok: false, message: "Too many failed attempts. Wait 15 minutes and try again." };
    if (!(await peek("login-ip", ip, 20, 900)) || !(await peek("login-user", email, 8, 900))) return wait;
    const a = await (await col("admins")).findOne({ email, active: true });
    if (!(await verifyPassword(pw, a?.passwordHash as string | undefined)) || !a) {
      await Promise.all([allow("login-ip", ip, 20, 900), allow("login-user", email, 8, 900)]);
      return { ok: false, message: "That email or password is not right." };
    }
    await startSession(a._id);
    await audit({ id: a._id, name: a.name as string, email, role: a.role as Admin["role"] }, "Signed in");
  } catch (e) {
    console.error("[login]", e);
    return { ok: false, message: "The database did not respond. Check MONGODB_URI and that this server's address is allowed in Atlas." };
  }
  redirect("/admin");
}
export async function logout() {
  await endSession();
  redirect("/admin/login");
}

const SITE_DATA = new Set(["enquiries", "subscribers"]); // these don't appear on the website, so no refresh is needed
type Row = Record<string, unknown>;

export async function saveResource(key: string, id: string, input: unknown, stockWhenOpened: Record<string, number> = {}): Promise<Result> {
  try {
    const admin = await assertAdmin();
    const r = resource(key);
    if (!r || (id === "new" && r.create === false)) return { ok: false, message: "Unknown section." };
    const parsed = buildSchema(r.fields).safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const i of parsed.error.issues) errors[i.path.join(".")] ??= i.message;
      return { ok: false, message: `Please fix ${Object.keys(errors).length === 1 ? "the highlighted field" : `${Object.keys(errors).length} highlighted fields`}.`, errors };
    }
    const d = parsed.data as Row;
    const err = (f: string, m: string): Result => ({ ok: false, message: m, errors: { [f]: m } });
    for (const f of r.fields) if (f.type === "richtext") {
      d[f.name] = cleanHtml(String(d[f.name] ?? ""));
      if (f.required && !d[f.name]) return err(f.name, `${f.label} is required.`);
    }
    const c = await col(key);
    const old = id === "new" ? null : await c.findOne({ _id: id });
    if (id !== "new" && !old) return { ok: false, message: "This item was deleted. Go back to the list." };

    if (key === "products") {
      const vs = d.variants as { id: string; price: number; mrp: number; label: string; stock: number }[];
      for (const [i, v] of vs.entries()) {
        // Orders may have come in while this form was open, so apply the change in stock rather than the old total.
        const cur = (old?.variants as { id: string; stock: number }[] | undefined)?.find((x) => x.id === v.id);
        const opened = Object.hasOwn(stockWhenOpened, v.id) ? stockWhenOpened[v.id] : undefined;
        if (cur && typeof opened === "number") v.stock = Math.max(0, cur.stock + (v.stock - opened));
        if (v.price > v.mrp) return err(`variants.${i}.price`, "Selling price can't be higher than MRP.");
        if (!v.id || vs.findIndex((x) => x.id === v.id) !== i) v.id = `v${randomBytes(4).toString("hex")}`;
      }
      if (new Set(vs.map((v) => v.label.toLowerCase())).size !== vs.length) return err("variants.0.label", "Two pack sizes have the same name.");
      d.related = (d.related as string[]).filter((s) => s !== d.slug);
    }
    if (key === "coupons") {
      d.code = String(d.code).toUpperCase().replace(/\s/g, "");
      if (!/^[A-Z0-9]{3,30}$/.test(d.code as string)) return err("code", "Use 3 to 30 letters and numbers.");
      if (d.kind === "percent" && ((d.value as number) < 1 || (d.value as number) > 90)) return err("value", "Enter a percentage between 1 and 90.");
      if (d.kind === "flat" && (d.value as number) < 1) return err("value", "Enter an amount.");
      if (!old) d.usedCount = 0;
    }
    if (d.startsAt && d.endsAt && String(d.endsAt) <= String(d.startsAt)) return err("endsAt", "The end must be after the start.");
    if (key === "posts" && !d.publishedAt) d.publishedAt = new Date().toISOString();
    if (key === "pages" && ["admin", "api", "shop", "cart", "checkout", "blog", "product", "category", "concern", "order", "search", "offers", "bestsellers", "contact", "consult", "faqs", "track-order"].includes(d.slug as string)) return err("slug", "This address is already used by the shop.");
    if (key === "redirects") {
      d.from = String(d.from).replace(/^https?:\/\/[^/]+/i, "").replace(/\/+$/, "") || "/";
      if (!String(d.from).startsWith("/") || d.from === "/") return err("from", "Start with / and don't use the home page.");
      if (d.from === d.to || (await c.findOne({ from: d.to as string, to: d.from as string }))) return err("to", "This would send visitors round in a loop.");
    }
    for (const u of ["slug", "code", "from", "email"]) if (u in d && ["products", "categories", "concerns", "posts", "pages", "coupons", "redirects", "subscribers"].includes(key) && d[u]) {
      const hit = await c.findOne({ [u]: d[u] });
      if (hit && hit._id !== id) return err(u, u === "slug" ? "Another item already uses this address." : "This already exists.");
    }

    const now = new Date().toISOString();
    const docId = old ? id : newId();
    if (old) await c.updateOne({ _id: id }, { $set: { ...d, updatedAt: now } });
    else await c.insertOne({ _id: docId, ...d, createdAt: now, updatedAt: now });

    // A changed address keeps working: the old one redirects and links between items follow.
    if (old && r.path && old.slug !== d.slug) {
      const from = r.path(String(old.slug)), to = r.path(String(d.slug));
      const red = await col("redirects");
      await red.deleteMany({ from: to });
      await red.updateMany({ to: from }, { $set: { to } });
      await red.updateOne({ from }, { $set: { to, updatedAt: now }, $setOnInsert: { _id: newId(), from, createdAt: now } }, { upsert: true });
      const swap = async (name: string, field: string, many: boolean) => {
        const cc = await col(name);
        if (!many) return void (await cc.updateMany({ [field]: old.slug }, { $set: { [field]: d.slug } }));
        for (const doc of await cc.find({ [field]: old.slug }).toArray()) await cc.updateOne({ _id: doc._id }, { $set: { [field]: (doc[field] as string[]).map((s) => (s === old.slug ? d.slug : s)) } });
      };
      if (key === "categories") { await swap("products", "category", false); await swap("coupons", "categories", true); }
      if (key === "concerns") await swap("products", "concerns", true);
      if (key === "products") { await swap("products", "related", true); await swap("posts", "products", true); await swap("reviews", "product", false); }
    }
    await audit(admin, `${old ? "Changed" : "Added"} ${r.one.toLowerCase()}`, String(d[r.titleField] ?? ""));
    if (!SITE_DATA.has(key)) updateTag(TAG);
    return { ok: true, message: old ? "Saved." : `${r.one} added.`, id: docId };
  } catch (e) {
    console.error("[save]", key, e);
    if ((e as { code?: number }).code === 11000) return { ok: false, message: "Another item already uses this address or code." };
    return fail(e);
  }
}

/** One-click changes in a list: only fields shown there as switches or statuses. */
export async function quickSet(key: string, id: string, name: string, value: unknown): Promise<Result> {
  try {
    const admin = await assertAdmin();
    const r = resource(key);
    const f = r?.fields.find((x) => x.name === name);
    const c = r?.columns.find((x) => x.name === name && (x.as === "toggle" || x.as === "status"));
    if (!r || !f || !c) return { ok: false, message: "That can't be changed here." };
    const v = buildSchema([f]).parse({ [name]: value });
    const res = await (await col(key)).findOneAndUpdate({ _id: id }, { $set: { ...v, updatedAt: new Date().toISOString() } }, { returnDocument: "after" });
    if (!res) return { ok: false, message: "This item was deleted." };
    await audit(admin, `${r.one}: ${f.label} set to ${String(value)}`, String(res[r.titleField] ?? ""));
    if (!SITE_DATA.has(key)) updateTag(TAG);
    return { ok: true, message: "Saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteResource(key: string, id: string): Promise<Result> {
  try {
    const admin = await assertAdmin();
    const r = resource(key);
    if (!r) return { ok: false, message: "Unknown section." };
    const c = await col(key);
    const d = await c.findOne({ _id: id });
    if (!d) return { ok: true, message: "Already deleted." };
    if (key === "categories") {
      const n = await (await col("products")).countDocuments({ category: d.slug as string });
      if (n) return { ok: false, message: `${n} product${n > 1 ? "s use" : " uses"} this category. Move ${n > 1 ? "them" : "it"} first, or hide the category instead.` };
    }
    await c.deleteOne({ _id: id });
    await audit(admin, `Deleted ${r.one.toLowerCase()}`, String(d[r.titleField] ?? ""));
    if (!SITE_DATA.has(key)) updateTag(TAG);
    return { ok: true, message: "Deleted." };
  } catch (e) {
    return fail(e);
  }
}

export async function duplicateProduct(id: string): Promise<Result> {
  try {
    const admin = await assertAdmin();
    const c = await col("products");
    const d = await c.findOne({ _id: id });
    if (!d) return { ok: false, message: "This product was deleted." };
    let slug = `${d.slug}-copy`;
    while (await c.findOne({ slug })) slug += "-2";
    const now = new Date().toISOString(), nid = newId();
    await c.insertOne({ ...d, _id: nid, slug, name: `${d.name} (copy)`, status: "draft", isBestseller: false, isDeal: false, createdAt: now, updatedAt: now });
    await audit(admin, "Copied product", String(d.name));
    return { ok: true, message: "Copied as a draft.", id: nid };
  } catch (e) {
    return fail(e);
  }
}

export async function saveSettings(input: unknown): Promise<Result> {
  try {
    const admin = await assertAdmin("owner");
    const p = buildSchema(SETTINGS_FIELDS).safeParse(input);
    if (!p.success) {
      const errors: Record<string, string> = {};
      for (const i of p.error.issues) errors[i.path.join(".")] ??= i.message;
      return { ok: false, message: "Please fix the highlighted fields.", errors };
    }
    const d = p.data as Row;
    if (!d.codEnabled && !d.confirmEnabled && !d.ordersPaused) return { ok: false, message: "Keep at least one way to pay, or pause online orders.", errors: { codEnabled: "Switch on at least one payment option." } };
    if (d.gaId && !/^G-[A-Z0-9]{4,}$/.test(d.gaId as string)) return { ok: false, message: "Check the Google Analytics ID.", errors: { gaId: "It should look like G-ABC123XYZ." } };
    if (d.pincode && !/^[1-9]\d{5}$/.test(d.pincode as string)) return { ok: false, message: "Check the PIN code.", errors: { pincode: "Enter 6 digits." } };
    await (await col("settings")).updateOne({ _id: "main" }, { $set: { ...d, updatedAt: new Date().toISOString() } }, { upsert: true });
    await audit(admin, "Changed settings");
    updateTag(TAG);
    return { ok: true, message: "Settings saved." };
  } catch (e) {
    return fail(e);
  }
}

const orderEdit = z.object({
  status: z.enum(ORDER_STATUSES), paid: z.boolean(), courier: z.string().trim().max(80), trackingNo: z.string().trim().max(80),
  trackingUrl: z.union([z.literal(""), z.url({ protocol: /^https$/, error: "The tracking link must start with https://" })]), adminNote: z.string().trim().max(2000),
});
export async function updateOrder(id: string, input: unknown): Promise<Result> {
  try {
    const admin = await assertAdmin();
    const p = orderEdit.safeParse(input);
    if (!p.success) return { ok: false, message: p.error.issues[0].message };
    const c = await col("orders");
    const o = plain<Order>(await c.findOne({ _id: id }));
    if (!o) return { ok: false, message: "Order not found." };
    const d = p.data;
    const now = new Date().toISOString();
    const moved = d.status !== o.status;
    const closed = (s: string) => s === "cancelled" || s === "returned";
    if (moved && closed(o.status)) return { ok: false, message: `This order is ${STATUS_LABEL[o.status].toLowerCase()} and its stock was put back. Create a new order instead.` };
    if (d.status === "shipped" && moved && !d.trackingNo && !d.courier) return { ok: false, message: "Add the courier or tracking number before marking it as shipped." };
    // Matching on the old status stops two people from restocking the same order twice.
    const res = await c.updateOne({ _id: id, status: o.status }, { $set: { ...d, updatedAt: now, ...(moved && closed(d.status) ? { restocked: true } : {}) }, ...(moved ? { $push: { timeline: { status: d.status, at: now, by: admin.name } } as never } : {}) });
    if (!res.matchedCount) return { ok: false, message: "Someone else just changed this order. Reload the page." };
    if (moved && closed(d.status) && !o.restocked) {
      for (const i of o.items) await moveStock(i.slug, i.variantId, i.qty);
      if (o.couponCode && d.status === "cancelled") await (await col("coupons")).updateOne({ code: o.couponCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
      updateTag(TAG);
    }
    await audit(admin, moved ? `Order marked ${STATUS_LABEL[d.status].toLowerCase()}` : "Order details changed", o.number);
    return { ok: true, message: moved && closed(d.status) ? "Saved. The stock was put back." : "Saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function changePassword(_: Result, fd: FormData): Promise<Result> {
  try {
    const admin = await assertAdmin();
    const now = String(fd.get("current") ?? ""), next = String(fd.get("next") ?? "");
    if (!(await allow("pw", admin.id, 8, 900))) return { ok: false, message: "Too many tries. Wait 15 minutes." };
    const c = await col("admins");
    const a = await c.findOne({ _id: admin.id });
    if (!(await verifyPassword(now, a?.passwordHash as string))) return { ok: false, message: "Your current password is not right." };
    const bad = passwordProblem(next);
    if (bad) return { ok: false, message: bad };
    if (next !== String(fd.get("again") ?? "")) return { ok: false, message: "The new passwords don't match." };
    await c.updateOne({ _id: admin.id }, { $set: { passwordHash: await hashPassword(next) } });
    await endOtherSessions(admin.id);
    await audit(admin, "Changed password");
    return { ok: true, message: "Password changed. Other devices were signed out." };
  } catch (e) {
    return fail(e);
  }
}
export async function addStaff(_: Result, fd: FormData): Promise<Result> {
  try {
    const admin = await assertAdmin("owner");
    const p = z.object({ name: z.string().trim().min(2, "Enter a name.").max(60), email: z.email("Check the email address.").max(160), role: z.enum(["owner", "editor"]), password: z.string() }).safeParse({ name: fd.get("name"), email: String(fd.get("email") ?? "").trim().toLowerCase(), role: fd.get("role"), password: fd.get("password") });
    if (!p.success) return { ok: false, message: p.error.issues[0].message };
    const bad = passwordProblem(p.data.password);
    if (bad) return { ok: false, message: bad };
    const c = await col("admins");
    if (await c.findOne({ email: p.data.email })) return { ok: false, message: "This email already has access." };
    await c.insertOne({ _id: newId(), name: p.data.name, email: p.data.email, role: p.data.role, active: true, passwordHash: await hashPassword(p.data.password), createdAt: new Date().toISOString() });
    await audit(admin, "Added team member", p.data.email);
    return { ok: true, message: `${p.data.name} can now sign in.` };
  } catch (e) {
    return fail(e);
  }
}
export async function removeStaff(id: string): Promise<Result> {
  try {
    const admin = await assertAdmin("owner");
    if (id === admin.id) return { ok: false, message: "You can't remove yourself." };
    const c = await col("admins");
    const a = await c.findOne({ _id: id });
    await c.deleteOne({ _id: id });
    await endOtherSessions(id, false);
    await audit(admin, "Removed team member", String(a?.email ?? ""));
    return { ok: true, message: "Removed and signed out." };
  } catch (e) {
    return fail(e);
  }
}
