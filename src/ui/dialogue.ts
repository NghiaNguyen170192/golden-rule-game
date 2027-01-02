import { lang, onLangChange, t, UI, type Text } from "../i18n.js";
import type { Choice, Mood, Scenario, Value } from "../content/scenarios.js";
import { customChoice, FEELINGS, LOW_CONFIDENCE, needsRepair, type Reasoner, type WhyReading } from "../ai/reasoner.js";
import { maskPersonal, MAX_INPUT, SAFE_MESSAGE } from "../ai/guardrails.js";
import { journal } from "../journal.js";
import { listen, micReady, speech } from "../speech.js";
import { telemetry } from "../telemetry.js";

export interface DialogueHooks {
  react: (npcId: string, mood: Mood) => void;
  finish: (npcId: string, done: boolean, mood: Mood) => void;
  /** The child left early with the exit button: nothing is recorded. */
  leave: (npcId: string) => void;
}

type Speaker = "narrator" | "npc" | "sprout" | "child";

function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/**
 * One conversation, from first look to the journal page.
 * Every step is a render function so a language switch can redraw it in place.
 */
export class Dialogue {
  private root: HTMLElement;
  private box: HTMLElement;
  private scenario!: Scenario;
  private choice!: Choice;
  private hooks!: DialogueHooks;
  private view: (() => void) | null = null;
  private order: Choice[] = [];
  private why = "";
  /** The child's own idea, already masked; empty when a card was picked. */
  private idea = "";
  private followedUp = false;
  /** Goes up whenever a conversation opens or closes, so late replies are dropped. */
  private session = 0;
  private spoken = "";
  private reading: WhyReading | null = null;
  private repaired = false;
  private log: Array<{ who: Speaker; text: Text }> = [];
  private timers: number[] = [];
  /** Exit is offered once the child has met this person before. */
  private canExit = false;

  constructor(
    host: HTMLElement,
    private reasoner: Reasoner,
  ) {
    this.root = el("div", "dlg hidden");
    this.box = el("div", "dlg-box");
    this.root.append(this.box);
    host.append(this.root);
    onLangChange(() => this.view?.());
  }

  open(scenario: Scenario, hooks: DialogueHooks): void {
    this.scenario = scenario;
    this.hooks = hooks;
    this.order = shuffle(scenario.choices);
    this.why = "";
    this.idea = "";
    this.followedUp = false;
    this.session++;
    this.spoken = "";
    this.reading = null;
    this.repaired = false;
    telemetry.start(scenario.id);
    this.canExit = journal.npcState(scenario.npc.id) !== "new";
    this.root.classList.remove("hidden");
    this.stepIntro();
  }

  private close(): void {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
    this.session++;
    speech.stop();
    this.root.classList.add("hidden");
    this.view = null;
  }

  // ---- Rendering helpers ----------------------------------------------------

  private frame(lines: Array<{ who: Speaker; text: Text }>, actions: HTMLElement | null): void {
    this.box.replaceChildren();
    const head = this.head(`${this.scenario.npc.prop ?? "💬"} ${t(this.scenario.title)}`);
    head.append(el("span", "dlg-role", t(this.scenario.npc.role)));
    this.box.append(head);

    const body = el("div", "dlg-body");
    for (const line of lines) body.append(this.line(line.who, line.text));
    this.box.append(body);
    if (actions) this.box.append(actions);
    body.scrollTop = body.scrollHeight;
    this.readNew(lines.filter((l) => l.who !== "child").map((l) => t(l.text)));
  }

  /** Read out only what was not on screen a moment ago. */
  private readNew(texts: string[]): void {
    const before = this.spoken;
    this.spoken = texts.join("\n");
    if (speech.auto()) {
      const fresh = texts.filter((x) => !before.includes(x));
      if (fresh.length) speech.say(...fresh);
    }
  }

  private speaker(text: () => string): HTMLElement {
    const b = el("span", "say", "🔊");
    b.setAttribute("role", "button");
    b.setAttribute("aria-label", t(UI.readAloud));
    b.onclick = (ev) => {
      ev.stopPropagation();
      speech.say(text());
    };
    return b;
  }

