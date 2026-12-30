import data from "./templates.json";

/** Real website templates by 8B (https://8b.com), MIT licence, served from /public/templates. */
export type Kind = "beauty" | "food" | "shop" | "fitness" | "creative" | "classes" | "events" | "services";
export type Part = "services" | "prices" | "work" | "team" | "reviews" | "about" | "shop" | "events" | "news" | "faq" | "contact";
export type Template = { id: string; slug: string; name: string; what: string; kind: Kind; mood: string; parts: Partial<Record<Part, string[]>> };

export const TEMPLATES = data as unknown as Template[];
export const templateById = (id: string | null | undefined) => TEMPLATES.find((t) => t.id === id);
export const templatePage = (t: Template) => `https://8b.com/templates/${t.slug}/`;
export const templateCode = (t: Template) => `https://github.com/8bsite/${t.id}-website-template`;

export const KINDS: { key: Kind; label: string }[] = [
  { key: "beauty", label: "Salon or beauty" },
  { key: "food", label: "Café or restaurant" },
  { key: "shop", label: "Shop or brand" },
  { key: "fitness", label: "Gym or classes" },
  { key: "creative", label: "Studio or portfolio" },
  { key: "classes", label: "School or lessons" },
  { key: "events", label: "Hotel or events" },
  { key: "services", label: "Other services" },
];
