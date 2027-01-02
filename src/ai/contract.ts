import type { Text } from "../i18n.js";
import type { Mood, Value } from "../content/scenarios.js";

/** What the game and the AI proxy say to each other. */
export const VALUES: Value[] = ["empathy", "respect", "honesty", "fairness", "responsibility", "care"];

export type Status = "ok" | "off_topic" | "distress";

export interface ReadReply {
  status: Status;
  /** A choice id from the scenario, or "new" for an idea nobody wrote down yet. */
  match: string;
  /** Only for "new": is it kind, unkind, or something to think about together? */
  kind: "ethical" | "unethical" | "open";
  mood: Mood;
  reaction: Text;
  feel: Text;
}

export interface ReasonReply {
  status: Status;
  think: Text;
  bond: Text;
  /** The verse picked from the corpus, copied word for word. */
  verse: { han: string; meaning: Text };
}

export interface JudgeReply {
  status: Status;
  values: Value[];
  perspective: boolean;
  confidence: number;
  feedback: Text;
}
