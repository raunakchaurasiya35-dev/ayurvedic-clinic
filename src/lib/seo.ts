import type { Metadata } from "next";
import type { Collection, Faq, Post, Product, Review, Settings } from "./types";
import { stripHtml } from "./format";

export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
export const abs = (p: string) => (/^https?:/.test(p) ? p : `${SITE}${p.startsWith("/") ? p : `/${p}`}`);

export function meta(o: { title: string; description: string; path: string; image?: string; noindex?: boolean; type?: "website" | "article"; absolute?: boolean; publishedTime?: string; modifiedTime?: string }): Metadata {
  const images = [{ url: abs(o.image || "/images/banners/rasayana-desktop.webp") }];
  return {
    // The brand is added by the layout. Long titles go without it, so Google does not cut them off.
    title: o.absolute || o.title.length > 40 ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: abs(o.path) },
    robots: o.noindex ? { index: false, follow: true } : undefined,
    openGraph: { title: o.title, description: o.description, url: abs(o.path), type: o.type ?? "website", locale: "en_IN", images, ...(o.type === "article" ? { publishedTime: o.publishedTime, modifiedTime: o.modifiedTime } : {}) } as Metadata["openGraph"],
    twitter: { card: "summary_large_image", title: o.title, description: o.description, images: images.map((i) => i.url) },
  };
}

const org = () => ({ "@id": `${SITE}/#store` });

export const storeLd = (s: Settings) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Store", "Organization"],
      ...org(),
      name: s.brandName,
      ...(s.legalName && { legalName: s.legalName }),
      url: SITE,
      logo: abs("/images/logo-512.png"),
      image: abs("/images/logo-512.png"),
      telephone: `+91${s.phone}`,
      ...(s.email && { email: s.email }),
      address: { "@type": "PostalAddress", streetAddress: s.street, addressLocality: s.city, addressRegion: s.state, ...(s.pincode && { postalCode: s.pincode }), addressCountry: "IN" },
      ...(s.mapUrl && { hasMap: s.mapUrl }),
      currenciesAccepted: "INR",
      ...(s.codEnabled && { paymentAccepted: "Cash on delivery" }),
      sameAs: [s.instagram, s.facebook, s.youtube].filter(Boolean),
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: SITE,
      name: s.brandName,
      inLanguage: "en-IN",
      publisher: org(),
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE}/search?q={search_term_string}` }, "query-input": "required name=search_term_string" },
    },
  ],
});

export type Crumb = { name: string; href: string };
export const crumbsLd = (c: Crumb[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: c.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: abs(x.href) })),
});
export const faqLd = (f: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: f.map((x) => ({ "@type": "Question", name: x.question, acceptedAnswer: { "@type": "Answer", text: x.answer } })),
});
export const listLd = (c: { name: string; intro: string; path: string }, items: Product[]) => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: c.name,
  description: c.intro,
  url: abs(c.path),
  isPartOf: { "@id": `${SITE}/#website` },
  mainEntity: { "@type": "ItemList", numberOfItems: items.length, itemListElement: items.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/product/${p.slug}`), name: p.name })) },
});

/** Ratings are only included when real, approved reviews exist. */
export function productLd(p: Product, s: Settings, category: Collection | undefined, reviews: Review[]) {
  const url = abs(`/product/${p.slug}`);
  const offer = (v: Product["variants"][number]) => ({
    "@type": "Offer",
    url,
    sku: v.sku || undefined,
    price: v.price,
    priceCurrency: "INR",
    itemCondition: "https://schema.org/NewCondition",
    availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    seller: org(),
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: s.freeShippingAbove > 0 && v.price >= s.freeShippingAbove ? 0 : s.shippingFee, currency: "INR" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
    },
    ...(s.returnDays > 0 && {
      hasMerchantReturnPolicy: { "@type": "MerchantReturnPolicy", applicableCountry: "IN", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: s.returnDays, returnMethod: "https://schema.org/ReturnByMail", returnFees: "https://schema.org/ReturnFeesCustomerResponsibility" },
    }),
  });
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: p.name,
    ...(p.hindiName && { alternateName: p.hindiName }),
    description: p.shortDescription || stripHtml(p.description),
    image: p.images.map((i) => abs(i.url)),
    sku: p.variants[0]?.sku || undefined,
    brand: { "@type": "Brand", name: s.brandName },
    ...(category && { category: category.name }),
    ...(p.manufacturer && { manufacturer: { "@type": "Organization", name: p.manufacturer } }),
    offers: p.variants.length === 1 ? offer(p.variants[0]) : { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: Math.min(...p.variants.map((v) => v.price)), highPrice: Math.max(...p.variants.map((v) => v.price)), offerCount: p.variants.length, offers: p.variants.map(offer) },
    ...(p.ratingCount ? {
      aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg, reviewCount: p.ratingCount },
      review: reviews.slice(0, 10).map((r) => ({ "@type": "Review", author: { "@type": "Person", name: r.name }, datePublished: r.createdAt?.slice(0, 10), reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 }, ...(r.title && { name: r.title }), reviewBody: r.text })),
    } : {}),
  };
}
export const postLd = (p: Post, s: Settings) => ({
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: p.title.slice(0, 110),
  description: p.excerpt,
  image: p.cover ? [abs(p.cover)] : undefined,
  datePublished: p.publishedAt,
  dateModified: p.updatedAt || p.publishedAt,
  author: { "@type": p.author.includes("Desk") || p.author === s.brandName ? "Organization" : "Person", name: p.author, url: abs("/about") },
  ...(p.reviewer && { reviewedBy: { "@type": "Person", name: p.reviewer } }),
  publisher: org(),
  mainEntityOfPage: abs(`/blog/${p.slug}`),
  articleSection: p.category,
  keywords: p.tags.join(", "),
  inLanguage: "en-IN",
});
