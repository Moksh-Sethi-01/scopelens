import { ambiguous, NEEDS } from "./bank";
import { isUnsure, vagueWords } from "./text";
import { templateById, templatePage, type Kind, type Part } from "./templates";
import type { Category, Item, Project, Source } from "./types";
import { blankItem } from "./verify";

/**
 * The client interface. Picks are stored as the client's choices and typed text stays word for word.
 * No AI writes anything here, and nothing the client skipped is ever filled in for them.
 */
export type GoalKey = "book" | "buy" | "prices" | "see" | "ask" | "find" | "news" | "login";
export const GOALS: { key: GoalKey; label: string; item: string; done: string }[] = [
  { key: "book", label: "Book a time", item: "Visitors can book a time", done: "A customer can book a time from their phone" },
  { key: "ask", label: "Contact us", item: "Visitors can contact the business from the site", done: "A message from the site reaches us" },
  { key: "prices", label: "Check prices", item: "Visitors can check prices", done: "Every price on the site is correct" },
  { key: "see", label: "See our work", item: "Visitors can look through past work", done: "Our photos look good on a phone" },
  { key: "buy", label: "Buy online", item: "Visitors can buy online", done: "A customer can place an order from start to finish" },
  { key: "find", label: "Find us and our hours", item: "Visitors can find the address and opening hours", done: "Anyone can find our address and hours" },
  { key: "news", label: "Read our news", item: "Visitors can read news", done: "Our latest news is on the site" },
  { key: "login", label: "Log in", item: "Visitors can log in", done: "A member can log in and out" },
];
export const PARTS: { key: Part; label: string }[] = [
  { key: "services", label: "What we offer" },
  { key: "prices", label: "Prices" },
  { key: "work", label: "Photos of our work" },
  { key: "team", label: "Our team" },
  { key: "reviews", label: "Reviews" },
  { key: "about", label: "About us" },
  { key: "shop", label: "Shop" },
  { key: "events", label: "Timetable or events" },
  { key: "news", label: "News" },
  { key: "faq", label: "Common questions" },
  { key: "contact", label: "Contact and hours" },
];
export type Supply = "us" | "them" | "unsure";
export const SUPPLY = [
  { key: "text", label: "The text", us: "The text for the site", them: "Write the text", ask: NEEDS.text.question },
  { key: "photos", label: "The photos", us: "The photos", them: "Find or take the photos", ask: NEEDS.images.question },
  { key: "logo", label: "A logo", us: "The logo", them: "Design a logo", ask: "Do you already have a logo, or does one need designing?" },
] as const;
export type SupplyKey = (typeof SUPPLY)[number]["key"];

export const HOW = {
  buy: { question: "How should people pay?", options: [["online", "Pay online when they order", "Customers pay online when they order"], ["later", "Order online, pay in person", "Customers order online and pay in person"]] },
  ask: { question: "How should messages reach you?", options: [["form", "A form that emails us", "A contact form that emails the business"], ["chat", "WhatsApp", "A WhatsApp button"], ["phone", "Phone calls only", "A phone number people can tap to call"]] },
} as const;

export const CURRENCIES = { INR: "₹", USD: "$", EUR: "€", GBP: "£" } as const;
export type Currency = keyof typeof CURRENCIES;
/** Slider stops. They are only positions on a slider, not advice about what a website costs. */
export const STOPS: Record<Currency, number[]> = {
  INR: [3000, 5000, 8000, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 75000, 100000, 150000, 200000, 300000, 500000],
  USD: [100, 200, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 15000, 20000],
  EUR: [100, 200, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 15000, 20000],
  GBP: [100, 200, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 15000, 20000],
};
export const money = (c: Currency, n: number) => CURRENCIES[c] + n.toLocaleString(c === "INR" ? "en-IN" : "en-GB");

