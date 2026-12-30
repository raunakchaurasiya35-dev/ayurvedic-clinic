import { MongoClient, type Db, type Document, type IndexSpecification, type CreateIndexesOptions } from "mongodb";

/** With no MONGODB_URI the shop runs from the starter content, read-only, so you can preview it straight away. */
export const hasDb = () => Boolean(process.env.MONGODB_URI);

type Cache = { promise?: Promise<Db> };
const g = globalThis as typeof globalThis & { __mongo?: Cache };
const cache: Cache = (g.__mongo ??= {});

const INDEXES: [string, IndexSpecification, CreateIndexesOptions?][] = [
  ["products", { slug: 1 }, { unique: true }],
  ["categories", { slug: 1 }, { unique: true }],
  ["concerns", { slug: 1 }, { unique: true }],
  ["posts", { slug: 1 }, { unique: true }],
  ["pages", { slug: 1 }, { unique: true }],
  ["coupons", { code: 1 }, { unique: true }],
  ["redirects", { from: 1 }, { unique: true }],
  ["subscribers", { email: 1 }, { unique: true }],
  ["admins", { email: 1 }, { unique: true }],
  ["orders", { number: 1 }, { unique: true }],
  ["orders", { idemKey: 1 }, { unique: true }],
  ["orders", { createdAt: -1 }],
  ["reviews", { product: 1, status: 1 }],
  ["sessions", { tokenHash: 1 }, { unique: true }],
  ["sessions", { expiresAt: 1 }, { expireAfterSeconds: 0 }],
  ["ratelimits", { expiresAt: 1 }, { expireAfterSeconds: 0 }],
  ["audit", { createdAt: -1 }],
];

export async function ensureIndexes(db: Db) {
  for (const [c, spec, opts] of INDEXES)
    await db.collection(c).createIndex(spec, opts ?? {}).catch((e) => console.warn(`[db] index on ${c} ${JSON.stringify(spec)} not created: ${e.message}`));
}

export function getDb(): Promise<Db> {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  cache.promise ??= (async () => {
    const client = new MongoClient(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 8000, maxPoolSize: 10, ignoreUndefined: true });
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || "shri_baidyanath");
    await ensureIndexes(db).catch((e) => console.error("[db] index setup failed:", e.message));
    return db;
  })().catch((e) => {
    cache.promise = undefined; // let the next request retry
    throw e;
  });
  return cache.promise;
}

export async function col(name: string) {
  return (await getDb()).collection<Document & { _id: string }>(name);
}

/** Mongo document to plain object with a string id, safe to pass to client components. */
export function plain<T>(d: Document | null): T | null {
  if (!d) return null;
  const { _id, ...rest } = d;
  return JSON.parse(JSON.stringify({ id: String(_id), ...rest })) as T;
}
