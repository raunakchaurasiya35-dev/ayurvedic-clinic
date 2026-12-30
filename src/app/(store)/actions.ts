"use server";
import { randomBytes, randomInt } from "node:crypto";
import { updateTag } from "next/cache";
import { z } from "zod";
import { col, hasDb, plain } from "@/lib/db";
import { cleanPhone, STATES } from "@/lib/format";
import { buildQuote, type CartLine, type Quote } from "@/lib/pricing";
import { allow, clientIp } from "@/lib/ratelimit";
import { moveStock } from "@/lib/stock";
import { getCoupons, getFreshProducts, getProduct, getSettings, TAG } from "@/lib/store";
import type { Coupon, Order } from "@/lib/types";

export type FormState = { ok: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string> };
const PREVIEW = "This is a preview without a database, so nothing was saved. Add MONGODB_URI to switch on orders and forms.";
const SLOW = "Too many tries from this connection. Please wait a while, or call us.";

const cartSchema = z.array(z.object({ slug: z.string().max(120), variantId: z.string().max(40), qty: z.number().int().min(1).max(99) })).max(40);

async function quote(lines: CartLine[], code: string): Promise<Quote> {
  const [products, coupons, s] = await Promise.all([getFreshProducts([...new Set(lines.map((l) => l.slug))]), getCoupons(), getSettings()]);
  return buildQuote(lines, products, coupons, s, code);
}
export async function quoteCart(lines: CartLine[], code: string): Promise<Quote> {
  return quote(cartSchema.parse(lines), z.string().max(40).parse(code));
}

const text = (max: number) => z.string().trim().max(max);
const phone = z.string().transform(cleanPhone).refine(Boolean, "Enter a 10-digit Indian mobile number.");
const email = z.union([z.literal(""), z.email("Check the email address.").max(160)]);
const errorsOf = (e: z.ZodError) => {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0])] ??= i.message;
  return out;
};

const orderSchema = z.object({
  name: text(80).min(2, "Enter your full name."),
  phone,
  email,
  address: text(240).min(8, "Enter your house number, street and area."),
  landmark: text(120),
  city: text(60).min(2, "Enter your city or town."),
  state: z.string().refine((s) => STATES.includes(s), "Choose your state."),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code."),
  note: text(400),
  paymentMethod: z.enum(["cod", "confirm"], { error: "Choose how you want to pay." }),
});
export type OrderResult = { ok: true; url: string } | { ok: false; message: string; errors?: Record<string, string>; refresh?: boolean };

