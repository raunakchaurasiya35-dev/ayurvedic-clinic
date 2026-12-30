import sanitizeHtml from "sanitize-html";
import { slugify } from "./format";

export function cleanHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ["p", "h2", "h3", "h4", "ul", "ol", "li", "strong", "em", "u", "s", "a", "blockquote", "img", "br", "hr", "table", "thead", "tbody", "tr", "th", "td"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "width", "height", "loading"] },
    allowedSchemes: ["https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    transformTags: {
      h1: "h2",
      b: "strong",
      i: "em",
      a: (tagName, a) => ({
        tagName,
        attribs: (/^https?:/i.test(a.href || "") ? { href: a.href, target: "_blank", rel: "noopener noreferrer" } : { href: a.href || "#" }) as Record<string, string>,
      }),
      img: (tagName, a) => ({ tagName, attribs: { ...a, src: /^https:\/\/ik\.imagekit\.io\/[^?]+$/.test(a.src || "") ? `${a.src}?tr=w-1400,q-80,f-auto` : a.src || "", loading: "lazy", alt: a.alt || "" } }),
    },
    exclusiveFilter: (f) => (f.tag === "p" && !f.text.trim() && !f.mediaChildren?.length),
  }).trim();
}

/** Adds ids to headings and returns the list for the article contents box. */
export function withToc(html: string) {
  const toc: { id: string; text: string }[] = [];
  const seen = new Set<string>();
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
    let id = slugify(text) || "section";
    while (seen.has(id)) id += "-2";
    seen.add(id);
    toc.push({ id, text });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}
