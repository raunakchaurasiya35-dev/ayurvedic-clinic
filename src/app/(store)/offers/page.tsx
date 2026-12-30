import type { Metadata } from "next";
import Listing, { isFiltered, pageOf, type SP } from "@/components/store/Listing";
import PageHead from "@/components/store/PageHead";
import { Crumbs } from "@/components/store/ui";
import { off } from "@/lib/format";
import { meta } from "@/lib/seo";
import { getProducts } from "@/lib/store";
import type { Product } from "@/lib/types";

const top = (p: Product) => Math.max(...p.variants.map((v) => off(v.price, v.mrp)));

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const n = pageOf(sp);
  return meta({ title: n > 1 ? `Offers on Ayurvedic Products, page ${n}` : "Offers on Ayurvedic Products", description: "Current offers on Ayurvedic medicines, juices, oils and tonics. See the MRP, the price you pay and how much you save on each product.", path: n > 1 ? `/offers?page=${n}` : "/offers", noindex: isFiltered(sp) });
}
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const [p, sp] = await Promise.all([getProducts(), searchParams]);
  const items = p.filter((x) => x.variants.some((v) => off(v.price, v.mrp) > 0)).sort((a, b) => Number(b.isDeal) - Number(a.isDeal) || top(b) - top(a));
  return (
    <>
      <Crumbs items={[{ name: "Offers", href: "/offers" }]} />
      <PageHead title="Offers" intro="Products selling below MRP, biggest saving first." />
      <Listing items={items} sp={sp} path="/offers" name="Offers" intro="Products selling below MRP, biggest saving first." />
    </>
  );
}
