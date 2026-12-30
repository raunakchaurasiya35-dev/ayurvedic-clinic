import type { Metadata } from "next";
import CartPage from "@/components/store/CartPage";
export const metadata: Metadata = { title: "Your cart", robots: { index: false } };
export default function Page() {
  return <div className="wrap pb-16 pt-8"><h1 className="h-page mb-6">Your cart</h1><CartPage /></div>;
}
