import type { Metadata } from "next";
import Checkout from "@/components/store/Checkout";
import { getSettings } from "@/lib/store";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export default async function Page() {
  const s = await getSettings();
  return <div className="wrap pb-16 pt-8"><h1 className="h-page mb-6">Checkout</h1><Checkout cod={{ on: s.codEnabled, fee: s.codFee, max: s.codMaxOrder }} confirm={s.confirmEnabled} paused={s.ordersPaused ? s.pausedMessage : ""} estimate={s.deliveryEstimate} phone={s.phone} /></div>;
}
