"use client";
import { ProjectSchema, type Project } from "./types";
import { recheckFile } from "./verify";

/** Work stays in this browser. Reads and writes are wrapped because storage can be blocked or full. */
const KEY = "scopelens.project.v2";
export function loadSaved(): Project | null {
  try {
    const raw = localStorage.getItem(KEY);
    const ok = raw ? ProjectSchema.safeParse(JSON.parse(raw)) : null;
    return ok?.success ? ok.data : null;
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

export function download(p: Project) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(p.title || "brief").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "brief"}.scopelens.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function openFile(file: File): Promise<{ project: Project; fixed: number }> {
  if (file.size > 1_000_000) throw new Error("That file is too large to be a ScopeLens brief.");
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new Error("That file isn’t a ScopeLens brief. Choose a file ending in .scopelens.json.");
  }
  const ok = ProjectSchema.safeParse(json);
  if (!ok.success) throw new Error("That file isn’t a ScopeLens brief, or it has been damaged.");
  return recheckFile(ok.data);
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
