import type { Field } from "./fields";

export type Column = { name: string; label: string; as?: "image" | "bool" | "toggle" | "money" | "date" | "status" | "stock" | "stars" | "clip" };
export type Resource = {
  key: string;
  title: string;
  one: string;
  help: string;
  titleField: string;
  fields: Field[];
  columns: Column[];
  filters?: { name: string; label: string; options: [string, string][] };
  sort: Record<string, 1 | -1>;
  path?: (slug: string) => string;
  create?: boolean;
  defaults?: Record<string, unknown>;
};

const PUBLISH = "Status";
const seo: Field[] = [
  { name: "seoTitle", label: "Search title", type: "text", max: 90, rec: 60, group: "Search engines", help: "Shown in Google. Leave empty to use the name. Your shop name is added when the title is under 40 characters.", wide: true },
  { name: "seoDescription", label: "Search description", type: "textarea", max: 300, rec: 155, group: "Search engines", help: "One or two sentences that say what the page offers.", wide: true },
];
const faqs: Field = { name: "faqs", label: "Questions and answers", type: "repeater", max: 20, itemLabel: "Question", group: "FAQs", wide: true, fields: [{ name: "question", label: "Question", type: "text", max: 200, required: true, wide: true }, { name: "answer", label: "Answer", type: "textarea", max: 1200, required: true, wide: true }] };
const sortOrder: Field = { name: "sortOrder", label: "Position", type: "number", max: 100000, group: PUBLISH, help: "Lower numbers come first." };
const active: Field = { name: "active", label: "Visible on the website", type: "bool", group: PUBLISH };

const collection = (key: string, title: string, one: string, base: string, help: string): Resource => ({
  key, title, one, help, titleField: "name", sort: { sortOrder: 1 }, path: (s) => `/${base}/${s}`,
  columns: [{ name: "image", label: "", as: "image" }, { name: "name", label: "Name" }, { name: "tagline", label: "Short line" }, { name: "sortOrder", label: "Position" }, { name: "active", label: "Visible", as: "toggle" }],
  defaults: { active: true, sortOrder: 100 },
  fields: [
    { name: "name", label: "Name", type: "text", max: 80, required: true, group: "Details" },
    { name: "slug", label: "Web address", type: "slug", required: true, group: "Details", help: "Changing this redirects the old address and updates the products." },
    { name: "tagline", label: "Short line", type: "text", max: 80, group: "Details", help: "Shown on tiles and in the menu." },
    { name: "color", label: "Tile colour", type: "color", group: "Details", help: "Use a dark colour. The text on it is white." },
    { name: "intro", label: "Introduction", type: "textarea", max: 300, required: true, group: "Details", wide: true, help: "Shown under the page heading." },
    { name: "image", label: "Tile image", type: "image", group: "Details", wide: true },
    { name: "body", label: "Buying advice", type: "richtext", group: "Page text", wide: true, help: "Shown below the products. Good for search engines." },
    faqs, ...seo, active, sortOrder,
  ],
});