export type FollowUp = { category: Category; question: string; answer: string };
export type Answers = {
  name: string;
  kind: Kind | null;
  /** A template id, "link" for their own reference, "any" when they have no preference. */
  look: string | null;
  link: string;
  linkNote: string;
  goals: GoalKey[];
  goalNote: string;
  booking: "approve" | "instant" | "other" | "unsure" | null;
  bookingNote: string;
  buy: "online" | "later" | "unsure" | null;
  ask: "form" | "chat" | "phone" | "unsure" | null;
  loginNote: string;
  parts: Part[];
  partNote: string;
  avoid: string;
  supply: Record<SupplyKey, Supply | null>;
  currency: Currency;
  budget: number | null;
  budgetOpen: boolean;
  date: string;
  dateOpen: boolean;
  done: string[];
  doneNote: string;
  doneOpen: boolean;
  extra: FollowUp[];
};
export const EMPTY: Answers = {
  name: "", kind: null, look: null, link: "", linkNote: "", goals: [], goalNote: "", booking: null, bookingNote: "", buy: null, ask: null, loginNote: "",
  parts: [], partNote: "", avoid: "", supply: { text: null, photos: null, logo: null }, currency: "INR", budget: null, budgetOpen: false,
  date: "", dateOpen: false, done: [], doneNote: "", doneOpen: false, extra: [],
};

export type Step = "start" | "look" | "goals" | "how" | "parts" | "supply" | "money" | "date" | "finish" | "review";
export const STEP_NAMES: Record<Step, string> = { start: "You", look: "Look", goals: "Purpose", how: "Details", parts: "Pages", supply: "Content", money: "Budget", date: "Date", finish: "Finish line", review: "Your brief" };
const HOW_GOALS: GoalKey[] = ["book", "buy", "ask", "login"];
export function stepsFor(a: Answers): Step[] {
  const how = a.goals.some((g) => HOW_GOALS.includes(g));
  return ["start", "look", "goals", ...(how ? (["how"] as Step[]) : []), "parts", "supply", "money", "date", "finish", "review"];
}

/** What still needs an answer on a step, in plain words, or null when it's complete. Nothing can be skipped without saying so. */
export function gap(step: Step, a: Answers): string | null {
  switch (step) {
    case "start":
      if (!a.name.trim()) return "Type the name of your business or project";
      return a.kind ? null : "Pick the closest type of business";
    case "look":
      if (!a.look) return "Choose a site you like, paste a link, or say you don’t mind";
      if (a.look === "link" && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(a.link.trim())) return "Paste the address of the site, for example example.com";
      return null;
    case "goals":
      return a.goals.length || a.goalNote.trim() ? null : "Pick at least one, or write your own";
    case "how":
      if (a.goals.includes("book") && !a.booking) return "Try both ways to book and choose one, or say you’re not sure";
      if (a.goals.includes("book") && a.booking === "other" && !a.bookingNote.trim()) return "Say how booking should work";
      if (a.goals.includes("buy") && !a.buy) return "Choose how people should pay";
      if (a.goals.includes("ask") && !a.ask) return "Choose how messages should reach you";
      if (a.goals.includes("login") && !a.loginNote.trim()) return "Say who logs in and what they do there";
      return null;
    case "parts":
      return a.parts.length || a.partNote.trim() ? null : "Pick at least one part of the site";
    case "supply": {
      const left = SUPPLY.filter((s) => !a.supply[s.key]);
      return left.length ? `Choose who handles ${left.map((s) => s.label.toLowerCase()).join(" and ")}` : null;
    }
    case "money":
      return a.budget || a.budgetOpen ? null : "Move the slider, or say you’d rather discuss it";
    case "date":
      return a.date || a.dateOpen ? null : "Pick a day, or say there’s no fixed date";
    case "finish":
      return a.done.length || a.doneNote.trim() || a.doneOpen ? null : "Pick at least one, write your own, or say you’re not sure";
    case "review":
      return null;
  }
}

export const longDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return y ? `${d} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}` : "";
};

const choice = (over: Partial<Item>): Item => blankItem({ origin: "choice", status: "confirmed", clientApproval: "stated", note: "Picked by the client.", ...over });

/** Typed text goes in word for word. "Not sure" stays open, and vague words get their own question. */
function typed(sources: Source[], key: string, label: string, text: string, over: Partial<Item>): Item[] {
  const t = text.trim();
  if (!t) return [];
  const source: Source = { id: `a-${key}`, kind: "answer", label, text: t };
  sources.push(source);
  const base = { origin: "quote" as const, sourceId: source.id, quote: t, start: 0, end: t.length, text: t, ...over };
  if (isUnsure(t)) return [blankItem({ ...base, status: "unclear", question: over.question || label })];
  const out = [blankItem({ status: "confirmed", clientApproval: "stated", ...base, question: "" })];
  if (out[0].status !== "confirmed" || over.category === "done") return out;
  for (const v of vagueWords(t)) out.push(blankItem({ category: v.category, status: "unclear", text: `What “${v.word.toLowerCase()}” means`, origin: "quote", sourceId: source.id, quote: v.word, start: v.start, end: v.end, question: v.question }));
  const open = ambiguous(t);
  if (open && over.category === "feature") out.push(blankItem({ category: "feature", status: "unclear", text: open.label, origin: "quote", sourceId: source.id, quote: t, start: 0, end: t.length, question: open.question }));
  return out;
}

