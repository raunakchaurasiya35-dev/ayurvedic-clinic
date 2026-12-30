import { MongoClient } from "mongodb";
import * as seed from "../src/seed";
import { ensureIndexes } from "../src/lib/db";
import { hashPassword, passwordProblem } from "../src/lib/password";

/** Adds starter content and the first admin. Safe to run again: it never overwrites anything already in the database. */
async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is empty. Add it to .env.local first.");
  const client = await new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect();
  const db = client.db(process.env.MONGODB_DB || "shri_baidyanath");
  await ensureIndexes(db);

  const sets = { products: seed.products, categories: seed.categories, concerns: seed.concerns, posts: seed.posts, pages: seed.pages, faqs: seed.faqs, banners: seed.banners, coupons: seed.coupons, redirects: seed.redirects };
  for (const [name, rows] of Object.entries(sets)) {
    const c = db.collection<{ _id: string }>(name);
    if (await c.findOne({})) {
      console.log(`${name}: already has content, skipped`);
      continue;
    }
    await c.insertMany(rows.map(({ id, ...r }) => ({ _id: id, ...r })));
    console.log(`${name}: added ${rows.length}`);
  }
  const s = db.collection<{ _id: string }>("settings");
  if (!(await s.findOne({ _id: "main" }))) await s.insertOne({ _id: "main", ...seed.settings });

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const pw = process.env.ADMIN_PASSWORD || "";
  const admins = db.collection<{ _id: string }>("admins");
  if (await admins.findOne({})) console.log("admin: already exists, skipped");
  else if (!email || !pw) console.log("admin: NOT created. Add ADMIN_EMAIL and ADMIN_PASSWORD to .env.local and run this again.");
  else {
    const bad = passwordProblem(pw);
    if (bad) throw new Error(`ADMIN_PASSWORD: ${bad}`);
    await admins.insertOne({ _id: "owner", email, name: process.env.ADMIN_NAME || "Owner", role: "owner", active: true, passwordHash: await hashPassword(pw), createdAt: new Date().toISOString() } as never);
    console.log(`admin: created ${email}. You can now remove ADMIN_PASSWORD from .env.local.`);
  }
  await client.close();
}
main().catch((e) => {
  console.error("\nSeed failed:", e.message);
  process.exit(1);
});
