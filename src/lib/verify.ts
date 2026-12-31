/**
 * The source check. Whatever the AI returns is treated as a suggestion.
 * An item reaches the brief only if its quote is really in the client's message,
 * and it is "confirmed" only if the surrounding words agree.
 */
import { ambiguous, NEEDS, type Need } from "./bank";
import { capital, clauses, dateWords, hasAmount, inventedDetails, isConditional, isExactDate, isExcludedAt, isHinglish, isNegative, isTentative, isUnsure, locate, overlap, sentenceAt, sentences, vagueWords, withoutVague } from "./text";
import { fitQuestion, forgotten, usable, type Gap } from "./trade";
import type { Blocked, Change, Item, Project, RawAsk, RawChange, RawItem, Source } from "./types";

export const newId = (p = "i") => p + Math.random().toString(36).slice(2, 9);

export function blankItem(over: Partial<Item>): Item {
  return { id: newId(), category: "other", status: "unclear", text: "", owner: "unknown", origin: "none", sourceId: null, quote: "", start: null, end: null, question: "", check: "", note: "", ref: "", clientApproval: "pending", freelancerApproval: "pending", ...over };
}

const PAGE_WORDS = /\b(?:pages?|sections?|screens?|tabs?|home|about|contact|services|gallery|pricing|prices|menu|faq|team|blog|news|portfolio)\b/i;
const DEFAULT_QUESTION = (quote: string) => `Can you tell me more about “${quote}”?`;

/** Checks one suggestion. Returns a safe item, or the reason it was blocked. */
export function checkItem(raw: RawItem, source: Source): { item: Item } | { blocked: Blocked } {
  const found = locate(source.text, raw.quote);
  if (!found) return { blocked: { text: raw.text || raw.quote, reason: raw.quote ? "Its quote isn’t in the client’s message." : "It came without any words from the client." } };

  const quote = source.text.slice(found.start, found.end);
  const sentence = sentenceAt(source.text, found.start);
  const clause = clauses(sentence).filter((c) => found.start < c.end && found.end > c.start).map((c) => c.text).join(" ") || sentence.text;
  let { status, text, question } = raw;
  // "Students can reserve a mat" is something the site does, not a page.
  if (raw.category === "pages" && !PAGE_WORDS.test(quote)) raw = { ...raw, category: "feature" };
  let note = "";

  const invented = inventedDetails(text, source.text);
  if (!text.trim() || invented.length) {
    if (invented.length) note = `The AI added “${invented.join(", ")}”, which the client didn’t say, so their own words are shown.`;
    text = quote;
  }

  // A spending limit ("no more than €2,000") is a budget, not an exclusion.
  const excluded = !(raw.category === "budget" && hasAmount(quote)) && isExcludedAt(source.text, found.start, found.end);
  if (isUnsure(clause)) {
    status = "unclear";
  } else if (excluded && status !== "excluded" && status !== "later") {
    // "Online shop" is a real quote, but the client said "no online shop".
    status = "excluded";
    note = "Moved out of scope: the client said no to this.";
  } else if (!excluded && status === "excluded") {
    status = "unclear";
    note = "Marked unclear: the message doesn’t clearly rule this out.";
    question ||= `Should “${quote}” be left out?`;
  } else if ((status === "confirmed" || (status === "unclear" && raw.category === "feature")) && isConditional(clause)) {
    status = "later";
    note = "Kept out of the checklist: the client said “maybe” or “later”.";
  }

  if (status === "confirmed") {
    const open = raw.category === "feature" || raw.category === "deliverable" || raw.category === "constraint" ? ambiguous(clause) : undefined;
    if (open && raw.category !== "deliverable") {
      status = "unclear";
      text = open.label;
      question = open.question;
    } else if (raw.category === "deadline" && !isExactDate(clause) && !(/\bthen\b/i.test(clause) && isExactDate(sentence.text))) {
      status = "unclear";
      question = `Which exact date is “${dateWords(quote)}”?`;
    } else if (raw.category === "deadline" && isTentative(sentence.text)) {
      status = "unclear";
      text = dateWords(quote);
      question = `Is “${dateWords(quote)}” fixed, or can it move?`;
    } else if (raw.category === "budget" && !hasAmount(clause)) {
      status = "unclear";
      question = NEEDS.budget.question;
    } else {
      const vague = vagueWords(quote).filter((v) => v.category !== "other");
      const rest = vague.reduce((t, v) => t.replace(v.word, " "), quote).replace(/\b(?:keep|make|it|look|looking|feel|should|be|very|really|and|please|a|an|the|to|we|want|need|something|i|like)\b/gi, " ").replace(/[^\p{L}\p{N}]/gu, "");
      if (vague.length && !rest) {
        status = "unclear"; // Nothing but a vague word, for example "Keep it simple".
        question = vague[0].question;
      } else text = withoutVague(text);
      // A budget without its amount, or a date without its day, is no use to anyone. Show the client's words.
      if ((raw.category === "budget" && hasAmount(quote) && !hasAmount(text)) || (raw.category === "deadline" && isExactDate(quote) && !isExactDate(text))) text = quote;
    }
  }
  if (status === "unclear" && !question.trim() && raw.category === "budget") question = NEEDS.budget.question;
  if (status === "unclear" && !question.trim()) question = ambiguous(clause)?.question ?? vagueWords(quote)[0]?.question ?? DEFAULT_QUESTION(quote);

  return {
    item: blankItem({
      category: raw.category, status, text: capital(text.trim()), owner: raw.owner, origin: "quote", sourceId: source.id,
      quote, start: found.start, end: found.end, question: status === "unclear" ? question.trim() : "", note,
      clientApproval: status === "unclear" ? "pending" : "stated",
    }),
  };
}

