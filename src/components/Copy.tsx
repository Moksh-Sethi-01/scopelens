"use client";
import { useEffect, useState } from "react";
import { copy } from "@/lib/store";

export function Copy({ text, label, kind = "btn", onCopied }: { text: string; label: string; kind?: string; onCopied?: () => void }) {
  const [state, setState] = useState<"" | "ok" | "no">("");
  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => setState(""), 2200);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <button type="button" className={kind} onClick={async () => { const ok = await copy(text); setState(ok ? "ok" : "no"); if (ok) onCopied?.(); }}>
      <span aria-live="polite">{state === "ok" ? "Copied" : state === "no" ? "Copy failed. Select the text instead" : label}</span>
    </button>
  );
}
