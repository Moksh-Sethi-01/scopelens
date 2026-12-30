"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { longDate } from "@/lib/client-flow";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function Calendar({ value, onPick }: { value: string; onPick: (iso: string) => void }) {
  const today = new Date();
  const start = value ? new Date(`${value}T12:00:00`) : new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const [month, setMonth] = useState(new Date(start.getFullYear(), start.getMonth(), 1));
  const y = month.getFullYear(), m = month.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const move = (n: number) => setMonth(new Date(y, m + n, 1));
  const soon = (weeks: number) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + weeks * 7);
    onPick(iso(d));
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };
  const min = iso(today);
  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" className="round" onClick={() => move(-1)} disabled={y === today.getFullYear() && m === today.getMonth()} aria-label="Earlier month"><ChevronLeft size={22} aria-hidden="true" /></button>
        <p aria-live="polite">{MONTHS[m]} {y}</p>
        <button type="button" className="round" onClick={() => move(1)} aria-label="Later month"><ChevronRight size={22} aria-hidden="true" /></button>
      </div>
      <div className="cal-week" aria-hidden="true">{["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="cal-days">
        {Array.from({ length: days }, (_, n) => {
          const id = iso(new Date(y, m, n + 1));
          return <button type="button" key={id} style={n === 0 ? { gridColumnStart: lead + 1 } : undefined} disabled={id <= min} aria-pressed={value === id} aria-label={longDate(id)} onClick={() => onPick(id)}>{n + 1}</button>;
        })}
      </div>
      <div className="chips"><button type="button" onClick={() => soon(4)}>In 4 weeks</button><button type="button" onClick={() => soon(8)}>In 8 weeks</button><button type="button" onClick={() => soon(12)}>In 12 weeks</button></div>
    </div>
  );
}
