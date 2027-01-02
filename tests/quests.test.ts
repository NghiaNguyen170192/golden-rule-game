import { beforeEach, describe, expect, it } from "vitest";
import { SCENARIOS } from "../src/content/scenarios.js";
import { QUIZ } from "../src/content/quiz.js";
import { journal } from "../src/journal.js";
import { LITTER, quests, totalBlossoms } from "../src/quests.js";
import { nextSuggestion } from "../src/route.js";

function page(scenarioId: string) {
  const s = SCENARIOS.find((x) => x.id === scenarioId)!;
  journal.add({
    scenarioId,
    npcName: s.npc.name,
    title: s.title,
    choice: s.choices[0]!.label,
    choiceEmoji: "",
    kind: "ethical",
    why: "",
    values: [],
    growth: "seed",
    repaired: false,
    lesson: s.lesson,
    at: 0,
  });
  journal.setNpc(s.npc.id, "done", "happy");
}

beforeEach(() => {
  journal.reset();
  quests.reset();
});

describe("quiz", () => {
  it("has one riddle per scene, each with more than one kind answer", () => {
    expect(QUIZ.map((q) => q.scenarioId).sort()).toEqual(SCENARIOS.map((s) => s.id).sort());
    for (const q of QUIZ) {
      expect(q.options.filter((o) => o.good).length).toBeGreaterThan(1);
      for (const o of q.options) expect(o.reply.vi && o.reply.en).toBeTruthy();
    }
  });

  it("unlocks a riddle only after the child has lived that scene", () => {
    expect(quests.quizWaiting()).toEqual([]);
    page("grandpa-greeting");
    expect(quests.quizWaiting()).toEqual(["grandpa-greeting"]);
    quests.answerQuiz("grandpa-greeting");
    expect(quests.quizWaiting()).toEqual([]);
    expect(totalBlossoms()).toBe(2);
  });
});

describe("route", () => {
  it("starts with Grandpa, then mixes talks with games", () => {
    expect(nextSuggestion()?.goal).toEqual({ kind: "npc", id: "grandpa" });
    page("grandpa-greeting");
    page("mum-calls");
    page("sister-vase");
    expect(nextSuggestion()?.goal).toEqual({ kind: "tree" });
    for (const id of quests.quizWaiting()) quests.answerQuiz(id);
    expect(nextSuggestion()?.goal).toEqual({ kind: "npc", id: "grandma" });
    page("grandma-cakes");
    quests.setKitten("open");
    expect(nextSuggestion()?.goal).toEqual({ kind: "tree" });
    quests.answerQuiz("grandma-cakes");
    expect(nextSuggestion()?.goal).toEqual({ kind: "kitten" });
    quests.setKitten("carrying");
    expect(nextSuggestion()?.goal).toEqual({ kind: "grandma-kitten" });
  });

  it("ends with people waiting for a sorry, then nothing", () => {
    for (const s of SCENARIOS) page(s.id);
    for (const id of quests.quizWaiting()) quests.answerQuiz(id);
    quests.setKitten("done");
    quests.openLitter();
    for (const l of LITTER) quests.pickLitter(l.id);
    expect(nextSuggestion()).toBeNull();
    journal.setNpc("minh", "needs-repair", "sad");
    expect(nextSuggestion()?.goal).toEqual({ kind: "npc", id: "minh" });
  });
});
