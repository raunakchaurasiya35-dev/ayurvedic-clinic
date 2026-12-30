import type { Coupon, Product, Settings } from "./types";

export type CartLine = { slug: string; variantId: string; qty: number };
export type QuoteLine = CartLine & { name: string; label: string; price: number; mrp: number; image: string; category: string; stock: number };
export type Quote = {
  lines: QuoteLine[];
  notices: string[];
  subtotal: number;
  mrpTotal: number;
  discount: number;
  couponCode: string;
  couponLabel: string;
  couponError: string;
  shipping: number;
  freeShippingGap: number;
  total: number;
};
export const MAX_QTY = 10;

export const live = (x: { active: boolean; startsAt?: string; endsAt?: string }, now = Date.now()) =>
  x.active && (!x.startsAt || Date.parse(x.startsAt) <= now) && (!x.endsAt || Date.parse(x.endsAt) > now);

export function couponValue(c: Coupon, lines: QuoteLine[], subtotal: number): { amount: number; error: string } {
  if (!live(c)) return { amount: 0, error: "This code is not active right now." };
  if (c.usageLimit > 0 && (c.usedCount ?? 0) >= c.usageLimit) return { amount: 0, error: "This code has been fully used." };
  if (subtotal < c.minOrder) return { amount: 0, error: `Add ₹${c.minOrder - subtotal} more to use this code.` };
  const base = c.categories.length ? lines.filter((l) => c.categories.includes(l.category)).reduce((s, l) => s + l.price * l.qty, 0) : subtotal;
  if (!base) return { amount: 0, error: "This code does not apply to the items in your cart." };
  if (c.kind === "shipping") return { amount: 0, error: "" };
  let amount = c.kind === "percent" ? Math.floor((base * c.value) / 100) : c.value;
  if (c.kind === "percent" && c.maxDiscount > 0) amount = Math.min(amount, c.maxDiscount);
  return { amount: Math.min(amount, base), error: "" };
}

/** The only place totals are worked out. Prices always come from the catalogue, never from the browser. */
export function buildQuote(cart: CartLine[], products: Product[], coupons: Coupon[], s: Settings, code = ""): Quote {
  const notices: string[] = [];
  const lines: QuoteLine[] = [];
  const merged = new Map<string, CartLine>();
  for (const l of cart.slice(0, 40)) {
    const k = `${l.slug}|${l.variantId}`;
    const prev = merged.get(k);
    merged.set(k, { ...l, qty: (prev?.qty ?? 0) + Math.max(1, Math.floor(l.qty) || 1) });
  }
  for (const l of merged.values()) {
    const p = products.find((x) => x.slug === l.slug);
    const v = p?.variants.find((x) => x.id === l.variantId);
    if (!p || !v) {
      notices.push("An item in your cart is no longer sold and was removed.");
      continue;
    }
    if (v.stock < 1) {
      notices.push(`${p.name} is out of stock and was removed.`);
      continue;
    }
    const qty = Math.min(l.qty, v.stock, MAX_QTY);
    if (qty < l.qty) notices.push(v.stock < MAX_QTY ? `Only ${v.stock} of ${p.name} left, so we changed the quantity.` : `You can order up to ${MAX_QTY} of ${p.name} at a time. Message us for bulk orders.`);
    lines.push({ slug: p.slug, variantId: v.id, qty, name: p.name, label: v.label, price: v.price, mrp: Math.max(v.mrp, v.price), image: p.images[0]?.url ?? "", category: p.category, stock: v.stock });
  }
  const subtotal = lines.reduce((t, l) => t + l.price * l.qty, 0);
  const mrpTotal = lines.reduce((t, l) => t + l.mrp * l.qty, 0);

  let picked: Coupon | undefined;
  let discount = 0;
  let couponError = "";
  const wanted = code.trim().toUpperCase();
  if (wanted && lines.length) {
    const c = coupons.find((x) => x.code === wanted);
    const r = c ? couponValue(c, lines, subtotal) : { amount: 0, error: "We don't recognise this code." };
    if (r.error) couponError = r.error;
    else {
      picked = c;
      discount = r.amount;
    }
  }
  if (!picked && lines.length) {
    // Best automatic offer, if one applies.
    for (const c of coupons.filter((x) => x.auto)) {
      const r = couponValue(c, lines, subtotal);
      const worth = c.kind === "shipping" ? s.shippingFee : r.amount;
      const best = picked ? (picked.kind === "shipping" ? s.shippingFee : discount) : 0;
      if (!r.error && worth > best) {
        picked = c;
        discount = r.amount;
      }
    }
  }
  const after = subtotal - discount;
  const freeByAmount = s.freeShippingAbove > 0 && after >= s.freeShippingAbove;
  const shipping = !lines.length || freeByAmount || picked?.kind === "shipping" ? 0 : s.shippingFee;
  return {
    lines, notices, subtotal, mrpTotal, discount,
    couponCode: picked?.code ?? "",
    couponLabel: picked ? picked.description || picked.code : "",
    couponError, shipping,
    freeShippingGap: shipping > 0 && s.freeShippingAbove > 0 ? s.freeShippingAbove - after : 0,
    total: after + shipping,
  };
}
