import "server-only";
import { col } from "./db";

/**
 * Adds or removes stock for one pack size in a single step. Taking stock only succeeds while enough is left,
 * so two customers can never both get the last one. Returns false when nothing was changed.
 */
export async function moveStock(slug: string, variantId: string, by: number): Promise<boolean> {
  const c = await col("products");
  for (let i = 0; i < 3; i++) {
    const p = await c.findOne({ slug });
    const at = ((p?.variants as { id: string; stock: number }[]) ?? []).findIndex((v) => v.id === variantId);
    if (!p || at < 0) return false;
    if (by < 0 && (p.variants as { stock: number }[])[at].stock < -by) return false;
    const r = await c.updateOne({ _id: p._id, [`variants.${at}.id`]: variantId, ...(by < 0 ? { [`variants.${at}.stock`]: { $gte: -by } } : {}) }, { $inc: { [`variants.${at}.stock`]: by } });
    if (r.modifiedCount) return true;
  }
  return false;
}
