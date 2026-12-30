import Link from "next/link";
import { EnquiryForm } from "@/components/store/forms";
import PageHead from "@/components/store/PageHead";
import { Crumbs } from "@/components/store/ui";
import { showPhone, telHref, waHref } from "@/lib/format";
import { meta } from "@/lib/seo";
import { getSettings } from "@/lib/store";
export const metadata = meta({ title: "Contact Us – Ayurvedic Shop in Sunderpur, Varanasi", description: "Call, WhatsApp or visit our Ayurvedic shop on BHU-BLW Road, Sunderpur, Varanasi. Send a message about an order, a product or a bulk enquiry.", path: "/contact" });
export default async function Page() {
  const s = await getSettings();
  const full = [s.street, s.city, s.state, s.pincode].filter(Boolean).join(", ");
  const map = s.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.brandName}, ${full}`)}`;
  return (
    <><Crumbs items={[{ name: "Contact us", href: "/contact" }]} /><PageHead title="Contact us" intro="The quickest way to reach us is by phone or WhatsApp." />
      <div className="wrap grid gap-10 pb-16 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <div className="space-y-7">
          <div><h2 className="text-xl">Phone</h2>{[s.phone, s.phoneAlt].filter(Boolean).map((p) => <a key={p} href={telHref(p)} className="block py-1 font-display text-2xl font-semibold text-maroon hover:underline">{showPhone(p)}</a>)}{s.hours && <p className="text-soft">{s.hours}</p>}<a href={waHref(s.whatsapp, "Hello, I have a question.")} target="_blank" rel="noopener noreferrer" className="btn btn-wa mt-3">Message on WhatsApp</a></div>
          {s.email && <div><h2 className="text-xl">Email</h2><a className="link" href={`mailto:${s.email}`}>{s.email}</a></div>}
          <div><h2 className="text-xl">Visit the shop</h2><address className="mt-1 not-italic">{full}</address><a className="link mt-2 inline-block" href={map} target="_blank" rel="noopener noreferrer">Open in Google Maps</a></div>
          <p>Asking about an order? <Link className="link" href="/track-order">Track it here</Link>.</p>
          {(s.grievanceName || s.grievanceEmail) && <div><h2 className="text-xl">Grievance officer</h2><p>{[s.grievanceName, s.grievanceEmail].filter(Boolean).join(", ")}</p></div>}
        </div>
        <div className="rounded-card bg-wash p-6 lg:p-8"><h2 className="mb-5 text-2xl">Send a message</h2><EnquiryForm type="contact" topics={["An order", "A product", "Bulk or clinic order", "Something else"]} /></div>
      </div></>
  );
}
