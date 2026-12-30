"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentType } from "react";

type Loose = ComponentType<Record<string, unknown>>;
const Lines = dynamic(() => import("./reactbits/FloatingLines/FloatingLines").then((m) => m.default as unknown as Loose), { ssr: false });
const Grain = dynamic(() => import("./reactbits/Grainient/Grainient").then((m) => m.default as unknown as Loose), { ssr: false });
const Rays = dynamic(() => import("./reactbits/SideRays/SideRays").then((m) => m.default as unknown as Loose), { ssr: false });

const KEY = "scopelens.look";
/** The moving background behind every page, plus a switch between three looks while one is being chosen. */
export function Backdrop() {
  const [look, setLook] = useState("1");
  const [move, setMove] = useState(false);
  const [small, setSmall] = useState(false);
  useEffect(() => {
    let v = new URLSearchParams(location.search).get("style") ?? "";
    try { v = v || localStorage.getItem(KEY) || ""; } catch {}
    if (/^[123]$/.test(v)) pick(v);
    setSmall(innerWidth < 800);
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    let gl = false;
    try { gl = !!document.createElement("canvas").getContext("webgl2"); } catch {}
    setMove(gl && !saver && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const pick = (v: string) => {
    setLook(v);
    document.documentElement.dataset.look = v;
    try { localStorage.setItem(KEY, v); } catch {}
  };
  return (
    <>
      <div className="backdrop" aria-hidden="true">
        {move && look === "1" && <Lines linesGradient={["#7c5cff", "#3f7bff", "#ff6bcb", "#ffb36b"]} backgroundColor="#08070f" lineCount={small ? 4 : 6} lineWidth={1.2} animationSpeed={0.5} dpr={small ? 0.75 : 0.8} interactive={false} clickSwirl={false} intro={false} />}
        {move && look === "2" && <Rays lightMode rayColor1="#8aa0ff" rayColor2="#9fd0ff" intensity={1.2} speed={1.4} maxDevicePixelRatio={1} followMouse={false} intro={false} />}
        {move && look === "3" && <Grain lightMode colors={["#ffffff", "#b7a6ff", "#ffb2d2", "#9fd0ff"]} speed={0.7} grainAnimated={false} grainAmount={0.03} dpr={0.6} interactive={false} clickSwirl={false} intro={false} />}
      </div>
      <div className="looks" role="group" aria-label="Try a look"><span>Look</span>{["1", "2", "3"].map((v) => <button type="button" key={v} aria-pressed={look === v} onClick={() => pick(v)}>{v}</button>)}</div>
    </>
  );
}
