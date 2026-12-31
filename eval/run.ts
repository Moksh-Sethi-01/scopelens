/** npm run eval            scores basic mode
 *  npm run eval -- gemini  scores Gemini (needs GEMINI_API_KEY) with the same checks */
import { basicAnalysis, basicReply } from "../src/lib/basic";
import { geminiAnalysis } from "../src/lib/gemini";
import { checklist } from "../src/lib/brief";
import { checkAnalysis, checkChanges } from "../src/lib/verify";
import type { Project, Source } from "../src/lib/types";
import { existsSync } from "node:fs";
import { CASES as KNOWN, FRESH, LIVE, REPLIES } from "./cases";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const useGemini = process.argv.includes("gemini");
const fresh = process.argv.includes("fresh");
const live = process.argv.includes("live");
const CASES = live ? LIVE : fresh ? FRESH : KNOWN;
const verbose = process.argv.includes("-v");
const src = (text: string): Source => ({ id: "s1", kind: "message", label: "Client message", text });
const blank = { n: 0, right: 0, missing: 0, missingRight: 0, falseMissing: 0, leaks: 0, unsupported: 0, exclN: 0, exclRight: 0, vagueN: 0, vagueRight: 0 };

async function main() {
  const totals = { tune: { ...blank }, held: { ...blank } };
  const projects = new Map<string, Project>();
  for (const c of CASES) {
    const source = src(c.text);
    const raw = useGemini ? (await geminiAnalysis(c.text)).items : basicAnalysis(c.text);
    const checked = checkAnalysis(raw, source);
    const project: Project = { app: "scopelens", version: 2, title: c.id, createdAt: "", engine: useGemini ? "gemini" : "basic", sources: [source], asked: [], held: [], ...checked };
    projects.set(c.id, project);
    const t = totals[c.set];
    const wrong: string[] = [];
    for (const [phrase, status] of c.expect) {
      const a = c.text.indexOf(phrase);
      if (a < 0) throw new Error(`Bad label in ${c.id}: ${phrase}`);
      const b = a + phrase.length;
      const over = checked.items.filter((i) => i.start !== null && i.start < b && i.end! > a);
      const ok = over.some((i) => i.status === status);
      t.n++;
      if (ok) t.right++;
      else wrong.push(`${phrase} -> ${over.map((i) => i.status).join("/") || "nothing"} (want ${status})`);
      if (status === "excluded") (t.exclN++, ok && t.exclRight++);
      if (status === "unclear") (t.vagueN++, ok && t.vagueRight++);
      if ((status === "excluded" || status === "later") && over.some((i) => i.status === "confirmed" && i.start! >= a - 40 && i.text.toLowerCase().includes(phrase.toLowerCase()))) (t.leaks++, wrong.push(`LEAK ${phrase}`));
    }
    const missing = checked.items.filter((i) => i.status === "missing").map((i) => i.category);
    for (const m of c.missing) (t.missing++, missing.includes(m) ? t.missingRight++ : wrong.push(`${m} not reported missing`));
    for (const m of c.notMissing ?? []) if (missing.includes(m)) (t.falseMissing++, wrong.push(`${m} wrongly reported missing`));
    const tasks = checklist(project);
    for (const k of [...tasks.freelancer, ...tasks.client]) if (k.quote && !c.text.includes(k.quote)) t.unsupported++;
    if (wrong.length || verbose) console.log(`${c.set} ${c.id}: ${wrong.join("; ") || "all right"}`);
    if (verbose) for (const i of checked.items) console.log(`   ${i.status.padEnd(9)} ${i.category.padEnd(11)} ${i.owner.padEnd(10)} ${i.text}  <${i.quote}> ${i.question}`);
    if (checked.uncovered.length) console.log(`   not sorted: ${checked.uncovered.join(" | ")}`);
  }
  for (const set of ["tune", "held"] as const) {
    const t = totals[set];
    console.log(`\n${set.toUpperCase()} (${CASES.filter((c) => c.set === set).length} requests, ${useGemini ? "Gemini" : "basic mode"})`);
    console.log(`  labelled phrases sorted correctly: ${t.right}/${t.n}`);
    console.log(`  exclusions caught: ${t.exclRight}/${t.exclN}   vague or open wishes flagged: ${t.vagueRight}/${t.vagueN}`);
    console.log(`  missing details reported: ${t.missingRight}/${t.missing}   wrongly reported missing: ${t.falseMissing}`);
    console.log(`  excluded or "maybe" work in the checklist: ${t.leaks}   checklist items without a real quote: ${t.unsupported}`);
  }
  if (!useGemini && !fresh && !live) {
    let n = 0, right = 0;
    for (const r of REPLIES) {
      const project = projects.get(r.brief)!;
      const { changes } = checkChanges(basicReply(project, r.reply), project, { id: "r1", kind: "reply", label: "Reply", text: r.reply });
      for (const e of r.expect) {
        const a = r.reply.indexOf(e.phrase);
        const hit = changes.find((c) => c.next.start! < a + e.phrase.length && c.next.end! > a);
        const ok = !!hit && hit.kind === e.kind && (!e.category || (hit.target?.category ?? hit.next.category) === e.category);
        n++;
        if (ok) right++;
        else console.log(`reply ${r.id}: ${e.phrase} -> ${hit ? `${hit.kind}/${hit.next.category}` : "nothing"} (want ${e.kind}/${e.category ?? "any"})`);
      }
    }
    console.log(`\nREPLIES: ${right}/${n} details matched to the right place`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
