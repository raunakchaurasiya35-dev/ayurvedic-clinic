import Link from "next/link";
import { slugify } from "@/lib/format";
import { getPosts } from "@/lib/store";
import PageHead from "./PageHead";
import { Crumbs, PostCard } from "./ui";
export default async function BlogIndex({ topic }: { topic?: string }) {
  const posts = await getPosts();
  const topics = [...new Set(posts.map((p) => p.category).filter(Boolean))];
  const name = topics.find((t) => slugify(t) === topic);
  const list = name ? posts.filter((p) => p.category === name) : posts;
  const chip = "inline-flex min-h-11 items-center rounded-md border-[1.5px] border-line px-4 font-semibold hover:border-maroon aria-[current]:border-maroon aria-[current]:bg-maroon aria-[current]:text-white";
  return (
    <><Crumbs items={[{ name: "Ayurveda guide", href: "/blog" }, ...(name ? [{ name, href: `/blog/topic/${topic}` }] : [])]} />
      <PageHead title={name ?? "Ayurveda guide"} intro={name ? undefined : "How much to take, when, and who should not. Short, practical articles on the herbs in our shop."} />
      <div className="wrap pb-16">
        <nav aria-label="Topics"><ul className="mb-9 flex flex-wrap gap-2.5"><li><Link href="/blog" aria-current={!name ? "page" : undefined} className={chip}>All</Link></li>{topics.map((t) => <li key={t}><Link href={`/blog/topic/${slugify(t)}`} aria-current={t === name ? "page" : undefined} className={chip}>{t}</Link></li>)}</ul></nav>
        {list.length ? <ul className="grid gap-x-8 gap-y-11 md:grid-cols-2 lg:grid-cols-3">{list.map((p) => <li key={p.slug}><PostCard p={p} as="h2" /></li>)}</ul> : <p>New articles are on the way.</p>}
      </div></>
  );
}
