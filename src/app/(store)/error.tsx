"use client";
import Link from "next/link";
export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  return <div className="wrap band"><h1 className="h-page">This page didn&apos;t load</h1><p className="mt-3 max-w-xl text-lg">Something went wrong on our side. Your cart is safe. Try again, or call us if it keeps happening.</p><div className="mt-6 flex gap-3"><button className="btn btn-main" onClick={reset}>Try again</button><Link href="/" className="btn btn-line">Go to the home page</Link></div></div>;
}
