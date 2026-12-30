"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const GROUND: Record<string, string> = { "/": "#ffd23f", "/client": "#ffd23f", "/freelancer": "#9bd5ff" };

/** Moving between pages: the next page's colour spreads from where you tapped, then the page is there. */
export function Curtain() {
  const router = useRouter();
  const path = usePathname();
  const [at, setAt] = useState<{ x: number; y: number; color: string; out: boolean } | null>(null);
  useEffect(() => {
    const go = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault();
      const r = a.getBoundingClientRect();
      setAt({ x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2, color: GROUND[url.pathname] ?? "#ccb6ff", out: false });
      router.prefetch(url.pathname);
      setTimeout(() => router.push(url.pathname + url.search + url.hash), 360);
    };
    document.addEventListener("click", go, true);
    return () => document.removeEventListener("click", go, true);
  }, [router]);
  useEffect(() => {
    setAt((c) => c && { ...c, out: true });
    const t = setTimeout(() => setAt(null), 420);
    return () => clearTimeout(t);
  }, [path]);
  // If a page never arrives, the curtain must not stay in the way.
  useEffect(() => {
    if (!at || at.out) return;
    const t = setTimeout(() => setAt(null), 6000);
    return () => clearTimeout(t);
  }, [at]);
  return at ? <div className={`curtain ${at.out ? "out" : ""}`} aria-hidden="true" style={{ background: at.color, "--x": `${at.x}px`, "--y": `${at.y}px` } as React.CSSProperties} /> : null;
}
