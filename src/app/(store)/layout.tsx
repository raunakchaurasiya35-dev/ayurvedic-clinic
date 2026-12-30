import Script from "next/script";
import { Phone } from "lucide-react";
import JsonLd from "@/components/JsonLd";
import Footer from "@/components/store/Footer";
import Header, { type NavLink } from "@/components/store/Header";
import { CartDrawer, CartProvider } from "@/components/store/cart";
import { telHref, waHref } from "@/lib/format";
import { storeLd } from "@/lib/seo";
import { getCategories, getConcerns, getPages, getSettings } from "@/lib/store";
import type { Collection } from "@/lib/types";

export const revalidate = 3600;

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-7">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.064 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.693.625.711.226 1.358.194 1.87.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.999-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.002-5.45 4.437-9.884 9.89-9.884a9.82 9.82 0 0 1 6.99 2.896 9.9 9.9 0 0 1 2.9 7.01c-.002 5.45-4.437 9.87-9.897 9.87m-4.763 1.614 5.5 0c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12c0 2.12.56 4.2 1.62 6.03L0 24l6.09-1.6a11.97 11.97 0 0 0 5.91 1.56z" />
    </svg>
  );
}

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [s, categories, concerns, pages] = await Promise.all([getSettings(), getCategories(), getConcerns(), getPages()]);
  const nav = (base: string) => (c: Collection): NavLink => ({ name: c.name, href: `/${base}/${c.slug}`, tagline: c.tagline, image: c.image, color: c.color });
  const ga = /^G-[A-Z0-9]+$/.test(s.gaId) ? s.gaId : "";
  return (
    <CartProvider>
      <JsonLd data={storeLd(s)} />
      <Header brand={s.brandName} logo={s.logo} phone={s.phone} announcements={s.announcements} categories={categories.map(nav("category"))} concerns={concerns.map(nav("concern"))} />
      <main id="main" className="min-h-[50vh]">{children}</main>
      <Footer s={s} categories={categories} pages={pages} />
      <CartDrawer />
      <div className="no-print fixed bottom-20 right-4 z-20 flex gap-3 lg:bottom-6 lg:right-6">
        <a href={telHref(s.phone)} aria-label="Call us" title="Call us" className="grid size-14 place-items-center rounded-full bg-maroon text-white shadow-lg transition-colors hover:bg-maroon-deep"><Phone size={24} aria-hidden /></a>
        <a href={waHref(s.whatsapp, "Hello, I have a question about your products.")} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" title="WhatsApp" className="grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition-colors hover:bg-[#128C7E]"><WhatsAppIcon /></a>
      </div>
      {ga && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" /><Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`}</Script></>}
    </CartProvider>
  );
}