  /** Text box, microphone (with consent) and send. */
  private inputRow(placeholder: Text, onSend: (text: string) => void, needed: boolean): { row: HTMLElement; input: HTMLTextAreaElement } {
    const row = el("div", "dlg-input");
    const input = el("textarea");
    input.rows = 2;
    input.maxLength = MAX_INPUT;
    input.placeholder = t(placeholder);
    row.append(input);
    if (micReady()) {
      let stop: (() => void) | null = null;
      const mic = this.button(`🎤 ${t(UI.speak)}`, () => {
        if (stop) return stop();
        mic.textContent = `👂 ${t(UI.listening)}`;
        stop = listen(
          (text) => (input.value = `${input.value} ${text}`.trim().slice(0, MAX_INPUT)),
          () => {
            stop = null;
            mic.textContent = `🎤 ${t(UI.speak)}`;
          },
        );
      });
      row.append(mic);
    }
    row.append(
      this.button(t(UI.send), () => {
        const text = input.value.trim();
        if (!text && needed) return input.focus();
        onSend(text);
      }, "btn btn-primary"),
    );
    return { row, input };
  }

  /** Show that Sprout is thinking, then continue unless the child has left. */
  private async wait<T>(work: Promise<T>): Promise<T | null> {
    const session = this.session;
    const view = () => this.frame([...this.log, this.sprout(UI.thinking)], null);
    // Local answers come back at once; only show this when there is a real wait.
    const timer = window.setTimeout(() => this.show(view), 120);
    const result = await work;
    clearTimeout(timer);
    return session === this.session ? result : null;
  }

  /** The child may have told us something serious. Fixed words, nothing saved, no lesson. */
  private safeHarbour(): void {
    telemetry.end("left");
    this.canExit = false;
    this.show(() =>
      this.frame(
        SAFE_MESSAGE.map((m) => this.sprout(m)),
        this.actions(this.button(t(UI.understood), () => this.leave(), "btn btn-primary")),
      ),
    );
  }

  private head(title: string): HTMLElement {
    const head = el("div", "dlg-head");
    head.append(el("span", "dlg-title", title));
    if (this.canExit) {
      head.append(this.button(`🚪 ${t(UI.exit)}`, () => this.leave(), "btn btn-exit"));
    }
    return head;
  }

  private leave(): void {
    const id = this.scenario.npc.id;
    telemetry.end("left");
    this.close();
    this.hooks.leave(id);
  }

  private line(who: Speaker, text: Text): HTMLElement {
    const row = el("div", `ln ln-${who}`);
    const avatar = el("div", "ln-avatar", who === "sprout" ? "🌱" : who === "npc" ? "🧑" : who === "child" ? "🙂" : "📖");
    if (who === "npc") avatar.textContent = this.scenario.npc.older ? "🧓" : "🧒";
    const bubble = el("div", "ln-bubble");
    if (who === "npc" || who === "sprout") {
      bubble.append(el("div", "ln-name", who === "sprout" ? t(UI.companion) : t(this.scenario.npc.name)));
    }
    const p = el("div", "ln-text", t(text));
    bubble.append(p);
    if (who !== "child" && speech.ready()) bubble.append(this.speaker(() => t(text)));
    row.append(avatar, bubble);
    return row;
  }

  private actions(...buttons: HTMLElement[]): HTMLElement {
    const bar = el("div", "dlg-actions");
    bar.append(...buttons);
    return bar;
  }

  private button(label: string, onClick: () => void, cls = "btn"): HTMLButtonElement {
    const b = el("button", cls, label);
    b.onclick = onClick;
    return b;
  }

  private next(onClick: () => void): HTMLElement {
    return this.actions(this.button(`${t(UI.next)} ➜`, onClick, "btn btn-primary"));
  }

  private show(view: () => void): void {
    this.view = view;
    view();
  }

  private sprout(text: Text): { who: Speaker; text: Text } {
    return { who: "sprout", text };
  }

  // ---- Beat 1–2: situation and choice ---------------------------------------

  private stepIntro(): void {
    const s = this.scenario;
    const state = journal.npcState(s.npc.id);
    const greeting: Text | null =
      state === "needs-repair"
        ? { vi: `Mình quay lại gặp ${s.npc.name.vi} rồi! Lần này em muốn làm gì?`, en: `We're back with ${s.npc.name.en}! What would you like to do this time?` }
        : state === "done"
          ? { vi: `Em đã gặp ${s.npc.name.vi} rồi. Muốn chơi lại thì chọn nhé, còn không thì bấm 🚪 Thoát.`, en: `You've already met ${s.npc.name.en}. Pick again to replay, or press 🚪 Exit.` }
          : null;
    this.log = [
      ...(greeting ? [this.sprout(greeting)] : []),
      { who: "narrator", text: s.situation },
      { who: "npc", text: s.npcLine },
    ];
    this.show(() => this.frame(this.log, this.choiceCards()));
  }