const has = (items: Item[], test: (i: Item) => boolean) => items.some((i) => i.status !== "excluded" && i.status !== "later" && test(i));
const VISITED = /\b(?:web ?\w*|micro ?site|\w*sites?|pages?|apps?|store|shop|e-?commerce|portfolio|blog|dashboard|platform|portal)\b/i;
const IMAGEY = /\b(?:photos?|photographs?|pictures?|pics?|images?|logo|videos?|content|contents)\b/i;

/** Adds what the message never mentions. Always "To be confirmed", never a guess. */
export function missingItems(items: Item[], text = "", ask: RawAsk[] = []): Item[] {
  const out: Item[] = [];
  const push = (n: Need) => out.push(blankItem({ category: n.category, status: "missing", text: n.label, question: n.question }));
  const good = ask.filter((a) => usable(a.question, a.about, text, inventedDetails(a.question, text)));
  // Code decides what is missing. The AI, or a list of trades, only decides how to ask about it.
  const add = (n: Need, gap: Gap) => {
    // If the AI only repeats the general wording, the trade list usually asks it better.
    const own = good.find((a) => a.about === gap && (gap === "budget" || overlap(a.question, n.question) < 0.6));
    push(own ? { ...n, question: own.question.trim() } : fitQuestion(gap, n, text));
  };
  // A logo or a set of posts has no pages, so those questions are only asked for something people visit.
  const jobs = items.filter((i) => i.category === "deliverable" && i.status !== "excluded" && i.status !== "later");
  const visited = !jobs.length || jobs.some((i) => VISITED.test(i.quote + " " + i.text));
  if (visited && !has(items, (i) => i.category === "feature")) add(NEEDS.feature, "feature");
  if (visited && !has(items, (i) => i.category === "pages")) add(NEEDS.pages, "pages");
  const content = items.filter((i) => i.category === "content" && i.status !== "excluded" && i.status !== "later");
  // Writing the words is part of building the site, so only the photos are asked about.
  const images = content.some((i) => IMAGEY.test(i.quote + " " + i.text));
  if (!images) add(NEEDS.images, "images");
  if (!has(items, (i) => i.category === "deadline")) add(NEEDS.deadline, "deadline");
  if (!has(items, (i) => i.category === "budget")) add(NEEDS.budget, "budget");
  if (!has(items, (i) => i.category === "done" || i.check !== "")) add(NEEDS.done, "done");
  // Up to two things this trade often forgets to say, unless the message already covers them.
  const covered = (q: string) => [...items, ...out].some((i) => overlap(i.text + " " + i.quote, q) >= 0.6);
  const special = good.filter((a) => a.about === "special" && a.label.trim() && !covered(a.label)).slice(0, 2).map((a): Need => ({ category: "other", label: capital(a.label.trim().slice(0, 48)), question: a.question.trim() }));
  const known = special.length || !visited ? null : forgotten(text);
  for (const n of known ? [known] : special) push(n);
  return out;
}

