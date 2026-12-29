"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookingPreview } from "@/components/BookingPreview";
import { Copy } from "@/components/Copy";
import { Dots, GlareHover } from "@/components/ReactBits";
import { briefText, display, sections } from "@/lib/brief";
import { CORE, NO_CHOICES, projectFromAnswers, type Choices, type Question } from "@/lib/client-flow";
import { download, loadSaved, save } from "@/lib/store";
import type { Category, Project } from "@/lib/types";

const TEMPLATES = [
  { name: "Clean", about: "White space, small colour touches" },
  { name: "Bold", about: "Big blocks of warm colour" },
  { name: "Gallery", about: "Dark, with pictures first" },
] as const;

export function ClientFlow() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState<Question[]>([]);
  const [asking, setAsking] = useState(false);
  const [choices, setChoices] = useState<Choices>(NO_CHOICES);
  const [approved, setApproved] = useState<Record<string, boolean>>({});
  const [replace, setReplace] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const list = [...CORE, ...extra];
  const Q = list.length; // steps: 0 start, 1..Q questions, Q+1 booking, Q+2 look, Q+3 review
  const total = Q;
  const q = step >= 1 && step <= Q ? list[step - 1] : null;

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, [step]);

  const wantsBooking = /\b(?:book|appointment|reserv|slot|schedule)/i.test(Object.values(answers).join(" "));

  const next = async () => {
    if (step === CORE.length && !extra.length) {
      setAsking(true);
      try {
        const res = await fetch("/api/followups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers: CORE.map((c) => ({ key: c.key, question: c.question, answer: answers[c.key] ?? "" })) }), signal: AbortSignal.timeout(30_000) });
        const data = (await res.json()) as { questions?: { category: Category; question: string }[] };
        const more = (data.questions ?? []).slice(0, 2).map((x, n) => ({ key: `extra${n + 1}`, category: x.category, label: "Follow-up", question: x.question, hint: "Leave it open if you’re not sure" }));
        setExtra(more);
      } catch {
        // Follow-ups are optional. Carry on without them.
      }
      setAsking(false);
    }
    setStep((s) => s + 1);
  };
  // After the last question, skip nothing: booking comes next, with a clear way out.

  const base = useMemo(() => projectFromAnswers(title ? `Website for ${title}` : "", list.map((x) => ({ q: x, answer: answers[x.key] ?? "" })), choices), [title, answers, extra, choices]); // eslint-disable-line react-hooks/exhaustive-deps
  const keyOf = (i: { text: string; category: string }) => `${i.category}|${i.text}`;
  const project: Project = { ...base, items: base.items.map((i) => (i.status === "confirmed" && approved[keyOf(i)] ? { ...i, clientApproval: "approved" as const } : i)) };
  const confirmed = project.items.filter((i) => i.status === "confirmed" || i.status === "excluded");
  const open = project.items.filter((i) => i.status === "unclear" || i.status === "missing");

  const openAsFreelancer = () => {
    if (loadSaved() && !replace) return setReplace(true);
    save(project);
    router.push("/freelancer");
  };

  return (
    <div className="page narrow co flow">
      <Dots side="client" />
      {step === 0 && (
        <form onSubmit={(e) => { e.preventDefault(); setStep(1); }}>
          <h1 ref={heading} tabIndex={-1}>Tell a freelancer what you need, in plain words</h1>
          <p className="lead">Six short questions, then you can try features before you choose. You don’t need any technical words, and you can leave anything open.</p>
          <label htmlFor="biz">What’s your business or project called?</label>
          <input id="biz" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Optional" autoComplete="off" />
          <div className="acts"><button className="btn sun big">Start</button></div>
          <p className="small">Your answers stay in this browser tab. They’re also sent to ScopeLens once, and to Google’s Gemini when the AI is on, to pick up to two follow-up questions. Please leave out private details.</p>
        </form>
      )}

      {q && (
        <form key={q.key} onSubmit={(e) => { e.preventDefault(); if (!asking) next(); }}>
          <p className="prog" aria-live="polite">Question {step} of {total}</p>
          <progress max={total} value={step} aria-label="Progress" />
          <h1 ref={heading} tabIndex={-1}><label htmlFor="ans">{q.question}</label></h1>
          <textarea id="ans" rows={3} maxLength={600} value={answers[q.key] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.key]: e.target.value })} aria-describedby="hint" />
          <p id="hint" className="small">{q.hint}</p>
          {q.choices && <div className="chips">{q.choices.map((c) => <button type="button" key={c} aria-pressed={answers[q.key] === c} onClick={() => setAnswers({ ...answers, [q.key]: c })}>{c}</button>)}</div>}
          <div className="acts"><button className="btn sun big" disabled={asking}>{asking ? "Checking for follow-ups…" : (answers[q.key] ?? "").trim() ? "Continue" : "Leave open and continue"}</button><button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>Back</button></div>
        </form>
      )}

      {step === Q + 1 && (
        <section>
          <h1 ref={heading} tabIndex={-1}>{wantsBooking ? "Try two ways for customers to book" : "Will customers book something with you?"}</h1>
          <p className="lead">{wantsBooking ? "Use both as if you were a customer, then choose. Choosing one adds only that one feature." : "If so, try both ways and choose one. If not, skip this."}</p>
          <BookingPreview chosen={choices.booking === "approve" || choices.booking === "instant" ? choices.booking : null} onChoose={(m) => setChoices({ ...choices, booking: m })} />
          <div className="chips"><button type="button" aria-pressed={choices.booking === "other"} onClick={() => setChoices({ ...choices, booking: "other" })}>Something else</button><button type="button" aria-pressed={choices.booking === "unsure"} onClick={() => setChoices({ ...choices, booking: "unsure" })}>Not sure</button><button type="button" aria-pressed={choices.booking === null} onClick={() => setChoices({ ...choices, booking: null, bookingNote: "" })}>We don’t need booking</button></div>
          {choices.booking === "other" && <><label htmlFor="bnote">How should it work instead?</label><textarea id="bnote" rows={2} maxLength={500} value={choices.bookingNote} onChange={(e) => setChoices({ ...choices, bookingNote: e.target.value })} /></>}
          <div className="acts"><button type="button" className="btn sun big" onClick={() => setStep(step + 1)}>Continue</button><button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>Back</button></div>
        </section>
      )}

      {step === Q + 2 && (
        <section>
          <h1 ref={heading} tabIndex={-1}>“I want a site like this”</h1>
          <p className="lead">Pick the look you like most. It guides the design only. It isn’t copied, and it never adds features.</p>
          <div className="temps" role="group" aria-label="Reference templates">{TEMPLATES.map((t) => (
            <GlareHover key={t.name}><button type="button" aria-pressed={choices.template === t.name} onClick={() => setChoices({ ...choices, template: choices.template === t.name ? null : t.name })}>
              <span className={`mini ${t.name.toLowerCase()}`} aria-hidden="true"><i /><i /><i /><i /><i /></span><b>{t.name}</b><span>{t.about}</span>
            </button></GlareHover>))}</div>
          <label htmlFor="lk">Or paste a link to a site you like</label>
          <input id="lk" inputMode="url" value={choices.link} maxLength={300} onChange={(e) => setChoices({ ...choices, link: e.target.value })} placeholder="https://" />
          <label htmlFor="lkn">What do you like about it?</label>
          <input id="lkn" value={choices.linkNote} maxLength={300} onChange={(e) => setChoices({ ...choices, linkNote: e.target.value })} placeholder="For example: the big photos" />
          <div className="acts"><button type="button" className="btn sun big" onClick={() => setStep(step + 1)}>{choices.template || choices.link ? "Continue" : "Skip"}</button><button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>Back</button></div>
        </section>
      )}

      {step === Q + 3 && (
        <section>
          <h1 ref={heading} tabIndex={-1}>Check your brief, then share it</h1>
          <p className="lead">Tick each line that’s right. Go back to change anything.</p>
          <div className="panel">
            {confirmed.length ? <ul className="appr">{confirmed.map((i) => {
              const k = keyOf(i);
              return <li key={k}><label><input type="checkbox" checked={!!approved[k]} onChange={(e) => setApproved({ ...approved, [k]: e.target.checked })} /><span>{i.status === "excluded" && <b>Not included: </b>}{display(i)}{i.note && <small>{i.note}</small>}</span></label></li>;
            })}</ul> : <p>You left everything open. That’s fine: the freelancer will see exactly what to ask.</p>}
            {confirmed.length > 1 && <button type="button" className="btn small" onClick={() => setApproved(Object.fromEntries(confirmed.map((i) => [keyOf(i), true])))}>All of these are right</button>}
            {open.length > 0 && <><h2>Still open</h2><ul className="opens">{open.map((i) => <li key={i.id}>{i.question || i.text}</li>)}</ul></>}
          </div>
          <h2>Share it with any freelancer</h2>
          <div className="acts"><Copy text={briefText(project)} label="Copy the brief" kind="btn sun" /><button type="button" className="btn" onClick={() => download(project)}>Download ScopeLens file</button><button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>Back</button></div>
          <p className="small">The freelancer can open the file at this site and carry on from where you stopped, with your exact words.</p>
          <details><summary>See the full brief</summary><div className="panel doc">{sections(project).map((s) => s.items.length > 0 && <section key={s.key}><h3>{s.title}</h3><ul>{s.items.map((i) => <li key={i.id}>{display(i)}{s.key === "open" && <em> To be confirmed</em>}</li>)}</ul></section>)}</div></details>
          <p className="note">Trying ScopeLens on your own? <button type="button" className="link" onClick={openAsFreelancer}>{replace ? "Replace my saved freelancer work and open it" : "Open this brief in the freelancer view"}</button>{replace && <span> There’s already a saved brief there.</span>}</p>
        </section>
      )}
    </div>
  );
}
