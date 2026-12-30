"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentType } from "react";

const Rays = dynamic(() => import("./reactbits/SideRays/SideRays").then((m) => m.default as unknown as ComponentType<Record<string, unknown>>), { ssr: false });

/** Soft light in the corner of every page. It stays still for people who prefer less motion or save data. */
export function Backdrop() {
  const [move, setMove] = useState(false);
  useEffect(() => {
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    let gl = false;
    try { gl = !!document.createElement("canvas").getContext("webgl2"); } catch {}
    try { localStorage.removeItem("scopelens.look"); } catch {}
    setMove(gl && !saver && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  return <div className="backdrop" aria-hidden="true">{move && <Rays lightMode rayColor1="#8aa0ff" rayColor2="#9fd0ff" intensity={1.2} speed={1.4} maxDevicePixelRatio={1} followMouse={false} intro={false} />}</div>;
}
