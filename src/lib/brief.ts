import { WEIGHT } from "./bank";
import type { Item, Project } from "./types";

export const MAX_QUESTIONS = 5;
const WORK = new Set(["deliverable", "feature", "pages", "content", "constraint", "other", "style"]);

export type Task = { id: string; text: string; done: string; quote: string };

/** Only confirmed work becomes a task. Unclear, missing, excluded and "maybe later" items can't get in. */
export function checklist(project: Project): { freelancer: Task[]; client: Task[] } {
  const out = { freelancer: [] as Task[], client: [] as Task[] };
  for (const i of project.items) {
    if (i.status !== "confirmed" || !WORK.has(i.category)) continue;
    const task = { id: i.id, text: display(i), done: i.check, quote: i.quote };
    (i.owner === "client" ? out.client : out.freelancer).push(task);
  }
  return out;
}

/** What this trade often forgets ranks just after the date: it can change the build, and nobody else will ask. */
const FORGOTTEN = 75;

/** Ranked by effect on price and build, without repeats. The first five are asked now. */
export function questions(project: Project): { now: Item[]; later: Item[] } {
  const seen = new Set<string>();
  const open = project.items
    .filter((i) => (i.status === "unclear" || i.status === "missing") && i.question)
    .map((i, n) => ({ i, n, w: (i.category === "other" && i.status === "missing" ? FORGOTTEN : WEIGHT[i.category]) + (i.status === "unclear" ? 6 : 0) }))
    .sort((a, b) => b.w - a.w || a.n - b.n)
    .map((x) => x.i)
    .filter((i) => {
      const k = i.question.toLowerCase();
      return seen.has(k) ? false : (seen.add(k), true);
    });
  return { now: open.slice(0, MAX_QUESTIONS), later: open.slice(MAX_QUESTIONS) };
}

export type Section = { key: string; title: string; items: Item[]; empty: string };
export function sections(project: Project): Section[] {
  const by = (f: (i: Item) => boolean) => project.items.filter(f);
  const ok = (i: Item) => i.status === "confirmed";
  return [
    { key: "scope", title: "In scope", empty: "Nothing confirmed yet", items: by((i) => ok(i) && ["deliverable", "feature", "pages", "constraint", "other"].includes(i.category) && i.owner !== "client") },
    { key: "client", title: "Client supplies", empty: "", items: by((i) => ok(i) && i.owner === "client" && !["deadline", "budget", "done", "style"].includes(i.category)) },
    { key: "freelancer", title: "Freelancer supplies", empty: "", items: by((i) => ok(i) && i.category === "content" && i.owner !== "client") },
    { key: "style", title: "Style", empty: "", items: by((i) => ok(i) && i.category === "style") },
    { key: "terms", title: "Date, budget and finish line", empty: "", items: by((i) => ok(i) && ["deadline", "budget", "done"].includes(i.category)) },
    { key: "excluded", title: "Not included", empty: "", items: by((i) => i.status === "excluded") },
    { key: "later", title: "Maybe later", empty: "", items: by((i) => i.status === "later") },
    { key: "open", title: "To be confirmed", empty: "Nothing left to confirm", items: by((i) => i.status === "unclear" || i.status === "missing") },
  ];
}

/** Adds the label a bare answer needs, so "15 March" reads as "Finish date: 15 March". */
export function display(i: Pick<Item, "category" | "text" | "status">): string {
  if (i.status === "missing" || i.status === "unclear") return i.text;
  const add = (label: string, known: RegExp) => (known.test(i.text) ? i.text : `${label}: ${i.text}`);
  if (i.category === "budget") return add("Budget", /budget|spend|cost|afford/i);
  if (i.category === "deadline") return add("Finish date", /launch|live|finish|ready|before|by |deadline|done/i);
  if (i.category === "done") return add("Finished when", /finished|done|ready|complete/i);
  if (i.category === "pages") return add("Pages", /pages?\b/i);
  return i.text;
}

const from = (i: Item) => (i.origin === "quote" ? ` (client: “${i.quote.replace(/[.!?]+$/, "")}”)` : i.origin === "choice" ? " (client’s choice)" : i.origin === "freelancer" ? " (added by freelancer)" : "");

export function briefText(project: Project): string {
  const out = [project.title || "Project brief", ""];
  for (const s of sections(project)) {
    if (!s.items.length && !s.empty) continue;
    out.push(s.title.toUpperCase());
    if (!s.items.length) out.push(`- ${s.empty}`);
    for (const i of s.items) {
      out.push(`- ${display(i)}${s.key === "open" ? ": to be confirmed" : ""}${from(i)}`);
      if (i.check && i.check !== i.text) out.push(`  Done when: ${i.check}`);
    }
    out.push("");
  }
  out.push("This draft is not a contract or a price quote.");
  return out.join("\n");
}

export function checklistText(project: Project): string {
  const c = checklist(project);
  const block = (name: string, tasks: Task[]) => [name, ...(tasks.length ? tasks.flatMap((t) => [`[ ] ${t.text}`, `    Done when: ${t.done || "to be confirmed"}`]) : ["Nothing confirmed yet"]), ""];
  return [...block("FREELANCER", c.freelancer), ...block("CLIENT", c.client)].join("\n").trim();
}

export function questionsText(items: Item[], previewUrl = ""): string {
  const lines = items.map((i, n) => `${n + 1}. ${i.question}${previewUrl && isBooking(i) ? `\n   Try both here: ${previewUrl}` : ""}`);
  return ["Hi, thanks for your message. A few quick questions so I can plan this properly:", "", ...lines, "", "If you’re not sure about any of them, just say so."].join("\n");
}

export const isBooking = (i: Item) => /\bbook/i.test(i.text + " " + i.question);
