import { normalize } from "../src/ai/text.js";
import { CORPUS, type Passage } from "./corpus.js";

/**
 * Hybrid retrieval: BM25 (exact words, works with or without diacritics) merged with
 * embedding similarity (meaning) by reciprocal rank fusion. Without vectors it is BM25 only.
 */
export type Stage = "reflect" | "reason" | "judge";

/** Stage gate: no Đệ Tử Quy until the child has finished reflecting. */
export function allowedAt(stage: Stage, p: Passage): boolean {
  return stage === "reflect" ? p.source === "scenario" : p.source !== "scenario";
}

const terms = (text: string) => normalize(text).split(" ").filter((w) => w.length > 1);

const DOCS = CORPUS.map((p) => {
  const words = terms(`${p.han ?? ""} ${p.vi} ${p.en}`);
  const tf = new Map<string, number>();
  for (const w of words) tf.set(w, (tf.get(w) ?? 0) + 1);
  return { passage: p, tf, len: words.length };
});
const AVG = DOCS.reduce((n, d) => n + d.len, 0) / DOCS.length;
const DF = new Map<string, number>();
for (const d of DOCS) for (const w of d.tf.keys()) DF.set(w, (DF.get(w) ?? 0) + 1);

export function bm25(query: string): Map<string, number> {
  const k1 = 1.4;
  const b = 0.75;
  const out = new Map<string, number>();
  for (const d of DOCS) {
    let score = 0;
    for (const w of new Set(terms(query))) {
      const f = d.tf.get(w);
      if (!f) continue;
      const df = DF.get(w)!;
      const idf = Math.log(1 + (DOCS.length - df + 0.5) / (df + 0.5));
      score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.len) / AVG));
    }
    if (score > 0) out.set(d.passage.id, score);
  }
  return out;
}

export function cosine(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export interface RetrieveOptions {
  stage: Stage;
  scenarioId: string;
  query: string;
  k?: number;
  vectors?: { query: readonly number[]; corpus: ReadonlyMap<string, readonly number[]> } | null;
}

export function retrieve({ stage, scenarioId, query, k = 4, vectors }: RetrieveOptions): Passage[] {
  const pool = CORPUS.filter((p) => allowedAt(stage, p) && (p.source !== "scenario" || p.scenarios?.includes(scenarioId)));
  const fused = new Map<string, number>();
  const addRanking = (scores: Map<string, number>) => {
    pool
      .filter((p) => scores.has(p.id))
      .sort((a, b) => scores.get(b.id)! - scores.get(a.id)!)
      .forEach((p, rank) => fused.set(p.id, (fused.get(p.id) ?? 0) + 1 / (60 + rank)));
  };
  addRanking(bm25(query));
  if (vectors) {
    const sims = new Map<string, number>();
    for (const p of pool) {
      const v = vectors.corpus.get(p.id);
      if (v) sims.set(p.id, cosine(vectors.query, v));
    }
    addRanking(sims);
  }
  const ranked = [...pool].sort((a, b) => (fused.get(b.id) ?? 0) - (fused.get(a.id) ?? 0));
  // The verse a teacher chose for this scene always comes along.
  const pinned = pool.filter((p) => p.source === "dtq" && p.scenarios?.includes(scenarioId));
  return [...new Set([...pinned, ...ranked.filter((p) => fused.has(p.id))])].slice(0, k);
}
