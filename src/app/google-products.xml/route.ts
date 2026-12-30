import { abs, SITE } from "@/lib/seo";
import { getCategories, getProducts, getSettings } from "@/lib/store";
import { x, xmlResponse } from "@/lib/xml";
export const revalidate = 3600;
/** Product feed for Google Merchant Center. Submit this address there to list products on Google Shopping. */
export async function GET() {
  const [s, products, cats] = await Promise.all([getSettings(), getProducts(), getCategories()]);
  const items = products.flatMap((p) => p.variants.map((v) => {
    const sale = v.mrp > v.price;
    return `<item><g:id>${x(v.sku || `${p.slug}-${v.id}`)}</g:id><title>${x(`${p.name}, ${v.label}`)}</title><description>${x(p.shortDescription)}</description><link>${abs(`/product/${p.slug}`)}</link><g:image_link>${x(abs(p.images[0]?.url ?? "/images/logo-512.png"))}</g:image_link>${p.images.slice(1, 10).map((i) => `<g:additional_image_link>${x(abs(i.url))}</g:additional_image_link>`).join("")}<g:availability>${v.stock > 0 ? "in_stock" : "out_of_stock"}</g:availability><g:price>${sale ? v.mrp : v.price}.00 INR</g:price>${sale ? `<g:sale_price>${v.price}.00 INR</g:sale_price>` : ""}<g:brand>${x(s.brandName)}</g:brand><g:condition>new</g:condition><g:identifier_exists>no</g:identifier_exists><g:product_type>${x(cats.find((c) => c.slug === p.category)?.name ?? "")}</g:product_type>${p.variants.length > 1 ? `<g:item_group_id>${x(p.slug)}</g:item_group_id><g:size>${x(v.label)}</g:size>` : ""}<g:shipping><g:country>IN</g:country><g:price>${s.freeShippingAbove > 0 && v.price >= s.freeShippingAbove ? 0 : s.shippingFee}.00 INR</g:price></g:shipping></item>`;
  }));
  return xmlResponse(`<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${x(s.brandName)}</title><link>${SITE}</link><description>${x(s.seoDescription)}</description>${items.join("")}</channel></rss>`);
}
