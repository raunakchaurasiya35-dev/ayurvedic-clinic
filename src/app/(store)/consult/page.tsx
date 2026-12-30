import Pic from "@/components/Pic";
import { EnquiryForm } from "@/components/store/forms";
import PageHead from "@/components/store/PageHead";
import { Crumbs, FaqList } from "@/components/store/ui";
import { faqLd, meta } from "@/lib/seo";
import { getConcerns, getFaqs } from "@/lib/store";
export const metadata = meta({ title: "Ayurvedic Consultation by Phone – Ask for a Call Back", description: "Tell us your age, your main complaint and the medicines you take. We call you back to talk through which Ayurvedic products may suit you, at no charge.", path: "/consult", image: "/images/banners/consult-desktop.webp" });
export default async function Page() {
  const [concerns, faqs] = await Promise.all([getConcerns(), getFaqs()]);
  const list = faqs.filter((f) => f.group === "Advice" || f.group === "Using Ayurvedic products").slice(0, 6);
  return (
    <><Crumbs items={[{ name: "Consultation", href: "/consult" }]} /><PageHead title="Ask before you buy" intro="Tell us what is troubling you. We will call you back and talk through what may suit you, and what won't. There is no charge." />
      <div className="wrap grid gap-10 pb-14 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
        <div className="rounded-card bg-wash p-6 lg:p-8"><EnquiryForm type="consult" topics={[...concerns.map((c) => c.name), "Something else"]} /></div>
        <div>
          <Pic src="/images/banners/consult-mobile.webp" alt="" width={900} height={900} sizes="(max-width:1024px) 100vw, 480px" className="aspect-[4/3] w-full rounded-card object-cover object-top" />
          <h2 className="mt-6 text-2xl">What happens next</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 marker:font-semibold marker:text-maroon"><li>We read your message and call the number you gave.</li><li>We ask about your routine, food, sleep and current medicines.</li><li>We suggest a product only if one fits. You decide whether to order.</li></ol>
          <p className="mt-6 rounded-md bg-haldi-soft px-5 py-4"><strong>This is not emergency care.</strong> For chest pain, trouble breathing, fainting or heavy bleeding, call 112 or go to the nearest hospital.</p>
        </div>
      </div>
      {list.length > 0 && <section className="wrap band border-t border-line"><h2 className="h-sec mb-5">Before you ask</h2><FaqList items={list} schema={faqLd(list)} /></section>}</>
  );
}
