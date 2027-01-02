import { afterEach, describe, expect, it, vi } from "vitest";
import { HybridReasoner } from "../src/ai/hybrid.js";
import { scenarioById } from "../src/content/scenarios.js";

const grandpa = scenarioById("grandpa-greeting")!;
const greet = grandpa.choices[0]!;
const make = (allowed = true, url = "https://proxy.test", timeoutMs = 60) => new HybridReasoner({ url, allowed: () => allowed, timeoutMs });
const reply = (body: unknown, status = 200) => vi.fn(async (..._a: unknown[]) => new Response(JSON.stringify(body), { status }));
const T = (s: string) => ({ vi: `Ông thấy vui lắm ${s}.`, en: `Grandpa is glad ${s}.` });

afterEach(() => vi.unstubAllGlobals());

describe("HybridReasoner", () => {
  it("sends nothing without consent or a proxy", async () => {
    const f = reply({});
    vi.stubGlobal("fetch", f);
    await make(false).classifyIdea(grandpa, "cháu chào ông");
    await make(true, "").evaluateWhy("vì ông vui", grandpa, greet);
    expect(f).not.toHaveBeenCalled();
  });

  it("keeps distress on the device", async () => {
    const f = reply({});
    vi.stubGlobal("fetch", f);
    expect((await make().classifyIdea(grandpa, "Ba đánh con")).status).toBe("distress");
    expect((await make().evaluateWhy("my dad hits me", grandpa, greet)).status).toBe("distress");
    expect(f).not.toHaveBeenCalled();
  });

  it("masks before sending", async () => {
    const f = reply({ status: "ok", match: "greet" });
    vi.stubGlobal("fetch", f);
    await make().classifyIdea(grandpa, "con tên An, con chào ông 0900000000");
    const sent = (f.mock.calls[0]![1] as RequestInit).body as string;
    expect(sent).not.toMatch(/An,|0900000000/);
  });

  it("builds a new kind idea from the AI and needs no repair", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      new Response(JSON.stringify(
        url.endsWith("/read")
          ? { status: "ok", match: "new", kind: "ethical", mood: "happy", reaction: T("a"), feel: T("b") }
          : { status: "ok", think: T("c"), bond: T("d"), verse: { han: "Huynh đạo hữu, đệ đạo cung.", meaning: T("e") } },
      ))));
    const r = make();
    const { choice } = await r.classifyIdea(grandpa, "I carry his bag");
    expect(choice).toMatchObject({ id: "custom", kind: "ethical", reaction: T("a") });
    const chain = (await r.reasoningChain(grandpa, choice!, "I carry his bag")).map((s) => s.text.vi).join(" ");
    expect(chain).toContain(T("c").vi);
    expect(chain).toContain("Huynh đạo hữu");
  });

  it("answers in the child's own words even when the idea matches a card", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      new Response(JSON.stringify(
        url.endsWith("/read")
          ? { status: "ok", match: greet.id, kind: "ethical", mood: "happy", reaction: T("a"), feel: T("b") }
          : { status: "ok", think: T("c"), bond: T("d"), verse: { han: "Huynh đạo hữu, đệ đạo cung.", meaning: T("e") } },
      ))));
    const r = make();
    const { choice } = await r.classifyIdea(grandpa, "em chào ông");
    expect(choice).toMatchObject({ id: greet.id, kind: greet.kind, reaction: T("a"), feel: T("b") });
    const chain = (await r.reasoningChain(grandpa, choice!, "em chào ông")).map((s) => s.text.vi).join(" ");
    expect(chain).toContain(T("d").vi);
  });

  it("tries once more after a server error", async () => {
    const ok = { status: "ok", values: ["care"], perspective: false, confidence: 0.9, feedback: T("") };
    const f = vi.fn().mockResolvedValueOnce(new Response("{}", { status: 502 })).mockResolvedValueOnce(new Response(JSON.stringify(ok)));
    vi.stubGlobal("fetch", f);
    expect((await make().evaluateWhy("vì ông mệt", grandpa, greet)).source).toBe("ai");
    expect(f).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["errors", reply({ error: "upstream" }, 502)],
    ["unsafe text", reply({ status: "ok", values: ["respect"], perspective: false, confidence: 0.9, feedback: { vi: "Em được 10 điểm!", en: "10 points!" } })],
    ["slow replies", vi.fn((_u: string, o: RequestInit) => new Promise((_r, no) => o.signal!.addEventListener("abort", () => no(new Error("t")))))],
    ["being offline", vi.fn(async () => { throw new TypeError("network"); })],
  ])("falls back to local rules on %s", async (_n, f) => {
    vi.stubGlobal("fetch", f);
    const w = await make().evaluateWhy("Vì người lớn cần được kính trọng", grandpa, greet);
    expect(w).toMatchObject({ source: "local", values: ["respect"], growth: "sprout" });
  });

  it("uses the AI judge, with growth worked out from the rubric", async () => {
    vi.stubGlobal("fetch", reply({ status: "ok", values: ["empathy"], perspective: true, confidence: 0.9, growth: "seed", feedback: T("") }));
    expect(await make().evaluateWhy("vi ong bùn", grandpa, greet)).toMatchObject({ source: "ai", growth: "bloom", repairTrigger: false });
  });
});