export const RESOURCES: Resource[] = [
  {
    key: "products", title: "Products", one: "Product", help: "Everything you sell, with prices, stock and offers.", titleField: "name", sort: { sortOrder: 1 }, path: (s) => `/product/${s}`,
    columns: [{ name: "images", label: "", as: "image" }, { name: "name", label: "Product" }, { name: "variants", label: "Price", as: "money" }, { name: "variants", label: "Stock", as: "stock" }, { name: "isBestseller", label: "Bestseller", as: "toggle" }, { name: "isDeal", label: "On offer", as: "toggle" }, { name: "status", label: "Status", as: "status" }],
    filters: { name: "status", label: "Status", options: [["active", "Active"], ["draft", "Draft"]] },
    defaults: { status: "draft", countryOfOrigin: "India", sortOrder: 100, variants: [{ id: "", label: "", price: 0, mrp: 0, stock: 0, sku: "" }] },
    fields: [
      { name: "name", label: "Product name", type: "text", max: 120, required: true, group: "Details" },
      { name: "slug", label: "Web address", type: "slug", required: true, group: "Details", help: "Changing this redirects the old address for you." },
      { name: "hindiName", label: "Name in Hindi", type: "text", max: 120, group: "Details" },
      { name: "subtitle", label: "One-line summary", type: "text", max: 120, group: "Details" },
      { name: "shortDescription", label: "Short description", type: "textarea", max: 320, required: true, group: "Details", wide: true },
      { name: "images", label: "Photos", type: "images", required: true, group: "Photos", wide: true, help: "The first photo is the main one. Square photos of 1200 × 1200 or more look best. Describe each photo in a few words." },
      { name: "variants", label: "Pack sizes", type: "repeater", min: 1, max: 12, itemLabel: "Pack size", group: "Price and stock", wide: true, fields: [
        { name: "id", label: "ID", type: "text", max: 40 },
        { name: "label", label: "Size", type: "text", max: 60, required: true, help: "For example 200 g jar" },
        { name: "price", label: "Selling price", type: "number", min: 1, unit: "₹" },
        { name: "mrp", label: "MRP", type: "number", min: 1, unit: "₹" },
        { name: "stock", label: "In stock", type: "number", max: 100000 },
        { name: "sku", label: "Product code (SKU)", type: "text", max: 40 },
      ] },
      { name: "description", label: "Full description", type: "richtext", required: true, group: "Product page", wide: true },
      { name: "dosage", label: "How to take it", type: "textarea", max: 800, required: true, group: "Product page", wide: true },
      { name: "precautions", label: "Who should be careful", type: "textarea", max: 1000, required: true, group: "Product page", wide: true, help: "Pregnancy, children, other medicines, conditions. Customers rely on this." },
      { name: "benefits", label: "Why people choose it", type: "list", max: 160, itemLabel: "Point", group: "Product page", wide: true, help: "Describe traditional use. Indian law does not allow adverts that claim to cure diseases such as diabetes, arthritis or high blood pressure." },
      { name: "ingredients", label: "Ingredients", type: "repeater", max: 60, itemLabel: "Ingredient", group: "Product page", wide: true, fields: [{ name: "name", label: "Name", type: "text", max: 100, required: true }, { name: "note", label: "Note", type: "text", max: 140 }] },
      { name: "form", label: "Form", type: "text", max: 60, group: "Label details", help: "For example Powder (churna)" },
      { name: "storage", label: "Storage", type: "text", max: 300, group: "Label details" },
      { name: "manufacturer", label: "Manufactured by", type: "text", max: 200, group: "Label details", help: "Copy from the pack. Hidden when empty." },
      { name: "licenceNo", label: "Manufacturing licence no.", type: "text", max: 80, group: "Label details", help: "Copy from the pack. Hidden when empty." },
      { name: "countryOfOrigin", label: "Country of origin", type: "text", max: 60, group: "Label details" },
      { ...faqs, name: "faqs" }, ...seo,
      { name: "status", label: "Status", type: "select", options: [["active", "Active: on sale"], ["draft", "Draft: hidden"]], group: PUBLISH },
      { name: "isBestseller", label: "Bestseller", type: "bool", group: PUBLISH },
      { name: "isDeal", label: "Show in offers on the home page", type: "bool", group: PUBLISH },
      { name: "isNew", label: "New", type: "bool", group: PUBLISH },
      sortOrder,
      { name: "category", label: "Category", type: "relation", from: "categories", required: true, group: "Where it appears" },
      { name: "concerns", label: "Health concerns", type: "relation", from: "concerns", many: true, group: "Where it appears" },
      { name: "related", label: "Related products", type: "relation", from: "products", many: true, group: "Where it appears" },
    ],
  },
  collection("categories", "Categories", "Category", "category", "Product types, such as Churnas or Oils."),
  collection("concerns", "Health concerns", "Concern", "concern", "Groups customers shop by, such as Digestion."),
  {
    key: "coupons", title: "Discounts", one: "Discount", help: "Codes customers type in the cart, and offers that apply by themselves.", titleField: "code", sort: { updatedAt: -1 },
    columns: [{ name: "code", label: "Code" }, { name: "description", label: "Shown as" }, { name: "usedCount", label: "Used" }, { name: "auto", label: "Automatic", as: "bool" }, { name: "active", label: "Active", as: "toggle" }],
    defaults: { active: true, perPhoneLimit: 1 },
    fields: [
      { name: "code", label: "Code", type: "text", max: 30, required: true, group: "Details", help: "Letters and numbers only. Customers can type it in any case." },
      { name: "description", label: "Shown to customers as", type: "text", max: 80, required: true, group: "Details", help: "For example: 10% off your first order" },
      { name: "kind", label: "Type", type: "select", options: [["percent", "Percentage off"], ["flat", "Fixed amount off"], ["shipping", "Free delivery"]], group: "Details" },
      { name: "value", label: "Value", type: "number", max: 100000, group: "Details", help: "10 means 10% or ₹10, depending on the type. Ignored for free delivery." },
      { name: "maxDiscount", label: "Largest discount", type: "number", unit: "₹", group: "Rules", help: "For percentage codes. 0 means no limit." },
      { name: "minOrder", label: "Minimum order", type: "number", unit: "₹", group: "Rules", help: "0 means no minimum." },
      { name: "categories", label: "Only for these categories", type: "relation", from: "categories", many: true, group: "Rules", help: "Leave empty for all products.", wide: true },
      { name: "usageLimit", label: "Total uses", type: "number", group: "Rules", help: "0 means no limit." },
      { name: "perPhoneLimit", label: "Uses per customer", type: "number", group: "Rules", help: "Counted by mobile number. 0 means no limit." },
      { name: "startsAt", label: "Starts", type: "datetime", group: "Rules", help: "Leave empty to start now." },
      { name: "endsAt", label: "Ends", type: "datetime", group: "Rules", help: "Leave empty for no end date." },
      { name: "active", label: "Active", type: "bool", group: PUBLISH },
      { name: "auto", label: "Apply automatically", type: "bool", group: PUBLISH, help: "The best automatic offer applies when no code is typed." },
    ],
  },
  {
    key: "banners", title: "Banners", one: "Banner", help: "The large slides at the top of the home page, and the coloured blocks lower down.", titleField: "title", sort: { placement: 1, sortOrder: 1 },
    columns: [{ name: "image", label: "", as: "image" }, { name: "title", label: "Heading" }, { name: "placement", label: "Place", as: "status" }, { name: "sortOrder", label: "Position" }, { name: "active", label: "Visible", as: "toggle" }],
    defaults: { active: true, sortOrder: 100, background: "#efe4d3", ctaLabel: "Shop now", ctaHref: "/shop" },
    fields: [
      { name: "placement", label: "Place", type: "select", options: [["hero", "Top slider"], ["promo", "Coloured block"]], group: "Content" },
      { name: "eyebrow", label: "Small line above", type: "text", max: 60, group: "Content" },
      { name: "title", label: "Heading", type: "text", max: 80, required: true, group: "Content", wide: true },
      { name: "text", label: "Text", type: "textarea", max: 200, group: "Content", wide: true },
      { name: "ctaLabel", label: "Button text", type: "text", max: 30, group: "Content" },
      { name: "ctaHref", label: "Button link", type: "link", group: "Content" },
      { name: "image", label: "Image for computers", type: "image", required: true, group: "Images", wide: true, help: "Top slider: 2200 × 935, with empty space on the left for the text. Coloured block: 1000 × 1000." },
      { name: "mobileImage", label: "Image for phones", type: "image", group: "Images", wide: true, help: "Top slider only. Square, 900 × 900. Uses the computer image when empty." },
      { name: "alt", label: "Describe the image", type: "text", max: 160, required: true, group: "Images", wide: true, help: "Read aloud to blind visitors and used by search engines." },
      { name: "background", label: "Background colour", type: "color", group: "Look" },
      { name: "textTone", label: "Text colour", type: "select", options: [["dark", "Dark text"], ["light", "White text"]], group: "Look" },
      { ...active }, sortOrder,
      { name: "startsAt", label: "Show from", type: "datetime", group: PUBLISH },
      { name: "endsAt", label: "Hide after", type: "datetime", group: PUBLISH },
    ],
  },
  {
    key: "posts", title: "Blog posts", one: "Post", help: "Articles in the Ayurveda guide.", titleField: "title", sort: { publishedAt: -1 }, path: (s) => `/blog/${s}`,
    columns: [{ name: "cover", label: "", as: "image" }, { name: "title", label: "Title" }, { name: "category", label: "Topic" }, { name: "publishedAt", label: "Date", as: "date" }, { name: "status", label: "Status", as: "status" }],
    filters: { name: "status", label: "Status", options: [["published", "Published"], ["draft", "Draft"]] },
    defaults: { status: "draft" },
    fields: [
      { name: "title", label: "Title", type: "text", max: 140, required: true, group: "Article", wide: true },
      { name: "slug", label: "Web address", type: "slug", required: true, group: "Article", wide: true, help: "Changing this redirects the old address for you." },
      { name: "excerpt", label: "Summary", type: "textarea", max: 300, required: true, group: "Article", wide: true },
      { name: "body", label: "Article", type: "richtext", required: true, group: "Article", wide: true, help: "Use Heading for each section. With three or more, a contents list is added." },
      { name: "cover", label: "Cover image", type: "image", required: true, group: "Cover", wide: true, help: "1600 × 900 or larger." },
      { name: "coverAlt", label: "Describe the image", type: "text", max: 160, required: true, group: "Cover", wide: true },
      faqs, ...seo,
      { name: "status", label: "Status", type: "select", options: [["draft", "Draft"], ["published", "Published"]], group: PUBLISH },
      { name: "publishedAt", label: "Publish date", type: "datetime", group: PUBLISH, help: "A future date schedules the post. Empty means now." },
      { name: "category", label: "Topic", type: "text", max: 50, required: true, group: "Organise", help: "For example Digestion. Posts with the same topic are grouped." },
      { name: "tags", label: "Tags", type: "list", max: 40, itemLabel: "Tag", group: "Organise" },
      { name: "author", label: "Author", type: "text", max: 80, required: true, group: "Organise", help: "A real name builds trust with readers and Google." },
      { name: "reviewer", label: "Medically reviewed by", type: "text", max: 120, group: "Organise", help: "Name and qualification of the doctor who checked it. Leave empty if nobody did." },
      { name: "products", label: "Products in this article", type: "relation", from: "products", many: true, group: "Organise" },
    ],
  },
  {
    key: "pages", title: "Pages", one: "Page", help: "About, policies and any other page you need.", titleField: "title", sort: { sortOrder: 1 }, path: (s) => `/${s}`,
    columns: [{ name: "title", label: "Title" }, { name: "slug", label: "Address" }, { name: "updatedAt", label: "Updated", as: "date" }, { name: "active", label: "Visible", as: "toggle" }],
    defaults: { active: true, sortOrder: 100 },
    fields: [
      { name: "title", label: "Title", type: "text", max: 100, required: true, group: "Page" },
      { name: "slug", label: "Web address", type: "slug", required: true, group: "Page" },
      { name: "intro", label: "Introduction", type: "textarea", max: 300, group: "Page", wide: true },
      { name: "body", label: "Text", type: "richtext", required: true, group: "Page", wide: true },
      { name: "image", label: "Image", type: "image", group: "Page", wide: true },
      ...seo, active, sortOrder,
      { name: "footerGroup", label: "Link in the footer", type: "select", options: [["none", "No link"], ["company", "Under Help"], ["policies", "Under Policies"]], group: PUBLISH },
    ],
  },
  {
    key: "faqs", title: "FAQs", one: "Question", help: "Shown on the FAQs page and, if you choose, the home page.", titleField: "question", sort: { sortOrder: 1 },
    columns: [{ name: "question", label: "Question" }, { name: "group", label: "Group" }, { name: "onHome", label: "Home page", as: "toggle" }, { name: "active", label: "Visible", as: "toggle" }],
    defaults: { active: true, sortOrder: 100, group: "Orders and payment" },
    fields: [
      { name: "question", label: "Question", type: "text", max: 200, required: true, group: "Question", wide: true },
      { name: "answer", label: "Answer", type: "textarea", max: 1200, required: true, group: "Question", wide: true },
      { name: "group", label: "Group", type: "text", max: 60, required: true, group: "Question", help: "Questions with the same group name appear together." },
      active, { name: "onHome", label: "Show on the home page", type: "bool", group: PUBLISH }, sortOrder,
    ],
  },
  {
    key: "reviews", title: "Reviews", one: "Review", help: "New reviews stay hidden until you approve them.", titleField: "name", sort: { createdAt: -1 },
    columns: [{ name: "rating", label: "Rating", as: "stars" }, { name: "text", label: "Review", as: "clip" }, { name: "name", label: "By" }, { name: "product", label: "Product" }, { name: "createdAt", label: "Date", as: "date" }, { name: "status", label: "Status", as: "status" }],
    filters: { name: "status", label: "Status", options: [["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"]] },
    defaults: { rating: 5, status: "pending" },
    fields: [
      { name: "status", label: "Status", type: "select", options: [["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"]], group: PUBLISH, help: "Publish honest reviews, good or bad. Reject spam, abuse, and claims that a product cured a disease." },
      { name: "verified", label: "Verified purchase", type: "bool", group: PUBLISH, help: "Set automatically when the number matches a delivered order." },
      { name: "product", label: "Product", type: "relation", from: "products", required: true, group: "Review" },
      { name: "rating", label: "Stars", type: "number", min: 1, max: 5, group: "Review" },
      { name: "name", label: "Customer name", type: "text", max: 60, required: true, group: "Review" },
      { name: "city", label: "City", type: "text", max: 60, group: "Review" },
      { name: "title", label: "Headline", type: "text", max: 100, group: "Review", wide: true },
      { name: "text", label: "Review", type: "textarea", max: 1500, required: true, group: "Review", wide: true, help: "Only add reviews real customers gave you, for example on WhatsApp, with their permission." },
    ],
  },
  {
    key: "enquiries", title: "Messages", one: "Message", help: "From the contact and consultation forms.", titleField: "name", sort: { createdAt: -1 }, create: false,
    columns: [{ name: "name", label: "Name" }, { name: "phone", label: "Phone" }, { name: "topic", label: "About" }, { name: "message", label: "Message", as: "clip" }, { name: "createdAt", label: "Date", as: "date" }, { name: "status", label: "Status", as: "status" }],
    filters: { name: "status", label: "Status", options: [["new", "New"], ["contacted", "Contacted"], ["closed", "Closed"]] },
    fields: [
      { name: "status", label: "Status", type: "select", options: [["new", "New"], ["contacted", "Contacted"], ["closed", "Closed"]], group: PUBLISH },
      { name: "adminNote", label: "Your notes", type: "textarea", max: 2000, group: PUBLISH, help: "Only your team sees this." },
      { name: "type", label: "Form", type: "select", options: [["contact", "Contact"], ["consult", "Consultation"]], group: "Message" },
      { name: "topic", label: "About", type: "text", max: 120, group: "Message" },
      { name: "name", label: "Name", type: "text", max: 80, required: true, group: "Message" },
      { name: "phone", label: "Phone", type: "phone", required: true, group: "Message" },
      { name: "email", label: "Email", type: "email", group: "Message" },
      { name: "message", label: "Message", type: "textarea", max: 2000, group: "Message", wide: true },
    ],
  },
  {
    key: "subscribers", title: "Subscribers", one: "Subscriber", help: "Emails collected in the footer.", titleField: "email", sort: { createdAt: -1 },
    columns: [{ name: "email", label: "Email" }, { name: "createdAt", label: "Joined", as: "date" }],
    fields: [{ name: "email", label: "Email", type: "email", required: true, group: "Subscriber" }],
  },
  {
    key: "redirects", title: "Redirects", one: "Redirect", help: "Send old addresses to new ones, so links and rankings are not lost.", titleField: "from", sort: { from: 1 },
    columns: [{ name: "from", label: "Old address" }, { name: "to", label: "New address" }],
    fields: [{ name: "from", label: "Old address", type: "link", required: true, group: "Redirect", help: "For example /old-page" }, { name: "to", label: "New address", type: "link", required: true, group: "Redirect", help: "For example /product/triphala-digestive-churna" }],
  },
];
export const resource = (key: string) => RESOURCES.find((r) => r.key === key);

