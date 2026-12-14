import type { Text } from "./i18n.js";
import type { Kind, Mood, Value } from "./content/scenarios.js";
import type { Growth } from "./ai/reasoner.js";

/** One page of the Wisdom Journal. No scores: what you did, what you thought, what you learned. */
export interface JournalEntry {
  scenarioId: string;
  npcName: Text;
  title: Text;
  choice: Text;
  choiceEmoji: string;
  kind: Kind | "unknown";
  why: string;
  values: Value[];
  growth: Growth;
  repaired: boolean;
  lesson: Text;
  at: number;
}

export type NpcState = "new" | "needs-repair" | "done";

interface SaveData {
  entries: JournalEntry[];
  npc: Record<string, { state: NpcState; mood: Mood }>;
}

const KEY = "grv:save:v1";
const hasStorage = typeof localStorage !== "undefined";

function load(): SaveData {
  if (!hasStorage) return { entries: [], npc: {} };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as SaveData;
  } catch {
    /* fresh start */
  }
  return { entries: [], npc: {} };
}

const data = load();
const listeners = new Set<() => void>();

function save(): void {
  if (hasStorage) localStorage.setItem(KEY, JSON.stringify(data));
  for (const fn of listeners) fn();
}

export const journal = {
  entries(): readonly JournalEntry[] {
    return data.entries;
  },
  add(entry: JournalEntry): void {
    data.entries.push(entry);
    save();
  },
  /** A blossom per reflection, including reflections on mistakes. */
  blossoms(): number {
    return data.entries.length;
  },
  npcState(id: string): NpcState {
    return data.npc[id]?.state ?? "new";
  },
  npcMood(id: string): Mood | undefined {
    return data.npc[id]?.mood;
  },
  setNpc(id: string, state: NpcState, mood: Mood): void {
    data.npc[id] = { state, mood };
    save();
  },
  reset(): void {
    data.entries = [];
    data.npc = {};
    save();
  },
  onChange(fn: () => void): void {
    listeners.add(fn);
  },
};