const GREETING = /^(?:hi|hello|hey|dear|thanks|thank you|many thanks|cheers|regards|best|good (?:morning|afternoon|evening)|namaste|please let me know|let me know|looking forward|no rush|no hurry)\b.{0,40}$/i;

/** Sentences no item points at. Shown to the freelancer so nothing is lost silently. */
export function uncoveredSentences(items: Item[], source: Source): string[] {
  const marks = items.filter((i) => i.sourceId === source.id && i.start !== null);
  // One Hinglish sentence can hold several wishes, so each part is checked on its own.
  return sentences(source.text)
    .flatMap((s) => (isHinglish(s.text) ? clauses(s) : [s]))
    .filter((s) => !GREETING.test(s.text) && !marks.some((i) => i.start! < s.end && i.end! > s.start))
    .map((s) => s.text);
}

export function checkAnalysis(raw: RawItem[], source: Source, ask: RawAsk[] = []): Pick<Project, "items" | "blocked" | "uncovered"> {
  const items: Item[] = [];
  const blocked: Blocked[] = [];
  for (const r of raw) {
    const result = checkItem(r, source);
    if ("blocked" in result) {
      blocked.push(result.blocked);
      continue;
    }
    const it = result.item;
    const twin = items.find((x) => x.start === it.start && x.end === it.end && (x.category === it.category || x.status === it.status) || (x.text.toLowerCase() === it.text.toLowerCase() && x.status === it.status));
    if (!twin) items.push(it);
  }
  // "A page to take orders" names the job and also a feature that can be built in several ways.
  for (const job of items.filter((i) => i.category === "deliverable" && i.status === "confirmed")) {
    const open = ambiguous(job.quote);
    if (open && !items.some((i) => i.question === open.question || (i.category === "feature" && open.match.test(i.quote))))
      items.push(blankItem({ category: "feature", status: "unclear", text: open.label, origin: "quote", sourceId: source.id, quote: job.quote, start: job.start, end: job.end, question: open.question }));
  }
  const deadlineKnown = items.some((i) => i.category === "deadline");
  for (const v of vagueWords(source.text)) {
    const covered = items.some((i) => i.start !== null && i.start < v.end && i.end! > v.start && (i.status === "unclear" || i.status === "excluded" || i.status === "later"));
    if (covered || (v.category === "deadline" && deadlineKnown) || isExcludedAt(source.text, v.start, v.end)) continue;
    if (items.some((i) => i.question === v.question)) continue;
    items.push(blankItem({ category: v.category, status: "unclear", text: `What “${v.word.toLowerCase()}” means`, origin: "quote", sourceId: source.id, quote: v.word, start: v.start, end: v.end, question: v.question }));
  }
  const uncovered = uncoveredSentences(items, source);
  // "Budget is tight, around 20k" is one budget, not a known one and an open one.
  const known = items.some((i) => i.category === "budget" && i.status === "confirmed");
  const kept = known ? items.filter((i) => !(i.category === "budget" && i.status === "unclear" && !hasAmount(i.quote))) : items;
  items.splice(0, items.length, ...kept);
  items.push(...missingItems(items, source.text, ask));
  return { items, blocked, uncovered };
}

const isOpen = (i: Item) => i.status === "unclear" || i.status === "missing";

