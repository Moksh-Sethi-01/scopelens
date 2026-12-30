/**
 * Copies the chosen 8B templates into public/templates and adds the small bridge script.
 * Usage: node scripts/import-templates.mjs <folder with the cloned 8bsite repositories, each named 8-<id>>
 * Needs ffmpeg and ImageMagick for the moving previews.
 */
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const TEMPLATES = JSON.parse(readFileSync(new URL("../src/lib/templates.json", import.meta.url), "utf8"));

const from = process.argv[2];
if (!from) throw new Error("Give the folder that holds the cloned templates.");
const bridge = readFileSync(new URL("./template-bridge.js", import.meta.url), "utf8");
const lower = (b) => [b, b.toUpperCase()];
let credits = "# Template photo and font credits\n\nCopied from each template's own CREDITS.md.\n";
for (const t of TEMPLATES) {
  const src = join(from, `8-${t.id}`), out = join("public/templates", t.id);
  mkdirSync(out, { recursive: true });
  let html = readFileSync(join(src, "index.html"), "utf8");
  for (const ids of Object.values(t.parts)) for (const id of ids) if (!html.includes(`data-8b-section="${id}"`) && !html.includes(`id="${id}"`)) throw new Error(`${t.id}: no section ${id}`);
  const code = bridge.replace("__MAP__", JSON.stringify(t.parts)).replace("__BRANDS__", JSON.stringify([...new Set(t.brand.flatMap(lower))]));
  html = html.replace(/(<(?:button|input|a|textarea)\b[^>]*?)\sautofocus(?:="[^"]*")?/g, "$1");
  const end = html.lastIndexOf("</body>");
  html = `${html.slice(0, end)}<script>${code}</script>\n${html.slice(end)}`;
  writeFileSync(join(out, "index.html"), html);
  cpSync(join(src, "LICENSE"), join(out, "LICENSE.txt"));
  execFileSync("convert", [join(src, "previews/desktop.png"), "-resize", "960x", "-quality", "80", join(out, "poster.webp")]);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", join(src, "previews/scroll.gif"), "-movflags", "+faststart", "-pix_fmt", "yuv420p", "-vf", "scale=600:-2", "-c:v", "libx264", "-crf", "30", "-preset", "veryfast", "-an", join(out, "scroll.mp4")]);
  credits += `\n## ${t.name} (${t.id})\n\nTemplate: https://8b.com/templates/${t.slug}/ (MIT, copyright 8B)\n\n${readFileSync(join(src, "CREDITS.md"), "utf8").replace(/^# .*$/m, "").replace(/^## /gm, "### ").trim()}\n`;
}
writeFileSync("public/templates/CREDITS.md", credits);
console.log(`${TEMPLATES.length} templates imported`);
