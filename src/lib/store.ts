"use client";
import { ProjectSchema, type Project } from "./types";
import { recheckFile } from "./verify";

/** Questions ScopeLens no longer asks. They are dropped from briefs saved before the change. */
const RETIRED = ["Who writes the text", "Who supplies the text and photos"];
const current = (p: Project): Project => ({ ...p, items: p.items.filter((i) => !(i.status === "missing" && RETIRED.includes(i.text))) });

/** Work stays in this browser. Reads and writes are wrapped because storage can be blocked or full. */
const KEY = "scopelens.project.v2";
export function loadSaved(): Project | null {
  try {
    const raw = localStorage.getItem(KEY);
    const ok = raw ? ProjectSchema.safeParse(JSON.parse(raw)) : null;
    return ok?.success ? current(ok.data) : null;
  } catch {
    return null;
  }
}
export function save(p: Project | null): boolean {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

const fileName = (p: Project) => (p.title || "Project brief").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim() || "Project brief";
/** Saves the working file, to carry on later or on another device. */
export const download = (p: Project) => give(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }), `${fileName(p)}.scopelens.json`);
/** Saves a normal PDF. `carry` puts the answers inside it, so it can be opened in the freelancer side. */
export async function downloadPdf(p: Project, carry = false) {
  const { makePdf } = await import("./pdf");
  give(new Blob([(await makePdf(p, { carry })) as BlobPart], { type: "application/pdf" }), `${fileName(p)}.pdf`);
}

function give(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20_000);
}

export async function openFile(file: File): Promise<{ project: Project; fixed: number }> {
  if (file.size > 5_000_000) throw new Error("That file is too large to be a ScopeLens brief.");
  let json: unknown;
  try {
    const bytes = await file.arrayBuffer();
    const isPdf = new TextDecoder("latin1").decode(bytes.slice(0, 5)) === "%PDF-";
    json = JSON.parse(isPdf ? ((await (await import("./pdf")).readPdf(bytes)) ?? "") : new TextDecoder().decode(bytes));
  } catch {
    throw new Error("That file isn’t a ScopeLens brief. Choose the PDF a client downloaded from ScopeLens, or a file ending in .scopelens.json.");
  }
  const ok = ProjectSchema.safeParse(json);
  if (!ok.success) throw new Error("That file isn’t a ScopeLens brief, or it has been damaged.");
  return recheckFile(current(ok.data));
}

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    t.remove();
    return ok;
  }
}
