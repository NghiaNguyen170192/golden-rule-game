import { loadJson, saveJson } from "./store.js";

/**
 * For the classroom pilot: which stage each visit reached and how long it took.
 * Kept on this device only. A grown-up exports it; nothing is uploaded.
 */
export type Stage = "choose" | "observe" | "golden" | "norm" | "reason" | "why" | "repair" | "record";

export interface Visit {
  scenarioId: string;
  at: number;
  stages: Array<{ stage: Stage; ms: number }>;
  end: "open" | "done" | "left";
  /** Optional smiley: 1 not fun, 2 okay, 3 fun. */
  smile?: 1 | 2 | 3;
}

const KEY = "grv:pilot:v1";
const MAX = 300;
let visits = loadJson<Visit[]>(KEY, []);
let now: Visit | null = null;
let since = 0;

const save = () => saveJson(KEY, visits);
const lap = () => {
  const last = now?.stages.at(-1);
  if (last) last.ms = Date.now() - since;
  since = Date.now();
};

export const telemetry = {
  start(scenarioId: string): void {
    now = { scenarioId, at: Date.now(), stages: [], end: "open" };
    visits = [...visits, now].slice(-MAX);
    this.stage("choose");
  },
  stage(stage: Stage): void {
    if (!now || now.stages.at(-1)?.stage === stage) return;
    lap();
    now.stages.push({ stage, ms: 0 });
    save();
  },
  smile(n: 1 | 2 | 3): void {
    if (now) now.smile = n;
    save();
  },
  end(how: "done" | "left"): void {
    if (!now) return;
    lap();
    now.end = how;
    now = null;
    save();
  },
  visits: (): readonly Visit[] => visits,
  reset(): void {
    visits = [];
    now = null;
    save();
  },
};
