"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgePercent, BookOpen, CircleHelp, ExternalLink, FileText, HeartPulse, Home, Image as Img, Images, LayoutGrid, LogOut, Mail, Menu, MessageSquare, Package, Settings, ShoppingCart, Shuffle, Star, UserCog, X } from "lucide-react";
import { logout } from "@/app/admin/actions";
import { ToastProvider } from "./ui";

const NAV: [string, [string, string, typeof Home][]][] = [
  ["", [["Dashboard", "/admin", Home], ["Orders", "/admin/orders", ShoppingCart], ["Messages", "/admin/enquiries", MessageSquare], ["Reviews", "/admin/reviews", Star]]],
  ["Shop", [["Products", "/admin/products", Package], ["Categories", "/admin/categories", LayoutGrid], ["Health concerns", "/admin/concerns", HeartPulse], ["Discounts", "/admin/coupons", BadgePercent]]],
  ["Content", [["Banners", "/admin/banners", Img], ["Blog posts", "/admin/posts", BookOpen], ["Pages", "/admin/pages", FileText], ["FAQs", "/admin/faqs", CircleHelp], ["Photos", "/admin/media", Images]]],
  ["Setup", [["Settings", "/admin/settings", Settings], ["Subscribers", "/admin/subscribers", Mail], ["Redirects", "/admin/redirects", Shuffle], ["Team and password", "/admin/account", UserCog]]],
];
export default function Shell({ name, role, brand, counts, children }: { name: string; role: string; brand: string; counts: Record<string, number>; children: React.ReactNode }) {
  const path = usePathname();
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => d.current?.close(), [path]);
  const nav = (
    <nav aria-label="Admin" className="space-y-5 p-3">
      {NAV.map(([h, items]) => <div key={h}>{h && <p className="mb-1 px-3 text-sm text-[#d9b9b3]">{h}</p>}<ul>{items.filter(([, u]) => role === "owner" || u !== "/admin/settings").map(([n, u, I]) => {
        const on = u === "/admin" ? path === u : path === u || path.startsWith(`${u}/`);
        return <li key={u}><Link href={u} aria-current={on ? "page" : undefined} className="flex min-h-10 items-center gap-3 rounded-md px-3 font-medium text-[#f3e6e2] hover:bg-white/10 aria-[current]:bg-white aria-[current]:font-semibold aria-[current]:text-maroon"><I size={19} aria-hidden />{n}{counts[u] > 0 && <span className="ml-auto rounded-full bg-haldi px-2 text-sm font-bold text-ink">{counts[u]}</span>}</Link></li>;
      })}</ul></div>)}
    </nav>
  );
  return (
    <ToastProvider>
      <div className="min-h-dvh bg-wash text-base lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] print:block print:bg-white">
        <aside className="no-print sticky top-0 hidden h-dvh overflow-y-auto bg-maroon-deep lg:block"><p className="px-6 pb-1 pt-5 font-display text-lg font-bold leading-tight text-white">{brand}</p>{nav}</aside>
        <div className="flex min-w-0 flex-col">
          <header className="no-print flex items-center gap-2 border-b border-line bg-white px-4 py-2 lg:px-8">
            <button type="button" className="-ml-2 grid size-11 place-items-center lg:hidden" onClick={() => d.current?.showModal()} aria-label="Open menu"><Menu /></button>
            <p className="text-soft">Signed in as <strong className="text-ink">{name}</strong></p>
            <Link href="/" target="_blank" className="ml-auto flex min-h-11 items-center gap-2 px-2 font-semibold hover:text-maroon"><ExternalLink size={17} aria-hidden /><span className="hidden sm:inline">View shop</span><span className="sr-only sm:hidden">View shop</span></Link>
            <form action={logout}><button className="flex min-h-11 items-center gap-2 px-2 font-semibold hover:text-maroon"><LogOut size={17} aria-hidden />Sign out</button></form>
          </header>
          <main id="main" className="flex-1 px-4 pt-6 lg:px-8 print:p-0">{children}</main>
        </div>
      </div>
      <dialog ref={d} aria-label="Admin menu" onClick={(e) => e.target === d.current && d.current?.close()} className="m-0 h-dvh max-h-none w-72 bg-maroon-deep p-0 text-white backdrop:bg-black/50"><div className="flex items-center justify-between px-4 pt-3"><p className="font-display font-bold">{brand}</p><button type="button" className="grid size-11 place-items-center" onClick={() => d.current?.close()} aria-label="Close menu"><X /></button></div>{nav}</dialog>
    </ToastProvider>
  );
}
export const Head = ({ title, help, children }: { title: string; help?: string; children?: React.ReactNode }) => <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[1.7rem]">{title}</h1>{help && <p className="mt-1 text-soft">{help}</p>}</div>{children}</div>;
