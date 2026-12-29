import { NextResponse } from "next/server";
import { z } from "zod";
import { basicFollowUps } from "@/lib/client-flow";
import { geminiFollowUps, hasKey } from "@/lib/gemini";
import { logEngine, read, tooMany } from "@/lib/server";

export const maxDuration = 30;
const Body = z.object({ answers: z.array(z.object({ key: z.string().max(40), question: z.string().max(300), answer: z.string().max(1500) })).max(8) });

export async function POST(req: Request) {
  const body = await read(req, Body);
  if ("error" in body) return body.error;
  const { answers } = body.data;
  if (hasKey() && !tooMany(req) && answers.some((a) => a.answer.trim())) {
    try {
      const { questions } = await geminiFollowUps(answers);
      const ok = questions.map((q) => ({ category: q.category, question: q.question.trim().slice(0, 200) })).filter((q) => q.question.length > 8);
      return NextResponse.json({ engine: "gemini", questions: ok.slice(0, 2) });
    } catch (e) {
      logEngine("followups", e);
    }
  }
  return NextResponse.json({ engine: "basic", questions: basicFollowUps(answers) });
}
