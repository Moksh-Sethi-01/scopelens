import { NextResponse } from "next/server";
import type { z } from "zod";

/** Best-effort limit per visitor and per running server. It protects the Gemini quota from accidents, not from a determined attacker. */
const hits = new Map<string, number[]>();
const LIMIT = 20;
const WINDOW = 10 * 60_000;

export function tooMany(req: Request): boolean {
  const who = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (hits.get(who) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  hits.set(who, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function read<T>(req: Request, schema: z.ZodType<T>): Promise<{ data: T } | { error: NextResponse }> {
  if (Number(req.headers.get("content-length") ?? 0) > 400_000) return { error: fail("That is too much text to send at once.", 413) };
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return { error: fail("The request could not be read. Please try again.", 400) };
  }
  const parsed = schema.safeParse(json);
  return parsed.success ? { data: parsed.data } : { error: fail("Something in the request has the wrong format. Reload the page and try again.", 400) };
}

/** Logs what went wrong without ever logging client text. */
export const logEngine = (route: string, e: unknown) => console.warn(`[scopelens] ${route}: basic mode used (${e && typeof e === "object" && "code" in e ? String(e.code) : "error"}${e && typeof e === "object" && "status" in e && e.status ? ` ${String(e.status)}` : ""})`);
