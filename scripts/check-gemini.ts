/** npm run check:gemini   Sends one sample to Gemini and shows what comes back. Uses GEMINI_API_KEY from .env.local. */
import { existsSync } from "node:fs";
import { geminiAnalysis, hasKey, MODELS } from "../src/lib/gemini";
import { SAMPLES } from "../src/lib/bank";
import { checkAnalysis } from "../src/lib/verify";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
async function main() {
  if (!hasKey()) throw new Error("No key found. Add GEMINI_API_KEY=... to a file called .env.local");
  console.log("Models:", MODELS().join(", then "));
  const text = SAMPLES[0].text;
  const t = Date.now();
  const { items } = await geminiAnalysis(text);
  const r = checkAnalysis(items, { id: "m", kind: "message", label: "", text });
  console.log(`Answered in ${((Date.now() - t) / 1000).toFixed(1)}s with ${items.length} suggestions. ${r.blocked.length} blocked.\n`);
  for (const i of r.items) console.log(`${i.status.padEnd(10)} ${i.text}${i.quote ? `  “${i.quote}”` : ""}`);
}
main().catch((e) => { console.error(`Gemini check failed: ${e.message}`); process.exit(1); });
