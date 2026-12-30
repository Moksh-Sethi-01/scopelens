"use client";
import { useEffect, useRef, useState } from "react";
import { templateById } from "@/lib/templates";

/**
 * A real template, running in a sealed frame. The frame can't reach this page or its storage:
 * the two only exchange small messages (the business name, which sections to keep, where to scroll).
 */
export function SitePreview({ id, name, parts, show, device = "desktop" }: { id: string; name: string; parts?: string[] | null; show?: { part: string; n: number } | null; device?: "desktop" | "phone" }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState("");
  const t = templateById(id);

  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data?.scopelens === 1 && e.data.ready) setReady(id);
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [id]);

  const on = ready === id;
  const send = (data: object) => frame.current?.contentWindow?.postMessage({ scopelens: 1, ...data }, "*");
  useEffect(() => {
    if (!on) return;
    const wait = setTimeout(() => send({ name: name.trim() }), 90);
    return () => clearTimeout(wait);
  }, [on, name]);
  const list = parts ? parts.join() : "";
  useEffect(() => {
    if (on) send({ parts: parts ?? null });
  }, [on, list]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (on && show) send({ show: show.part });
  }, [on, show]);

  if (!t) return null;
  const phone = device === "phone";
  const base = phone ? 390 : 1280;
  const width = phone ? Math.min(size.w, Math.max(260, size.h * 0.5)) : size.w;
  const scale = width / base || 0.1;
  return (
    <div className={`site ${phone ? "is-phone" : ""}`} ref={box}>
      {size.w > 0 && (
        <div className="site-view" style={{ width, height: size.h }}>
          <iframe key={id} ref={frame} src={`/templates/${id}/index.html`} title={`Live preview: ${t.what} website${name ? ` for ${name}` : ""}`} sandbox="allow-scripts" loading="eager"
            style={{ width: base, height: size.h / scale, transform: `scale(${scale})`, opacity: on ? 1 : 0 }} />
        </div>
      )}
      {!on && <div className="site-wait"><img src={`/templates/${id}/poster.webp`} alt="" /><span>Opening the site…</span></div>}
    </div>
  );
}
