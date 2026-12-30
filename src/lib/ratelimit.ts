import "server-only";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { col } from "./db";

export async function clientIp() {
  const h = await headers();
  return (h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim().slice(0, 64);
}
const key = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 40);

/** Counts one hit and returns false when the limit for the window is passed. */
export async function allow(bucket: string, id: string, max: number, windowSec: number) {
  const now = Date.now();
  const slot = Math.floor(now / (windowSec * 1000));
  const c = await col("ratelimits");
  const _id = key(`${bucket}:${id}:${slot}`);
  const r = await c.findOneAndUpdate({ _id }, { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date((slot + 2) * windowSec * 1000) } }, { upsert: true, returnDocument: "after" });
  return ((r?.n as number) ?? 1) <= max;
}
export async function peek(bucket: string, id: string, max: number, windowSec: number) {
  const slot = Math.floor(Date.now() / (windowSec * 1000));
  const d = await (await col("ratelimits")).findOne({ _id: key(`${bucket}:${id}:${slot}`) });
  return ((d?.n as number) ?? 0) < max;
}
