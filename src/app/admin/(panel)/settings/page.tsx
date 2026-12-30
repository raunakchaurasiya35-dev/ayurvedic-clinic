import { Head } from "@/components/admin/Shell";
import ResourceForm from "@/components/admin/ResourceForm";
import { SETTINGS_FIELDS } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth";
import { SITE } from "@/lib/seo";
import { getSettings } from "@/lib/store";
export default async function SettingsPage() {
  await requireAdmin("owner");
  const s = await getSettings();
  return <><Head title="Settings" help="Changes appear on the website as soon as you save." /><ResourceForm mode="settings" rkey="settings" id="main" one="Settings" titleField="brandName" fields={SETTINGS_FIELDS} initial={s as unknown as Record<string, unknown>} opts={{ products: [], categories: [], concerns: [] }} site={SITE} brand={s.brandName} /></>;
}
