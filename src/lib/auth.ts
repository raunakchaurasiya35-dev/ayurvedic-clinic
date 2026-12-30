import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { col, hasDb } from "./db";

export type Admin = { id: string; name: string; email: string; role: "owner" | "editor" };
const HOURS = 12;
const secure = process.env.NODE_ENV === "production" && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(process.env.NEXT_PUBLIC_SITE_URL || "");
export const COOKIE = secure ? "__Host-admin" : "admin_session";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export async function startSession(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + HOURS * 3600_000);
  // Only the hash is stored: a leaked database cannot be used to sign in.
  await (await col("sessions")).insertOne({ _id: randomBytes(12).toString("hex"), tokenHash: sha(token), adminId, expiresAt, createdAt: new Date() });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure, sameSite: "strict", path: "/", expires: expiresAt });
}
export async function endSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await (await col("sessions")).deleteOne({ tokenHash: sha(t) });
  jar.delete({ name: COOKIE, path: "/", secure });
}
export async function endOtherSessions(adminId: string, keepCurrent = true) {
  const t = (await cookies()).get(COOKIE)?.value;
  await (await col("sessions")).deleteMany({ adminId, ...(keepCurrent && t ? { tokenHash: { $ne: sha(t) } } : {}) });
}

export const currentAdmin = cache(async (): Promise<Admin | null> => {
  if (!hasDb()) return null;
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t || t.length > 100) return null;
  const s = await (await col("sessions")).findOne({ tokenHash: sha(t), expiresAt: { $gt: new Date() } });
  if (!s) return null;
  const a = await (await col("admins")).findOne({ _id: s.adminId as string, active: true });
  return a ? { id: a._id, name: a.name as string, email: a.email as string, role: a.role as Admin["role"] } : null;
});

/** For pages: sends signed-out visitors to the login screen. */
export async function requireAdmin(role?: "owner") {
  const a = await currentAdmin();
  if (!a) redirect("/admin/login");
  if (role && a.role !== role) redirect("/admin?denied=1");
  return a;
}
/** For actions and API routes: every write calls this itself and never trusts the page that sent it. */
export async function assertAdmin(role?: "owner") {
  const a = await currentAdmin();
  if (!a) throw new Error("Your session has ended. Please sign in again.");
  if (role && a.role !== role) throw new Error("Only the owner can do this.");
  return a;
}
export async function sameOrigin() {
  const h = await headers();
  const o = h.get("origin");
  if (!o) return false;
  try {
    return new URL(o).host === (h.get("x-forwarded-host") || h.get("host"));
  } catch {
    return false;
  }
}
export async function audit(admin: Admin, action: string, detail = "") {
  await (await col("audit")).insertOne({ _id: randomBytes(12).toString("hex"), admin: admin.name, action, detail: detail.slice(0, 200), createdAt: new Date().toISOString() }).catch(() => {});
}
