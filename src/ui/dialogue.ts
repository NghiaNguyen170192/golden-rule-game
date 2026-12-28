import { lang, onLangChange, t, UI, type Text } from "../i18n.js";
import type { Choice, Mood, Scenario, Value } from "../content/scenarios.js";
import { customChoice, FEELINGS, type Reasoner, type WhyReading } from "../ai/reasoner.js";
import { journal } from "../journal.js";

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
  private whyCardValues: Value[] = [];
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
    this.whyCardValues = [];
    this.reading = null;
    this.repaired = false;
    this.canExit = journal.npcState(scenario.npc.id) !== "new";
    this.root.classList.remove("hidden");
    this.stepIntro();
  }

  private close(): void {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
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
      bar.append(card);
    }
    const own = this.button("", () => this.ownIdea(), "card card-own");
    own.append(el("span", "card-emoji", "✏️"), el("span", "card-text", t(UI.ownIdea)));
    bar.append(own);
    return bar;
  }

  private ownIdea(): void {
    const s = this.scenario;
    this.show(() => {
      const bar = el("div", "dlg-input");
      const input = el("textarea");
      input.placeholder = t(UI.ownIdeaPlaceholder);
      input.rows = 2;
      const send = this.button(t(UI.send), () => {
        const idea = input.value.trim();
        if (!idea) return input.focus();
        const reading = this.reasoner.classifyIdea(s, idea);
        const picked: Choice = reading.choice
          ? { ...reading.choice, label: { vi: idea, en: idea } }
          : customChoice(s, idea);
        this.pick(picked, idea);
      }, "btn btn-primary");
      bar.append(input, send);
      this.frame(this.log, bar);
      input.focus();
    });
  }

  private pick(choice: Choice, ownWords?: string): void {
    this.choice = choice;
    this.hooks.react(this.scenario.npc.id, choice.mood);
    const childLine: Text = ownWords ? { vi: ownWords, en: ownWords } : { vi: `${choice.emoji} ${choice.label.vi}`, en: `${choice.emoji} ${choice.label.en}` };
    this.log = [
      { who: "child", text: childLine },
      { who: "npc", text: choice.reaction },
    ];
    if (ownWords && choice.id !== "custom") {
      this.log.push(this.sprout({
        vi: `Mầm hiểu ý em giống như: “${this.scenario.choices.find((c) => c.id === choice.id)?.label.vi ?? ""}”`,
        en: `Sprout understood your idea as: “${this.scenario.choices.find((c) => c.id === choice.id)?.label.en ?? ""}”`,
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
            this.show(() => this.frame(this.log, this.next(() => this.stepReasoning())));
          }, "chip"),
        );
      }
      this.frame(lines, bar);
    });
  }

  // ---- Beat 4: open reasoning ----------------------------------------------

  private stepReasoning(): void {
    const steps = this.reasoner.reasoningChain(this.scenario, this.choice);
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
      if (shown < steps.length) this.timers.push(window.setTimeout(tick, 1400));
    };
    this.show(render);
    this.timers.push(window.setTimeout(tick, 700));
  }

  private stepWhy(): void {
    const s = this.scenario;
    const ask = this.sprout(UI.whyAsk);
    this.show(() => {
      const wrap = el("div", "dlg-why");
      const cards = el("div", "dlg-chips");
      for (const rc of s.reasonCards) {
        cards.append(this.button(t(rc.label), () => this.answerWhy(t(rc.label), rc.values), "chip chip-wide"));
      }
      const row = el("div", "dlg-input");
      const input = el("textarea");
      input.rows = 2;
      input.placeholder = t(UI.whyPlaceholder);
      row.append(
        input,
        this.button(t(UI.send), () => this.answerWhy(input.value.trim(), []), "btn btn-primary"),
      );
      wrap.append(cards, row, this.actions(this.button(t(UI.skip), () => this.answerWhy("", []), "btn")));
      this.frame([ask], wrap);
    });
  }

  private answerWhy(text: string, values: Value[]): void {
    this.why = text;
    this.whyCardValues = values;
    this.reading = this.reasoner.evaluateWhy(text, this.scenario, this.choice, values);
    const lines: Array<{ who: Speaker; text: Text }> = [];
    if (text) lines.push({ who: "child", text: { vi: text, en: text } });
    lines.push(this.sprout(this.reading.feedback));
    this.log = lines;
    const after = () => (this.choice.kind === "ethical" ? this.stepWrap() : this.stepRepair());
    this.show(() => this.frame(this.log, this.next(after)));
  }

  // ---- Repair and record ----------------------------------------------------

  private stepRepair(): void {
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
    const done = this.choice.kind === "ethical" || this.repaired;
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
    this.show(() =>
      this.frame(
        lines,
        this.actions(
          this.button(`👋 ${t(UI.goodbye)}`, () => {
            this.close();
            this.hooks.finish(s.npc.id, done, done ? "happy" : this.choice.mood);
          }, "btn btn-primary"),
        ),
      ),
    );
  }
}
