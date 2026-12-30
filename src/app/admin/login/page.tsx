import { redirect } from "next/navigation";
import Pic from "@/components/Pic";
import { LoginForm } from "@/components/admin/account";
import { currentAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/store";
export const dynamic = "force-dynamic";
export default async function Login() {
  if (await currentAdmin().catch(() => null)) redirect("/admin");
  const s = await getSettings().catch(() => null);
  return <main className="grid min-h-dvh place-items-center bg-wash p-4"><div className="w-full max-w-sm rounded-lg bg-white p-7 shadow-[0_2px_12px_rgb(35_24_21/.12)]"><Pic src={s?.logo || "/images/logo.webp"} alt="" width={72} height={72} className="size-18" /><h1 className="mb-5 mt-3 text-2xl">Sign in to manage your shop</h1><LoginForm /></div></main>;
}
