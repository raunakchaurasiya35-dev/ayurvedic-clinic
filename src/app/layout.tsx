import type { Metadata, Viewport } from "next";
import { getSettings } from "@/lib/store";
import { SITE } from "@/lib/seo";
import "./globals.css";

export const viewport: Viewport = { themeColor: "#7b1e22", width: "device-width", initialScale: 1 };

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(SITE),
    title: { default: s.seoTitle, template: `%s | ${s.brandName}` },
    description: s.seoDescription,
    applicationName: s.brandName,
    robots: s.allowIndexing ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } } : { index: false, follow: false },
    formatDetection: { telephone: false },
    openGraph: { siteName: s.brandName, locale: "en_IN", type: "website" },
    verification: { google: s.googleVerification || undefined, other: s.bingVerification ? { "msvalidate.01": s.bingVerification } : undefined },
    alternates: { types: { "application/rss+xml": "/feed.xml" } },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preload" href="/fonts/anek-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/mukta-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
