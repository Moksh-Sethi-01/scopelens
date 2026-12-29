"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy } from "@/components/Copy";
import { Dots } from "@/components/ReactBits";
import { NAMES, Original } from "@/components/Original";
import { SAMPLE_REPLY, SAMPLES } from "@/lib/bank";
import { briefText, checklist, checklistText, display, isBooking, questions, questionsText, sections } from "@/lib/brief";
import { download, loadSaved, openFile, save } from "@/lib/store";
import { CATEGORIES, MAX_MESSAGE, type Blocked, type Category, type Change, type Engine, type Item, type Project, type Source, type Status } from "@/lib/types";
import { applyChanges, blankItem, checkAnalysis, newId } from "@/lib/verify";

const TABS = [["review", "Review"], ["brief", "Brief"], ["checklist", "Checklist"], ["questions", "Questions"], ["reply", "Client reply"]] as const;
type Tab = (typeof TABS)[number][0];
const CATEGORY_NAMES: Record<Category, string> = { deliverable: "Deliverable", feature: "Feature", pages: "Pages", content: "Content", style: "Style", deadline: "Date", budget: "Budget", done: "Finish line", constraint: "Requirement", other: "Other" };
const ORDER: Status[] = ["confirmed", "unclear", "missing", "excluded", "later"];
const HELP: Record<Status, string> = { confirmed: "In the brief and checklist", unclear: "Mentioned, but open to more than one reading", missing: "Never mentioned", excluded: "The client said no", later: "Only a possibility for now" };

type Reply = { source: Source; changes: Change[]; blocked: Blocked[]; uncovered: string[]; engine: Engine; decisions: Record<string, "accept" | "hold"> };

