import { assertAdmin, audit } from "@/lib/auth";
import { col, plain } from "@/lib/db";
import type { Order } from "@/lib/types";

/** Text that starts with = + - or @ is prefixed, so Excel shows it instead of running it. */
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
export async function GET(req: Request) {
  let admin;
  try {
    admin = await assertAdmin();
  } catch {
    return new Response("Please sign in.", { status: 401 });
  }
  const what = new URL(req.url).searchParams.get("what");
  let rows: unknown[][];
  if (what === "orders") {
    const o = (await (await col("orders")).find({}).sort({ createdAt: -1 }).limit(10000).toArray()).map((d) => plain<Order>(d)!);
    rows = [["Order", "Date", "Status", "Paid", "Payment", "Name", "Phone", "Email", "Address", "Landmark", "City", "State", "PIN", "Items", "Subtotal", "Discount", "Code", "Delivery", "Cash fee", "Total", "Courier", "Tracking", "Note"], ...o.map((x) => [x.number, new Date(x.createdAt!).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), x.status, x.paid ? "Yes" : "No", x.paymentMethod, x.customer.name, x.customer.phone, x.customer.email, x.customer.address, x.customer.landmark, x.customer.city, x.customer.state, x.customer.pincode, x.items.map((i) => `${i.name} (${i.label}) x${i.qty}`).join("; "), x.subtotal, x.discount, x.couponCode, x.shipping, x.codFee, x.total, x.courier, x.trackingNo, x.note])];
  } else if (what === "subscribers") {
    rows = [["Email", "Joined"], ...(await (await col("subscribers")).find({}).sort({ createdAt: -1 }).toArray()).map((d) => [d.email, d.createdAt])];
  } else return new Response("Not found", { status: 404 });
  await audit(admin, `Downloaded ${what}`);
  return new Response("\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${what}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
