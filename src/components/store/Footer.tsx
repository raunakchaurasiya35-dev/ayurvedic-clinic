import Link from "next/link";
import Pic from "@/components/Pic";
import { showPhone, telHref, waHref } from "@/lib/format";
import type { Collection, Page, Settings } from "@/lib/types";
import { NewsletterForm } from "./forms";

export default function Footer({ s, categories, pages }: { s: Settings; categories: Collection[]; pages: Page[] }) {
  const cols: [string, [string, string][]][] = [
    ["Shop", [...categories.map((c): [string, string] => [c.name, `/category/${c.slug}`]), ["All products", "/shop"], ["Offers", "/offers"]]],
    ["Help", [["Track order", "/track-order"], ["Contact us", "/contact"], ["Ask for a call back", "/consult"], ["FAQs", "/faqs"], ["Ayurveda guide", "/blog"], ...pages.filter((p) => p.footerGroup === "company").map((p): [string, string] => [p.title, `/${p.slug}`])]],
    ["Policies", pages.filter((p) => p.footerGroup === "policies").map((p) => [p.title, `/${p.slug}`])],
  ];
  const social = [["Instagram", s.instagram], ["Facebook", s.facebook], ["YouTube", s.youtube]].filter((x) => x[1]);
  const legal = [s.legalName, s.gstin && `GSTIN ${s.gstin}`, s.licenceNo && `Licence no. ${s.licenceNo}`, s.fssai && `FSSAI ${s.fssai}`].filter(Boolean);
  return (
    <footer className="no-print bg-maroon-deep text-[#f3e6e2]">
      <div className="wrap grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-12 lg:py-16">
        <div>
          <Link href="/" className="flex items-center gap-3 text-white"><Pic src={s.logo} alt="" width={72} height={72} className="size-16" /><span className="font-display text-xl font-bold leading-tight">{s.brandName}</span></Link>
          <address className="mt-5 not-italic">
            {s.street}<br />{s.city}, {s.state} {s.pincode}
            <span className="mt-3 block space-x-4">{[s.phone, s.phoneAlt].filter(Boolean).map((p) => <a key={p} href={telHref(p)} className="font-semibold text-white hover:underline">{showPhone(p)}</a>)}</span>
            {s.email && <a href={`mailto:${s.email}`} className="block hover:underline">{s.email}</a>}
            {s.hours && <span className="block">{s.hours}</span>}
            <a href={waHref(s.whatsapp, "Hello, I have a question.")} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold text-haldi hover:underline">Message us on WhatsApp</a>
          </address>
          <div className="mt-7 max-w-sm"><NewsletterForm /></div>
        </div>
        {cols.map(([h, links]) => links.length > 0 && (
          <nav key={h} aria-label={h}>
            <h2 className="text-lg text-white">{h}</h2>
            <ul className="mt-3 space-y-0.5">{links.map(([n, l]) => <li key={l}><Link href={l} className="inline-block py-1 hover:text-white hover:underline">{n}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/15">
        <div className="wrap space-y-3 py-6 text-[.92rem]">
          {s.footerNote && <p className="max-w-4xl">{s.footerNote}</p>}
          {(s.grievanceName || s.grievanceEmail) && <p>Grievance officer: {[s.grievanceName, s.grievanceEmail].filter(Boolean).join(", ")}</p>}
          <p className="flex flex-wrap gap-x-5 gap-y-1"><span>© {new Date().getFullYear()} {s.brandName}</span>{legal.map((l) => <span key={l as string}>{l}</span>)}{social.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{n}</a>)}</p>
        </div>
      </div>
    </footer>
  );
}
