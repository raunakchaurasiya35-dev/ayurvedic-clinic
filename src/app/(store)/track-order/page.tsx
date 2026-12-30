import { TrackForm } from "@/components/store/forms";
import PageHead from "@/components/store/PageHead";
import { Crumbs } from "@/components/store/ui";
import { showPhone, telHref } from "@/lib/format";
import { meta } from "@/lib/seo";
import { getSettings } from "@/lib/store";
export const metadata = meta({ title: "Track Your Order", description: "Check where your order is. Enter your order number and the mobile number you used at checkout to see its status, courier and tracking number.", path: "/track-order" });
export default async function Page() {
  const s = await getSettings();
  return (<><Crumbs items={[{ name: "Track order", href: "/track-order" }]} /><PageHead title="Track your order" intro="You need the order number, which starts with SB, and your mobile number." /><div className="wrap pb-16"><div className="max-w-md rounded-card bg-wash p-6"><TrackForm /></div><p className="mt-5">Lost your order number? Call <a className="link" href={telHref(s.phone)}>{showPhone(s.phone)}</a>.</p></div></>);
}
