"use client";
import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Template } from "@/lib/templates";
import { GlareHover } from "./ReactBits";

/** A template's own recording, played only while it's on screen. */
export function TemplateVideo({ id }: { id: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const o = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.55 });
    o.observe(v);
    return () => o.disconnect();
  }, []);
  return <video ref={ref} src={`/templates/${id}/scroll.mp4`} poster={`/templates/${id}/poster.webp`} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />;
}

export function TemplateCard({ t, chosen = false, onOpen }: { t: Template; chosen?: boolean; onOpen: () => void }) {
  return (
    <GlareHover>
      <button type="button" className={`tcard ${chosen ? "on" : ""}`} aria-haspopup="dialog" onClick={onOpen}>
        <TemplateVideo id={t.id} />
        <span className="tcard-say"><b>{t.what}</b><span>{t.mood}</span></span>
        {chosen && <span className="tcard-tick"><Check size={18} strokeWidth={3} aria-hidden="true" /> Chosen</span>}
      </button>
    </GlareHover>
  );
}