export const HOME_SECTIONS: [string, string][] = [["categories", "Categories"], ["bestsellers", "Bestsellers"], ["concerns", "Health concerns"], ["promo", "Coloured banners"], ["deals", "Offers"], ["about", "About block"], ["reviews", "Reviews"], ["new", "New products"], ["blog", "Blog posts"], ["faqs", "FAQs"]];
export const SETTINGS_FIELDS: Field[] = [
  { name: "brandName", label: "Shop name", type: "text", max: 60, required: true, group: "Business" },
  { name: "legalName", label: "Registered business name", type: "text", max: 120, group: "Business", help: "Shown in the footer and on product pages. Indian e-commerce rules expect this." },
  { name: "logo", label: "Logo", type: "image", required: true, group: "Business", wide: true },
  { name: "tagline", label: "Tagline", type: "text", max: 80, group: "Business" },
  { name: "licenceNo", label: "Drug or AYUSH licence no.", type: "text", max: 80, group: "Business", help: "Shown in the footer when filled in." },
  { name: "gstin", label: "GSTIN", type: "text", max: 20, group: "Business" },
  { name: "fssai", label: "FSSAI licence no.", type: "text", max: 20, group: "Business" },
  { name: "grievanceName", label: "Grievance officer name", type: "text", max: 80, group: "Business", help: "Indian e-commerce rules ask online sellers to name one." },
  { name: "grievanceEmail", label: "Grievance officer email or phone", type: "text", max: 80, group: "Business" },
  { name: "footerNote", label: "Footer health note", type: "textarea", max: 500, group: "Business", wide: true },
  { name: "phone", label: "Main phone", type: "phone", required: true, group: "Contact" },
  { name: "phoneAlt", label: "Second phone", type: "phone", group: "Contact" },
  { name: "whatsapp", label: "WhatsApp number", type: "phone", required: true, group: "Contact" },
  { name: "email", label: "Email", type: "email", group: "Contact" },
  { name: "hours", label: "Opening hours", type: "text", max: 80, group: "Contact", help: "For example Mon to Sat, 10 am to 7 pm" },
  { name: "street", label: "Street address", type: "text", max: 160, required: true, group: "Contact" },
  { name: "city", label: "City", type: "text", max: 60, required: true, group: "Contact" },
  { name: "state", label: "State", type: "text", max: 60, required: true, group: "Contact" },
  { name: "pincode", label: "PIN code", type: "text", max: 6, group: "Contact" },
  { name: "mapUrl", label: "Google Maps link", type: "https", group: "Contact" },
  { name: "instagram", label: "Instagram link", type: "https", group: "Contact" },
  { name: "facebook", label: "Facebook link", type: "https", group: "Contact" },
  { name: "youtube", label: "YouTube link", type: "https", group: "Contact" },
  { name: "freeShippingAbove", label: "Free delivery from", type: "number", unit: "₹", group: "Delivery and payment", help: "0 switches free delivery off." },
  { name: "shippingFee", label: "Delivery charge below that", type: "number", unit: "₹", group: "Delivery and payment" },
  { name: "deliveryEstimate", label: "Delivery time", type: "text", max: 60, required: true, group: "Delivery and payment" },
  { name: "returnDays", label: "Return period in days", type: "number", max: 90, group: "Delivery and payment", help: "Keep the Returns page in step with this." },
  { name: "codEnabled", label: "Cash on delivery", type: "bool", group: "Delivery and payment" },
  { name: "codFee", label: "Cash handling charge", type: "number", unit: "₹", group: "Delivery and payment" },
  { name: "codMaxOrder", label: "Largest cash order", type: "number", unit: "₹", group: "Delivery and payment", help: "0 means no limit." },
  { name: "confirmEnabled", label: "Offer “Talk to us first”", type: "bool", group: "Delivery and payment", help: "Lets customers order and agree payment by phone." },
  { name: "ordersPaused", label: "Pause online orders", type: "bool", group: "Delivery and payment" },
  { name: "pausedMessage", label: "Message while paused", type: "text", max: 200, group: "Delivery and payment", wide: true },
  { name: "announcements", label: "Yellow bar messages", type: "list", max: 90, itemLabel: "Message", group: "Home page", wide: true, help: "Phones show the first one. Computers show up to three." },
  { name: "homeHeading", label: "Main heading", type: "text", max: 100, required: true, group: "Home page", wide: true, help: "The most important line for search engines." },
  { name: "homeIntro", label: "Text under the heading", type: "textarea", max: 240, group: "Home page", wide: true },
  { name: "usps", label: "Four promises", type: "repeater", max: 4, itemLabel: "Promise", group: "Home page", wide: true, fields: [{ name: "title", label: "Title", type: "text", max: 40, required: true }, { name: "text", label: "Text", type: "text", max: 60 }] },
  { name: "homeSections", label: "Sections and their order", type: "repeater", max: 10, itemLabel: "Section", fixed: true, group: "Home page", wide: true, fields: [{ name: "key", label: "Section", type: "select", options: HOME_SECTIONS }, { name: "title", label: "Heading", type: "text", max: 80 }, { name: "text", label: "Text", type: "text", max: 140 }, { name: "enabled", label: "Show", type: "bool" }] },
  { name: "aboutTitle", label: "About block heading", type: "text", max: 100, group: "Home page", wide: true },
  { name: "aboutText", label: "About block text", type: "textarea", max: 600, group: "Home page", wide: true },
  { name: "aboutImage", label: "About block image", type: "image", required: true, group: "Home page", wide: true },
  { name: "seoTitle", label: "Home page search title", type: "text", max: 90, rec: 60, required: true, group: "Search engines", wide: true },
  { name: "seoDescription", label: "Home page search description", type: "textarea", max: 300, rec: 155, required: true, group: "Search engines", wide: true },
  { name: "ogImage", label: "Sharing image", type: "image", group: "Search engines", wide: true, help: "Shown when the site is shared on WhatsApp or Facebook. 1200 × 630." },
  { name: "googleVerification", label: "Google Search Console code", type: "text", max: 100, group: "Search engines", help: "Only the code inside content=\"…\"" },
  { name: "bingVerification", label: "Bing Webmaster code", type: "text", max: 100, group: "Search engines" },
  { name: "gaId", label: "Google Analytics ID", type: "text", max: 20, group: "Search engines", help: "Starts with G-" },
  { name: "allowIndexing", label: "Let search engines list this site", type: "bool", group: "Search engines", help: "Switch off only while testing." },
];
