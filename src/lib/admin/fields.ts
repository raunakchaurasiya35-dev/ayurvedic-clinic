import { z } from "zod";

type Base = { name: string; label: string; help?: string; required?: boolean; wide?: boolean; group?: string };
export type Field = Base & (
  | { type: "text" | "textarea"; max: number; rec?: number }
  | { type: "slug" | "richtext" | "image" | "images" | "color" | "bool" | "datetime" | "link" | "https" | "email" | "phone" }
  | { type: "number"; min?: number; max?: number; unit?: string }
  | { type: "select"; options: [string, string][] }
  | { type: "relation"; from: "products" | "categories" | "concerns"; many?: boolean }
  | { type: "list"; max: number; itemLabel: string }
  | { type: "repeater"; fields: Field[]; itemLabel: string; min?: number; max: number; fixed?: boolean }
);

const linkOk = (s: string) => s === "" || /^\/(?!\/)/.test(s) || /^#/.test(s) || /^(https:\/\/|tel:|mailto:)/i.test(s);
const imgOk = (s: string) => s === "" || /^\/images\//.test(s) || /^https:\/\/ik\.imagekit\.io\//.test(s);

function schemaFor(f: Field): z.ZodType {
  const need = `${f.label} is required.`;
  const str = (max: number) => {
    const s = z.string({ error: need }).trim().max(max, `Keep ${f.label.toLowerCase()} under ${max} characters.`);
    return f.required ? s.min(1, need) : s;
  };
  switch (f.type) {
    case "text":
    case "textarea": return str(f.max);
    case "slug": return z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use small letters, numbers and hyphens only.").max(100);
    case "richtext": return str(100_000);
    case "image": return str(600).refine(imgOk, "Upload an image or paste an ImageKit address (https://ik.imagekit.io/…).");
    case "images": return z.array(z.object({ url: z.string().min(1).max(600).refine(imgOk, "Use an uploaded image."), alt: z.string().trim().max(160) })).max(12).refine((a) => !f.required || a.length > 0, "Add at least one image.");
    case "color": return z.string().regex(/^#[0-9a-f]{6}$/i, "Choose a colour.");
    case "bool": return z.boolean();
    case "datetime": return z.union([z.literal(""), z.iso.datetime()], { error: "Choose a valid date and time." }).refine((s) => !f.required || s !== "", need);
    case "link": return str(400).refine(linkOk, "Start with / for a page on this site, or https:// for another site.");
    case "https": return z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Enter a full address starting with https://" })]);
    case "email": return z.union([z.literal(""), z.email("Check the email address.")]);
    case "phone": return z.string().transform((s) => s.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").replace(/^0/, "")).refine((s) => (!f.required && s === "") || /^\d{10}$/.test(s), "Enter a 10-digit number.");
    case "number": return z.number({ error: `Enter a number for ${f.label.toLowerCase()}.` }).int("Use whole numbers.").min(f.min ?? 0, `Must be ${f.min ?? 0} or more.`).max(f.max ?? 10_000_000);
    case "select": return z.string().refine((s) => f.options.some(([v]) => v === s), "Choose an option.");
    case "relation": return f.many ? z.array(z.string().max(120)).max(50) : str(120);
    case "list": return z.array(z.string().trim().max(f.max)).max(50).transform((a) => a.filter(Boolean));
    case "repeater": return z.array(z.object(Object.fromEntries(f.fields.map((x) => [x.name, schemaFor(x)])))).min(f.min ?? 0, `Add at least one ${f.itemLabel.toLowerCase()}.`).max(f.max);
  }
}
/** The form and the server check share this one definition, so they can't drift apart. */
export const buildSchema = (fields: Field[]) => z.object(Object.fromEntries(fields.map((f) => [f.name, schemaFor(f)])));

export function blank(f: Field): unknown {
  switch (f.type) {
    case "bool": return false;
    case "number": return f.min ?? 0;
    case "images": case "list": return [];
    case "repeater": return f.min ? [Object.fromEntries(f.fields.map((x) => [x.name, blank(x)]))] : [];
    case "relation": return f.many ? [] : "";
    case "select": return f.options[0][0];
    case "color": return "#7b1e22";
    default: return "";
  }
}
