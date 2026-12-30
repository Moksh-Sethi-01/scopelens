import data from "./templates.json";

/** Real website templates by 8B (https://8b.com), MIT licence, served from /public/templates. */
export type Kind = "beauty" | "cafe" | "restaurant" | "fashion" | "shop" | "fitness" | "creative" | "classes" | "travel" | "events" | "health" | "pets" | "home" | "finance" | "cars" | "other";
export type Part = "services" | "prices" | "work" | "team" | "reviews" | "about" | "shop" | "events" | "news" | "faq" | "contact";
export type Template = { id: string; slug: string; name: string; what: string; kind: Kind; mood: string; parts: Partial<Record<Part, string[]>> };

export const TEMPLATES = data as unknown as Template[];
export const templateById = (id: string | null | undefined) => TEMPLATES.find((t) => t.id === id);
export const templatePage = (t: Template) => `https://8b.com/templates/${t.slug}/`;
export const templateCode = (t: Template) => `https://github.com/8bsite/${t.id}-website-template`;

export const KINDS: { key: Kind; label: string }[] = [
  { key: "beauty", label: "Salon or spa" },
  { key: "cafe", label: "Café or bakery" },
  { key: "restaurant", label: "Restaurant" },
  { key: "shop", label: "Shop" },
  { key: "fashion", label: "Clothing or jewellery" },
  { key: "fitness", label: "Gym or sports" },
  { key: "classes", label: "School or lessons" },
  { key: "health", label: "Clinic or health" },
  { key: "creative", label: "Studio or portfolio" },
  { key: "home", label: "Home services" },
  { key: "cars", label: "Cars" },
  { key: "travel", label: "Hotel or travel" },
  { key: "events", label: "Events" },
  { key: "pets", label: "Pets" },
  { key: "finance", label: "Accounting or legal" },
  { key: "other", label: "Something else" },
];
export const templatesFor = (kind: Kind | null) => TEMPLATES.filter((t) => t.kind === kind);
