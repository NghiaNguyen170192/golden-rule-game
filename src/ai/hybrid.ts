import type { Choice, Scenario, Value } from "../content/scenarios.js";
import type { Text } from "../i18n.js";
import { VALUES, type JudgeReply, type ReadReply, type ReasonReply } from "./contract.js";
import { cueProblem, detectDistress, detectInjection, maskPersonal } from "./guardrails.js";
import {
  customChoice, growthOf, LocalReasoner, needsRepair,
  type Feeling, type IdeaReading, type Reasoner, type ReasonStep, type WhyReading,
} from "./reasoner.js";

export interface HybridOptions {
  /** Proxy address, or "" to stay local. */
  url: string;
  /** Asked before every call: an adult can switch the AI off at any time. */
  allowed: () => boolean;
  /** How long a child waits before the local answer is used. */
  timeoutMs?: number;
}

const isText = (t: unknown): t is Text => !!t && cueProblem(t as Text) === null;

/**
 * Child's own words -> AI proxy. Cards, no consent, offline, slow or odd replies -> LocalReasoner.
 * Distress is checked here first, so those words never leave the device.
 */
export class HybridReasoner implements Reasoner {
  private local = new LocalReasoner();
  private reasons = new Map<string, Promise<ReasonReply | null>>();

  constructor(private opts: HybridOptions) {}

  private async call<T>(path: string, body: Record<string, string>, timeoutMs = this.opts.timeoutMs ?? 2000): Promise<T | null> {
    if (!this.opts.url || !this.opts.allowed()) return null;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
    try {
      const res = await fetch(`${this.opts.url.replace(/\/$/, "")}/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      return res.ok ? ((await res.json()) as T) : null;
    } catch {
      return null;
    }
  }

  async classifyIdea(scenario: Scenario, raw: string): Promise<IdeaReading> {
    const none = { choice: null, kind: "unknown" as const, matched: [] };
    if (detectDistress(raw)) return { ...none, status: "distress" };
    if (detectInjection(raw)) return { ...none, status: "off_topic" };
    const text = maskPersonal(raw);

    const ai = await this.call<ReadReply>("read", { scenarioId: scenario.id, text });
    if (ai?.status === "distress" || ai?.status === "off_topic") return { ...none, status: ai.status };
    if (ai?.status === "ok") {
      const known = scenario.choices.find((c) => c.id === ai.match);
      const choice = known ?? this.newIdea(scenario, text, ai);
      if (choice) {
        // Fetch the next step while the child is answering the three questions.
        if (!known) void this.reasonFor(scenario, text);
        return { choice, kind: choice.kind, matched: [], status: "ok" };
      }
    }
    return this.local.classifyIdea(scenario, text);
  }

  private newIdea(scenario: Scenario, text: string, ai: ReadReply): Choice | null {
    if (!isText(ai.reaction) || !isText(ai.feel)) return null;
    if (!["ethical", "unethical", "open"].includes(ai.kind) || !["happy", "neutral", "sad", "surprised"].includes(ai.mood)) return null;
    return { ...customChoice(scenario, text), kind: ai.kind, mood: ai.mood, reaction: ai.reaction, feel: ai.feel };
  }

  private reasonFor(scenario: Scenario, text: string): Promise<ReasonReply | null> {
    const key = `${scenario.id}|${text}`;
    let p = this.reasons.get(key);
    if (!p) {
      p = this.call<ReasonReply>("reason", { scenarioId: scenario.id, text }, 8000);
      this.reasons.set(key, p);
    }
    return p;
  }

  reflectFeeling(step: "observe" | "golden", feeling: Feeling, scenario: Scenario, choice: Choice): Text {
    return this.local.reflectFeeling(step, feeling, scenario, choice);
  }

  async reasoningChain(scenario: Scenario, choice: Choice, idea?: string): Promise<ReasonStep[]> {
    if (idea && choice.id === "custom") {
      const wait = new Promise<null>((done) => setTimeout(() => done(null), this.opts.timeoutMs ?? 2000));
      const ai = await Promise.race([this.reasonFor(scenario, idea), wait]);
      if (ai?.status === "ok" && isText(ai.think) && isText(ai.bond) && ai.verse?.han && ai.verse.meaning) {
        return this.local.reasoningChain({ ...scenario, dtq: ai.verse }, { ...choice, think: ai.think, bond: ai.bond });
      }
    }
    return this.local.reasoningChain(scenario, choice);
  }

  async evaluateWhy(raw: string, scenario: Scenario, choice: Choice, cardValues: Value[] = []): Promise<WhyReading> {
    const base = (text: string) => this.local.evaluateWhy(text, scenario, choice, cardValues);
    if (detectDistress(raw)) return { ...base(""), status: "distress" };
    if (detectInjection(raw)) return { ...base(""), status: "off_topic" };
    const text = maskPersonal(raw);
    if (!text || cardValues.length) return base(text);

    const ai = await this.call<JudgeReply>("judge", { scenarioId: scenario.id, text, did: choice.label.en });
    if (ai?.status === "distress") return { ...base(""), status: "distress" };
    if (ai?.status === "off_topic") return { ...base(""), confidence: 0, status: "off_topic" };
    if (ai?.status === "ok" && isText(ai.feedback) && Array.isArray(ai.values) && typeof ai.confidence === "number") {
      const values = ai.values.filter((v) => VALUES.includes(v));
      const perspective = ai.perspective === true;
      return {
        values, perspective, growth: growthOf(values, perspective), feedback: ai.feedback, confidence: ai.confidence,
        repairTrigger: needsRepair(choice), status: "ok", source: "ai",
      };
    }
    return base(text);
  }
}
