import Shell from "@/components/admin/Shell";
import { requireAdmin } from "@/lib/auth";
import { col } from "@/lib/db";
import { getSettings } from "@/lib/store";
export const dynamic = "force-dynamic";
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin();
  const n = async (c: string, status: string) => (await col(c)).countDocuments({ status });
  const [s, orders, msgs, reviews] = await Promise.all([getSettings(), n("orders", "new"), n("enquiries", "new"), n("reviews", "pending")]);
  return <Shell name={a.name} role={a.role} brand={s.brandName} counts={{ "/admin/orders": orders, "/admin/enquiries": msgs, "/admin/reviews": reviews }}>{children}</Shell>;
}