export async function placeOrder(input: { form: Record<string, string>; lines: CartLine[]; code: string; expectedTotal: number; idemKey: string; website: string }): Promise<OrderResult> {
  if (!hasDb()) return { ok: false, message: PREVIEW };
  const s = await getSettings();
  if (s.ordersPaused) return { ok: false, message: s.pausedMessage };
  if (input.website) return { ok: false, message: "We couldn't place this order. Please call us." }; // hidden field, only bots fill it
  const parsed = orderSchema.safeParse(input.form);
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", errors: errorsOf(parsed.error) };
  const f = parsed.data;
  const lines = cartSchema.safeParse(input.lines);
  const idemKey = z.string().min(10).max(60).safeParse(input.idemKey);
  if (!lines.success || !lines.data.length || !idemKey.success) return { ok: false, message: "Your cart is empty.", refresh: true };

  const orders = await col("orders");
  const url = (o: Record<string, unknown>) => `/order/${o.number}?t=${o.token}`;
  const again = await orders.findOne({ idemKey: idemKey.data });
  if (again) return { ok: true, url: url(again as Record<string, unknown>) }; // double tap or retry after a dropped connection

  const ip = await clientIp();
  if (!(await allow("order-ip", ip, 12, 3600)) || !(await allow("order-phone", f.phone, 6, 3600))) return { ok: false, message: SLOW };

  const q = await quote(lines.data, input.code);
  if (!q.lines.length) return { ok: false, message: "The items in your cart are no longer available.", refresh: true };
  if (q.notices.length) return { ok: false, message: `${q.notices[0]} Please check your cart again.`, refresh: true };
  if (input.code && q.couponError) return { ok: false, message: q.couponError, refresh: true };
  const codFee = f.paymentMethod === "cod" ? s.codFee : 0;
  if (f.paymentMethod === "cod" && (!s.codEnabled || (s.codMaxOrder > 0 && q.total > s.codMaxOrder))) return { ok: false, message: "Cash on delivery is not available for this order. Choose the other option.", errors: { paymentMethod: "Not available for this order." } };
  if (f.paymentMethod === "confirm" && !s.confirmEnabled) return { ok: false, message: "Choose cash on delivery.", errors: { paymentMethod: "Not available right now." } };
  if (q.total + codFee !== input.expectedTotal) return { ok: false, message: "A price or offer changed while you were ordering. We have updated your total. Please check it and order again.", refresh: true };

  const coupons = await col("coupons");
  const coupon = q.couponCode ? plain<Coupon>(await coupons.findOne({ code: q.couponCode })) : null;
  if (coupon && coupon.perPhoneLimit > 0) {
    const used = await orders.countDocuments({ couponCode: coupon.code, "customer.phone": f.phone, status: { $ne: "cancelled" } });
    if (used >= coupon.perPhoneLimit) return { ok: false, message: coupon.auto && !input.code ? "This number has already used the current offer. Call us to order without it." : "This code has already been used with this mobile number. Remove it to continue.", errors: { phone: "Code already used with this number." } };
  }

  // Reserve stock line by line. Each update only succeeds while enough is left, so two buyers can't take the last jar.
  const taken: typeof q.lines = [];
  const giveBack = () => Promise.all(taken.map((l) => moveStock(l.slug, l.variantId, l.qty)));
  for (const l of q.lines) {
    if (!(await moveStock(l.slug, l.variantId, -l.qty))) {
      await giveBack();
      updateTag(TAG);
      return { ok: false, message: `${l.name} just sold out. Please check your cart again.`, refresh: true };
    }
    taken.push(l);
  }
  let couponCounted = false;
  if (coupon) {
    const guard = coupon.usageLimit > 0 ? { usedCount: { $lt: coupon.usageLimit } } : {};
    couponCounted = Boolean((await coupons.updateOne({ code: coupon.code, ...guard }, { $inc: { usedCount: 1 } })).modifiedCount);
    if (!couponCounted) {
      await giveBack();
      return { ok: false, message: "This code has just been fully used. Remove it to continue.", refresh: true };
    }
  }

  const now = new Date().toISOString();
  const day = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(2, 10).replace(/-/g, "");
  const { note, paymentMethod, ...customer } = f;
  const token = randomBytes(16).toString("base64url");
  for (let i = 0; i < 5; i++) {
    const number = `SB${day}${randomInt(1000, 9999)}`;
    const order: Omit<Order, "id"> & { idemKey: string } = {
      number, token, idemKey: idemKey.data, status: "new", paid: false, paymentMethod, customer, note,
      items: q.lines.map(({ slug, variantId, name, label, price, mrp, qty, image }) => ({ slug, variantId, name, label, price, mrp, qty, image })),
      subtotal: q.subtotal, discount: q.discount, couponCode: q.couponCode, shipping: q.shipping, codFee, total: q.total + codFee,
      courier: "", trackingNo: "", trackingUrl: "", adminNote: "", restocked: false,
      timeline: [{ status: "new", at: now, by: "Customer" }], createdAt: now, updatedAt: now,
    };
    try {
      await orders.insertOne({ _id: randomBytes(12).toString("hex"), ...order });
      updateTag(TAG);
      return { ok: true, url: `/order/${number}?t=${token}` };
    } catch (e) {
      const dup = await orders.findOne({ idemKey: idemKey.data });
      if (dup) {
        await giveBack(); // the same order arrived twice at the same moment; keep the first
        if (couponCounted) await coupons.updateOne({ code: coupon!.code }, { $inc: { usedCount: -1 } });
        return { ok: true, url: url(dup as Record<string, unknown>) };
      }
      if ((e as { code?: number }).code !== 11000) {
        console.error("[order] save failed", e);
        break;
      }
    }
  }
  await giveBack();
  if (couponCounted) await coupons.updateOne({ code: coupon!.code }, { $inc: { usedCount: -1 } });
  return { ok: false, message: "We couldn't save your order. Nothing was ordered. Please try again or call us." };
}

