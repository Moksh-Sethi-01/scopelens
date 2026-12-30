/**
 * Basic mode: plain rules, no AI. Used when Gemini has no key, times out or fails,
 * so the site always works. It understands less, and the interface says so.
 */
import { ambiguous, AMBIGUOUS } from "./bank";
import { clauses, hasAmount, hasDate, isConditional, isExcludedAt, isHinglish, isTentative, isUnsure, sentences, vagueWords, type Span } from "./text";
import type { Item, Project, RawChange, RawItem } from "./types";

const THING = /\b(?:web ?site|micro ?site|web ?page|landing page|web ?app|mobile app|app|site|portfolio|page for|online (?:store|shop)|(?:store|shop) online|e-?commerce|store|dashboard|logo|blog|brochure|poster|banner|newsletter|video|menu design)\b/i;
const WANT = /\b(?:need|needs|want|wants|build|create|make|design|redesign|develop|looking for|require|would like|we'?d like|set up)\b/i;
const CLIENT_GIVES = /\b(?:photos|pictures|images|text|copy|content|logo)\b.*\bcomes? from (?:us|our|my|me)\b|\bour \w+(?: \w+)? (?:will|can) (?:write|send|provide|take|supply|give)\b|\b(?:we|i)(?:'|’)?(?:ll| will| can| shall)?\s+(?:send|provide|supply|give|share|write|take|have|email|upload)\b|\b(?:photos|text|content|copy|logo|images|pictures)\b.*\b(?:from us|is ready|are ready|will be provided|already have)\b/i;
const YOU_GIVE = /\byou\s+(?:write|provide|supply|take|create|make|find|handle|can write|should write)\b.*\b(?:text|content|copy|photos|images|pictures|logo)\b|\bneed (?:you|someone) to (?:write|take|supply)\b/i;
const MATERIAL = /\b(?:photos?|photographs?|pictures?|pics?|images?|logo|videos?|text|copy|content|descriptions?|wording|menu|details|prices?|bios?)\b/i;
const SHOW = /\b(?:show|shows|showing|display|include|includes|including|have|has|having|feature|featuring|list|listing|add|adding|let|lets|letting|allow|allows|enable|with|sell|see|view|find|download|search|filter|subscribe|upload|compare|read|watch|share|order|book|pay|contact|pick|choose|select)\b/i;
const PAGES = /\b(?:\d+|one|two|three|four|five|six|seven|eight|single|few)[- ]pages?\b|\b(?:home|about|contact|services|gallery|pricing|faq|team|blog)(?: ?(?:,|and|&|\/) ?(?:home|about|contact|services|gallery|pricing|faq|team|blog))+(?: pages?)?\b|\b(?:about|contact|home|services|gallery) pages?\b/i;
const BUDGET = /\b(?:budget|spend|afford|cost|price range|pay you|our limit|expensive|costly|pricey|cheap|affordable|mehn?ga|mehenga|sasta)\b/i;
const DONE = /\b(?:finished when|done when|ready when|complete when|success (?:is|means|looks)|happy when|know it'?s (?:done|finished|ready))\b/i;
const ABOUT = /^(?:i|we|our [\w ]{2,24}?)(?:\s+(?:sell|run|own|are|am|teach|offer|started)|['’](?:m|re))\b/i;
const FILLER = /^(?:hi|hello|hey|thanks?|thank you|please|cheers|regards|ok|okay|great|yes|no|no rush|no hurry)[\s,.!]*$/i;

const LEAD = /^(?:(?:hi|hello|hey|also|and|so|but|then|please|just|ideally|basically|actually|we['’]ll|i['’]ll|we['’]d|i['’]d|we|i|it|you|they|there|the site|the website|should|must|would|could|can|will|'d|’d|'ll|’ll|like|want|need|needs|wants|to|have to|be able to|has to|let(?:s)?|us|that)\s+)+/i;
const tidy = (s: string) => {
  const t = s.replace(/[.!?]+$/, "").replace(LEAD, "").trim();
  return t.length > 2 ? t : s;
};
const noNegative = (s: string) =>
  s.replace(/[.!?]+$/, "").replace(/^(?:please\s+)?(?:we\s+|i\s+)?(?:(?:really\s+)?(?:do not|don['’]?t|definitely don['’]?t)\s+(?:need|want|include|add|have|require)\s+|(?:no|not|without|skip|avoid|exclude|nothing)\s+)(?:any\s+|a\s+|an\s+|the\s+|need(?:ed)?\s+(?:for\s+)?(?:a\s+)?)?/i, "").replace(/\s+(?:for now|at launch|yet|right now|at the moment|initially)$/i, " (for now)").trim() || s;

/** "We run a small café and want a website" is a request for a "website". */
function thingWanted(t: string): string {
  const thing = t.search(THING);
  let cut = 0;
  for (const m of t.matchAll(/\b(?:needs?|wants?|requires?|looking for(?: someone to)?|would like|['’]d like|build|create|make|design|develop|set up)\b/gi)) if (m.index! + m[0].length <= thing) cut = m.index! + m[0].length;
  return t.slice(cut).replace(/[.!?]+$/, "").trim().replace(/^(?:us|me)\s+/i, "").replace(/^(?:a|an|the|our|my)\s+/i, "").trim();
}

function ownerOf(clause: string): RawItem["owner"] {
  return CLIENT_GIVES.test(clause) ? "client" : "freelancer";
}

export function readClause(source: string, c: Span): RawItem[] {
  const t = c.text;
  const base = { quote: t, question: "", owner: ownerOf(t) } as const;
  if (FILLER.test(t) && !hasAmount(t) && !hasDate(t)) return [];
  const lacks = t.match(/\b(?:don['’]?t|do not) have (?:any |a |the |our )?(?:good |proper )?(photos?|pictures?|pics|images?|logo|videos?)\b/i);
  if (lacks) return [{ ...base, category: "content", status: "unclear", owner: "unknown", text: `Who supplies the ${lacks[1].toLowerCase()}`, question: `You don’t have ${lacks[1].toLowerCase()} yet. Should I make or find ${/s$/i.test(lacks[1]) ? "them" : "one"}?` }];
  if (/^(?:but |and )?(?:it|that|this|the date)(?:['’]s| is) (?:not |still )?(?:yet )?(?:fixed|final\w*|confirmed|flexible|tentative)[.!]?$/i.test(t)) return []; // Says how firm the date is. The source check reads it there.
  if (isExcludedAt(source, c.start, c.end) && !isUnsure(t)) return [{ ...base, category: "feature", status: "excluded", text: noNegative(t), owner: "unknown" }];
  if (isConditional(t)) return [{ ...base, category: "feature", status: "later", text: tidy(t).replace(/^(?:maybe|perhaps|possibly|eventually|might)\s+/i, "") }];
  if (DONE.test(t)) return [{ ...base, category: "done", status: "confirmed", text: tidy(t) }];
  if ((BUDGET.test(t) || t.replace(/[^\p{L}]/gu, "").length < 22) && hasAmount(t)) return [{ ...base, category: "budget", status: "confirmed", text: tidy(t), owner: "unknown" }];
  if (BUDGET.test(t)) return [{ ...base, category: "budget", status: "unclear", text: "Budget", owner: "unknown" }];

  if (ABOUT.test(t) && !WANT.test(t) && !isUnsure(t)) return []; // About the business, not about the work.

  const out: RawItem[] = [];
  if (hasDate(t) && !/\b(?:every|each)\b/i.test(t)) {
    out.push({ ...base, category: "deadline", status: "confirmed", text: tidy(t), owner: "unknown" });
    // "Launch by Friday" is only a date. "Build a website by Friday" is also a deliverable.
    if (!(WANT.test(t) && THING.test(t))) return out;
  }
  if (YOU_GIVE.test(t) && MATERIAL.test(t)) return [...out, { ...base, category: "content", status: "confirmed", owner: "freelancer", text: tidy(t) }];
  if (CLIENT_GIVES.test(t) && MATERIAL.test(t)) return [...out, { ...base, category: "content", status: "confirmed", owner: "client", text: tidy(t) }];
  if (PAGES.test(t) && !/landing page/i.test(t)) out.push({ ...base, category: "pages", status: "confirmed", text: tidy(t) });
  if (THING.test(t) && WANT.test(t)) return [...out, { ...base, category: "deliverable", status: "confirmed", text: thingWanted(t) }];
  if (out.length) return out;
  const open = ambiguous(t) ?? AMBIGUOUS.find((a) => a.match.test(t));
  if (open || SHOW.test(t) || /^(?:users|customers|people|visitors|members|clients|students|parents|patients|staff|they)\s+(?:can|should|must|will|need to)\b/i.test(t) || /^(?:just|only)\s/i.test(t)) return [{ ...base, category: "feature", status: "confirmed", text: tidy(t) }];
  if (/\b(?:must|has to|have to|needs to|should)\b/i.test(t)) return [{ ...base, category: "constraint", status: "confirmed", text: tidy(t) }];
  return [];
}

const PAGE_LIST = /\b[\w-]+(?:(?:,\s*|\s+and\s+|,\s*and\s+|\s*&\s*)[\w-]+)+\s+pages\b/i;
const NOUN_PHRASE = /^(?:(?:a|an|our|the|my|new|some)\s+)?(?:[\p{L}'’-]+\s*){1,7}[.!?]?$/iu;

/** Reads one sentence. "Include my bio and a map": the second part takes its meaning from the first. */
export function readSentence(source: string, s: Span): RawItem[] {
  // "Pages: home, services, contact" is one list.
  const named = s.text.match(/^(?:the )?(?:pages|sections)(?: (?:we )?(?:need|needed|required|are))?\s*[:\-–—]\s*(.{3,}?)[.!]?$/i);
  if (named && !isExcludedAt(source, s.start, s.end)) return [{ category: "pages", status: "confirmed", text: named[1], quote: named[1], owner: "freelancer", question: "" }];
  const out: RawItem[] = [];
  const list = s.text.match(PAGE_LIST);
  const listAt = list ? { start: s.start + list.index!, end: s.start + list.index! + list[0].length } : null;
  if (list && !isExcludedAt(source, listAt!.start, listAt!.end)) {
    // The first word of the match can be a verb ("need home, about and join pages").
    const words = list[0].replace(/^(?:need|want|with|have|like|include|are|is)\s+/i, "");
    out.push({ category: "pages", status: "confirmed", text: words, quote: words, owner: "freelancer", question: "" });
  }
  let last: RawItem | null = null;
  for (let c of clauses(s)) {
    if (listAt && out.length && c.start < listAt.end && c.end > listAt.start) {
      if (c.start >= listAt.start) continue;
      const cut = source.slice(c.start, listAt.start).replace(/\s+(?:with|and|of|like|need|want)?\s*$/i, "");
      if (cut.length < 8) continue;
      c = { text: cut, start: c.start, end: c.start + cut.length };
    }
    const read = readClause(source, c);
    if (!read.length && last && !isHinglish(c.text) && NOUN_PHRASE.test(c.text) && !FILLER.test(c.text) && ["feature", "content", "deliverable"].includes(last.category) && last.status === "confirmed") {
      read.push({ ...last, category: last.category === "content" ? "content" : "feature", quote: c.text, text: tidy(c.text).replace(/^(?:a|an|the)\s+/i, "") });
    }
    out.push(...read);
    if (read.length) last = read[read.length - 1];
  }
  return out;
}

export function basicAnalysis(source: string): RawItem[] {
  const parts = sentences(source).flatMap(clauses);
  const out = sentences(source).flatMap((s) => readSentence(source, s));
  // "A small site to show my work": a deliverable without a wanting verb.
  if (!out.some((i) => i.category === "deliverable")) {
    const c = parts.find((p) => THING.test(p.text) && !isExcludedAt(source, p.start, p.end) && !isConditional(p.text) && p.text.split(" ").length <= 14);
    if (c) {
      const at = out.findIndex((i) => i.quote === c.text);
      if (at >= 0 && out[at].category === "feature") out.splice(at, 1);
      if (!out.some((i) => i.quote === c.text)) out.unshift({ category: "deliverable", status: "confirmed", text: tidy(c.text).replace(/^(?:a|an|the|our)\s+/i, ""), quote: c.text, owner: "freelancer", question: "" });
    }
  }
  // "Budget is tight, around 20k" is one budget, not a known one and an open one.
  const known = out.some((i) => i.category === "budget" && i.status === "confirmed");
  return known ? out.filter((i) => !(i.category === "budget" && i.status === "unclear")) : out;
}

/* ---------- Replies ---------- */

const APPROVE = /\b(?:approv\w*|confirm(?:s|ed)? (?:each|every|them|it|bookings?)|option a|staff (?:decide|check|confirm)|request first)\b/i;
const INSTANT = /\b(?:instant(?:ly)?|straight away|automatic(?:ally)?|option b|without (?:asking|approval|waiting))\b/i;

export function basicReply(project: Project, reply: string): RawChange[] {
  const open = project.items.filter((i) => i.status === "unclear" || i.status === "missing");
  const used = new Set<string>();
  const out: RawChange[] = [];
  const take = (i: Item | undefined) => (i && used.add(i.id), i?.id ?? "");
  const change = (r: Partial<RawChange> & { quote: string }): RawChange => ({ kind: "answer", targetId: "", category: "other", status: "confirmed", text: r.quote, owner: "unknown", question: "", check: "", ...r });

  for (const s of sentences(reply)) {
    const numbered = s.text.match(/^(\d{1,2})\s*[.):-]\s*/);
    const asked = numbered ? open.find((i) => i.id === project.asked[Number(numbered[1]) - 1]) : undefined;
    const from = numbered ? numbered[0].length : 0;
    const body: Span = { text: s.text.slice(from), start: s.start + from, end: s.end };
    if (!/[\p{L}\p{N}]/u.test(body.text)) continue;

    const means = body.text.match(/^["“']?([\p{L}-]+)["”']?\s+(?:means|=|is when)\s+(.+?)[.!]?$/iu);
    const vagueTarget = means && open.find((i) => i.quote.toLowerCase().includes(means[1].toLowerCase()) || i.text.toLowerCase().includes(`“${means[1].toLowerCase()}”`));
    if (means && vagueTarget) {
      // "Friday means 9 January" gives a date. "Simple means..." gives a check.
      const isDate = vagueTarget.category === "deadline";
      out.push(change({ quote: body.text, targetId: take(vagueTarget), category: vagueTarget.category, text: isDate ? means[2] : vagueTarget.text, check: isDate ? "" : means[2] }));
      continue;
    }
    const booking = open.find((i) => /book/i.test(i.text + i.quote) && !used.has(i.id));
    if (booking && (APPROVE.test(body.text) || INSTANT.test(body.text)) && !isExcludedAt(reply, body.start, body.end)) {
      out.push(change({ quote: body.text, targetId: take(booking), category: "feature", owner: "freelancer", text: APPROVE.test(body.text) ? "Booking: customers send a request and staff approve it" : "Booking: customers book a free slot instantly" }));
      continue;
    }
    if (asked && !used.has(asked.id)) {
      const read = readClause(reply, { ...body })[0];
      const unsure = isUnsure(body.text);
      out.push(change({ quote: body.text, targetId: take(asked), category: asked.category, status: unsure ? "unclear" : read && read.status !== "unclear" ? read.status : "confirmed", owner: asked.category === "content" ? ownerFromAnswer(body.text) : asked.owner, text: body.text.replace(/[.!]+$/, ""), question: unsure ? asked.question : "", check: asked.category === "done" ? body.text.replace(/[.!]+$/, "") : "" }));
      continue;
    }
    const isRequest = /^(?:also,? |and |oh,? )?(?:can|could|would|will) (?:you|we|it)\b/i.test(body.text) || /\b(?:also|too|as well)\b/i.test(body.text);
    const whole = readSentence(reply, body);
    if (!whole.length && isRequest) {
      const c = body;
      out.push(change({ kind: "new", quote: c.text, category: "feature", text: c.text.replace(/^(?:also,? |and |oh,? )?(?:can|could|would|will) (?:you|we|it)\s+(?:also\s+)?/i, "").replace(/\s*(?:too|as well)?\s*[?.!]*$/i, ""), owner: "freelancer" }));
      continue;
    }
    {
      for (const r of whole) {
        const target = isRequest && r.category === "feature" ? undefined : open.find((i) => !used.has(i.id) && i.category === r.category && (i.category !== "content" || matchesMaterial(i, r.quote)) && (i.category !== "feature" || i.status === "missing"));
        const cleaned = isRequest ? r.text.replace(/^(?:also\s+)/i, "").replace(/\s*(?:too|as well)?\s*[?.!]*$/i, "") : r.text;
        out.push(change({ ...r, text: cleaned, kind: target ? "answer" : "new", targetId: take(target) }));
      }
    }
  }
  return out;
}

const ownerFromAnswer = (s: string): RawItem["owner"] => (/\b(?:we|i|me|us|our)\b/i.test(s) ? "client" : /\byou\b/i.test(s) ? "freelancer" : "unknown");
function matchesMaterial(i: Item, quote: string) {
  if (/text and photos/i.test(i.text)) return true;
  return /text/i.test(i.text) ? /\b(?:text|copy|content|words?|wording|descriptions?|writ\w*|menu)\b/i.test(quote) : /\b(?:photos?|pictures?|images?|content|logo)\b/i.test(quote);
}
export { vagueWords };
