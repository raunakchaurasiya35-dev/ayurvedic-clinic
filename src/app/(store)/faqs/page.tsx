import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PageHead from "@/components/store/PageHead";
import { Crumbs, FaqList } from "@/components/store/ui";
import { faqLd, meta } from "@/lib/seo";
import { getFaqs } from "@/lib/store";
export const metadata = meta({ title: "FAQs – Orders, Delivery, Returns & Using Ayurveda", description: "Answers about ordering, cash on delivery, shipping time, returns, and taking Ayurvedic products safely with other medicines or during pregnancy.", path: "/faqs" });
export default async function Page() {
  const faqs = await getFaqs();
  const groups = [...new Set(faqs.map((f) => f.group))];
  return (
    <><JsonLd data={faqLd(faqs)} /><Crumbs items={[{ name: "FAQs", href: "/faqs" }]} /><PageHead title="Questions and answers" />
      <div className="wrap space-y-14 pb-16">
        {groups.map((g) => <section key={g} className="grid gap-4 lg:grid-cols-[1fr_2.2fr] lg:gap-14"><h2 className="text-2xl">{g}</h2><FaqList items={faqs.filter((f) => f.group === g)} /></section>)}
        <p className="text-lg">Still have a question? <Link href="/contact" className="link">Contact us</Link>.</p>
      </div></>
  );
}
