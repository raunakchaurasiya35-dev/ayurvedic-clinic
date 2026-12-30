"use client";
import Image, { type ImageProps } from "next/image";

/** ImageKit files are resized by ImageKit's own CDN; local files by Next.js. */
const ik = ({ src, width, quality }: { src: string; width: number; quality?: number }) => {
  const u = new URL(src);
  u.searchParams.set("tr", `w-${width},q-${quality ?? 80},f-auto,c-at_max`);
  return u.toString();
};
export default function Pic(props: Omit<ImageProps, "src" | "loader"> & { src: string }) {
  const src = props.src || "/images/logo.webp";
  return <Image {...props} src={src} alt={props.alt} loader={src.startsWith("https://ik.imagekit.io/") ? ik : undefined} />;
}
