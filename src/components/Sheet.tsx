"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** A full-height panel over the page. The browser's own dialog keeps focus inside it and closes on Escape. */
export function Sheet({ open, onClose, label, bar, children }: { open: boolean; onClose: () => void; label: string; bar?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && <div className="sheet-in"><div className="sheet-bar">{bar}<button type="button" className="round" onClick={onClose} aria-label="Close"><X size={22} aria-hidden="true" /></button></div>{children}</div>}
    </dialog>
  );
}
export function Devices({ device, set }: { device: "desktop" | "phone"; set: (d: "desktop" | "phone") => void }) {
  return <div className="seg" role="group" aria-label="Screen size">{(["desktop", "phone"] as const).map((d) => <button type="button" key={d} aria-pressed={device === d} onClick={() => set(d)}>{d === "desktop" ? "Computer" : "Phone"}</button>)}</div>;
}
