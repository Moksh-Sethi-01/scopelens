import { NextResponse } from "next/server";
import { z } from "zod";
import { basicAnalysis } from "@/lib/basic";
import { geminiAnalysis, hasKey } from "@/lib/gemini";
import { fail, logEngine, read, tooMany } from "@/lib/server";
import { MAX_MESSAGE, type Engine, type RawAsk, type RawItem } from "@/lib/types";
import { checkAnalysis } from "@/lib/verify";

export const maxDuration = 30;
const Body = z.object({ message: z.string() });

export async function POST(req: Request) {
  const body = await read(req, Body);
  if ("error" in body) return body.error;
  const message = body.data.message.trim();
  if (message.length < 8) return fail("Paste a client message first. A sentence or two is enough.", 400);
  if (message.length > MAX_MESSAGE) return fail(`That message is over ${MAX_MESSAGE.toLocaleString("en")} characters. Paste the part that describes the project.`, 413);

  let engine: Engine = "basic";
  let raw: RawItem[] | null = null;
  let ask: RawAsk[] = [];
  const limited = tooMany(req);
  if (hasKey() && !limited) {
    try {
      const read = await geminiAnalysis(message);
      raw = read.items;
      ask = read.ask ?? [];
      engine = "gemini";
    } catch (e) {
      logEngine("analyse", e);
    }
  }
  const source = { id: "message", kind: "message" as const, label: "Client message", text: message };
  const result = checkAnalysis(raw ?? basicAnalysis(message), source, ask);
  return NextResponse.json({ engine, limited, source, ...result });
}
