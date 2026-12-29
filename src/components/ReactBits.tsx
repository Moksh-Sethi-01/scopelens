"use client";
/** React Bits components used on the site. They are plain JavaScript, so their props are typed here. Source: ./reactbits */
import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import GlareHoverJs from "./reactbits/GlareHover/GlareHover";
import SpotlightCardJs from "./reactbits/SpotlightCard/SpotlightCard";

type Loose = ComponentType<Record<string, unknown>>;
const FloatingLines = dynamic(() => import("./reactbits/FloatingLines/FloatingLines").then((m) => m.default as unknown as Loose), { ssr: false });
const DotField = dynamic(() => import("./reactbits/DotField/DotField").then((m) => m.default as unknown as Loose), { ssr: false });
const Spotlight = SpotlightCardJs as unknown as Loose;
const Glare = GlareHoverJs as unknown as Loose;

export const PAPER = "#f4f6ff";

/** Moving artwork is skipped for people who prefer less motion or save data. */
function useMotion(webgl = false) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    let ok = true;
    if (webgl) {
      try {
        ok = !!document.createElement("canvas").getContext("webgl2");
      } catch {
        ok = false;
      }
    }
    if (!calm && !saver && ok) setOn(true);
  }, [webgl]);
  return on;
}

export function HeroLines() {
  const on = useMotion(true);
  return <div className="lines" aria-hidden="true">{on && <FloatingLines lightMode linesGradient={["#28a8e8", "#2b3fd8", "#ff5d3f", "#f5a800"]} lineCount={13} lineWidth={1.5} animationSpeed={0.6} backgroundColor={PAPER} dpr={1} interactive={false} clickSwirl={false} />}</div>;
}

export function Dots({ side }: { side: "freelancer" | "client" }) {
  const on = useMotion();
  const [a, b] = side === "freelancer" ? ["#2b3fd8", "#28a8e8"] : ["#e0452a", "#f5a800"];
  return <div className="dots" aria-hidden="true">{on && <DotField lightMode gradientFrom={a} gradientTo={b} dotSpacing={20} dotRadius={1.7} waveAmplitude={5} speed={0.6} cursorRadius={180} holdToZoom={false} maxDevicePixelRatio={1.5} />}</div>;
}

export function SpotlightCard({ children, className, surface = "#ffffff", light = "#2b3fd8" }: { children: ReactNode; className?: string; surface?: string; light?: string }) {
  return <Spotlight theme="light" className={className} spotlightColor={light} intensity={0.6} spotlightSize={280} style={{ "--spotlight-card-surface": surface } as CSSProperties}>{children}</Spotlight>;
}

export function GlareHover({ children }: { children: ReactNode }) {
  return <Glare borderRadius="16px" glareOpacity={0.55} blendMode="normal" rimGlint={false} className="glare">{children}</Glare>;
}
