import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as analyse } from "../src/app/api/analyse/route";
import { POST as replyRoute } from "../src/app/api/reply/route";

const MESSAGE = "We need a website. Show our prices. No online shop.";
const req = (body: unknown, ip = Math.random().toString()) => new Request("http://x/api", { method: "POST", headers: { "x-forwarded-for": ip }, body: typeof body === "string" ? body : JSON.stringify(body) });
const answer = (items: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items }) }] } }] }));
const good = [{ category: "deliverable", status: "confirmed", text: "Website", quote: "We need a website", owner: "freelancer", question: "" }, { category: "feature", status: "confirmed", text: "Online shop", quote: "online shop", owner: "freelancer", question: "" }];

/** Gemini is replaced by a stand-in here. These tests cover our side of the call, not Google's answers. */
describe("Gemini route", () => {
  beforeEach(() => { vi.stubEnv("GEMINI_API_KEY", "test-key"); vi.spyOn(console, "warn").mockImplementation(() => {}); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("sends the key in a header, asks for JSON, and still checks the answer", async () => {
    const f = vi.fn(async (_url: string, _init: RequestInit) => answer(good));
    vi.stubGlobal("fetch", f);
    const data = await (await analyse(req({ message: MESSAGE }))).json();
    expect(data.engine).toBe("gemini");
    expect(data.items.find((i: { quote: string }) => i.quote === "online shop").status).toBe("excluded");
    const [url, init] = f.mock.calls[0];
    expect(url).not.toContain("test-key");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
    expect(JSON.parse(init.body as string).generationConfig.responseMimeType).toBe("application/json");
    expect(JSON.stringify(data)).not.toContain("test-key");
  });
  it("tries the second model when the first one fails", async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response("broken", { status: 500 })).mockResolvedValueOnce(answer(good));
    vi.stubGlobal("fetch", f);
    expect((await (await analyse(req({ message: MESSAGE }))).json()).engine).toBe("gemini");
    expect(f.mock.calls[0][0]).not.toBe(f.mock.calls[1][0]);
  });
  it("waits and tries again when Google is overloaded", async () => {
    const busy = () => new Response("overloaded", { status: 503 });
    const f = vi.fn().mockResolvedValueOnce(busy()).mockResolvedValueOnce(busy()).mockResolvedValue(answer(good));
    vi.stubGlobal("fetch", f);
    expect((await (await analyse(req({ message: MESSAGE }))).json()).engine).toBe("gemini");
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("tries Google's other JSON format when the first is refused", async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response("bad field", { status: 400 })).mockResolvedValue(answer(good));
    vi.stubGlobal("fetch", f);
    expect((await (await analyse(req({ message: MESSAGE }))).json()).engine).toBe("gemini");
    expect(JSON.parse(f.mock.calls[1][1].body).generationConfig.responseFormat.text.mimeType).toBe("application/json");
  });
  it.each([
    ["errors", async () => new Response("no", { status: 500 })],
    ["is unreachable", async () => { throw new Error("offline"); }],
    ["returns broken JSON", async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{oops" }] } }] }))],
    ["returns the wrong shape", async () => answer([{ status: "done" }])],
  ])("falls back to basic mode when Gemini %s", async (_n, f) => {
    vi.stubGlobal("fetch", vi.fn(f));
    const res = await analyse(req({ message: MESSAGE }));
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.engine).toBe("basic");
    expect(data.items.length).toBeGreaterThan(3);
  });
  it("never logs client text", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));
    await analyse(req({ message: MESSAGE }));
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain("website");
  });
  it("uses basic mode after twenty quick requests from one visitor", async () => {
    const f = vi.fn(async () => answer(good));
    vi.stubGlobal("fetch", f);
    let last;
    for (let i = 0; i < 21; i++) last = await (await analyse(req({ message: MESSAGE }, "9.9.9.9"))).json();
    expect(last).toMatchObject({ engine: "basic", limited: true });
    expect(f).toHaveBeenCalledTimes(20);
  });
  it("answers bad input with a clear message", async () => {
    expect((await analyse(req("{"))).status).toBe(400);
    expect((await analyse(req({ message: "hi" }))).status).toBe(400);
    expect((await analyse(req({ message: "x".repeat(6001) }))).status).toBe(413);
    expect((await replyRoute(req({ reply: "ok" }))).status).toBe(400);
  });
});