/** Builds the brief from finished steps only, so the live preview never shows a gap for a question that hasn't been asked. */
export function projectFromClient(a: Answers, upTo: Step = "review"): Project {
  const sources: Source[] = [];
  const items: Item[] = [];
  const order = stepsFor(a);
  const reached = (s: Step) => order.includes(s) && order.indexOf(s) <= order.indexOf(upTo) && gap(s, a) === null;
  const add = (...i: Item[]) => items.push(...i);

  if (reached("goals")) {
    for (const g of GOALS) if (a.goals.includes(g.key)) add(choice({ category: "feature", owner: "freelancer", text: g.item }));
    add(...typed(sources, "goals", "Anything else visitors should be able to do?", a.goalNote, { category: "feature", owner: "freelancer" }));
  }
  if (reached("how")) {
    if (a.goals.includes("book")) {
      if (a.booking === "approve") add(choice({ category: "feature", owner: "freelancer", text: "Booking: customers send a request and staff approve it", note: "Chosen after trying both in the booking preview." }), blankItem({ category: "feature", status: "missing", text: "Who answers booking requests", question: "Who replies to booking requests, and how quickly?" }));
      if (a.booking === "instant") add(choice({ category: "feature", owner: "freelancer", text: "Booking: customers book a free slot instantly", note: "Chosen after trying both in the booking preview." }), blankItem({ category: "feature", status: "missing", text: "Free times and cancellations", question: "Who sets the free times, and can customers cancel?" }));
      if (a.booking === "other") add(...typed(sources, "booking", "How should booking work?", a.bookingNote, { category: "feature", owner: "freelancer" }));
      if (a.booking === "unsure") add(choice({ category: "feature", status: "unclear", text: "How booking should work", note: "The client isn’t sure yet.", clientApproval: "pending", question: "Should staff approve each booking request, or should customers book a free slot instantly?" }));
    }
    for (const k of ["buy", "ask"] as const) {
      if (!a.goals.includes(k)) continue;
      const pick = (HOW[k].options as readonly (readonly [string, string, string])[]).find((o) => o[0] === a[k]);
      if (pick) add(choice({ category: "feature", owner: "freelancer", text: pick[2] }));
      else add(choice({ category: "feature", status: "unclear", text: k === "buy" ? "How people should pay" : "How messages reach the business", note: "The client isn’t sure yet.", clientApproval: "pending", question: HOW[k].question }));
      if (k === "buy" && a.buy === "online") add(blankItem({ category: "feature", status: "missing", text: "Payment methods", question: "Which payment methods do you want to accept?" }));
    }
    if (a.goals.includes("login")) add(...typed(sources, "login", "Who logs in, and what do they do there?", a.loginNote, { category: "feature", owner: "freelancer" }));
  }
  if (reached("parts")) {
    const names = PARTS.filter((p) => a.parts.includes(p.key)).map((p) => p.label);
    if (names.length) add(choice({ category: "pages", owner: "freelancer", text: names.join(", ") }));
    add(...typed(sources, "parts", "Any other part of the site?", a.partNote, { category: "pages", owner: "freelancer" }));
    add(...typed(sources, "avoid", "Is there anything you don’t want?", a.avoid, { category: "constraint", status: "excluded" }));
  }
  if (reached("supply")) for (const s of SUPPLY) {
    const v = a.supply[s.key];
    if (v === "us") add(choice({ category: "content", owner: "client", text: s.us }));
    if (v === "them") add(choice({ category: s.key === "logo" ? "deliverable" : "content", owner: "freelancer", text: s.them }));
    if (v === "unsure") add(choice({ category: "content", status: "unclear", text: `Who supplies ${s.label.toLowerCase()}`, note: "The client isn’t sure yet.", clientApproval: "pending", question: s.ask }));
  }
  if (reached("look")) {
    const t = templateById(a.look);
    if (t) add(choice({ category: "style", owner: "freelancer", ref: t.id, text: `Similar to the “${t.name}” template (${t.what.toLowerCase()})`, note: `${templatePage(t)} A guide for the look only. It adds no features.` }));
    if (a.look === "link") add(...typed(sources, "link", "A site they like", `${a.link.trim()}${a.linkNote.trim() ? `: ${a.linkNote.trim()}` : ""}`, { category: "style", owner: "freelancer", note: "A guide for the look only. It adds no features and isn’t copied." }).slice(0, 1));
    if (a.look === "any") add(choice({ category: "style", status: "unclear", text: "The look", note: "The client has no preference yet.", clientApproval: "pending", question: "Can you send one or two websites whose look you like?" }));
  }
  if (reached("money")) add(a.budget && !a.budgetOpen
    ? choice({ category: "budget", text: `Up to ${money(a.currency, a.budget)}` })
    : choice({ category: "budget", status: "unclear", text: "Budget", note: "The client would rather discuss it.", clientApproval: "pending", question: NEEDS.budget.question }));
  if (reached("date")) add(a.date && !a.dateOpen
    ? choice({ category: "deadline", text: longDate(a.date) })
    : choice({ category: "deadline", status: "unclear", text: "Finish date", note: "The client has no fixed date.", clientApproval: "pending", question: "Which finish date would work for you both?" }));
  if (reached("finish")) {
    if (a.doneOpen) add(choice({ category: "done", status: "unclear", text: NEEDS.done.label, note: "The client isn’t sure yet.", clientApproval: "pending", question: NEEDS.done.question }));
    else {
      for (const d of a.done) add(choice({ category: "done", text: d, check: d }));
      for (const i of typed(sources, "done", "How will you know the website is ready?", a.doneNote, { category: "done" })) add({ ...i, check: i.status === "confirmed" ? i.text : "" });
    }
  }
  if (upTo === "review") a.extra.forEach((x, n) => add(...(x.answer.trim()
    ? typed(sources, `extra${n}`, x.question, x.answer, { category: x.category, owner: x.category === "content" ? "client" : "unknown" })
    : [blankItem({ category: x.category, status: "missing", text: "A question the client hasn’t answered", question: x.question })])));

  // Steady ids keep ticks and animations attached to the right line while answers change.
  const ids = new Set<string>();
  for (const i of items) {
    let id = `c-${i.category}-${i.status}-${i.text}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 36);
    while (ids.has(id)) id = id.slice(0, 34) + ids.size;
    ids.add((i.id = id));
  }
  const name = a.name.trim();
  return { app: "scopelens", version: 2, title: name ? `Website for ${name}` : "Website brief", createdAt: new Date().toISOString(), engine: "client", sources, items, blocked: [], uncovered: [], asked: [], held: [] };
}

/** A short plain summary of the answers, sent once to pick up to two follow-up questions. */
export function summary(a: Answers): Answer[] {
  const p = projectFromClient({ ...a, extra: [] });
  const by = (f: (i: Item) => boolean) => p.items.filter(f).map((i) => i.text).join("; ").slice(0, 1400);
  return [
    { key: "purpose", question: "What should visitors be able to do?", answer: by((i) => i.category === "feature" && i.status === "confirmed") },
    { key: "pages", question: "What must the website show?", answer: by((i) => i.category === "pages") },
    { key: "content", question: "Who supplies the text, photos and logo?", answer: by((i) => i.category === "content" || i.category === "deliverable") },
    { key: "done", question: "How will you know it is ready?", answer: by((i) => i.category === "done") },
    { key: "open", question: "Already marked as open, so don’t ask again", answer: by((i) => i.status === "unclear" || i.status === "missing") },
  ];
}

export type Answer = { key: string; question: string; answer: string };
export function basicFollowUps(answers: Answer[]): { category: Category; question: string }[] {
  const all = answers.filter((a) => a.key !== "open").map((a) => a.answer).join(" \n ");
  const out: { category: Category; question: string }[] = [];
  const add = (test: RegExp, category: Category, question: string) => test.test(all) && out.push({ category, question });
  add(/\b(?:order|deliver\w*|shop|buy)\b/i, "feature", "Do you deliver, or do people collect their order?");
  add(/\b(?:menu|prices?|events?|news|offers?|timetable|hours)\b/i, "content", "Who will change prices, hours or news after launch, and how often?");
  add(/\b(?:team|reviews?)\b/i, "content", "Do you already have the names, photos or reviews you want to show?");
  if (!out.length) out.push({ category: "constraint", question: "Do you already own a web address, such as yourname.com?" });
  return out.slice(0, 2);
}
