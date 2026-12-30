import type { Metadata } from "next";
import Listing, { isFiltered, pageOf, type SP } from "@/components/store/Listing";
import PageHead from "@/components/store/PageHead";
import { Crumbs } from "@/components/store/ui";

import { meta } from "@/lib/seo";
import { getProducts } from "@/lib/store";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const n = pageOf(sp);
  return meta({ title: n > 1 ? `All Ayurvedic Products – Buy Online, page ${n}` : "All Ayurvedic Products – Buy Online", description: "Browse every product: chyawanprash, shilajit, churnas, juices, tablets, oils and tonics. Filter by type, concern or price. Delivery across India.", path: n > 1 ? `/shop?page=${n}` : "/shop", noindex: isFiltered(sp) });
}
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const [p, sp] = await Promise.all([getProducts(), searchParams]);
  const items = p;
  return (
    <>
      <Crumbs items={[{ name: "All products", href: "/shop" }]} />
      <PageHead title="All products" intro="Everything on our shelf. Filter by type, concern or price." />
      <Listing items={items} sp={sp} path="/shop" name="All products" intro="Everything on our shelf. Filter by type, concern or price." />
    </>
  );
}