  private choiceCards(): HTMLElement {
    const bar = el("div", "dlg-choices");
    for (const c of this.order) {
      const card = this.button("", () => this.pick(c), "card");
      card.append(el("span", "card-emoji", c.emoji), el("span", "card-text", t(c.label)));
      if (speech.ready()) card.append(this.speaker(() => t(c.label)));
      bar.append(card);
    }
    const own = this.button("", () => this.ownIdea(), "card card-own");
    own.append(el("span", "card-emoji", "✏️"), el("span", "card-text", t(UI.ownIdea)));
    bar.append(own);
    return bar;
  }

  private ownIdea(): void {
    this.show(() => {
      const { row, input } = this.inputRow(UI.ownIdeaPlaceholder, (text) => void this.sendIdea(text), true);
      this.frame(this.log, row);
      input.focus();
    });
  }

  private async sendIdea(raw: string): Promise<void> {
    const s = this.scenario;
    const reading = await this.wait(this.reasoner.classifyIdea(s, raw));
    if (!reading) return;
    if (reading.status === "distress") return this.safeHarbour();
    if (reading.status === "off_topic") {
      const again = this.sprout({
        vi: "Mầm chưa hiểu lắm. Trong câu chuyện này, em sẽ làm gì?",
        en: "Sprout didn't quite get that. In this story, what would you do?",
      });
      return this.show(() => this.frame([...this.log, again], this.choiceCards()));
    }
    const idea = maskPersonal(raw);
    this.idea = idea;
    this.pick(reading.choice ? { ...reading.choice, label: { vi: idea, en: idea } } : customChoice(s, idea), idea);
  }

  private pick(choice: Choice, ownWords?: string): void {
    this.choice = choice;
    this.hooks.react(this.scenario.npc.id, choice.mood);
    const childLine: Text = ownWords ? { vi: ownWords, en: ownWords } : { vi: `${choice.emoji} ${choice.label.vi}`, en: `${choice.emoji} ${choice.label.en}` };
    this.log = [
      { who: "child", text: childLine },
      { who: "npc", text: choice.reaction },
    ];
    const known = ownWords ? this.scenario.choices.find((c) => c.id === choice.id) : undefined;
    if (known) {
      this.log.push(this.sprout({
        vi: `Mầm hiểu ý em giống như: “${known.label.vi}”`,
        en: `Sprout understood your idea as: “${known.label.en}”`,
      }));
    }
    this.show(() => this.frame(this.log, this.next(() => this.stepObserve())));
  }

  // ---- Beat 3: Socratic reflection ------------------------------------------

  private feelingChips(onPick: (id: (typeof FEELINGS)[number]["id"], label: Text) => void): HTMLElement {
    const bar = el("div", "dlg-chips");
    for (const f of FEELINGS) {
      const b = this.button("", () => onPick(f.id, f.label), "chip");
      b.append(el("span", "chip-emoji", f.emoji), el("span", "", t(f.label)));
      bar.append(b);
    }
    return bar;
  }

  private stepObserve(): void {
    telemetry.stage("observe");
    const s = this.scenario;
    const lines = [...this.log, this.sprout(s.observe)];
    this.show(() =>
      this.frame(
        lines,
        this.feelingChips((id, label) => {
          const reply = this.reasoner.reflectFeeling("observe", id, s, this.choice);
          this.log = [this.sprout(s.observe), { who: "child", text: label }, this.sprout(reply)];
          this.show(() => this.frame(this.log, this.next(() => this.stepGolden())));
        }),
      ),
    );
  }

  private stepGolden(): void {
    telemetry.stage("golden");
    const s = this.scenario;
    const lines = [...this.log, this.sprout(s.golden)];
    this.show(() =>
      this.frame(
        lines,
        this.feelingChips((id, label) => {
          const reply = this.reasoner.reflectFeeling("golden", id, s, this.choice);
          this.log = [this.sprout(s.golden), { who: "child", text: label }, this.sprout(reply)];
          this.show(() => this.frame(this.log, this.next(() => this.stepNorm())));
        }),
      ),
    );
  }

  private stepNorm(): void {
    telemetry.stage("norm");
    const s = this.scenario;
    const lines = [...this.log, this.sprout(s.norm)];
    this.show(() => {
      const bar = el("div", "dlg-chips");
      for (const chip of s.normChips) {
        bar.append(
          this.button(t(chip), () => {
            this.log = [
              this.sprout(s.norm),
              { who: "child", text: chip },
              this.sprout({
                vi: `Đúng rồi! “${chip.vi}” là một cách rất hay. Còn nhiều cách tốt khác nữa đấy. Để Mầm thử suy nghĩ cùng em nhé…`,
                en: `Yes! “${chip.en}” is a lovely way. There are other good ways too. Let Sprout think it through with you…`,
              }),
            ];
            this.show(() => this.frame(this.log, this.next(() => void this.stepReasoning())));
          }, "chip"),
        );
      }
      this.frame(lines, bar);
    });
  }

