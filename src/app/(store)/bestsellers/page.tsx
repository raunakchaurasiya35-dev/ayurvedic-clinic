import type { Metadata } from "next";
import Listing, { isFiltered, pageOf, type SP } from "@/components/store/Listing";
import PageHead from "@/components/store/PageHead";
import { Crumbs } from "@/components/store/ui";

import { meta } from "@/lib/seo";
import { getProducts } from "@/lib/store";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const n = pageOf(sp);
  return meta({ title: n > 1 ? `Bestselling Ayurvedic Products, page ${n}` : "Bestselling Ayurvedic Products", description: "Our bestselling Ayurvedic products in one place, from chyawanprash and triphala to hair oil and ashwagandha. Delivery and COD across India.", path: n > 1 ? `/bestsellers?page=${n}` : "/bestsellers", noindex: isFiltered(sp) });
}
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const [p, sp] = await Promise.all([getProducts(), searchParams]);
  const items = p.filter((x) => x.isBestseller);
  return (
    <>
      <Crumbs items={[{ name: "Bestsellers", href: "/bestsellers" }]} />
      <PageHead title="Bestsellers" intro="A good place to start if you are new to Ayurveda." />
      <Listing items={items} sp={sp} path="/bestsellers" name="Bestsellers" intro="A good place to start if you are new to Ayurveda." />
    </>
  );
}
