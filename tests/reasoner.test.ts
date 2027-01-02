import { describe, expect, it } from "vitest";
import { customChoice, LocalReasoner, LOW_CONFIDENCE, needsRepair, normalize, refusalChoice } from "../src/ai/reasoner.js";
import { SCENARIOS, scenarioById } from "../src/content/scenarios.js";

const r = new LocalReasoner();
const grandpa = scenarioById("grandpa-greeting")!;

describe("normalize", () => {
  it("strips Vietnamese diacritics", () => {
    expect(normalize("Cháu chào ông ạ! Đi đâu đấy?")).toBe("chau chao ong a di dau day");
  });
});

describe("classifyIdea", () => {
  it("reads a greeting as ethical", () => {
    expect(r.classifyIdea(grandpa, "Cháu chào ông ạ").choice?.kind).toBe("ethical");
    expect(r.classifyIdea(grandpa, "I would bow and say hello").choice?.kind).toBe("ethical");
  });
  it("reads ignoring as unethical, even when it contains the word 'chào'", () => {
    expect(r.classifyIdea(grandpa, "không chào, đi thẳng qua").choice?.id).toBe("ignore");
    expect(r.classifyIdea(grandpa, "just ignore him").choice?.id).toBe("ignore");
  });
  it.each([
    ["little-na", "I will not help her", "unethical"],
    ["little-na", "I won’t help", "unethical"],
    ["sister-vase", "Em không xin lỗi đâu", "unethical"],
    ["sister-vase", "em không muốn nhận lỗi", "unethical"],
    ["little-na", "em không cười, em đỡ bé dậy", "ethical"],
    ["little-na", "I don't laugh, I help her", "ethical"],
    ["friend-kite", "không giật, hỏi mượn bạn", "ethical"],
    ["mum-calls", "Dạ", "ethical"],
    ["mum-calls", "con đã chơi xong", "unknown"],
    ["grandpa-greeting", "kể chuyện cho ông nghe", "unknown"],
    ["grandpa-greeting", "I offer to carry his heavy bag home", "unknown"],
    ["friend-kite", "I won't grab it", "unknown"],
  ])("%s: reads '%s' as %s", (id, text, kind) => {
    expect(r.classifyIdea(scenarioById(id)!, text).kind).toBe(kind);
  });
  it("does not ask a child to repair an idea nobody has judged", () => {
    expect(needsRepair(customChoice(grandpa, "x"))).toBe(false);
    expect(needsRepair(refusalChoice(grandpa, "x"))).toBe(true);
  });
  it("returns no choice for an unrelated idea", () => {
    expect(r.classifyIdea(grandpa, "xyz").choice).toBeNull();
  });
});

describe("reasoningChain", () => {
  it("explains what others may think when the child ignores an elder", () => {
    const ignore = grandpa.choices.find((c) => c.id === "ignore")!;
    const chain = r.reasoningChain(grandpa, ignore);
    const all = chain.map((s) => s.text.vi).join(" ");
    expect(all).toContain("vô lễ");
    expect(all).toContain("Lộ ngộ trưởng");
    expect(chain.some((s) => s.icon === "🔁")).toBe(true);
  });
  it("offers more than one kind way in every scenario", () => {
    for (const s of SCENARIOS) {
      expect(s.ways.length).toBeGreaterThan(1);
      expect(s.choices.some((c) => c.kind === "ethical")).toBe(true);
      expect(s.choices.some((c) => c.kind === "unethical")).toBe(true);
    }
  });
});

describe("evaluateWhy", () => {
  const greet = grandpa.choices.find((c) => c.id === "greet")!;
  it("spots empathy and perspective-taking", () => {
    const w = r.evaluateWhy("Nếu mình là ông mà bị lờ đi thì mình buồn lắm", grandpa, greet);
    expect(w.values).toContain("empathy");
    expect(w.perspective).toBe(true);
    expect(w.growth).toBe("bloom");
  });
  it.each([
    ["Tại con thích chơi tiếp", "seed"],
    ["Vì người lớn cần được kính trọng", "sprout"],
    ["Nếu ai lờ mình, mình cũng buồn như ông", "bloom"],
  ])("matches the proposal's rubric: %s is %s", (text, growth) => {
    const w = r.evaluateWhy(text, grandpa, greet);
    expect(w.growth).toBe(growth);
    expect(w.confidence).toBeGreaterThanOrEqual(LOW_CONFIDENCE);
  });
  it("is unsure about an unclear answer, and never tells the child the level", () => {
    expect(r.evaluateWhy("vì thế", grandpa, greet).confidence).toBeLessThan(LOW_CONFIDENCE);
    const w = r.evaluateWhy("Nếu mình là ông mình buồn", grandpa, greet);
    expect(`${w.feedback.vi} ${w.feedback.en}`).not.toMatch(/nở hoa|mầm non|bloom|sprout is growing/i);
  });
  it("accepts an empty answer gently", () => {
    const w = r.evaluateWhy("", grandpa, greet);
    expect(w.growth).toBe("seed");
    expect(w.feedback.vi).not.toMatch(/sai|wrong/i);
  });
});
