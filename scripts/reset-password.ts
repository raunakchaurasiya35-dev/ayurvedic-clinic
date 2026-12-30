import { MongoClient } from "mongodb";
import { hashPassword, passwordProblem } from "../src/lib/password";

/** Locked out? Put ADMIN_EMAIL and a new ADMIN_PASSWORD in .env.local and run: npm run reset-password */
async function main() {
  const { MONGODB_URI: uri, ADMIN_EMAIL, ADMIN_PASSWORD: pw = "" } = process.env;
  if (!uri || !ADMIN_EMAIL) throw new Error("MONGODB_URI and ADMIN_EMAIL are needed in .env.local.");
  const bad = passwordProblem(pw);
  if (bad) throw new Error(`ADMIN_PASSWORD: ${bad}`);
  const client = await new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect();
  const db = client.db(process.env.MONGODB_DB || "shri_baidyanath");
  const admin = await db.collection("admins").findOneAndUpdate({ email: ADMIN_EMAIL.trim().toLowerCase() }, { $set: { passwordHash: await hashPassword(pw), active: true } });
  if (!admin) throw new Error("No admin has that email.");
  await db.collection("sessions").deleteMany({ adminId: String(admin._id) });
  console.log("Password changed. All old sessions were signed out.");
  await client.close();
}
main().catch((e) => {
  console.error("\nFailed:", e.message);
  process.exit(1);
});
