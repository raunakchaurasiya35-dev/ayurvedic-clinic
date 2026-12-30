import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogIndex from "@/components/store/BlogIndex";
import { slugify } from "@/lib/format";
import { meta } from "@/lib/seo";
import { getPosts } from "@/lib/store";
type P = { params: Promise<{ topic: string }> };
const topics = async () => [...new Set((await getPosts()).map((p) => p.category).filter(Boolean))];
export const generateStaticParams = async () => (await topics()).map((t) => ({ topic: slugify(t) }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { topic } = await params;
  const n = (await topics()).find((t) => slugify(t) === topic);
  return n ? meta({ title: `${n} – Ayurveda Guide`, description: `Articles about ${n.toLowerCase()} from our Ayurveda guide: plain-language advice on herbs, doses, routines and safety for everyday use at home.`, path: `/blog/topic/${topic}` }) : {};
}
export default async function Page({ params }: P) {
  const { topic } = await params;
  if (!(await topics()).some((t) => slugify(t) === topic)) notFound();
  return <BlogIndex topic={topic} />;
}
