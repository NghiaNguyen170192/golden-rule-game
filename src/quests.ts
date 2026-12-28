import { journal } from "./journal.js";
import { QUIZ } from "./content/quiz.js";

/**
 * Side quests: small games that practise the same values as the conversations.
 * No timers, no failing, no scores — finishing one grows a blossom on the Kindness Tree.
 */
export type KittenState = "locked" | "open" | "carrying" | "done";

interface QuestData {
  kitten: KittenState;
  litterOpen: boolean;
  litter: string[];
  quiz: string[];
}

const KEY = "grv:quests:v1";
const hasStorage = typeof localStorage !== "undefined";
const fresh = (): QuestData => ({ kitten: "locked", litterOpen: false, litter: [], quiz: [] });

function load(): QuestData {
  if (!hasStorage) return fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...(JSON.parse(raw) as Partial<QuestData>) };
  } catch {
    /* fresh start */
  }
  return fresh();
}

let data = load();
const listeners = new Set<() => void>();

function save(): void {
  if (hasStorage) localStorage.setItem(KEY, JSON.stringify(data));
  for (const fn of listeners) fn();
}

/** Litter spots around the village, as map tiles (all on paths, so always reachable). */
export const LITTER = [
  { id: "l1", tile: { x: 3, y: 14 }, emoji: "🧃" },
  { id: "l2", tile: { x: 15, y: 13 }, emoji: "🍌" },
  { id: "l3", tile: { x: 19, y: 4 }, emoji: "📄" },
  { id: "l4", tile: { x: 32, y: 14 }, emoji: "🥤" },
  { id: "l5", tile: { x: 18, y: 23 }, emoji: "🍬" },
  { id: "l6", tile: { x: 7, y: 17 }, emoji: "🧻" },
] as const;

/** Where Grandma's cat is hiding. */
export const KITTEN_TILE = { x: 33, y: 21 };

export const quests = {
  kitten(): KittenState {
    return data.kitten;
  },
  setKitten(state: KittenState): void {
    if (data.kitten === state) return;
    data.kitten = state;
    save();
  },
  litterOpen(): boolean {
    return data.litterOpen;
  },
  openLitter(): void {
    if (data.litterOpen) return;
    data.litterOpen = true;
    save();
  },
  litterPicked(): readonly string[] {
    return data.litter;
  },
  pickLitter(id: string): void {
    if (data.litter.includes(id)) return;
    data.litter.push(id);
    save();
  },
  litterDone(): boolean {
    return data.litter.length >= LITTER.length;
  },
  /** Quiz questions unlock once the child has a journal page for that scene. */
  quizUnlocked(): string[] {
    const seen = new Set(journal.entries().map((e) => e.scenarioId));
    return QUIZ.filter((q) => seen.has(q.scenarioId)).map((q) => q.scenarioId);
  },
  quizAnswered(): readonly string[] {
    return data.quiz;
  },
  quizWaiting(): string[] {
    return this.quizUnlocked().filter((id) => !data.quiz.includes(id));
  },
  answerQuiz(scenarioId: string): void {
    if (data.quiz.includes(scenarioId)) return;
    data.quiz.push(scenarioId);
    save();
  },
  /** One blossom per finished quest and per quiz question. */
  blossoms(): number {
    return (data.kitten === "done" ? 1 : 0) + (this.litterDone() ? 1 : 0) + data.quiz.length;
  },
  reset(): void {
    data = fresh();
    save();
  },
  onChange(fn: () => void): void {
    listeners.add(fn);
  },
};

/** Blossoms from journal pages plus quests. */
export function totalBlossoms(): number {
  return journal.blossoms() + quests.blossoms();
}