const vals = (fd: FormData) => Object.fromEntries([...fd].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")).map(([k, v]) => [k, String(v).slice(0, 2000)]));
const id = () => randomBytes(12).toString("hex");

export async function trackOrder(_: FormState, fd: FormData): Promise<FormState & { url?: string }> {
  const values = vals(fd);
  if (!hasDb()) return { ok: false, message: PREVIEW, values };
  if (!(await allow("track", await clientIp(), 20, 900))) return { ok: false, message: SLOW, values };
  const number = (values.number || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const p = cleanPhone(values.phone || "");
  const o = number && p ? await (await col("orders")).findOne({ number, "customer.phone": p }) : null;
  if (!o) return { ok: false, message: "We couldn't find an order with that number and mobile number. Check both and try again.", values };
  return { ok: true, message: "", url: `/order/${o.number}?t=${o.token}` };
}

const enquirySchema = z.object({ type: z.enum(["contact", "consult"]), name: text(80).min(2, "Enter your name."), phone, email, topic: text(120), message: text(2000).min(10, "Tell us a little more, at least a sentence.") });
export async function sendEnquiry(_: FormState, fd: FormData): Promise<FormState> {
  const values = vals(fd);
  if (values.website) return { ok: true, message: "Thank you." };
  const r = enquirySchema.safeParse({ email: "", topic: "", ...values });
  if (!r.success) return { ok: false, message: "Please check the highlighted fields.", errors: errorsOf(r.error), values };
  if (!hasDb()) return { ok: false, message: PREVIEW, values };
  if (!(await allow("enquiry", await clientIp(), 6, 3600))) return { ok: false, message: SLOW, values };
  const now = new Date().toISOString();
  await (await col("enquiries")).insertOne({ _id: id(), ...r.data, status: "new", adminNote: "", createdAt: now, updatedAt: now });
  return { ok: true, message: r.data.type === "consult" ? "Thank you. We have your question and will call you back." : "Thank you. We have your message and will reply soon." };
}

const reviewSchema = z.object({ product: text(120), name: text(60).min(2, "Enter your name."), city: text(60), phone: z.string(), rating: z.coerce.number({ error: "Choose a rating." }).int().min(1, "Choose a rating.").max(5), title: text(100), text: text(1500).min(10, "Write at least a sentence.") });
export async function sendReview(_: FormState, fd: FormData): Promise<FormState> {
  const values = vals(fd);
  if (values.website) return { ok: true, message: "Thank you." };
  const r = reviewSchema.safeParse({ phone: "", city: "", title: "", ...values });
  if (!r.success) return { ok: false, message: "Please check the highlighted fields.", errors: errorsOf(r.error), values };
  if (!hasDb()) return { ok: false, message: PREVIEW, values };
  if (!(await getProduct(r.data.product))) return { ok: false, message: "This product is no longer listed.", values };
  if (!(await allow("review", await clientIp(), 5, 86400))) return { ok: false, message: SLOW, values };
  const { phone: rawPhone, ...data } = r.data;
  const p = cleanPhone(rawPhone);
  const verified = p ? Boolean(await (await col("orders")).findOne({ "customer.phone": p, "items.slug": data.product, status: "delivered" })) : false;
  const now = new Date().toISOString();
  await (await col("reviews")).insertOne({ _id: id(), ...data, verified, status: "pending", createdAt: now, updatedAt: now });
  return { ok: true, message: "Thank you. Your review will appear after a quick check." };
}

export async function subscribe(_: FormState, fd: FormData): Promise<FormState> {
  const values = vals(fd);
  if (values.website) return { ok: true, message: "Thank you." };
  const e = z.email().max(160).safeParse((values.email || "").trim().toLowerCase());
  if (!e.success) return { ok: false, message: "Enter a valid email address.", values };
  if (!hasDb()) return { ok: false, message: PREVIEW, values };
  if (!(await allow("subscribe", await clientIp(), 6, 3600))) return { ok: false, message: SLOW, values };
  await (await col("subscribers")).updateOne({ email: e.data }, { $setOnInsert: { _id: id(), email: e.data, createdAt: new Date().toISOString() } }, { upsert: true });
  return { ok: true, message: "You're on the list." };
}
