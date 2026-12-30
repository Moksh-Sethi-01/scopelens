/** Text helpers. Pure functions, no AI. */

const FOLD: Record<string, string> = { "‘": "'", "’": "'", "‛": "'", "“": '"', "”": '"', "„": '"', "–": "-", "—": "-", "\u00a0": " " };

/** Lower-cases, straightens quotes and collapses spaces, and remembers where each character came from. */
export function fold(input: string): { text: string; map: number[] } {
  let text = "";
  const map: number[] = [];
  let space = true;
  for (let i = 0; i < input.length; i++) {
    const c = FOLD[input[i]] ?? input[i];
    if (/\s/.test(c)) {
      if (space) continue;
      text += " ";
      map.push(i);
      space = true;
    } else {
      const lower = c.toLowerCase();
      text += lower.length === 1 ? lower : c;
      map.push(i);
      space = false;
    }
  }
  return { text, map };
}

/** Finds a quote in the original message. Returns offsets into the original, or null. */
export function locate(source: string, quote: string): { start: number; end: number } | null {
  const hay = fold(source);
  const needle = fold(quote).text.trim().replace(/^["'\s.,;:!?-]+|["'\s.,;:!?-]+$/g, "");
  if (needle.length < 2) return null;
  let from = 0;
  for (;;) {
    const at = hay.text.indexOf(needle, from);
    if (at < 0) return null;
    const before = hay.text[at - 1];
    const after = hay.text[at + needle.length];
    const word = /[\p{L}\p{N}]/u;
    const cutsStart = before !== undefined && word.test(before) && word.test(needle[0]);
    const cutsEnd = after !== undefined && word.test(after) && word.test(needle[needle.length - 1]);
    if (!cutsStart && !cutsEnd) return { start: hay.map[at], end: hay.map[at + needle.length - 1] + 1 };
    from = at + 1;
  }
}

export type Span = { text: string; start: number; end: number };

function trimSpan(source: string, start: number, end: number): Span | null {
  while (start < end && /[\s,;:\-–—•*]/.test(source[start])) start++;
  while (end > start && /[\s,;:\-–—]/.test(source[end - 1])) end--;
  return end > start ? { text: source.slice(start, end), start, end } : null;
}

/** Splits into sentences and keeps offsets. Decimal points, "e.g." and web addresses don't end a sentence. */
export function sentences(source: string): Span[] {
  const out: Span[] = [];
  let start = 0;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    const next = source[i + 1];
    const stop = c === "\n" || (/[.!?;]/.test(c) && (next === undefined || /[\s"”'’)]/.test(next)) && !/\b(e\.g|i\.e|rs|approx|no|mr|mrs|ms|dr)$/i.test(source.slice(Math.max(0, i - 7), i)));
    // "1. Yes" is one numbered answer, not two sentences.
    if (stop && c === "." && /^\s*\d{1,2}$/.test(source.slice(start, i))) continue;
    if (stop) {
      const span = trimSpan(source, start, i + (c === "\n" ? 0 : 1));
      if (span) out.push(span);
      start = i + 1;
    }
  }
  const last = trimSpan(source, start, source.length);
  if (last) out.push(last);
  return out.filter((s) => /[\p{L}\p{N}]/u.test(s.text));
}

const CLAUSE = /,\s*(?:and|but|so|then|also)\s+|,\s+|\s+but\s+(?!for\b(?! now\b))|\s+(?:and|so|then)\s+(?=(?:let|add|show|allow|have|include|we|we'll|we’ll|i|i'll|i’ll|need|can|make|keep|build|create|send|write|design|accept|take|use|it|people|customers|clients|users|visitors|no|not|maybe|launch|please|budget|you|choose|pick|see|find|get|pay|order|book|a|an|our|my)\b)|\s+(?:with|that)\s+(?=(?:a|an|our|the|online|lets?|shows?|has|no)\b)/gi;

/** Splits a sentence into clauses and keeps offsets into the full source. */
export function clauses(sentence: Span): Span[] {
  const out: Span[] = [];
  let at = 0;
  const push = (a: number, b: number) => {
    const span = trimSpan(sentence.text, a, b);
    if (span && /[\p{L}\p{N}]/u.test(span.text)) out.push({ text: span.text, start: sentence.start + span.start, end: sentence.start + span.end });
  };
  for (const m of sentence.text.matchAll(CLAUSE)) {
    const i = m.index ?? 0;
    // Keep thousands separators such as 20,000 together.
    if (m[0].trim() === "," && /\d$/.test(sentence.text.slice(0, i)) && /^\d/.test(sentence.text.slice(i + m[0].length))) continue;
    // "A clean, modern website" is one wish, not two.
    if (m[0].trim() === "," && new RegExp(`(?:${STYLE})$`, "i").test(sentence.text.slice(0, i))) continue;
    push(at, i);
    at = i + m[0].length;
  }
  push(at, sentence.text.length);
  return out;
}

export function sentenceAt(source: string, start: number): Span {
  return sentences(source).find((s) => start >= s.start && start < s.end) ?? { text: source, start: 0, end: source.length };
}

/* ---------- Meaning checks ---------- */

const NOT_REALLY_NEGATIVE = /\bnot only\b|\bno later than\b|\bno more than\b|\bno less than\b|\b(?:cannot|can'?t|do not|don'?t|won'?t|not)(?: want to| wish to)? (?:be |cost |go |spend |pay |exceed )?(?:over|above|beyond|more than|exceed)\b|\b(?:cannot|can'?t|must not|should not|shouldn'?t|not) exceed\b|\bnot sure\b|\bdon'?t know\b|\bno problem\b|\bdon'?t mind\b|\bcan'?t wait\b|\bno rush\b|\bwhy not\b|\bno idea\b|\bnot decided\b|\bcan'?t describe\b|\bnot (?:very |that )?technical\b|\bnot (?:too |very |that |so )?(?:expensive|costly|pricey|much)\b|\b(?:don'?t|do not) have (?:any |a |the |our )?(?:good |proper )?(?:photos?|pictures?|pics|images?|logo|videos?)\b|\bnothing (?:too )?(?:expensive|costly|pricey|fancy)\b|\bnot (?:yet )?(?:fixed|final(?:i[sz]ed)?|confirmed|set in stone)\b/g;
const NEGATIVE = /\b(?:no|not|never|without|skip|avoid|exclude|excluding|except|don'?t|doesn'?t|won'?t|can'?t|cannot|shouldn'?t|isn'?t|leave out|nothing)\b/;
const CONDITIONAL = /\b(?:maybe|perhaps|might|eventually|someday|possibly|down the line|at some point|in (?:the )?future|phase (?:2|two)|later(?! than)|next year|once we|if (?:we|sales|things|it|there|budget|time|you|they|all))\b/;
const UNSURE = /\b(?:not sure|unsure|don'?t know|not decided|undecided|no idea|what do you think|whatever you think)\b/;

const TENTATIVE = /\b(?:thinking of|thinking about|hoping to|ideally|roughly|tentative(?:ly)?|flexible|not (?:yet )?(?:fixed|final(?:i[sz]ed)?|confirmed|set in stone))\b/;
/** Words that show up when a message is in Hinglish. Fixed rules can't read it, so nothing in it is confirmed as a feature. */
const HINGLISH = /\b(?:hai|hain|chahiye|chaiye|nahi|nahin|mujhe|hume|hamara|hamari|apni|apna|mera|meri|zyada|wala|wali|karna|bhai|mein|bhi|kya|kitna|dukaan|acchi|accha|banana hai|ke liye)\b/;

const plain = (s: string) => fold(s).text;
export const isUnsure = (s: string) => UNSURE.test(plain(s));
export const isTentative = (s: string) => TENTATIVE.test(plain(s));
export const isHinglish = (s: string) => HINGLISH.test(plain(s));
export const isConditional = (s: string) => CONDITIONAL.test(plain(s));
export const isNegative = (s: string) => NEGATIVE.test(plain(s).replace(NOT_REALLY_NEGATIVE, " "));

/** Is this part of the message something the client said no to? Looks at the clause, and at lists such as "No blog, shop or forum". */
export function isExcludedAt(source: string, start: number, end: number): boolean {
  const sentence = sentenceAt(source, start);
  const parts = clauses(sentence);
  const index = parts.findIndex((c) => start < c.end && end > c.start);
  if (index < 0) return isNegative(sentence.text);
  if (parts.some((c) => start < c.end && end > c.start && isNegative(c.text))) return true;
  const opener = plain(parts[0].text).replace(NOT_REALLY_NEGATIVE, " ");
  const listStartsNegative = /^(?:please )?(?:no|without|skip|avoid|(?:we|i) (?:do not|don'?t) (?:need|want)|(?:do not|don'?t) (?:add|include|need|want))\b/.test(opener);
  if (!listStartsNegative) return false;
  // Only short noun phrases carry the "no" along the list. A new verb or "just/only" ends it.
  return !parts.slice(1, index + 1).some((c) => /^(?:just|only|we|i|you|it|please|let|show|add|make|keep|use|launch|maybe|but)\b/.test(plain(c.text)));
}

/* ---------- Vague words ---------- */

export type Vague = { word: string; start: number; end: number; category: "style" | "deadline" | "constraint" | "other"; question: string };

const STYLE = "modern|clean|simple|nice|professional|beautiful|sleek|cool|attractive|premium|classy|elegant|minimal|minimalist|minimalistic|stylish|trendy|eye-catching|good-looking|good looking|basic|fancy|luxury|creative|high-quality|high quality";
const SOON = "quickly|asap|soon|urgent|urgently|right away|as soon as possible|quick";
const OPEN_ENDED = "etc|and so on|the usual|usual stuff|usual things|something like that|everything";

/** Vague words are found by code, so they are flagged even when the AI misses them. */
export function vagueWords(source: string): Vague[] {
  const f = fold(source);
  const out: Vague[] = [];
  const scan = (list: string, make: (w: string) => Pick<Vague, "category" | "question">) => {
    for (const m of f.text.matchAll(new RegExp(`(?<![\\p{L}-])(?:${list})(?![\\p{L}-])`, "gu"))) {
      const i = m.index ?? 0;
      const start = f.map[i];
      const end = f.map[i + m[0].length - 1] + 1;
      out.push({ word: source.slice(start, end), start, end, ...make(m[0]) });
    }
  };
  scan(STYLE, (w) => ({ category: "style", question: `What would make it “${w}” enough? A site you like, or something we can check, would help.` }));
  scan(SOON, () => ({ category: "deadline", question: "What date do you need this finished by?" }));
  // "Open quickly" is about speed, not about the finish date.
  for (const v of out) if (v.category === "deadline" && /\b(?:open|load|work|run|respond|start|move)s?\s+(?:very |really )?$/i.test(source.slice(Math.max(0, v.start - 24), v.start))) {
    v.category = "constraint";
    v.question = `How would we check that it’s “${v.word}” enough? For example, a time in seconds on a phone.`;
  }
  scan("fast|speedy", (w) => ({ category: "constraint", question: `By “${w}”, do you mean a site that loads quickly, or quick delivery? How should we check it?` }));
  scan("user-friendly|user friendly|easy to use|easy|responsive enough", (w) => ({ category: "constraint", question: `What should be “${w}”, and for whom? How would we check it?` }));
  scan(OPEN_ENDED, (w) => ({ category: "other", question: `What else is included in “${w}”?` }));
  return out.sort((a, b) => a.start - b.start);
}

/* ---------- Invented details ---------- */

const NAMED = "stripe|paypal|razorpay|paytm|upi|square|shopify|wordpress|wix|webflow|squarespace|woocommerce|react|next\\.js|node|firebase|aws|google analytics|google maps|mailchimp|hubspot|calendly|whatsapp|instagram|facebook|youtube|tiktok|twitter|linkedin|telegram|zapier|slack|notion|airtable|salesforce|chatbot|seo|gdpr|ssl|cms|api|android|ios|crm";

/** Returns numbers and product names that are in the AI's wording but not in the client's message. */
export function inventedDetails(text: string, source: string): string[] {
  const t = plain(text);
  const s = plain(source);
  const found = new Set<string>();
  const numbers = new Set((s.match(/\d+/g) ?? []).map(Number));
  for (const n of t.match(/\d+/g) ?? []) if (!numbers.has(Number(n))) found.add(n);
  for (const m of t.matchAll(new RegExp(`\\b(?:${NAMED})\\b`, "g"))) if (!new RegExp(`\\b${m[0].replace(".", "\\.")}\\b`).test(s)) found.add(m[0]);
  return [...found];
}

const STOP = new Set("a an the and or of to for in on at our your we you it is be with this that can could also too have has want need no not now yet please just any some from as by us i me my them they will would should add include online site website page".split(" "));
export function keywords(s: string): Set<string> {
  return new Set((plain(s).match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(?:ings?|ers?|ed|s)$/, "")));
}
export function overlap(a: string, b: string): number {
  const x = keywords(a);
  const y = keywords(b);
  let n = 0;
  for (const w of x) if (y.has(w)) n++;
  return Math.min(x.size, y.size) === 0 ? 0 : n / Math.min(x.size, y.size);
}

const STYLE_WORDS = new RegExp(`(?<![\\p{L}-])(?:${STYLE}|${SOON}|fast|speedy|user-friendly|user friendly|easy to use)(?![\\p{L}-])`, "giu");
/** A confirmed item must not carry a vague word along: "Modern website" becomes "Website". */
export function withoutVague(s: string): string {
  const out = s.replace(STYLE_WORDS, " ").replace(/\s+(?:and|,)\s*(?=$|\s(?:website|site|app)\b)/gi, " ").replace(/\s{2,}/g, " ").replace(/\s+([,.])/g, "$1").trim();
  const clean = out.replace(/\s+(?:(?:that|which)\s+(?:looks?|feels?|is|are)|and|with|looking)$/i, "");
  return clean.length > 2 ? clean : s;
}

const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const EXACT_DATE = new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? (?:${MONTH})\\b|\\b(?:${MONTH}) \\d{1,2}(?:st|nd|rd|th)?\\b|\\b\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|\\bend of (?:${MONTH})\\b|\\b(?:diwali|christmas|new year|eid|holi|easter|navratri|valentine'?s day)\\b`);
const ANY_DATE = new RegExp(`\\b(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|tonight|weekend|(?:next|this|coming) (?:week|month|year)|(?:in|within) (?:\\d+|a|an|one|two|three|four|five|six|couple of|few|a few) (?:days?|weeks?|months?)|\\d+ (?:din|hafte|mahine)|(?:by|before|in|until|early|mid|late) (?:${MONTH}))\\b`);
export const isExactDate = (s: string) => EXACT_DATE.test(plain(s));
export const hasDate = (s: string) => isExactDate(s) || ANY_DATE.test(plain(s));
export function dateWords(s: string): string {
  const words = plain(s).match(EXACT_DATE)?.[0] ?? plain(s).match(ANY_DATE)?.[0];
  const at = words ? locate(s, words) : null;
  return at ? s.slice(at.start, at.end) : s;
}

const AMOUNT = /(?:₹|\$|£|€|\brs\.? ?|\binr ?|\busd ?|\bgbp ?|\beur ?)\d[\d,.]*(?: ?(?:k|lakhs?|crores?|thousand)\b)?|\b\d[\d,.]*(?: ?(?:k|lakhs?|crores?|thousand))? ?(?:rupees|rs|inr|dollars|usd|pounds|gbp|euros|eur)\b|\b\d[\d,.]* ?(?:k|lakhs?)\b/;
export const hasAmount = (s: string) => AMOUNT.test(plain(s));

export const capital = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
