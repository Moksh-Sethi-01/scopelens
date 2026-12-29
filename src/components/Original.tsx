"use client";
import { useEffect, useRef } from "react";
import type { Item, Source } from "@/lib/types";

const NAMES = { confirmed: "Confirmed", unclear: "Unclear", missing: "Missing", excluded: "Not included", later: "Maybe later" } as const;

/** The client's text, untouched, with each quote marked. Overlaps show the shortest quote on top. */
export function Original({ source, items, active, onPick }: { source: Source; items: Item[]; active: string | null; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active) return;
    const el = box.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(active)}"]`);
    const wrap = box.current;
    if (el && wrap && wrap.scrollHeight > wrap.clientHeight) wrap.scrollTo({ top: el.offsetTop - wrap.clientHeight / 2 });
  }, [active]);
  const here = items.filter((i) => i.sourceId === source.id && i.start !== null && i.end !== null);
  const cuts = [...new Set([0, source.text.length, ...here.flatMap((i) => [i.start!, i.end!])])].sort((a, b) => a - b);
  return (
    <div className="orig" ref={box}>
      {cuts.slice(0, -1).map((a, n) => {
        const b = cuts[n + 1];
        const text = source.text.slice(a, b);
        const over = here.filter((i) => i.start! <= a && i.end! >= b).sort((x, y) => x.end! - x.start! - (y.end! - y.start!));
        const top = over.find((i) => i.id === active) ?? over[0];
        if (!top) return <span key={a}>{text}</span>;
        const on = over.some((i) => i.id === active);
        return (
          <span key={a} role="button" tabIndex={0} data-id={top.id} className={`mk ${top.status} ${on ? "on" : ""}`} title={`${NAMES[top.status]}: ${top.text}`} aria-label={`${text}. ${NAMES[top.status]}`}
            onClick={() => onPick(over[0].id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(over[0].id); } }}>{text}</span>
        );
      })}
    </div>
  );
}
export { NAMES };
