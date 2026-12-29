import { NextResponse } from "next/server";
import { z } from "zod";
import { basicReply } from "@/lib/basic";
import { geminiReply, hasKey } from "@/lib/gemini";
import { fail, logEngine, read, tooMany } from "@/lib/server";
import { MAX_MESSAGE, ProjectSchema, type Engine, type RawChange } from "@/lib/types";
import { checkChanges, newId } from "@/lib/verify";

export const maxDuration = 30;
const Body = z.object({ project: ProjectSchema, reply: z.string() });

export async function POST(req: Request) {
  const body = await read(req, Body);
  if ("error" in body) return body.error;
  const { project } = body.data;
  const reply = body.data.reply.trim();
  if (reply.length < 2) return fail("Paste the client’s reply first.", 400);
  if (reply.length > MAX_MESSAGE) return fail(`That reply is over ${MAX_MESSAGE.toLocaleString("en")} characters. Paste a shorter part.`, 413);

  let engine: Engine = "basic";
  let raw: RawChange[] | null = null;
  const limited = tooMany(req);
  if (hasKey() && !limited) {
    try {
      raw = (await geminiReply(project, reply)).changes;
      engine = "gemini";
    } catch (e) {
      logEngine("reply", e);
    }
  }
  const n = project.sources.filter((s) => s.kind === "reply").length + 1;
  const source = { id: newId("r"), kind: "reply" as const, label: `Client reply ${n}`, text: reply };
  return NextResponse.json({ engine, limited, source, ...checkChanges(raw ?? basicReply(project, reply), project, source) });
}
