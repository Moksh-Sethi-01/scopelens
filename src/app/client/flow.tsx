"use client";
import { ArrowLeft, Bed, CalendarCheck, Car, Check, Coffee, Dumbbell, GraduationCap, Images, KeyRound, MapPin, Megaphone, MessageCircle, Palette, PawPrint, Scale, Scissors, Shapes, Shirt, ShoppingBag, Stethoscope, Store, Tag, Ticket, Utensils, Wrench, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookingPreview } from "@/components/BookingPreview";
import { Calendar } from "@/components/Calendar";
import { Copy } from "@/components/Copy";
import { ClickSpark, ElasticSlider } from "@/components/ReactBits";
import { Devices, Sheet } from "@/components/Sheet";
import { SitePreview } from "@/components/SitePreview";
import { TemplateCard } from "@/components/TemplateCard";
import { briefText, display } from "@/lib/brief";
import { changeKind, CURRENCIES, EMPTY, gap, goalsFor, longDate, money, partsFor, PAY, projectFromClient, STEP_NAMES, stepsFor, STOPS, summary, SUPPLY, type Answers, type Currency, type FollowUp, type GoalKey, type Step } from "@/lib/client-flow";
import { download, loadSaved, save } from "@/lib/store";
import { KINDS, templateById, templateCode, templatePage, TEMPLATES, templatesFor, type Kind, type Part } from "@/lib/templates";
import type { Item, Project } from "@/lib/types";

const DRAFT = "scopelens.client.v1";
const GROUND: Record<Step, string> = { start: "#ffd23f", look: "#ccb6ff", goals: "#8ce5b4", how: "#9bd5ff", parts: "#ffa892", supply: "#ffd23f", money: "#8ce5b4", date: "#9bd5ff", finish: "#ccb6ff", review: "#ffd23f" };
const KIND_ICON: Record<Kind, LucideIcon> = { beauty: Scissors, cafe: Coffee, restaurant: Utensils, shop: Store, fashion: Shirt, fitness: Dumbbell, classes: GraduationCap, health: Stethoscope, creative: Palette, home: Wrench, cars: Car, travel: Bed, events: Ticket, pets: PawPrint, finance: Scale, other: Shapes };
const GOAL_ICON: Record<GoalKey, LucideIcon> = { book: CalendarCheck, ask: MessageCircle, prices: Tag, see: Images, buy: ShoppingBag, find: MapPin, news: Megaphone, login: KeyRound };

