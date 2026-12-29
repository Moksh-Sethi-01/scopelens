import { describe, expect, it } from "vitest";
import { inventedDetails, isExcludedAt, locate, sentences, vagueWords, withoutVague } from "../src/lib/text";

const at = (s: string, q: string) => { const f = locate(s, q)!; return isExcludedAt(s, f.start, f.end); };

describe("finding quotes", () => {
  it("ignores case, curly quotes and extra spaces, and returns the original offsets", () => {
    const s = "Hello.  We’ll   send Photos soon";
    const f = locate(s, "we'll send photos")!;
    expect(s.slice(f.start, f.end)).toBe("We’ll   send Photos");
  });
  it("rejects words that aren't there and parts of words", () => {
    expect(locate("We need a website", "online shop")).toBeNull();
    expect(locate("We need a website", "web")).toBeNull();
    expect(locate("We need a website", "")).toBeNull();
  });
  it("works with other scripts and emoji", () => {
    const s = "🙂 हमें एक वेबसाइट चाहिए";
    const f = locate(s, "वेबसाइट")!;
    expect(s.slice(f.start, f.end)).toBe("वेबसाइट");
  });
  it("keeps numbered answers and decimals together", () => {
    expect(sentences("1. Yes\n2. Around £2.50 each.").map((x) => x.text)).toEqual(["1. Yes", "2. Around £2.50 each."]);
  });
});

describe("what the client ruled out", () => {
  it("sees the no around a quote", () => {
    expect(at("We'll send photos. No online shop for now.", "online shop")).toBe(true);
    expect(at("I don't want a blog, shop or forum.", "forum")).toBe(true);
  });
  it("doesn't spread a no to the next wish", () => {
    expect(at("No blog, just a gallery.", "a gallery")).toBe(false);
    expect(at("We don't need a chat. Add a map.", "a map")).toBe(false);
    expect(at("Show our menu, no online orders.", "our menu")).toBe(false);
  });
  it("knows phrases that only look negative", () => {
    expect(at("Not only a menu but a gallery.", "a menu")).toBe(false);
    expect(at("Finish no later than 5 May.", "5 May")).toBe(false);
    expect(at("We cannot spend more than €2,000.", "€2,000")).toBe(false);
  });
});

describe("vague words and invented details", () => {
  it("flags vague words with a useful question", () => {
    expect(vagueWords("Build a modern website quickly").map((v) => [v.word, v.category])).toEqual([["modern", "style"], ["quickly", "deadline"]]);
    expect(vagueWords("It must load quickly")[0].category).toBe("constraint");
    expect(vagueWords("We sell breakfast")).toEqual([]);
  });
  it("removes vague words from confirmed work", () => {
    expect(withoutVague("Modern website")).toBe("website");
    expect(withoutVague("Website that looks professional")).toBe("Website");
  });
  it("spots numbers and product names the client never wrote", () => {
    expect(inventedDetails("5 pages with Stripe", "we want a site")).toEqual(["5", "stripe"]);
    expect(inventedDetails("Budget of 25000", "about 25000 rupees")).toEqual([]);
  });
});