  // ---- Beat 4: open reasoning ----------------------------------------------

  private async stepReasoning(): Promise<void> {
    telemetry.stage("reason");
    const steps = await this.wait(this.reasoner.reasoningChain(this.scenario, this.choice, this.idea));
    if (!steps) return;
    let shown = 0;
    const render = () => {
      this.box.replaceChildren();
      this.box.append(this.head(`🌱 ${t(UI.thinking)}`));
      const body = el("div", "dlg-body reasoning");
      steps.slice(0, shown).forEach((st, i) => {
        const card = el("div", "rs");
        card.append(el("div", "rs-icon", st.icon));
        const inner = el("div", "rs-inner");
        inner.append(el("div", "rs-label", `${i + 1}. ${t(st.label)}`), el("div", "rs-text", t(st.text)));
        if (speech.ready()) inner.append(this.speaker(() => `${t(st.label)}. ${t(st.text)}`));
        card.append(inner);
        body.append(card);
      });
      if (shown < steps.length) body.append(el("div", "rs-dots", "• • •"));
      this.box.append(body);
      body.scrollTop = body.scrollHeight;
      if (shown >= steps.length) this.box.append(this.next(() => this.stepWhy()));
      else this.box.append(this.actions(this.button("⏩", () => {
        shown = steps.length;
        render();
      }, "btn")));
    };
    const tick = () => {
      if (this.view !== render) return;
      shown++;
      render();
      if (speech.auto()) speech.say(`${t(steps[shown - 1]!.label)}. ${t(steps[shown - 1]!.text)}`);
      // With read-aloud on, give each line time to be heard.
      const pause = speech.auto() && speech.ready() ? 1200 + t(steps[shown - 1]!.text).length * 75 : 1400;
      if (shown < steps.length) this.timers.push(window.setTimeout(tick, pause));
    };
    this.show(render);
    this.timers.push(window.setTimeout(tick, 700));
  }

  private stepWhy(): void {
    telemetry.stage("why");
    const s = this.scenario;
    const ask = this.sprout(UI.whyAsk);
    this.show(() => {
      const wrap = el("div", "dlg-why");
      const cards = el("div", "dlg-chips");
      for (const rc of s.reasonCards) {
        cards.append(this.button(t(rc.label), () => void this.answerWhy(t(rc.label), rc.values), "chip chip-wide"));
      }
      const { row } = this.inputRow(UI.whyPlaceholder, (text) => void this.answerWhy(text, []), false);
      wrap.append(cards, row, this.actions(this.button(t(UI.skip), () => void this.answerWhy("", []), "btn")));
      this.frame([ask], wrap);
    });
  }

  private async answerWhy(raw: string, values: Value[]): Promise<void> {
    const s = this.scenario;
    // A follow-up adds to what the child already said.
    const words = this.followedUp && raw ? `${this.why}. ${raw}` : raw || this.why;
    const reading = await this.wait(this.reasoner.evaluateWhy(words, s, this.choice, values));
    if (!reading) return;
    if (reading.status === "distress") return this.safeHarbour();
    this.why = reading.status === "off_topic" ? "" : maskPersonal(words);

    const unsure = reading.status === "off_topic" || reading.confidence < LOW_CONFIDENCE;
    if (unsure && !this.followedUp) return this.followUp();
    this.reading = unsure
      ? {
          ...reading,
          values: [],
          perspective: false,
          growth: null,
          feedback: {
            vi: `Cảm ơn em đã kể cho Mầm nghe! Em cứ nghĩ thêm về ${s.npc.name.vi} nhé.`,
            en: `Thank you for telling Sprout! Keep wondering about ${s.npc.name.en}.`,
          },
        }
      : reading;

    const lines: Array<{ who: Speaker; text: Text }> = [];
    if (this.why) lines.push({ who: "child", text: { vi: this.why, en: this.why } });
    lines.push(this.sprout(this.reading.feedback));
    this.log = lines;
    const after = () => (reading.repairTrigger ? this.stepRepair() : this.stepWrap());
    this.show(() => this.frame(this.log, this.next(after)));
  }

