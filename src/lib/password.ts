import { randomBytes, scrypt as _scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const scrypt = (pw: string, salt: Buffer, len: number, o: ScryptOptions) =>
  new Promise<Buffer>((res, rej) => _scrypt(pw, salt, len, o, (e, k) => (e ? rej(e) : res(k))));
const OPT: ScryptOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `s1$${salt.toString("base64")}$${(await scrypt(pw.normalize("NFKC"), salt, 64, OPT)).toString("base64")}`;
}
// Compared against when the email is unknown, so timing does not reveal which emails exist.
const DUMMY = `s1$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(64).toString("base64")}`;

export async function verifyPassword(pw: string, stored?: string) {
  const [, salt, hash] = (stored || DUMMY).split("$");
  const want = Buffer.from(hash, "base64");
  const got = await scrypt(pw.normalize("NFKC"), Buffer.from(salt, "base64"), 64, OPT);
  return got.length === want.length && timingSafeEqual(got, want) && Boolean(stored);
}
export function passwordProblem(pw: string) {
  if (pw.length < 12) return "Use at least 12 characters.";
  if (pw.length > 200) return "Use fewer than 200 characters.";
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) return "Use both letters and numbers.";
  if (/^(.)\1+$/.test(pw) || /password|baidyanath|12345678/i.test(pw)) return "That password is too easy to guess.";
  return "";
}
