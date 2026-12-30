"use client";
import { useState } from "react";

const SERVICES: Record<string, string[]> = {
  beauty: ["Haircut", "Colour", "Beard trim"], cafe: ["Table for 2", "Table for 4", "Table for 6"], restaurant: ["Table for 2", "Table for 4", "Table for 6"], fitness: ["Morning class", "Evening class", "Trial session"], classes: ["Trial lesson", "Group lesson", "Private lesson"],
  health: ["First visit", "Check-up", "Follow-up"], creative: ["Intro call", "Studio visit", "Project meeting"], home: ["Repair", "Quote visit", "Check-up"], cars: ["Wash", "Service", "Inspection"], travel: ["Room for 1", "Room for 2", "Family room"],
  events: ["Small event", "Large event", "Venue visit"], pets: ["Check-up", "Grooming", "Overnight stay"], finance: ["First call", "Office visit", "Video call"], other: ["Visit", "Phone call", "Meeting"],
};
const TIMES = ["10:30", "12:00", "16:15"];
type Mode = "approve" | "instant";

function Phone({ mode, kind }: { mode: Mode; kind: string }) {
  const list = SERVICES[kind] ?? SERVICES.other;
  const [service, setService] = useState(list[0]);
  const [time, setTime] = useState("");
  const [state, setState] = useState<"form" | "waiting" | "booked" | "declined">("form");
  const id = `p-${mode}`;
  const reset = () => { setState("form"); setTime(""); };
  return (
    <div className="phone">
      <p className="ph-title">{mode === "approve" ? "Request a booking" : "Choose a time"}</p>
      {state === "form" ? (
        <form onSubmit={(e) => { e.preventDefault(); if (time) setState(mode === "approve" ? "waiting" : "booked"); }}>
          <label htmlFor={`${id}-s`}>Service</label>
          <select id={`${id}-s`} value={service} onChange={(e) => setService(e.target.value)}>{list.map((s) => <option key={s}>{s}</option>)}</select>
          <fieldset>
            <legend>Tuesday</legend>
            <div className="times">{TIMES.map((t) => <label key={t} className={time === t ? "on" : ""}><input type="radio" name={id} value={t} checked={time === t} onChange={() => setTime(t)} />{t}</label>)}</div>
          </fieldset>
          <button className="btn full" disabled={!time}>{!time ? "Pick a time" : mode === "approve" ? "Send request" : "Book now"}</button>
        </form>
      ) : (
        <div role="status">
          <p className={`res ${state}`}>{state === "waiting" ? "Waiting for staff to confirm" : state === "booked" ? "Booked" : "Staff can’t do this time"}<br /><span>{service}, Tuesday {time}</span></p>
          {state === "waiting" && (
            <div className="staff"><p>What the staff see</p><div className="pair"><button type="button" className="btn small" onClick={() => setState("booked")}>Approve</button><button type="button" className="btn small ghost" onClick={() => setState("declined")}>Decline</button></div></div>
          )}
          <button type="button" className="link" onClick={reset}>Start again</button>
        </div>
      )}
    </div>
  );
}

/** Two working ways to book. Trying one never adds anything to a brief: only choosing it does. */
export function BookingPreview({ chosen, onChoose, kind = "beauty" }: { chosen: Mode | null; onChoose: (m: Mode) => void; kind?: string }) {
  const option = (mode: Mode, name: string, about: string, ask: string) => (
    <section className={`option ${chosen === mode ? "chosen" : ""}`} aria-label={name}>
      <h3>{name}</h3>
      <p>{about}</p>
      <Phone mode={mode} kind={kind} />
      <p className="ask"><b>Still to decide:</b> {ask}</p>
      <button type="button" className={chosen === mode ? "btn picked" : "btn"} aria-pressed={chosen === mode} onClick={() => onChoose(mode)}>{chosen === mode ? "Chosen" : "Choose this one"}</button>
    </section>
  );
  return (
    <div className="options">
      {option("approve", "A. We approve each one", "Customers ask for a time. Nothing is booked until your staff say yes.", "who replies, and how quickly?")}
      {option("instant", "B. Booked instantly", "Customers pick a free time and it’s booked straight away.", "who sets the free times, and can customers cancel?")}
    </div>
  );
}
