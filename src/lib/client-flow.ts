import { NEEDS } from "./bank";
import { hasAmount, isExactDate, isNegative, isUnsure, vagueWords } from "./text";
import type { Category, Item, Project, Source } from "./types";
import { blankItem } from "./verify";

/** The client interface. Answers go into the brief word for word: nothing is rewritten by AI. */
export type Question = { key: string; category: Category; question: string; hint: string; choices?: string[]; label: string };
export const CORE: Question[] = [
  { key: "purpose", category: "feature", label: "Purpose", question: "What should visitors be able to do?", hint: "For example: see our prices and book a haircut" },
  { key: "pages", category: "pages", label: "Pages", question: "What information must the website show?", hint: "For example: services, prices, opening hours and a map" },
  { key: "content", category: "content", label: "Content", question: "Who will supply the text and photos?", hint: "Pick one or write your own", choices: ["We will supply both", "We have photos, but need help with the text", "We need help with both"] },
  { key: "budget", category: "budget", label: "Budget", question: "What spending range are you comfortable with?", hint: "Type an amount or a range", choices: ["Discuss with the freelancer"] },
  { key: "deadline", category: "deadline", label: "Deadline", question: "When does it need to go live?", hint: "A date is best, for example 15 March", choices: ["No fixed date"] },
  { key: "done", category: "done", label: "Finished", question: "How will you know the website is ready?", hint: "For example: a customer can book from their phone without calling us" },
];

export type Answer = { key: string; question: string; answer: string };

export function basicFollowUps(answers: Answer[]): { category: Category; question: string }[] {
  const all = answers.map((a) => a.answer).join(" \n ");
  const out: { category: Category; question: string }[] = [];
  const add = (test: RegExp, category: Category, question: string) => test.test(all) && out.push({ category, question });
  add(/\b(?:pay|payment|buy|shop|sell|checkout)\b/i, "feature", "What will people pay for online, and which payment methods do you want?");
  add(/\b(?:order|deliver\w*)\b/i, "feature", "What happens after someone places an order?");
  add(/\b(?:log ?in|members?|account|sign up)\b/i, "feature", "Who needs to log in, and what should they be able to do?");
  add(/\b(?:menu|prices?|events?|news|offers?|timetable|opening hours)\b/i, "content", "Who will change this information later, and how often?");
  add(/\b(?:contact|enquir\w*|message|call)\b/i, "feature", "Where should messages from visitors go?");
  if (!out.length) out.push({ category: "constraint", question: "Is there anything the website must not have, or must avoid?" });
  return out.slice(0, 2);
}

export type Choices = {
  booking: "approve" | "instant" | "other" | "unsure" | null;
  bookingNote: string;
  template: "Clean" | "Bold" | "Gallery" | null;
  link: string;
  linkNote: string;
};
export const NO_CHOICES: Choices = { booking: null, bookingNote: "", template: null, link: "", linkNote: "" };

const OPEN_ANSWER = /^(?:discuss with the freelancer|no fixed date|not sure(?: yet)?|skip)$/i;

export function projectFromAnswers(title: string, core: { q: Question; answer: string }[], choices: Choices): Project {
  const sources: Source[] = [];
  const items: Item[] = [];
  for (const { q, answer } of core) {
    const text = answer.trim();
    if (!text) {
      items.push(blankItem({ category: q.category, status: "missing", text: q.key.startsWith("extra") ? "A follow-up the client left open" : q.label, question: q.question, owner: "unknown" }));
      continue;
    }
    const source: Source = { id: `a-${q.key}`, kind: "answer", label: q.question, text };
    sources.push(source);
    const base = { category: q.category, origin: "quote" as const, sourceId: source.id, quote: text, start: 0, end: text.length };
    if (OPEN_ANSWER.test(text) || isUnsure(text)) {
      items.push(blankItem({ ...base, status: "unclear", text: q.key === "budget" ? "Budget" : q.key === "deadline" ? "Finish date" : q.label, question: q.question, note: "The client left this open." }));
    } else if (q.key === "deadline" && !isExactDate(text)) {
      items.push(blankItem({ ...base, status: "unclear", text, question: `Which exact date is “${text}”?` }));
    } else if (q.key === "budget" && !hasAmount(text) && !/\d/.test(text)) {
      items.push(blankItem({ ...base, status: "unclear", text, question: NEEDS.budget.question }));
    } else {
      const no = q.category === "constraint" && isNegative(text);
      const needsHelp = q.key === "content" && /need help with/i.test(text);
      items.push(blankItem({ ...base, status: no ? "excluded" : "confirmed", text, owner: q.key === "content" ? (needsHelp ? "freelancer" : /\b(?:we|i|our)\b/i.test(text) ? "client" : "unknown") : ["budget", "deadline", "done"].includes(q.key) ? "unknown" : "freelancer", check: q.key === "done" ? text : "", clientApproval: "stated" }));
      if (q.key !== "done") for (const v of vagueWords(text)) items.push(blankItem({ category: v.category, status: "unclear", text: `What “${v.word.toLowerCase()}” means`, origin: "quote", sourceId: source.id, quote: v.word, start: v.start, end: v.end, question: v.question }));
    }
  }
  if (choices.booking === "approve" || choices.booking === "instant")
    items.push(blankItem({ category: "feature", status: "confirmed", owner: "freelancer", origin: "choice", text: choices.booking === "approve" ? "Booking: customers send a request and staff approve it" : "Booking: customers book a free slot instantly", note: `Chosen in the booking preview (option ${choices.booking === "approve" ? "A" : "B"}).`, clientApproval: "stated" }));
  if (choices.booking === "approve") items.push(blankItem({ category: "feature", status: "missing", text: "Who answers booking requests", question: "Who replies to booking requests, and how quickly?" }));
  if (choices.booking === "instant") items.push(blankItem({ category: "feature", status: "missing", text: "Free times and cancellations", question: "Who sets the free times, and can customers cancel?" }));
  if (choices.booking === "other" || choices.booking === "unsure") {
    const note = choices.bookingNote.trim();
    if (note) sources.push({ id: "a-booking", kind: "answer", label: "How should booking work?", text: note });
    items.push(blankItem({ category: "feature", status: "unclear", text: "How booking should work", question: "Should staff approve each booking request, or should customers book a free slot instantly?", ...(note ? { origin: "quote" as const, sourceId: "a-booking", quote: note, start: 0, end: note.length } : {}) }));
  }
  if (choices.template) items.push(blankItem({ category: "style", status: "confirmed", owner: "freelancer", origin: "choice", text: `Design reference: similar to the “${choices.template}” template`, note: "A guide for the look only. It adds no features.", clientApproval: "stated" }));
  if (choices.link.trim()) {
    const text = `${choices.link.trim()}${choices.linkNote.trim() ? `: ${choices.linkNote.trim()}` : ""}`;
    sources.push({ id: "a-link", kind: "answer", label: "A site they like", text });
    items.push(blankItem({ category: "style", status: "confirmed", owner: "freelancer", origin: "quote", sourceId: "a-link", quote: text, start: 0, end: text.length, text: `Similar to ${text}`, note: "A guide for the look only. It adds no features and isn’t copied.", clientApproval: "stated" }));
  }
  return { app: "scopelens", version: 2, title: title.trim() || "Website brief", createdAt: new Date().toISOString(), engine: "client", sources, items, blocked: [], uncovered: [], asked: [], held: [] };
}
