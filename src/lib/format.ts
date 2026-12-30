export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const off = (price: number, mrp: number) => (mrp > price && mrp > 0 ? Math.floor(((mrp - price) / mrp) * 100) : 0);

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);

export const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : "";
export const fmtDateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "";

export const stripHtml = (h: string) =>
  h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
export const readMinutes = (html: string) => Math.max(1, Math.round(stripHtml(html).split(" ").length / 200));
export const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");

/** Accepts +91, 0 or 91 prefixes and returns the 10-digit Indian mobile number, or "". */
export const cleanPhone = (s: string) => {
  const d = s.replace(/\D/g, "").replace(/^(?:0091|91|0)(?=[6-9]\d{9}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? d : "";
};
export const telHref = (p: string) => `tel:+91${cleanPhone(p) || p.replace(/\D/g, "")}`;
export const waHref = (number: string, text: string) => `https://wa.me/91${cleanPhone(number) || number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
export const showPhone = (p: string) => {
  const d = cleanPhone(p);
  return d ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : p;
};

export const STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];
export const ORDER_STATUSES = ["new", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"] as const;
export const STATUS_LABEL: Record<string, string> = { new: "Order received", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned" };