function guessCurrency(): Currency {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  return /Calcutta|Kolkata/.test(zone) ? "INR" : zone === "Europe/London" ? "GBP" : zone.startsWith("Europe/") ? "EUR" : "USD";
}
const has = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function ClientFlow() {
  const router = useRouter();
  const calm = useReducedMotion();
  const [a, setA] = useState<Answers>(EMPTY);
  const [step, setStep] = useState<Step>("start");
  const [loaded, setLoaded] = useState(false);
  const [flood, setFlood] = useState({ x: 0, y: 0, dir: 1 });
  const [nudge, setNudge] = useState(0);
  const [show, setShow] = useState<{ part: string; n: number } | null>(null);
  const [side, setSide] = useState<"site" | "brief">("site");
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [sheet, setSheet] = useState(false);
  const [tryOn, setTryOn] = useState<string | null>(null);
  const [approved, setApproved] = useState<Record<string, boolean>>({});
  const [thinking, setThinking] = useState(false);
  const [replace, setReplace] = useState(false);
  const askedFor = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const set = (over: Partial<Answers>) => { setNudge(0); setA((x) => ({ ...x, ...over })); };

  // Pick up where they left off, or start from a template chosen on the home page.
  useEffect(() => {
    const look = templateById(new URLSearchParams(window.location.search).get("look"));
    let start: Answers = { ...EMPTY, currency: guessCurrency() };
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) ?? "null") as { a: Answers; step: Step } | null;
      if (d?.a && typeof d.a.name === "string" && Array.isArray(d.a.goals)) {
        start = { ...start, ...d.a, supply: { ...EMPTY.supply, ...d.a.supply } };
        // A draft from an older version may hold a business type or template that no longer exists.
        const known = KINDS.some((k) => k.key === start.kind);
        if (!known) start = { ...start, kind: null, look: null, goals: [], parts: [], done: [] };
        else if (start.look && start.look !== "link" && start.look !== "any" && !templateById(start.look)) start = { ...start, look: null };
        start = { ...start, goals: start.goals.filter((g) => goalsFor(start.kind).some((x) => x.key === g)) };
        const order = stepsFor(start), stop = order.findIndex((x) => gap(x, start));
        if (!look && order.includes(d.step)) setStep(stop >= 0 && order.indexOf(d.step) > stop ? order[stop] : d.step);
      }
    } catch {}
    if (look) start = { ...start, ...changeKind(start, look.kind), look: look.id };
    setA(start);
    if (window.innerWidth < 700) setDevice("phone");
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(DRAFT, JSON.stringify({ a, step })); } catch {}
  }, [a, step, loaded]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0 });
    const t = setTimeout(() => heading.current?.focus({ preventScroll: true }), calm ? 0 : 260);
    return () => clearTimeout(t);
  }, [step, calm]);

  const steps = stepsFor(a);
  const at = steps.indexOf(step);
  const missing = gap(step, a);
  const firstGap = steps.findIndex((s) => gap(s, a));

  const go = (to: Step, e?: { clientX: number; clientY: number }) => {
    setFlood({ x: e?.clientX || window.innerWidth * 0.3, y: e?.clientY || window.innerHeight * 0.85, dir: steps.indexOf(to) >= at ? 1 : -1 });
    setNudge(0);
    setSide(to === "review" ? "site" : side);
    setStep(to);
    if (to === "review") followUps();
  };
  const next = (e?: { clientX: number; clientY: number }) => (missing ? setNudge((n) => n + 1) : go(steps[at + 1], e));

  /** One request, only when the answers changed. The questions are optional: if this fails the brief still works. */
  const followUps = async () => {
    const answers = summary(a);
    const key = JSON.stringify(answers);
    if (askedFor.current === key) return;
    askedFor.current = key;
    setThinking(true);
    try {
      const res = await fetch("/api/followups", { method: "POST", headers: { "content-type": "application/json" }, body: key.startsWith("[") ? `{"answers":${key}}` : "{}", signal: AbortSignal.timeout(28_000) });
      const data = (await res.json()) as { questions?: Omit<FollowUp, "answer">[] };
      setA((x) => ({ ...x, extra: (data.questions ?? []).slice(0, 2).map((q) => ({ ...q, answer: x.extra.find((o) => o.question === q.question)?.answer ?? "" })) }));
    } catch {}
    setThinking(false);
  };

  const project: Project = useMemo(() => {
    const p = projectFromClient(a, step);
    return { ...p, items: p.items.map((i) => (i.status === "confirmed" && approved[i.id] ? { ...i, clientApproval: "approved" as const } : i)) };
  }, [a, step, approved]);
  const clear = project.items.filter((i) => i.status === "confirmed" || i.status === "excluded");
  const open = project.items.filter((i) => i.status === "unclear" || i.status === "missing");

  const picked = templateById(a.look);
  const shown = picked ?? TEMPLATES.find((t) => t.kind === a.kind) ?? TEMPLATES[0];
  const lacking = picked ? partsFor(a.kind).filter((p) => a.parts.includes(p.key) && !picked.parts[p.key]) : [];
  const keep = a.parts.length ? [...a.parts, "contact"] : null;
  const list = templatesFor(a.kind);
  const goals = goalsFor(a.kind);
  const trying = templateById(tryOn);

  const again = () => {
    try { localStorage.removeItem(DRAFT); } catch {}
    setA({ ...EMPTY, currency: a.currency });
    setApproved({});
    askedFor.current = "";
    go("start");
  };
  const openAsFreelancer = () => {
    if (loadSaved() && !replace) return setReplace(true);
    save(project);
    router.push("/freelancer");
  };

  const h1 = (text: string, sub?: string) => <><h1 ref={heading} tabIndex={-1}>{text}</h1>{sub && <p className="lead">{sub}</p>}</>;
  const pick = (on: boolean, click: () => void, label: string, Icon?: LucideIcon) => (
    <button type="button" key={label} className="pick" aria-pressed={on} onClick={click}>{Icon && <Icon size={26} strokeWidth={2.2} aria-hidden="true" />}<span>{label}</span><i aria-hidden="true"><Check size={16} strokeWidth={3.4} /></i></button>
  );
  const unsure = (on: boolean, click: () => void, label: string) => <button type="button" className="unsure" aria-pressed={on} onClick={click}>{label}</button>;

  const stops = STOPS[a.currency];
  const stopAt = a.budget ? Math.max(1, stops.findIndex((s) => s >= a.budget!) + 1 || stops.length) : 0;

  const body = {
    start: () => <>
      {h1("What’s your business called?", "Type the name and watch it land on a real website.")}
      <label className="vh" htmlFor="biz">Business or project name</label>
      <input id="biz" className="huge" value={a.name} maxLength={50} onChange={(e) => set({ name: e.target.value })} placeholder="Your business name" autoComplete="organization" />
      <h2>What kind of business is it?</h2>
      <div className="blocks">{KINDS.map((k) => pick(a.kind === k.key, () => set(changeKind(a, k.key)), k.label, KIND_ICON[k.key]))}</div>
    </>,
    look: () => <>
      {h1("Which site feels like yours?", `Real, working websites${a.kind === "other" ? "" : ", all made for your kind of business"}. Open one to scroll through it with your name on it. It guides the look only.`)}
      <div className="wall">{list.map((t) => <TemplateCard key={t.id} t={t} chosen={a.look === t.id} onOpen={() => { setDevice(window.innerWidth < 700 ? "phone" : "desktop"); setTryOn(t.id); }} />)}</div>
      <div className="acts"><button type="button" className="btn ghost" aria-pressed={a.look === "link"} onClick={() => set({ look: a.look === "link" ? null : "link" })}>I have my own link</button>{unsure(a.look === "any", () => set({ look: a.look === "any" ? null : "any" }), "I don’t mind the look")}</div>
      {a.look === "link" && <div className="own"><label htmlFor="lk">Paste the site you like</label><input id="lk" inputMode="url" value={a.link} maxLength={300} onChange={(e) => set({ link: e.target.value })} placeholder="example.com" /><label htmlFor="lkn">What do you like about it?</label><input id="lkn" value={a.linkNote} maxLength={300} onChange={(e) => set({ linkNote: e.target.value })} placeholder="The big photos, the colours" /></div>}
    </>,
    goals: () => <>
      {h1("What can customers do on your site?", "Pick everything you need on day one.")}
      <div className="picks">{goals.map((g) => pick(a.goals.includes(g.key), () => {
        const next = has(a.goals, g.key);
        set({ goals: next, done: a.done.filter((d) => d !== g.done), ...(next.includes(g.key) ? {} : g.key === "book" ? { booking: null, bookingNote: "" } : g.key === "buy" ? { buy: null } : g.key === "login" ? { loginNote: "" } : {}) });
        if (next.includes(g.key)) setShow({ part: g.part, n: Date.now() });
      }, g.label, GOAL_ICON[g.key]))}</div>
      <label htmlFor="gn">Something else? Say it your way</label>
      <textarea id="gn" rows={2} maxLength={400} value={a.goalNote} onChange={(e) => set({ goalNote: e.target.value })} />
    </>,
    how: () => <>
      {h1("Be your own customer", "This is what your customers would use on your site. Try it, then pick what feels right.")}
      {a.goals.includes("book") && <section className="how"><h2>{goals.find((g) => g.key === "book")?.label}: which way feels right?</h2>
        <BookingPreview kind={a.kind ?? "other"} chosen={a.booking === "approve" || a.booking === "instant" ? a.booking : null} onChoose={(m) => set({ booking: m })} />
        <div className="acts"><button type="button" className="btn ghost" aria-pressed={a.booking === "other"} onClick={() => set({ booking: "other" })}>Neither, I’ll explain</button>{unsure(a.booking === "unsure", () => set({ booking: "unsure" }), "I’m not sure yet")}</div>
        {a.booking === "other" && <><label htmlFor="bn">What should customers do instead?</label><textarea id="bn" rows={2} maxLength={400} value={a.bookingNote} onChange={(e) => set({ bookingNote: e.target.value })} /></>}
      </section>}
      {a.goals.includes("buy") && <section className="how"><h2>Where do your customers pay?</h2>
        <div className="picks wide">{PAY.map((o) => pick(a.buy === o[0], () => set({ buy: o[0] }), o[1]))}</div>{unsure(a.buy === "unsure", () => set({ buy: "unsure" }), "I’m not sure yet")}</section>}
      {a.goals.includes("login") && <section className="how"><h2><label htmlFor="ln">What do people see after they log in?</label></h2><input id="ln" value={a.loginNote} maxLength={300} onChange={(e) => set({ loginNote: e.target.value })} placeholder="Their timetable and payments" />{unsure(a.loginNote === "Not sure yet", () => set({ loginNote: a.loginNote === "Not sure yet" ? "" : "Not sure yet" }), "I’m not sure yet")}</section>}
    </>,
    parts: () => <>
      {h1("Build your page", "Tap a part to add it. The site keeps only what you pick.")}
      <div className="blocks">{partsFor(a.kind).map((p) => pick(a.parts.includes(p.key), () => {
        const parts = has(a.parts, p.key);
        set({ parts });
        if (parts.includes(p.key)) setShow({ part: p.key, n: Date.now() });
      }, p.label))}</div>
      {lacking.length > 0 && <p className="hint">The {picked!.name} template has no part for {lacking.map((p) => p.label.toLowerCase()).join(" or ")}, so you won’t see it here. It’s still in your brief, and your freelancer would add it.</p>}
      <label htmlFor="pn">Any other part?</label>
      <input id="pn" value={a.partNote} maxLength={300} onChange={(e) => set({ partNote: e.target.value })} />
      <label htmlFor="av">Is there anything you don’t want?</label>
      <input id="av" value={a.avoid} maxLength={300} onChange={(e) => set({ avoid: e.target.value })} placeholder="No online shop for now" />
    </>,
    supply: () => <>
      {h1("Who brings what?", "Settle it now, and nobody waits on the other later.")}
      <div className="deal">{SUPPLY.map((s) => <fieldset key={s.key}><legend>{s.label}</legend>{([["us", "We have it"], ["them", "Freelancer makes it"], ["unsure", "Not sure"]] as const).map(([k, label]) => <button type="button" key={k} aria-pressed={a.supply[s.key] === k} onClick={() => set({ supply: { ...a.supply, [s.key]: k } })}>{label}</button>)}</fieldset>)}</div>
    </>,
    money: () => <>
      {h1("What’s the most you’d spend?", "A real number gets you a real plan. It’s a limit, not a promise.")}
      <div className="cash">
        <select aria-label="Currency" value={a.currency} onChange={(e) => set({ currency: e.target.value as Currency, budget: null })}>{Object.entries(CURRENCIES).map(([k, s]) => <option key={k} value={k}>{s} {k}</option>)}</select>
        <label className="vh" htmlFor="amt">Highest budget</label>
        <input id="amt" inputMode="numeric" value={a.budget && !a.budgetOpen ? a.budget.toLocaleString(a.currency === "INR" ? "en-IN" : "en-GB") : ""} placeholder="0" onChange={(e) => set({ budget: Math.min(99_999_999, Number(e.target.value.replace(/\D/g, ""))) || null, budgetOpen: false })} />
      </div>
      <ElasticSlider label="Highest budget" value={a.budgetOpen ? 0 : stopAt} max={stops.length} onChange={(v) => set({ budget: v ? stops[Math.round(v) - 1] : null, budgetOpen: false })} format={(v) => (v ? money(a.currency, stops[Math.round(v) - 1] ?? 0) : "Not set")} />
      <p className="ends"><span>{money(a.currency, stops[0])}</span><span>{money(a.currency, stops[stops.length - 1])}</span></p>
      {unsure(a.budgetOpen, () => set({ budgetOpen: !a.budgetOpen, budget: null }), "I’d rather discuss it")}
    </>,
    date: () => <>
      {h1(a.date && !a.dateOpen ? longDate(a.date) : "When should it be live?", a.date && !a.dateOpen ? "Everyone reads this the same way. “Next Friday” they wouldn’t." : "Pick a day.")}
      <Calendar key={a.dateOpen ? "open" : "day"} value={a.date} onPick={(date) => set({ date, dateOpen: false })} />
      {unsure(a.dateOpen, () => set({ dateOpen: !a.dateOpen, date: "" }), "There’s no fixed date")}
    </>,
    finish: () => <>
      {h1("How will you know it’s ready?", "These become the checks you both use at the end.")}
      <div className="picks wide">{[...goals.filter((g) => a.goals.includes(g.key)).map((g) => g.done), "It works on phones and laptops"].map((d) => pick(a.done.includes(d), () => set({ done: has(a.done, d), doneOpen: false }), d))}</div>
      <label htmlFor="dn">Or in your own words</label>
      <textarea id="dn" rows={2} maxLength={400} value={a.doneNote} onChange={(e) => set({ doneNote: e.target.value, doneOpen: false })} />
      {unsure(a.doneOpen, () => set({ doneOpen: !a.doneOpen, done: [], doneNote: "" }), "I’m not sure yet")}
    </>,
    review: () => <>
      {h1(`${a.name.trim() || "Your"} brief is ready`, "Tick each line that’s right. To change one, tap its step at the top.")}
      <article className="sheet-paper">
        <ul className="lines">{clear.map((i, n) => <motion.li key={i.id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: calm ? 0 : Math.min(n * 0.07, 1.2) }}><label><input type="checkbox" checked={!!approved[i.id]} onChange={(e) => setApproved({ ...approved, [i.id]: e.target.checked })} /><span className={i.status}>{i.status === "excluded" && <b>Not included: </b>}{display(i)}</span></label></motion.li>)}</ul>
        {clear.length > 1 && <button type="button" className="btn small" onClick={() => setApproved(Object.fromEntries(clear.map((i) => [i.id, true])))}>All of these are right</button>}
        {open.some((i) => !a.extra.some((x) => x.question === i.question)) && <><h2>Left open on purpose</h2><ul className="opens">{open.filter((i) => !a.extra.some((x) => x.question === i.question)).map((i) => <li key={i.id}>{i.question || i.text}</li>)}</ul></>}
      </article>
      {thinking && <p className="hint" role="status">Checking what a freelancer would still ask…</p>}
      {a.extra.length > 0 && <section className="extra"><h2>Your freelancer will probably ask</h2>{a.extra.map((x, n) => <div key={x.question}><label htmlFor={`x${n}`}>{x.question}</label><input id={`x${n}`} value={x.answer} maxLength={400} placeholder="Optional" onChange={(e) => setA({ ...a, extra: a.extra.map((y, k) => (k === n ? { ...y, answer: e.target.value } : y)) })} /></div>)}</section>}
      <h2>Send it to any freelancer</h2>
      <div className="acts"><Copy text={briefText(project)} label="Copy the brief" kind="btn big" /><a className="btn ghost big" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(briefText(project))}`}>Send on WhatsApp</a><button type="button" className="btn ghost big" onClick={() => download(project)}>Download file</button></div>
      {picked && <p className="small">The {picked.name} template is free under the MIT licence, so your freelancer can start from its <a href={templateCode(picked)} target="_blank" rel="noreferrer">real code</a>.</p>}
      <p className="small">The file opens in ScopeLens’s freelancer side with every choice and your exact words. <button type="button" className="link" onClick={openAsFreelancer}>{replace ? "Replace my saved freelancer work and open it" : "See it there now"}</button>{replace && " There’s already a saved brief there."}</p>
    </>,
  } satisfies Record<Step, () => React.ReactNode>;

  const brief = (
    <div className="mini-brief" tabIndex={0} role="region" aria-label="Your brief so far">
      <h2>{a.name.trim() ? `Website for ${a.name.trim()}` : "Your brief"}</h2>
      {project.items.length === 0 && <p>It fills in as you answer.</p>}
      <ul><AnimatePresence initial={false}>{[...clear, ...open].map((i) => <motion.li key={i.id} layout="position" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className={i.status}>{line(i)}</motion.li>)}</AnimatePresence></ul>
    </div>
  );
  const stage = (
    <div className="stage">
      <div className="stage-bar">
        <div className="seg" role="group" aria-label="Show">{(["site", "brief"] as const).map((k) => <button type="button" key={k} aria-pressed={side === k} onClick={() => setSide(k)}>{k === "site" ? "Your site" : <>Your brief <motion.b key={project.items.length} initial={{ scale: 1.7 }} animate={{ scale: 1 }}>{project.items.length}</motion.b></>}</button>)}</div>
        {side === "site" && <Devices device={device} set={setDevice} />}
      </div>
      <div className="stage-body">{side === "site" ? <SitePreview id={shown.id} name={a.name} parts={keep} show={show} device={device} /> : brief}</div>
      {side === "site" && <p className="stage-note">{picked ? <>{picked.name} template by <a href={templatePage(picked)} target="_blank" rel="noreferrer">8B</a>. The words and photos are examples.</> : a.look === "link" ? "An example only. Your brief points to the site you pasted." : "An example for now. You choose yours in the next step."}</p>}
    </div>
  );

  if (!loaded) return <div className="flow" />;
  return (
    <MotionConfig reducedMotion="user">
      <div className={`flow at-${step}`} style={{ "--g": GROUND[step] } as React.CSSProperties}>
        <div className="ground" aria-hidden="true"><AnimatePresence initial={false}><motion.i key={step} style={{ background: GROUND[step] }} initial={{ clipPath: calm ? "none" : `circle(0px at ${flood.x}px ${flood.y}px)` }} animate={{ clipPath: calm ? "none" : `circle(2600px at ${flood.x}px ${flood.y}px)` }} exit={{ opacity: 1, transition: { duration: 0.9 } }} transition={{ duration: calm ? 0 : 0.85, ease: [0.5, 0, 0.2, 1] }} /></AnimatePresence></div>
        <ol className="trail" aria-label="Steps">{steps.map((s, n) => <li key={s} className={n < at ? "past" : n === at ? "now" : ""}><button type="button" disabled={n > (firstGap < 0 ? steps.length : firstGap)} aria-current={n === at ? "step" : undefined} onClick={(e) => n !== at && go(s, e)}>{STEP_NAMES[s]}</button></li>)}</ol>
        <div className="split">
          <div className="ask-side">
            <AnimatePresence mode="wait" initial={false} custom={flood.dir}>
              <motion.div key={step} className="q" custom={flood.dir}
                variants={{ in: (d: number) => ({ opacity: 0, x: 90 * d, rotate: 1.2 * d }), on: { opacity: 1, x: 0, rotate: 0 }, out: (d: number) => ({ opacity: 0, x: -70 * d, transition: { duration: 0.16 } }) }}
                initial="in" animate="on" exit="out" transition={{ type: "spring", stiffness: 260, damping: 28 }}
                onKeyDown={(e: React.KeyboardEvent) => { const t = e.target as HTMLElement; if (e.key === "Enter" && step !== "review" && t.tagName === "INPUT" && !t.closest("form")) { e.preventDefault(); next(); } }}>
                <ClickSpark>{body[step]()}</ClickSpark>
              </motion.div>
            </AnimatePresence>
          </div>
          {step !== "look" && <aside className="site-side" aria-label="Live preview">{stage}</aside>}
        </div>
        <div className="dock">
          {nudge > 0 && missing && <motion.p key={nudge} className="nudge" role="alert" initial={{ x: 0 }} animate={{ x: [0, -9, 8, -5, 3, 0] }} transition={{ duration: 0.4 }}>{missing}</motion.p>}
          {at > 0 && <button type="button" className="round big" aria-label="Back" onClick={(e) => go(steps[at - 1], e)}><ArrowLeft size={24} aria-hidden="true" /></button>}
          {step !== "look" && <button type="button" className="btn ghost see" onClick={() => setSheet(true)}>See my site</button>}
          {step !== "review" ? <button type="button" className={`btn go ${missing ? "wait" : ""}`} onClick={(e) => next(e)}>{at === steps.length - 2 ? "See my brief" : "Continue"}</button> : <button type="button" className="btn ghost" onClick={again}>Start over</button>}
        </div>
        <Sheet open={sheet} onClose={() => setSheet(false)} label="Your site and brief so far">{stage}</Sheet>
        <Sheet open={!!trying} onClose={() => setTryOn(null)} label={trying ? `${trying.what} site` : "Site"} bar={trying && <><p><b>{trying.what}</b> {trying.mood}</p><Devices device={device} set={setDevice} /><button type="button" className="btn small" onClick={() => { set({ look: trying.id }); setTryOn(null); }}>Use this look</button></>}>
          {trying && <><div className="stage-body"><SitePreview id={trying.id} name={a.name} device={device} /></div><p className="stage-note">Free template by <a href={templatePage(trying)} target="_blank" rel="noreferrer">8B</a>, MIT licence. Its words, prices and photos are examples.</p></>}
        </Sheet>
      </div>
    </MotionConfig>
  );
}

const line = (i: Item) => (i.status === "excluded" ? `Not included: ${display(i)}` : i.status === "missing" ? i.question : display(i));