/** Turns suggested changes from a reply into before/after changes. Nothing is applied here. */
export function checkChanges(raw: RawChange[], project: Project, source: Source): { changes: Change[]; blocked: Blocked[]; uncovered: string[] } {
  const changes: Change[] = [];
  const blocked: Blocked[] = [];
  const touched: Item[] = [];
  for (const r of raw) {
    const result = checkItem(r, source);
    if ("blocked" in result) {
      blocked.push(result.blocked);
      continue;
    }
    let next = result.item;
    let target = project.items.find((i) => i.id === r.targetId) ?? null;
    const asking = /^(?:also,? |and |oh,? )?(?:can|could|would|will) (?:you|we|it)\b/i.test(sentenceAt(source.text, next.start!).text);
    // A question from the client ("can we also...?") is a request, not an answer, unless it ends up excluded.
    const ruledOut = project.items.find((i) => i.status === "excluded" && i.id !== target?.id && next.status !== "excluded" && overlap(i.text + " " + i.quote, next.text + " " + next.quote) >= 0.5) ?? null;
    if (!target && ruledOut) target = ruledOut;
    let kind: Change["kind"] = !target ? "new" : isOpen(target) ? "answer" : "change";
    let warning = "";
    // The client handing something over ("we'll send the menu") is help, not extra work.
    const supplied = kind === "new" && !asking && next.category === "content" && next.owner === "client";
    if (supplied) warning = "";
    else if (kind === "new") warning = "New request, outside the current scope.";
    else if (target!.status === "excluded" && next.status !== "excluded") warning = "The client ruled this out earlier. Accepting it changes the agreed scope.";
    else if (kind === "change") warning = "This replaces something already in the brief.";
    if (kind === "new" && asking && next.status === "confirmed") next = { ...next, note: "Asked for in a reply." };

    // The acceptance check must be the client's own words too.
    const stated = r.check ? locate(source.text, r.check) : null;
    const check = stated ? source.text.slice(stated.start, stated.end) : "";
    if (target?.status === "excluded" && next.status === "unclear") next = { ...next, text: target.text.replace(/ \(for now\)$/, "") };
    if (target) {
      const keepLabel = kind === "answer" && !["deadline", "budget"].includes(target.category) && target.category === next.category && target.origin !== "none" && check;
      next = { ...next, id: target.id, category: target.category, owner: next.owner === "unknown" ? target.owner : next.owner, text: keepLabel ? target.text.replace(/^What “(.+)” means$/, "Must be “$1”") : next.text, check: check || target.check };
      if (check && next.status === "unclear") next = { ...next, status: "confirmed", question: "" };
      if (kind === "answer" && next.status === "unclear" && !next.question) next.question = target.question;
    } else next = { ...next, check };
    if (next.status !== "unclear") next = { ...next, clientApproval: "approved" };
    if (target && touched.some((t) => t.id === target!.id)) {
      // Two answers for one item: keep both visible as separate rows, the second as an addition.
      next = { ...next, id: newId() };
      target = null;
      kind = "new";
      warning = "A second detail about something in this reply.";
    }
    if (target) touched.push(target);
    changes.push({ id: newId("c"), kind, target, next, warning });
  }
  const shown = changes.map((c) => c.next);
  const uncovered = sentences(source.text).filter((s) => !GREETING.test(s.text) && !shown.some((i) => i.start! < s.end && i.end! > s.start)).map((s) => s.text);
  return { changes, blocked, uncovered };
}

/** Applies approved changes only. Everything else in the brief is returned untouched. */
export function applyChanges(project: Project, accepted: Change[], reply: Source): Project {
  if (!accepted.length) return project;
  const byId = new Map(accepted.filter((c) => c.target).map((c) => [c.target!.id, c.next]));
  const items = project.items.map((i) => {
    const n = byId.get(i.id);
    return n ? { ...n, freelancerApproval: "approved" as const } : i;
  });
  for (const c of accepted) if (!c.target) items.push({ ...c.next, freelancerApproval: "approved" });
  const sources = project.sources.some((s) => s.id === reply.id) ? project.sources : [...project.sources, reply];
  return { ...project, items, sources };
}

/** An opened file is untrusted: every quote is looked up again. */
export function recheckFile(project: Project): { project: Project; fixed: number } {
  let fixed = 0;
  const items = project.items.map((i) => {
    if (i.origin !== "quote") return i;
    const source = project.sources.find((s) => s.id === i.sourceId);
    if (source && i.quote && i.start !== null && i.end !== null && source.text.slice(i.start, i.end) === i.quote) return i;
    const again = source ? locate(source.text, i.quote) : null;
    if (again) return { ...i, start: again.start, end: again.end, quote: source!.text.slice(again.start, again.end) };
    fixed++;
    return { ...i, status: "unclear" as const, start: null, end: null, question: i.question || DEFAULT_QUESTION(i.text), note: "The quote in this file doesn’t match the client’s message.", clientApproval: "pending" as const, freelancerApproval: "pending" as const };
  });
  return { project: { ...project, items }, fixed };
}

export { isNegative };