async function post<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(45_000) });
  } catch {
    throw new Error("Couldn’t reach ScopeLens. Check your connection and try again. Your text is still here.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? "Something went wrong on our side. Your text is still here, so please try again.");
  return data as T;
}

export function Workspace() {
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [project, setProject] = useState<Project | null>(null);
  const [past, setPast] = useState<Project[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("review");
  const [active, setActive] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const saved = loadSaved();
    setProject(saved);
    if (!saved && new URLSearchParams(window.location.search).has("sample")) setMessage(SAMPLES[0].text);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready && project) setSaved(save(project));
  }, [project, ready]);

  const update = useCallback((fn: (p: Project) => Project) => {
    setProject((p) => {
      if (!p) return p;
      const n = fn(p);
      if (n !== p) setPast((h) => [...h.slice(-30), p]);
      return n;
    });
  }, []);
  const edit = (id: string, over: Partial<Item>) => update((p) => ({ ...p, items: p.items.map((i) => (i.id === id ? { ...i, ...over } : i)) }));
  const undo = () => {
    const last = past[past.length - 1];
    if (last) (setProject(last), setPast(past.slice(0, -1)), setNotice("Last change undone."));
  };

  const begin = (p: Project) => {
    setProject(p);
    setPast([]);
    setReply(null);
    setReplyText("");
    setActive(null);
    setTab("review");
    requestAnimationFrame(() => top.current?.focus());
  };

  const analyse = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await post<{ engine: Engine; limited: boolean; source: Source; items: Item[]; blocked: Blocked[]; uncovered: string[] }>("/api/analyse", { message });
      begin({ app: "scopelens", version: 2, title: "Project brief", createdAt: new Date().toISOString(), engine: r.engine, sources: [r.source], items: r.items, blocked: r.blocked, uncovered: r.uncovered, asked: [], held: [] });
      if (r.limited) setNotice("You’ve made a lot of requests, so this one used basic mode. The AI is back in about ten minutes.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const byHand = () => {
    const text = message.trim();
    if (text.length < 8) return setError("Paste a client message first. A sentence or two is enough.");
    const source: Source = { id: "message", kind: "message", label: "Client message", text: text.slice(0, MAX_MESSAGE) };
    setError("");
    begin({ app: "scopelens", version: 2, title: "Project brief", createdAt: new Date().toISOString(), engine: "manual", sources: [source], asked: [], held: [], ...checkAnalysis([], source) });
  };

  const open = async (f: File | undefined) => {
    if (!f) return;
    setError("");
    try {
      const { project: p, fixed } = await openFile(f);
      begin(p);
      setNotice(fixed ? `Opened. ${fixed} ${fixed === 1 ? "quote doesn’t" : "quotes don’t"} match the original text, so ${fixed === 1 ? "it is" : "they are"} marked unclear.` : "Opened. Every quote in the file matches the client’s words.");
    } catch (e) {
      setError((e as Error).message);
    }
    if (file.current) file.current.value = "";
  };

  const remove = () => {
    if (project) setMessage(project.sources.find((s) => s.kind === "message")?.text ?? "");
    save(null);
    setProject(null);
    setPast([]);
    setReply(null);
    setNotice("Saved work deleted from this browser. Your message is back in the box below.");
  };

  const readReply = async () => {
    if (!project) return;
    setBusy(true);
    setError("");
    try {
      const asked = project.asked.length ? project.asked : questions(project).now.map((i) => i.id);
      const r = await post<Omit<Reply, "decisions">>("/api/reply", { project: { ...project, asked }, reply: replyText });
      setReply({ ...r, decisions: Object.fromEntries(r.changes.filter((c) => c.kind === "new").map((c) => [c.id, "hold"])) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const applyReply = () => {
    if (!reply) return;
    const yes = reply.changes.filter((c) => reply.decisions[c.id] === "accept");
    const held = reply.changes.filter((c) => reply.decisions[c.id] === "hold").map((c) => ({ ...c.next, id: newId() }));
    update((p) => {
      const n = applyChanges(p, yes, reply.source);
      const sources = n.sources.some((s) => s.id === reply.source.id) || !held.length ? n.sources : [...n.sources, reply.source];
      return { ...n, sources, held: [...n.held, ...held], asked: [] };
    });
    setNotice(`${yes.length} ${yes.length === 1 ? "change" : "changes"} applied${held.length ? `, ${held.length} on hold` : ""}. Everything else in the brief is the same.`);
    setReply(null);
    setReplyText("");
    setTab("brief");
  };

  if (!ready) return <div className="page"><p className="lead">Loading…</p></div>;

  const input = <input ref={file} type="file" accept=".json,application/json" className="vh" id="open-file" onChange={(e) => open(e.target.files?.[0])} />;

  if (!project)
    return (
      <div className="page narrow">
        <Dots side="freelancer" />
        <h1 ref={top} tabIndex={-1}>Paste a client’s message</h1>
        <p className="lead">One chat or email is enough. You’ll get a draft brief, a checklist and the questions worth asking.</p>
        {notice && <p className="ok" role="status">{notice}</p>}
        <form className="paste" onSubmit={(e) => { e.preventDefault(); if (!busy) analyse(); }}>
          <label htmlFor="msg">Client’s message</label>
          <textarea id="msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={8} maxLength={MAX_MESSAGE + 500} placeholder="Hi, we need a website for our salon…" aria-describedby="msg-note" />
          <p id="msg-note" className="small">Remove names and private details first. <Link href="/#privacy">Why?</Link> <span className="count">{message.length.toLocaleString("en")} / {MAX_MESSAGE.toLocaleString("en")}</span></p>
          {error && <p className="err" role="alert">{error}</p>}
          <div className="acts"><button className="btn sun big" disabled={busy}>{busy ? "Reading the message…" : "Analyse request"}</button><button type="button" className="btn ghost" onClick={byHand} disabled={busy}>Sort it by hand</button></div>
        </form>
        <h2 className="h-small">Or try a sample</h2>
        <div className="chips">{SAMPLES.map((s) => <button type="button" key={s.name} onClick={() => { setMessage(s.text); setError(""); document.getElementById("msg")?.focus(); }}>{s.name}</button>)}</div>
        <h2 className="h-small">Did a client send you a ScopeLens file?</h2>
        {input}<label htmlFor="open-file" className="btn ghost">Open a brief file</label>
      </div>
    );

  const counts = Object.fromEntries(ORDER.map((s) => [s, project.items.filter((i) => i.status === s).length])) as Record<Status, number>;
  const uncoveredNow = project.uncovered.filter((u) => !project.items.some((i) => i.quote === u));

  return (
    <div className="page work">
      <div className="head">
        <div>
          <h1 ref={top} tabIndex={-1} className="vh">Project brief workspace</h1>
          <label htmlFor="title" className="vh">Brief title</label>
          <input id="title" className="title" value={project.title} maxLength={120} onChange={(e) => setProject({ ...project, title: e.target.value })} />
          <p className="engine">{project.engine === "gemini" ? "Read by Gemini, then checked by code" : project.engine === "basic" ? "Basic mode: read by fixed rules, without AI. Check it more closely." : project.engine === "client" ? "Written by the client in ScopeLens" : "Sorted by hand"}</p>
        </div>
        <div className="acts">
          <button type="button" className="btn ghost small" onClick={undo} disabled={!past.length}>Undo</button>
          <button type="button" className="btn ghost small" onClick={() => download(project)}>Download file</button>
          {input}<label htmlFor="open-file" className="btn ghost small">Open file</label>
          <button type="button" className="btn ghost small" onClick={remove}>Delete and start again</button>
        </div>
      </div>
      {!saved && <p className="err" role="alert">This browser isn’t letting ScopeLens save. Download the file before you close the page.</p>}
      {notice && <p className="ok" role="status">{notice} <button type="button" className="link" onClick={() => setNotice("")}>Dismiss</button></p>}
      {error && <p className="err" role="alert">{error}</p>}

      <div className="cols">
        <aside className="left" aria-label="Original client text">
          {project.sources.map((s) => (
            <section key={s.id}>
              <h2>{s.label}</h2>
              <Original source={s} items={project.items} active={active} onPick={(id) => { setActive(id); setTab("review"); requestAnimationFrame(() => document.getElementById(`item-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" })); }} />
            </section>
          ))}
          <p className="legend">{ORDER.filter((s) => s !== "missing").map((s) => <span key={s} className={`mk ${s}`}>{NAMES[s]}</span>)}</p>
          {project.blocked.length > 0 && (
            <details className="blocked" open><summary>{project.blocked.length} {project.blocked.length === 1 ? "suggestion" : "suggestions"} blocked by the source check</summary><ul>{project.blocked.map((b, n) => <li key={n}><b>{b.text}</b> {b.reason}</li>)}</ul></details>
          )}
        </aside>

        <div className="right">
          <div className="tabs" role="tablist" aria-label="Brief views" onKeyDown={(e) => {
            const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!d) return;
            const n = (TABS.findIndex((t) => t[0] === tab) + d + TABS.length) % TABS.length;
            setTab(TABS[n][0]);
            document.getElementById(`tab-${TABS[n][0]}`)?.focus();
          }}>
            {TABS.map(([k, name]) => <button key={k} id={`tab-${k}`} role="tab" type="button" aria-selected={tab === k} aria-controls="panel" tabIndex={tab === k ? 0 : -1} onClick={() => { setTab(k); setError(""); }}>{name}</button>)}
          </div>
          <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="panel">
            {tab === "review" && <Review project={project} counts={counts} uncovered={uncoveredNow} active={active} setActive={setActive} edit={edit} update={update} />}
            {tab === "brief" && <Brief project={project} setActive={setActive} />}
            {tab === "checklist" && <Checklist project={project} edit={edit} setActive={setActive} />}
            {tab === "questions" && <Questions project={project} edit={edit} onSent={(ids) => setProject((p) => p && { ...p, asked: ids })} next={() => setTab("reply")} />}
            {tab === "reply" && (
              <ReplyTab project={project} text={replyText} setText={setReplyText} busy={busy} reply={reply} read={readReply} apply={applyReply}
                decide={(id, d) => setReply((r) => r && { ...r, decisions: { ...r.decisions, [id]: d } })}
                editNext={(id, text) => setReply((r) => r && { ...r, changes: r.changes.map((c) => (c.id === id ? { ...c, next: { ...c.next, text } } : c)) })}
                cancel={() => setReply(null)}
                addHeld={(i) => update((p) => ({ ...p, held: p.held.filter((h) => h.id !== i.id), items: [...p.items, { ...i, freelancerApproval: "approved" }] }))}
                dropHeld={(i) => update((p) => ({ ...p, held: p.held.filter((h) => h.id !== i.id) }))} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type Edit = (id: string, over: Partial<Item>) => void;

function Review({ project, counts, uncovered, active, setActive, edit, update }: { project: Project; counts: Record<Status, number>; uncovered: string[]; active: string | null; setActive: (id: string | null) => void; edit: Edit; update: (fn: (p: Project) => Project) => void }) {
  const confirmed = project.items.filter((i) => i.status === "confirmed");
  const pending = confirmed.filter((i) => i.freelancerApproval === "pending").length;
  return (
    <>
      <p className="sum">{ORDER.filter((s) => counts[s] > 0).map((s) => <span key={s} className={`tag ${s}`}>{counts[s]} {NAMES[s].toLowerCase()}</span>)}</p>
      {uncovered.length > 0 && (
        <section className="unsorted">
          <h3>Not sorted yet</h3>
          <p className="small">ScopeLens found no item in {uncovered.length === 1 ? "this sentence" : "these sentences"}. Label anything that matters.</p>
          <ul>{uncovered.map((u) => (
            <li key={u}><q>{u}</q>
              <select aria-label={`Label: ${u}`} value="" onChange={(e) => {
                const [status, category] = e.target.value.split(":") as [Status | "skip", Category];
                update((p) => {
                  const rest = { ...p, uncovered: p.uncovered.filter((x) => x !== u) };
                  if (status === "skip") return rest;
                  const s = p.sources.find((x) => x.text.includes(u));
                  const start = s ? s.text.indexOf(u) : null;
                  return { ...rest, items: [...p.items, blankItem({ status, category, text: u.replace(/[.!?]+$/, ""), quote: u, origin: "quote", sourceId: s?.id ?? null, start, end: start === null ? null : start + u.length, owner: category === "content" ? "client" : "freelancer", clientApproval: "stated", freelancerApproval: "approved", question: status === "unclear" ? `Can you tell me more about “${u}”?` : "" })] };
                });
              }}>
                <option value="" disabled>Label as…</option>
                <option value="confirmed:feature">Confirmed feature</option><option value="confirmed:deliverable">Confirmed deliverable</option><option value="confirmed:constraint">Confirmed requirement</option><option value="confirmed:content">Client supplies this</option>
                <option value="confirmed:budget">Budget</option><option value="confirmed:deadline">Date</option><option value="unclear:other">Unclear</option><option value="excluded:feature">Not included</option><option value="later:feature">Maybe later</option><option value="skip:other">Nothing to add</option>
              </select>
            </li>))}</ul>
        </section>
      )}
      {ORDER.map((s) => counts[s] > 0 && (
        <section key={s} className="group">
          <div className="g-head"><h3>{NAMES[s]}</h3><span>{HELP[s]}</span>
            {s === "confirmed" && pending > 0 && <button type="button" className="btn small" onClick={() => update((p) => ({ ...p, items: p.items.map((i) => (i.status === "confirmed" ? { ...i, freelancerApproval: "approved" } : i)) }))}>Approve all {confirmed.length}</button>}
          </div>
          <ul className="items">{project.items.filter((i) => i.status === s).map((i) => <Row key={i.id} i={i} on={active === i.id} pick={() => setActive(active === i.id ? null : i.id)} edit={edit} drop={() => update((p) => ({ ...p, items: p.items.filter((x) => x.id !== i.id) }))} />)}</ul>
        </section>
      ))}
      <AddItem add={(i) => update((p) => ({ ...p, items: [...p.items, i] }))} />
    </>
  );
}

function Row({ i, on, pick, edit, drop }: { i: Item; on: boolean; pick: () => void; edit: Edit; drop: () => void }) {
  const [answer, setAnswer] = useState("");
  const [text, setText] = useState(i.text);
  useEffect(() => setText(i.text), [i.text]);
  const commit = () => (text.trim() && text.trim() !== i.text ? edit(i.id, { text: text.trim(), freelancerApproval: "approved" }) : setText(i.text));
  return (
    <li id={`item-${i.id}`} className={`item ${i.status} ${on ? "on" : ""}`} onFocusCapture={() => !on && i.start !== null && pick()}>
      <div className="i-top">
        <span className="cat">{CATEGORY_NAMES[i.category]}</span>
        {i.status === "missing" ? <p className="i-text">{i.text}</p> : <textarea className="i-text" rows={Math.min(4, Math.ceil(text.length / 60) || 1)} aria-label={`${CATEGORY_NAMES[i.category]}, ${NAMES[i.status]}`} value={text} maxLength={300} onChange={(e) => setText(e.target.value.replace(/\n/g, " "))} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />}
      </div>
      {i.quote && <button type="button" className="quote" onClick={pick} aria-pressed={on}>{i.origin === "quote" ? `“${i.quote}”` : i.quote}</button>}
      {!i.quote && !i.note && i.origin !== "none" && <p className="i-note">{i.origin === "choice" ? "The client chose this in a preview." : "Added by you."}</p>}
      {i.note && <p className="i-note">{i.note}</p>}
      {i.question && (i.status === "unclear" || i.status === "missing") && <p className="i-q"><b>Ask:</b> {i.question}</p>}
      {i.check && <p className="i-q"><b>Done when:</b> {i.check}</p>}
      <div className="i-acts">
        {i.status === "missing" ? (
          <form onSubmit={(e) => { e.preventDefault(); if (answer.trim()) edit(i.id, { status: "confirmed", text: answer.trim(), origin: "freelancer", question: "", owner: i.category === "content" ? "client" : i.category === "feature" || i.category === "pages" ? "freelancer" : "unknown", check: i.category === "done" ? answer.trim() : "", freelancerApproval: "approved", note: `Answer to “${i.question}”` }); }}>
            <label className="vh" htmlFor={`a-${i.id}`}>Answer for {i.text}</label><input id={`a-${i.id}`} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Already know the answer? Type it" /><button className="btn small" disabled={!answer.trim()}>Add</button>
          </form>
        ) : (
          <>
            <label>Status <select value={i.status} onChange={(e) => { const status = e.target.value as Status; edit(i.id, { status, freelancerApproval: "approved", question: status === "unclear" ? i.question || `Can you tell me more about “${i.text}”?` : "", note: `You moved this from “${NAMES[i.status]}”.` }); }}>{ORDER.filter((s) => s !== "missing").map((s) => <option key={s} value={s}>{NAMES[s]}</option>)}</select></label>
            <label>Who <select value={i.owner} onChange={(e) => edit(i.id, { owner: e.target.value as Item["owner"] })}><option value="freelancer">Freelancer</option><option value="client">Client</option><option value="unknown">Not set</option></select></label>
            {i.status === "confirmed" && <label className="check"><input type="checkbox" checked={i.freelancerApproval === "approved"} onChange={(e) => edit(i.id, { freelancerApproval: e.target.checked ? "approved" : "pending" })} /> Approved</label>}
          </>
        )}
        <button type="button" className="link" onClick={drop}>Remove</button>
      </div>
    </li>
  );
}

function AddItem({ add }: { add: (i: Item) => void }) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category>("feature");
  return (
    <form className="add" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; add(blankItem({ text: text.trim(), category, status: "confirmed", origin: "freelancer", owner: "freelancer", freelancerApproval: "approved" })); setText(""); }}>
      <label htmlFor="add">Add something you agreed another way</label>
      <div><select aria-label="Type" value={category} onChange={(e) => setCategory(e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_NAMES[c]}</option>)}</select><input id="add" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} /><button className="btn small" disabled={!text.trim()}>Add</button></div>
    </form>
  );
}

function Brief({ project, setActive }: { project: Project; setActive: (id: string) => void }) {
  const text = useMemo(() => briefText(project), [project]);
  const done = project.items.filter((i) => i.status === "confirmed");
  const ok = done.filter((i) => i.freelancerApproval === "approved").length;
  return (
    <>
      <div className="bar-top"><Copy text={text} label="Copy brief" /><button type="button" className="btn ghost small" onClick={() => window.print()}>Print or save as PDF</button><span className="small">{done.length ? `You’ve approved ${ok} of ${done.length} confirmed items` : ""}</span></div>
      <article className="doc">
        <h2>{project.title || "Project brief"}</h2>
        {sections(project).map((s) => (s.items.length || s.empty) && (
          <section key={s.key} className={s.key}>
            <h3>{s.title}</h3>
            {s.items.length ? <ul>{s.items.map((i) => (
              <li key={i.id}>{display(i)}{s.key === "open" && <em> To be confirmed</em>}
                {i.origin === "quote" && <button type="button" className="src" onClick={() => setActive(i.id)}>“{i.quote}”</button>}
                {i.origin === "choice" && <span className="src">Client’s choice in a preview</span>}
                {i.origin === "freelancer" && <span className="src">Added by the freelancer</span>}
                {i.check && i.check !== i.text && <span className="when">Done when: {i.check}</span>}
              </li>))}</ul> : <p className="small">{s.empty}</p>}
          </section>
        ))}
        <p className="small">This draft is not a contract or a price quote.</p>
      </article>
    </>
  );
}

function Checklist({ project, edit, setActive }: { project: Project; edit: Edit; setActive: (id: string) => void }) {
  const c = checklist(project);
  const list = (name: string, tasks: typeof c.client, none: string) => (
    <section><h3>{name}</h3>
      {tasks.length ? <ul className="tasks">{tasks.map((t) => (
        <li key={t.id}><span className="box" aria-hidden="true" /><div><p>{t.text}</p>
          <label>Done when <input defaultValue={t.done} key={t.done} placeholder="To be confirmed" maxLength={300} onFocus={() => setActive(t.id)} onBlur={(e) => e.target.value.trim() !== t.done && edit(t.id, { check: e.target.value.trim() })} /></label></div></li>))}</ul> : <p className="small">{none}</p>}
    </section>
  );
  const open = project.items.filter((i) => i.status === "unclear" || i.status === "missing").length;
  return (
    <>
      <div className="bar-top"><Copy text={checklistText(project)} label="Copy checklist" /><span className="small">Only confirmed work is listed. {open ? `${open} open ${open === 1 ? "point is" : "points are"} left out.` : ""}</span></div>
      {list("Freelancer delivers", c.freelancer, "Nothing is confirmed yet.")}
      {list("Client supplies", c.client, "The client hasn’t agreed to supply anything yet.")}
    </>
  );
}

function Questions({ project, edit, onSent, next }: { project: Project; edit: Edit; onSent: (ids: string[]) => void; next: () => void }) {
  const q = questions(project);
  const [link, setLink] = useState(true);
  const booking = q.now.some(isBooking);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/preview/booking`;
  const text = questionsText(q.now, booking && link ? url : "");
  const ids = q.now.map((i) => i.id);
  if (!q.now.length) return <p className="lead">Nothing left to ask. Every point in this brief is settled.</p>;
  return (
    <>
      <p>Ranked by how much the answer changes the price or the build. Edit any question before you send it.</p>
      <ol className="qs">{q.now.map((i) => (
        <li key={i.id}><label className="vh" htmlFor={`q-${i.id}`}>Question about {i.text}</label><textarea id={`q-${i.id}`} rows={2} defaultValue={i.question} key={i.question} maxLength={400} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== i.question && edit(i.id, { question: e.target.value.trim() })} />
          <span className="small">About: {i.text}</span></li>))}</ol>
      {booking && <p className="note"><label className="check"><input type="checkbox" checked={link} onChange={(e) => setLink(e.target.checked)} /> Add a link so the client can try both booking options</label> <Link href="/preview/booking" target="_blank">See what they’ll see</Link></p>}
      <div className="bar-top"><Copy text={text} label="Copy message" kind="btn sun" onCopied={() => onSent(ids)} /><a className="btn ghost small" href={`mailto:?subject=${encodeURIComponent(`Questions about ${project.title || "your project"}`)}&body=${encodeURIComponent(text)}`} onClick={() => onSent(ids)}>Open in email</a><button type="button" className="link" onClick={next}>I have the reply</button></div>
      {q.later.length > 0 && <section className="laterq"><h3>Saved for next time</h3><ul>{q.later.map((i) => <li key={i.id}>{i.question}</li>)}</ul></section>}
    </>
  );
}

function ReplyTab({ project, text, setText, busy, reply, read, apply, decide, editNext, cancel, addHeld, dropHeld }: { project: Project; text: string; setText: (s: string) => void; busy: boolean; reply: Reply | null; read: () => void; apply: () => void; decide: (id: string, d: "accept" | "hold") => void; editNext: (id: string, t: string) => void; cancel: () => void; addHeld: (i: Item) => void; dropHeld: (i: Item) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const before = (c: Change) => (!c.target ? "Not in the brief" : c.target.status === "missing" || c.target.status === "unclear" ? `${c.target.text}: to be confirmed` : c.target.status === "excluded" ? `${c.target.text}: not included` : c.target.text);
  if (reply) {
    const yes = reply.changes.filter((c) => reply.decisions[c.id] === "accept").length;
    const left = reply.changes.filter((c) => !reply.decisions[c.id]).length;
    return (
      <>
        <h3>{reply.changes.length ? `${reply.changes.length} proposed ${reply.changes.length === 1 ? "change" : "changes"}. Nothing is applied yet.` : "No changes found in this reply"}</h3>
        {reply.changes.filter((c) => c.kind === "answer").length > 1 && <button type="button" className="btn small ghost all" onClick={() => reply.changes.forEach((c) => c.kind === "answer" && decide(c.id, "accept"))}>Accept all answers to your questions</button>}
        {reply.engine === "basic" && <p className="small">Read in basic mode, without AI. Check each one closely.</p>}
        <ul className="changes">{reply.changes.map((c) => {
          const d = reply.decisions[c.id];
          return (
            <li key={c.id} className={d ?? ""}>
              <p className="was"><span>Before</span>{before(c)}</p>
              <p className="now"><span>After</span>{editing === c.id ? <input autoFocus aria-label="Edit the new wording" defaultValue={c.next.text} onBlur={(e) => { editNext(c.id, e.target.value.trim() || c.next.text); setEditing(null); }} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} /> : <b>{c.next.text}{c.next.status === "excluded" ? " (not included)" : c.next.status === "unclear" ? " (still unclear)" : c.next.status === "later" ? " (maybe later)" : ""}</b>}</p>
              {c.next.check && <p className="now"><span>Done when</span>{c.next.check}</p>}
              <p className="src">Client: “{c.next.quote}”</p>
              {c.warning && <p className="warn">{c.warning}</p>}
              <div className="pair"><button type="button" aria-pressed={d === "accept"} className={d === "accept" ? "btn small" : "btn small ghost"} onClick={() => decide(c.id, "accept")}>Accept</button><button type="button" className="btn small ghost" onClick={() => setEditing(c.id)}>Edit</button><button type="button" aria-pressed={d === "hold"} className={d === "hold" ? "btn small coral" : "btn small ghost"} onClick={() => decide(c.id, "hold")}>Hold</button></div>
            </li>);
        })}</ul>
        {reply.uncovered.length > 0 && <p className="note"><b>Not matched to anything:</b> {reply.uncovered.map((u) => `“${u}”`).join(" ")} Add it by hand in Review if it matters.</p>}
        {reply.blocked.length > 0 && <p className="note"><b>Blocked by the source check:</b> {reply.blocked.map((b) => b.text).join("; ")}</p>}
        <div className="bar-top"><button type="button" className="btn sun" onClick={apply} disabled={!Object.keys(reply.decisions).length || !reply.changes.length}>{yes ? `Apply ${yes} accepted` : "Finish without changes"}</button><button type="button" className="link" onClick={cancel}>Back to the reply</button>{left > 0 && <span className="small">{left} undecided. They’ll be left out.</span>}</div>
      </>
    );
  }
  return (
    <>
      <form className="replybox" onSubmit={(e) => { e.preventDefault(); if (!busy) read(); }}>
        <label htmlFor="reply">Paste the client’s reply</label>
        <textarea id="reply" rows={6} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="bar-top"><button className="btn sun" disabled={busy || text.trim().length < 2}>{busy ? "Comparing with the brief…" : "Show proposed changes"}</button><button type="button" className="link" onClick={() => setText(SAMPLE_REPLY)}>Use a sample reply</button></div>
        <p className="small">You’ll see each change before and after. Nothing is applied until you accept it.</p>
      </form>
      {project.held.length > 0 && <section className="held"><h3>On hold, not in the brief</h3><ul>{project.held.map((i) => <li key={i.id}><p>{i.text}</p><span className="src">“{i.quote}”</span><div className="pair"><button type="button" className="btn small ghost" onClick={() => addHeld(i)}>Add to the brief</button><button type="button" className="link" onClick={() => dropHeld(i)}>Remove</button></div></li>)}</ul></section>}
    </>
  );
}
