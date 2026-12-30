import MediaGrid from "@/components/admin/MediaGrid";
import type { Media } from "@/components/admin/media";
import { Head } from "@/components/admin/Shell";
import { requireAdmin } from "@/lib/auth";
import { col, plain } from "@/lib/db";
export default async function MediaPage() {
  await requireAdmin();
  const rows = (await (await col("media")).find({}).sort({ createdAt: -1 }).limit(300).toArray()).map((d) => plain<Media>(d)!);
  return <div className="pb-10"><Head title="Photos" help="Stored in your ImageKit account." /><MediaGrid rows={rows} ready={!!process.env.IMAGEKIT_PRIVATE_KEY} /></div>;
}
