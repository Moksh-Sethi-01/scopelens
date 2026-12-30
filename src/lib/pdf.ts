"use client";
import type { PDFFont, PDFPage } from "pdf-lib";
import { display } from "./brief";
import { templateById, templatePage } from "./templates";
import type { Item, Project } from "./types";

/**
 * Makes the brief as a normal PDF, inside the browser. Nothing is uploaded.
 * With `carry`, the answers travel inside the PDF as an attachment, so the same file also opens in the freelancer side.
 */
const W = 595.28, H = 841.89, M = 48, INNER = W - M * 2;
const ATTACHMENT = "answers.scopelens.json";

export async function makePdf(project: Project, { carry = false } = {}): Promise<Uint8Array> {
  const font = (n: string) => fetch(`/fonts/Geist-${n}.ttf`).then((r) => { if (!r.ok) throw new Error("font"); return r.arrayBuffer(); });
  const [{ PDFDocument, rgb, PDFName, PDFString }, kit, regular, semibold] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit"), font("Regular"), font("SemiBold")]);
  const fontkit = ((kit as { default?: unknown }).default ?? kit) as Parameters<import("pdf-lib").PDFDocument["registerFontkit"]>[0];
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const body = await doc.embedFont(regular, { subset: true }), bold = await doc.embedFont(semibold, { subset: true });
  const known = new Set(body.getCharacterSet());
  const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
  const INK = "#0d1020", MUT = "#565b72", LINE = "#dfe2ec", BLUE = "#2f49f5";
  const title = project.title || "Project brief";
  doc.setTitle(title);
  doc.setCreator("ScopeLens");
  doc.setLanguage("en");

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const room = (h: number) => { if (y - h < M + 26) { page = doc.addPage([W, H]); y = H - M; } };

  // Text in a script the font doesn't cover, such as Hindi, is drawn by the browser instead, so it's never lost.
  const canvas = document.createElement("canvas").getContext("2d")!;
  const plain = (t: string) => [...t].every((c) => known.has(c.codePointAt(0)!));
  const css = (f: PDFFont, size: number) => `${f === bold ? 600 : 400} ${size}px "Geist Variable", "Noto Sans", system-ui, sans-serif`;
  const width = (t: string, f: PDFFont, size: number) => { if (plain(t)) return f.widthOfTextAtSize(t, size); canvas.font = css(f, size); return canvas.measureText(t).width; };
  const wrap = (text: string, f: PDFFont, size: number, max: number) => {
    const out: string[] = [];
    let line = "";
    for (let w of text.replace(/\s+/g, " ").trim().split(" ")) {
      while (width(w, f, size) > max) {
        let n = w.length - 1;
        while (n > 1 && width(w.slice(0, n), f, size) > max) n--;
        if (line) { out.push(line); line = ""; }
        out.push(w.slice(0, n));
        w = w.slice(n);
      }
      if (line && width(`${line} ${w}`, f, size) > max) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w;
    }
    if (line) out.push(line);
    return out;
  };
  const put = async (t: string, x: number, base: number, f: PDFFont, size: number, color = INK) => {
    if (plain(t)) return page.drawText(t, { x, y: base, font: f, size, color: hex(color) });
    const s = 4, w = width(t, f, size), c = document.createElement("canvas"), g = c.getContext("2d")!;
    c.width = Math.ceil(w * s) + s * 2;
    c.height = Math.ceil(size * 1.8 * s);
    g.scale(s, s);
    g.font = css(f, size);
    g.fillStyle = color;
    g.fillText(t, 0, size * 1.25);
    page.drawImage(await doc.embedPng(c.toDataURL("image/png")), { x, y: base - size * 0.55, width: c.width / s, height: c.height / s });
  };
  const para = async (t: string, { f = body, size = 10.5, color = INK, x = M, max = INNER, gap = 1.42 } = {}) => {
    for (const l of wrap(t, f, size, max)) { room(size * gap); y -= size * gap; await put(l, x, y + size * 0.3, f, size, color); }
  };
  const link = (url: string, x: number, bottom: number, w: number, h: number) => {
    const a = doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [x, bottom, x + w, bottom + h], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(url) } }));
    page.node.addAnnot(a);
  };
  const box = (x: number, bottom: number, w: number, h: number, r: number, fill: string, border?: string) =>
    page.drawSvgPath(`M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`, { x, y: bottom + h, color: hex(fill), ...(border ? { borderColor: hex(border), borderWidth: 0.8 } : {}) });

  // Heading
  box(M, y - 18, 18, 18, 5, BLUE);
  page.drawCircle({ x: M + 8.2, y: y - 8.2, size: 3.4, borderColor: rgb(1, 1, 1), borderWidth: 1.7 });
  page.drawLine({ start: { x: M + 10.9, y: y - 10.9 }, end: { x: M + 14, y: y - 14 }, thickness: 2, color: rgb(1, 1, 1) });
  await put("ScopeLens", M + 25, y - 13, bold, 11);
  const when = new Date(project.createdAt);
  const day = Number.isNaN(when.getTime()) ? "" : when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  await put(day, W - M - width(day, body, 10), y - 13, body, 10, MUT);
  y -= 44;
  await para(title, { f: bold, size: 25, gap: 1.18 });
  y -= 6;
  await para("Project brief. A draft for discussion, not a contract or a price quote.", { color: MUT });
  y -= 18;

  const items = project.items;
  const sure = (c: Item["category"]) => items.filter((i) => i.status === "confirmed" && i.category === c);
  const strip = (i: Item | undefined, label: RegExp) => (i ? i.text.replace(label, "") : "To be agreed");

  // Budget and date side by side
  const facts = [["Budget", strip(sure("budget")[0], /^budget:?\s*/i)], ["Finish date", strip(sure("deadline")[0], /^(finish date|deadline):?\s*/i)]];
  const half = (INNER - 12) / 2;
  const lines = facts.map(([, v]) => wrap(v, bold, 14, half - 32).slice(0, 4));
  const tall = 38 + Math.max(...lines.map((l) => l.length)) * 18;
  for (let n = 0; n < 2; n++) {
    const x = M + n * (half + 12);
    box(x, y - tall, half, tall, 10, "#f4f6fb", LINE);
    await put(facts[n][0], x + 16, y - 21, body, 9.5, MUT);
    for (let k = 0; k < lines[n].length; k++) await put(lines[n][k], x + 16, y - 40 - k * 18, bold, 14);
  }
  y -= tall + 14;

  // The website they picked, with its picture
  const look = items.find((i) => i.ref && i.status === "confirmed");
  const t = templateById(look?.ref);
  if (t) {
    const pic = await picture(`/templates/${t.id}/poster.webp`).catch(() => null);
    const h = 112;
    room(h + 14);
    box(M, y - h, INNER, h, 10, "#ffffff", LINE);
    let x = M + 16;
    if (pic) {
      const img = await doc.embedJpg(pic.data), iw = Math.min(150, (88 * pic.w) / pic.h), ih = (iw * pic.h) / pic.w;
      page.drawImage(img, { x: M + 12, y: y - h + (h - ih) / 2, width: iw, height: ih });
      x = M + iw + 30;
    }
    const url = templatePage(t);
    await put("The look they like", x, y - 27, body, 9.5, MUT);
    await put(`${t.what}: ${t.mood}`, x, y - 46, bold, 13);
    await put(url, x, y - 64, body, 10, BLUE);
    link(url, x, y - 68, width(url, body, 10), 14);
    await put("A guide for the style only. It adds no features.", x, y - 84, body, 9.5, MUT);
    y -= h + 14;
  }

  const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") === b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const section = async (name: string, list: Item[], tone: string, text: (i: Item) => string = display) => {
    if (!list.length) return;
    room(64);
    y -= 14;
    await para(name, { f: bold, size: 13.5, gap: 1.35 });
    y -= 3;
    for (const i of list) {
      room(20);
      const top = page, dot = y;
      y -= 3;
      await para(text(i), { x: M + 18, max: INNER - 18 });
      top.drawCircle({ x: M + 5, y: dot - 11.5, size: 2.6, color: hex(tone) });
      if (i.origin === "quote" && i.quote && !same(i.quote, i.text)) await para(`In their words: “${i.quote}”`, { x: M + 18, max: INNER - 18, size: 9.5, color: MUT });
      if (i.check && !same(i.check, i.text)) await para(`Done when: ${i.check}`, { x: M + 18, max: INNER - 18, size: 9.5, color: MUT });
    }
  };
  const bare = (i: Item) => i.text;
  const supply = (["content", "deliverable", "feature", "pages", "constraint", "other"] as const).flatMap((c) => sure(c));
  await section("What the website needs", items.filter((i) => i.status === "confirmed" && i.owner !== "client" && ["feature", "constraint", "other"].includes(i.category)), "#2bb67d");
  await section("Pages and sections", sure("pages").filter((i) => i.owner !== "client"), "#2bb67d", bare);
  await section("The client supplies", supply.filter((i) => i.owner === "client"), "#2bb67d");
  await section("The freelancer supplies", items.filter((i) => i.status === "confirmed" && i.owner !== "client" && ["content", "deliverable"].includes(i.category)), "#2bb67d");
  await section("Style", sure("style").filter((i) => !i.ref), "#2bb67d");
  await section("Other dates and limits", [...sure("budget").slice(1), ...sure("deadline").slice(1)], "#2bb67d");
  await section("It’s finished when", sure("done"), "#2bb67d", bare);
  await section("Not included", items.filter((i) => i.status === "excluded"), "#9c9ab0");
  await section("Maybe later", items.filter((i) => i.status === "later"), "#4b94ee");
  await section("Still to decide", items.filter((i) => i.status === "unclear" || i.status === "missing"), "#eda31b", (i) => i.question || i.text);

  const pages = doc.getPages();
  for (let n = 0; n < pages.length; n++) {
    page = pages[n];
    page.drawLine({ start: { x: M, y: M + 6 }, end: { x: W - M, y: M + 6 }, thickness: 0.6, color: hex(LINE) });
    await put(carry ? "Made with ScopeLens. Freelancers can open this PDF at scopelens-ten.vercel.app/freelancer" : "Made with ScopeLens", M, M - 9, body, 8.5, MUT);
    const no = `${n + 1} of ${pages.length}`;
    await put(no, W - M - width(no, body, 8.5), M - 9, body, 8.5, MUT);
  }
  if (carry) {
    await doc.attach(new TextEncoder().encode(JSON.stringify(project)), ATTACHMENT, { mimeType: "application/json", description: "Answers for ScopeLens" });
    doc.catalog.set(PDFName.of("PageMode"), PDFName.of("UseNone"));
  }
  return doc.save();
}

/** Reads the answers back out of a PDF made by the client side. */
export async function readPdf(bytes: ArrayBuffer): Promise<string | null> {
  const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, decodePDFRawStream } = await import("pdf-lib");
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    const list = doc.catalog.lookup(PDFName.of("Names"), PDFDict).lookup(PDFName.of("EmbeddedFiles"), PDFDict).lookup(PDFName.of("Names"), PDFArray);
    for (let n = 1; n < list.size(); n += 2) {
      const file = list.lookup(n, PDFDict).lookup(PDFName.of("EF"), PDFDict).lookup(PDFName.of("F"));
      if (!(file instanceof PDFRawStream)) continue;
      const text = new TextDecoder().decode(decodePDFRawStream(file).decode());
      if (text.length < 1_000_000 && text.includes('"scopelens"')) return text;
    }
  } catch {}
  return null;
}

async function picture(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext("2d")!.drawImage(img, 0, 0);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.86));
  if (!blob) throw new Error("picture");
  return { data: await blob.arrayBuffer(), w: c.width, h: c.height };
}
