"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const BITS = [
  { t: "We need a website for our salon", s: "confirmed", name: "Confirmed", say: "Website for the salon", then: "Goes in the brief and the checklist." },
  { t: ". " },
  { t: "Show our services and prices", s: "confirmed", name: "Confirmed", say: "Show services and prices", then: "Goes in the brief and the checklist." },
  { t: ", and " },
  { t: "let people book", s: "unclear", name: "Unclear", say: "How booking should work", then: "Ask: should staff approve each booking, or should customers book a free slot instantly?" },
  { t: ". Keep it " },
  { t: "simple", s: "unclear", name: "Unclear", say: "What “simple” means", then: "Ask, because two people rarely picture the same thing." },
  { t: ". " },
  { t: "We’ll send photos", s: "confirmed", name: "Confirmed", say: "Photos", then: "Goes on the client’s side of the checklist, not yours." },
  { t: ". " },
  { t: "No online shop for now", s: "excluded", name: "Not included", say: "Online shop", then: "Kept out of the checklist, even though the words “online shop” are right there." },
  { t: "." },
] as const;
const PICKS = BITS.map((b, n) => ("s" in b ? n : -1)).filter((n) => n >= 0);

/** One real sample. It plays by itself until someone taps a phrase. */
export function HeroDemo() {
  const [at, setAt] = useState(PICKS[0]);
  const held = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen = false;
    const o = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.4 });
    if (box.current) o.observe(box.current);
    const t = setInterval(() => !held.current && seen && setAt((n) => PICKS[(PICKS.indexOf(n) + 1) % PICKS.length]), 2600);
    return () => { clearInterval(t); o.disconnect(); };
  }, []);
  const choose = (n: number) => { held.current = true; setAt(n); };
  const b = BITS[at] as Extract<(typeof BITS)[number], { s: string }>;
  return (
    <div className="talk" ref={box}>
      <p className="bubble">{BITS.map((x, n) => ("s" in x ? <span role="button" tabIndex={0} key={n} className={`mk ${x.s}`} aria-pressed={at === n} onClick={() => choose(n)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(n); } }}>{x.t}</span> : <span key={n}>{x.t}</span>))}</p>
      <div className="turns">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={at} className={`result ${b.s}`} initial={{ opacity: 0, rotate: 5, y: 26 }} animate={{ opacity: 1, rotate: -1.5, y: 0 }} exit={{ opacity: 0, y: -18, transition: { duration: 0.14 } }} transition={{ type: "spring", stiffness: 320, damping: 22 }}>
            <span>{b.name}</span><b>{b.say}</b><p>{b.then}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
