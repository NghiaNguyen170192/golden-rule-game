import type { Text } from "./i18n.js";
import { SCENARIOS } from "./content/scenarios.js";
import { journal } from "./journal.js";
import { LITTER, quests } from "./quests.js";

/**
 * The suggested route: a gentle "what next?" so the child is never lost.
 * It mixes conversations with mini-games so nothing feels like a long lesson.
 * Following it is optional; the village stays open.
 */
export type Goal =
  | { kind: "npc"; id: string }
  | { kind: "tree" }
  | { kind: "kitten" }
  | { kind: "grandma-kitten" }
  | { kind: "litter" };

export interface Suggestion {
  goal: Goal;
  label: Text;
}

type Step = "quiz" | "kitten" | "litter" | string;

/** Meet people near the start first, and break up the talks with games. */
const ROUTE: Step[] = ["grandpa", "mum", "lan", "quiz", "grandma", "kitten", "bacba", "litter", "quiz", "minh", "na", "quiz"];

function npcName(id: string): Text {
  return SCENARIOS.find((s) => s.npc.id === id)!.npc.name;
}

function suggestStep(step: Step): Suggestion | null {
  if (step === "quiz") {
    const n = quests.quizWaiting().length;
    return n ? { goal: { kind: "tree" }, label: { vi: `Giải đố ở Cây Hiền (${n} câu)`, en: `Riddles at the Kindness Tree (${n})` } } : null;
  }
  if (step === "kitten") {
    const k = quests.kitten();
    if (k === "open") return { goal: { kind: "kitten" }, label: { vi: "Tìm mèo Mướp cho bà Năm", en: "Find Grandma's cat, Mướp" } };
    if (k === "carrying") return { goal: { kind: "grandma-kitten" }, label: { vi: "Đưa mèo Mướp về cho bà", en: "Bring Mướp back to Grandma" } };
    return null;
  }
  if (step === "litter") {
    if (!quests.litterOpen() || quests.litterDone()) return null;
    const n = quests.litterPicked().length;
    return { goal: { kind: "litter" }, label: { vi: `Nhặt rác giúp xóm (${n}/${LITTER.length})`, en: `Tidy up the village (${n}/${LITTER.length})` } };
  }
  if (journal.npcState(step) !== "new") return null;
  const name = npcName(step);
  return { goal: { kind: "npc", id: step }, label: { vi: `Đến gặp ${name.vi}`, en: `Go and meet ${name.en}` } };
}

/** The next suggestion, or null when everything is done. */
export function nextSuggestion(): Suggestion | null {
  // A cat trotting behind the child goes home first.
  if (quests.kitten() === "carrying") return suggestStep("kitten");
  for (const step of ROUTE) {
    const s = suggestStep(step);
    if (s) return s;
  }
  // Last: people who are waiting for a "sorry".
  for (const sc of SCENARIOS) {
    if (journal.npcState(sc.npc.id) === "needs-repair") {
      const name = sc.npc.name;
      return { goal: { kind: "npc", id: sc.npc.id }, label: { vi: `Quay lại sửa sai với ${name.vi}`, en: `Go back and make it right with ${name.en}` } };
    }
  }
  return null;
}
