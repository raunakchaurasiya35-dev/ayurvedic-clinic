import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/store";
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSettings();
  return { name: s.brandName, short_name: s.brandName.split(" ").slice(0, 2).join(" "), description: s.seoDescription, start_url: "/", display: "minimal-ui", background_color: "#ffffff", theme_color: "#7b1e22", icons: [{ src: "/images/logo-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon.png", sizes: "192x192", type: "image/png" }] };
}
