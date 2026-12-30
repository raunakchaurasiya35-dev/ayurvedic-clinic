import "server-only";
import { col } from "@/lib/db";
import type { Options } from "@/components/admin/ResourceForm";
export async function relationOptions(): Promise<Options> {
  const get = async (n: string) => (await (await col(n)).find({}, { projection: { slug: 1, name: 1 } }).sort({ sortOrder: 1 }).toArray()).map((d): [string, string] => [String(d.slug), String(d.name)]);
  const [products, categories, concerns] = await Promise.all([get("products"), get("categories"), get("concerns")]);
  return { products, categories, concerns };
}