  /** One gentle question when the answer was unclear, instead of guessing. */
  private followUp(): void {
    this.followedUp = true;
    const name = this.scenario.npc.name;
    const ask = this.sprout({
      vi: `Em kể thêm cho Mầm một chút nhé? Lúc đó ${name.vi} thấy thế nào?`,
      en: `Could you tell Sprout a little more? How did ${name.en} feel then?`,
    });
    this.log = [...(this.why ? [{ who: "child" as const, text: { vi: this.why, en: this.why } }] : []), ask];
    this.show(() => {
      const { row } = this.inputRow(UI.whyPlaceholder, (text) => void this.answerWhy(text, []), false);
      const wrap = el("div", "dlg-why");
      wrap.append(row, this.actions(this.button(t(UI.skip), () => void this.answerWhy("", []), "btn")));
      this.frame(this.log, wrap);
    });
  }

  // ---- Repair and record ----------------------------------------------------

  private stepRepair(): void {
    telemetry.stage("repair");
    const s = this.scenario;
    const offer = this.sprout({
      vi: `Ai cũng có lúc làm chưa đúng. Sửa sai cũng quý như làm đúng ngay từ đầu. Em có muốn quay lại với ${s.npc.name.vi} không?`,
      en: `Everyone gets it wrong sometimes. Fixing it matters as much as getting it right the first time. Would you like to go back to ${s.npc.name.en}?`,
    });
    this.show(() =>
      this.frame(
        [offer],
        this.actions(
          this.button(`💪 ${t(UI.fixNow)}`, () => {
            this.repaired = true;
            this.hooks.react(s.npc.id, "happy");
            this.log = [
              { who: "child", text: s.repair },
              { who: "npc", text: s.repairReaction },
            ];
            this.show(() => this.frame(this.log, this.next(() => this.stepWrap())));
          }, "btn btn-primary"),
          this.button(`🕊️ ${t(UI.later)}`, () => this.stepWrap(), "btn"),
        ),
      ),
    );
  }

  private stepWrap(): void {
    const s = this.scenario;
    telemetry.stage("record");
    const done = !needsRepair(this.choice) || this.repaired;
    const reading = this.reading!;
    journal.add({
      scenarioId: s.id,
      npcName: s.npc.name,
      title: s.title,
      choice: this.choice.label,
      choiceEmoji: this.choice.emoji,
      kind: this.choice.id === "custom" ? "unknown" : this.choice.kind,
      why: this.why,
      values: reading.values,
      growth: reading.growth,
      perspective: reading.perspective,
      confidence: reading.confidence,
      source: reading.source,
      repaired: this.repaired,
      lesson: s.lesson,
      at: Date.now(),
    });
    const lines = [
      this.sprout({ vi: `📜 ${s.lesson.vi}`, en: `📜 ${s.lesson.en}` }),
      this.sprout({
        vi: "Mầm đã ghi trang này vào Nhật ký Trí Tuệ. Nhìn kìa, Cây Hiền vừa nở thêm một bông hoa! 🌸",
        en: "Sprout wrote this page in the Wisdom Journal. Look, the Kindness Tree has a new blossom! 🌸",
      }),
    ];
    if (!done) {
      lines.push(this.sprout({
        vi: `Khi nào sẵn sàng, em cứ quay lại gặp ${s.npc.name.vi} nhé.`,
        en: `Whenever you're ready, you can go back and see ${s.npc.name.en}.`,
      }));
    }
    let smile = 0;
    this.show(() =>
      this.frame(
        lines,
        this.actions(
          this.smileys(() => smile, (n) => (smile = n)),
          this.button(`👋 ${t(UI.goodbye)}`, () => {
            telemetry.end("done");
            this.close();
            this.hooks.finish(s.npc.id, done, done ? "happy" : this.choice.mood);
          }, "btn btn-primary"),
        ),
      ),
    );
  }

  /** "How was talking with Sprout?" Optional, for the classroom pilot. */
  private smileys(get: () => number, set: (n: 1 | 2 | 3) => void): HTMLElement {
    const bar = el("div", "smileys");
    bar.append(el("span", "", t({ vi: "Nói chuyện với Mầm thấy sao?", en: "How was talking with Sprout?" })));
    const faces = ["🙁", "😐", "😀"].map((face, i) => {
      const n = (i + 1) as 1 | 2 | 3;
      const b = this.button(face, () => {
        set(n);
        telemetry.smile(n);
        faces.forEach((f, j) => f.classList.toggle("on", j === i));
      }, `smiley${get() === n ? " on" : ""}`);
      return b;
    });
    bar.append(...faces);
    return bar;
  }
}
