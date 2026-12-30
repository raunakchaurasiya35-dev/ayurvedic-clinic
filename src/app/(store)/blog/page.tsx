import BlogIndex from "@/components/store/BlogIndex";
import { meta } from "@/lib/seo";
export const metadata = meta({ title: "Ayurveda Guide – Herbs, Doses & Daily Routines", description: "Practical Ayurveda articles: how to take triphala, who should avoid ashwagandha, checking shilajit at home, winter joint massage and daily routines.", path: "/blog" });
export default function Page() { return <BlogIndex />; }
