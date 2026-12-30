"use client";
/** React Bits components used on the site. They are plain JavaScript, so their props are typed here. Source: ./reactbits */
import type { ComponentType, CSSProperties, ReactNode } from "react";
import ClickSparkJs from "./reactbits/ClickSpark/ClickSpark";
import DriftWallJs from "./reactbits/DriftWall/DriftWall";
import ElasticSliderJs from "./reactbits/ElasticSlider/ElasticSlider";
import GlareHoverJs from "./reactbits/GlareHover/GlareHover";
import SpotlightCardJs from "./reactbits/SpotlightCard/SpotlightCard";

type Loose = ComponentType<Record<string, unknown>>;
const Spark = ClickSparkJs as unknown as Loose;
const Wall = DriftWallJs as unknown as Loose;
const Elastic = ElasticSliderJs as unknown as Loose;
const Glare = GlareHoverJs as unknown as Loose;
const Spotlight = SpotlightCardJs as unknown as Loose;

export function ClickSpark({ children }: { children: ReactNode }) {
  return <Spark sparkColor="#1b1340" sparkCount={10} sparkSize={16} sparkRadius={34} sparkWidth={3} shape="streak" style={{ height: "auto" }}>{children}</Spark>;
}
export function DriftWall({ images, columns = 4, tile = 300, className }: { images: string[]; columns?: number; tile?: number; className?: string }) {
  return <Wall className={className} items={images.map((image) => ({ image, title: "" }))} columns={columns} tileWidth={tile} tileHeight={Math.round(tile * 0.625)} gap={18} radius={16} tilt={18} turn={-16} roll={5} speed={30} dim={1} fade={0.42} overlayColor="transparent" />;
}
export function ElasticSlider(p: { value: number; max: number; onChange: (v: number) => void; label: string; format: (v: number) => string }) {
  return <Elastic value={p.value} startingValue={0} maxValue={p.max} isStepped stepSize={1} onChange={p.onChange} thickness={26} activeThickness={36} thumb valuePosition="none" thumbColor="#ffffff" restOpacity={1} ariaLabel={p.label} formatValue={p.format} />;
}
export function GlareHover({ children }: { children: ReactNode }) {
  return <Glare borderRadius="22px" glareOpacity={0.45} blendMode="normal" rimGlint={false} className="glare">{children}</Glare>;
}
export function SpotlightCard({ children, className, surface = "#ffffff", light = "#ffffff" }: { children: ReactNode; className?: string; surface?: string; light?: string }) {
  return <Spotlight theme="light" className={className} spotlightColor={light} intensity={0.7} spotlightSize={320} style={{ "--spotlight-card-surface": surface } as CSSProperties}>{children}</Spotlight>;
}
