import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { col, hasDb, plain } from "./db";
import { live } from "./pricing";
import * as seed from "@/seed";
import type { Banner, Collection, Coupon, Page, Post, Product, Redirect, Review, Settings, SiteFaq } from "./types";

export const TAG = "store";

async function readAll<T>(name: string, fallback: T[]): Promise<T[]> {
  if (!hasDb()) return fallback;
  return (await (await col(name)).find({}).toArray()).map((d) => plain<T>(d)!);
}
const cached = <T>(name: string, fallback: T[]) =>
  cache(unstable_cache(() => readAll<T>(name, fallback), ["store-v1", name, hasDb() ? "db" : "seed"], { tags: [TAG], revalidate: 3600 }));

const allProducts = cached<Product>("products", seed.products);
const allCategories = cached<Collection>("categories", seed.categories);
const allConcerns = cached<Collection>("concerns", seed.concerns);
const allPosts = cached<Post>("posts", seed.posts);
const allPages = cached<Page>("pages", seed.pages);
const allFaqs = cached<SiteFaq>("faqs", seed.faqs);
const allBanners = cached<Banner>("banners", seed.banners);
const allRedirects = cached<Redirect>("redirects", seed.redirects);
const approvedReviews = cache(
  unstable_cache(
    async () => (hasDb() ? (await (await col("reviews")).find({ status: "approved" }).sort({ createdAt: -1 }).limit(2000).toArray()).map((d) => plain<Review>(d)!) : []),
    ["store-v1", "reviews", hasDb() ? "db" : "seed"],
    { tags: [TAG], revalidate: 3600 },
  ),
);
export const getSettings = cache(
  unstable_cache(
    async (): Promise<Settings> => {
      if (!hasDb()) return seed.settings;
      const d = plain<Settings & { id: string }>(await (await col("settings")).findOne({ _id: "main" }));
      return { ...seed.settings, ...(d ?? {}) };
    },
    ["store-v1", "settings", hasDb() ? "db" : "seed"],
    { tags: [TAG], revalidate: 3600 },
  ),
);

const order = <T extends { sortOrder: number }>(a: T, b: T) => a.sortOrder - b.sortOrder;

export const getProducts = cache(async () => {
  const [products, reviews] = await Promise.all([allProducts(), approvedReviews()]);
  const r = new Map<string, number[]>();
  for (const x of reviews) r.set(x.product, [...(r.get(x.product) ?? []), x.rating]);
  return products
    .filter((p) => p.status === "active" && p.variants.length)
    .map((p) => {
      const n = r.get(p.slug) ?? [];
      return { ...p, ratingCount: n.length, ratingAvg: n.length ? Math.round((n.reduce((a, b) => a + b, 0) / n.length) * 10) / 10 : 0 };
    })
    .sort(order);
});
export const getProduct = async (slug: string) => (await getProducts()).find((p) => p.slug === slug);
export const getCategories = async () => (await allCategories()).filter((c) => c.active).sort(order);
export const getConcerns = async () => (await allConcerns()).filter((c) => c.active).sort(order);
export const getReviews = async (product?: string) => (await approvedReviews()).filter((r) => !product || r.product === product);
export const getPosts = async () =>
  (await allPosts()).filter((p) => p.status === "published" && Date.parse(p.publishedAt) <= Date.now()).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
export const getPages = async () => (await allPages()).filter((p) => p.active).sort(order);
export const getFaqs = async () => (await allFaqs()).filter((f) => f.active).sort(order);
export const getBanners = async (placement: Banner["placement"]) => (await allBanners()).filter((b) => b.placement === placement && live(b)).sort(order);
export const getRedirect = async (from: string) => (await allRedirects()).find((r) => r.from === from)?.to;

/** Coupons are read fresh so a paused code or a reached limit takes effect at once. */
export const getCoupons = () => readAll<Coupon>("coupons", seed.coupons);
/** Uncached, so checkout sees real stock. */
export const getFreshProducts = async (slugs: string[]) =>
  hasDb()
    ? (await (await col("products")).find({ slug: { $in: slugs }, status: "active" }).toArray()).map((d) => plain<Product>(d)!)
    : seed.products.filter((p) => slugs.includes(p.slug));

const SYN: [RegExp, string][] = [
  [/ch[yi]?y?a?[vw]an\w*/g, "chyawanprash"],
  [/aswagandh?a|ashvagandha|ashwagandh\b/g, "ashwagandha"],
  [/guduchi|gilloy|giloi/g, "giloy"],
  [/shilajeet|silajit|shilajith/g, "shilajit"],
  [/aamla|awla|avla|gooseberry/g, "amla"],
  [/bhringaraj|bringraj|bhringraj\w*/g, "bhringraj"],
  [/trifala/g, "triphala"],
  [/knee|knees|ghutna/g, "joint"],
  [/constipation|kabz|acidity|gas\b/g, "digest"],
  [/sleep|neend|anxiety/g, "stress"],
  [/tail\b|tel\b/g, "oil"],
];
const norm = (s: string) => SYN.reduce((t, [r, w]) => t.replace(r, w), s.toLowerCase().normalize("NFKD"));

export async function searchProducts(q: string) {
  const words = norm(q.slice(0, 80)).split(/[^a-z0-9\u0900-\u097f]+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const [products, cats, cons] = await Promise.all([getProducts(), getCategories(), getConcerns()]);
  return products
    .map((p) => {
      const title = norm(`${p.name} ${p.hindiName}`);
      const mid = norm([p.subtitle, cats.find((c) => c.slug === p.category)?.name, ...p.concerns.map((c) => cons.find((x) => x.slug === c)?.name), ...p.concerns, ...p.ingredients.map((i) => i.name)].join(" "));
      const low = norm(`${p.shortDescription} ${p.benefits.join(" ")}`);
      let score = 0;
      for (const w of words) {
        const s = title.includes(w) ? 10 : mid.includes(w) ? 4 : low.includes(w) ? 1 : 0;
        if (!s) return { p, score: 0 };
        score += s;
      }
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.p.sortOrder - b.p.sortOrder)
    .map((x) => x.p);
}
