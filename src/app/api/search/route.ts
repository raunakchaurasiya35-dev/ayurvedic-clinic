import { searchProducts } from "@/lib/store";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const hits = (await searchProducts(q)).slice(0, 6).map((p) => ({ slug: p.slug, name: p.name, label: p.variants[0].label, price: p.variants[0].price, image: p.images[0]?.url ?? "" }));
  return Response.json(hits);
}
