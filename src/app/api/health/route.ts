import { NextResponse } from "next/server";
import { hasKey, MODELS } from "@/lib/gemini";
export const dynamic = "force-dynamic";
/** Says which engine is set up. Never returns the key. */
export const GET = () => NextResponse.json({ ok: true, ai: hasKey(), models: hasKey() ? MODELS() : [] });
