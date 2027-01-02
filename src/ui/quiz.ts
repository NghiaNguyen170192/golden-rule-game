import { onLangChange, t, UI, type Text } from "../i18n.js";
import { QUIZ, type QuizOption, type QuizQuestion } from "../content/quiz.js";
import { quests } from "../quests.js";
import { speech } from "../speech.js";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Riddles at the Kindness Tree. Uses the same look as a conversation. */
export class Quiz {
  private root: HTMLElement;
  private box: HTMLElement;
  private view: (() => void) | null = null;
  private onClose: () => void = () => {};
  private queue: QuizQuestion[] = [];
  private index = 0;

  constructor(host: HTMLElement) {
    this.root = el("div", "dlg hidden");
    this.box = el("div", "dlg-box");
    this.root.append(this.box);
    host.append(this.root);
    onLangChange(() => this.view?.());
  }

  open(onClose: () => void): void {
    this.onClose = onClose;
    const waiting = new Set(quests.quizWaiting());
    this.queue = QUIZ.filter((q) => waiting.has(q.scenarioId));
    this.index = 0;
    this.root.classList.remove("hidden");
    this.show(() => this.intro());
  }

  private close(): void {
    this.root.classList.add("hidden");
    speech.stop();
    this.view = null;
    this.onClose();
  }

  private show(view: () => void): void {
    this.view = view;
    view();
  }

  private frame(lines: Array<{ who: "sprout" | "child"; text: Text }>, actions: HTMLElement): void {
    this.box.replaceChildren();
    const head = el("div", "dlg-head");
    head.append(el("span", "dlg-title", `🌳 ${t(UI.quizTitle)}`));
    if (this.queue.length) {
      head.append(el("span", "quiz-progress", `${Math.min(this.index + 1, this.queue.length)} / ${this.queue.length}`));
    }
    const exit = el("button", "btn btn-exit", `🚪 ${t(UI.exit)}`);
    exit.onclick = () => this.close();
    head.append(exit);
    this.box.append(head);

    const body = el("div", "dlg-body");
    for (const line of lines) {
      const row = el("div", `ln ln-${line.who}`);
      row.append(el("div", "ln-avatar", line.who === "sprout" ? "🌱" : "🙂"));
      const bubble = el("div", "ln-bubble");
      if (line.who === "sprout") bubble.append(el("div", "ln-name", t(UI.companion)));
      bubble.append(el("div", "ln-text", t(line.text)));
      row.append(bubble);
      body.append(row);
    }
    this.box.append(body, actions);
    body.scrollTop = body.scrollHeight;
    const last = lines.filter((l) => l.who === "sprout").map((l) => t(l.text));
    if (speech.auto()) speech.say(...last);
  }

  private bar(cls: string, ...buttons: HTMLElement[]): HTMLElement {
    const bar = el("div", cls);
    bar.append(...buttons);
    return bar;
  }

  private button(label: string, onClick: () => void, cls = "btn"): HTMLButtonElement {
    const b = el("button", cls, label);
    b.onclick = onClick;
    return b;
  }

  private intro(): void {
    const n = String(this.queue.length);
    this.frame(
      [{ who: "sprout", text: { vi: `Cây Hiền có ${n} câu đố cho em! Không có đúng sai để chấm điểm đâu, mình cùng nghĩ thôi.`, en: `The Kindness Tree has ${n} riddles for you! Nobody keeps score, we just think together.` } }],
      this.bar("dlg-actions", this.button(`${t(UI.quizStart)} ➜`, () => this.ask([]), "btn btn-primary")),
    );
  }

  private ask(history: Array<{ who: "sprout" | "child"; text: Text }>): void {
    const q = this.queue[this.index]!;
    const order = shuffle(q.options);
    const render = () => {
      const cards = el("div", "dlg-choices");
      for (const o of order) {
        const card = this.button("", () => this.answer(q, o), "card");
        card.append(el("span", "card-emoji", o.emoji), el("span", "card-text", t(o.label)));
        cards.append(card);
      }
      // After a hint the riddle is already on screen above it.
      this.frame(history.length ? history : [{ who: "sprout", text: q.question }], cards);
    };
    this.show(render);
  }

  /** Open reasoning: there was another kind way too. */
  private otherWay(q: QuizQuestion, picked: QuizOption): Text {
    const other = q.options.find((x) => x.good && x !== picked)!;
    return { vi: `Còn một cách tốt nữa: ${other.emoji} ${other.label.vi}`, en: `Another kind way: ${other.emoji} ${other.label.en}` };
  }

  private answer(q: QuizQuestion, o: QuizOption): void {
    const picked = { who: "child" as const, text: { vi: `${o.emoji} ${o.label.vi}`, en: `${o.emoji} ${o.label.en}` } };
    if (!o.good) {
      // A hint, then the same riddle again.
      this.ask([{ who: "sprout", text: q.question }, picked, { who: "sprout", text: o.reply }]);
      return;
    }
    quests.answerQuiz(q.scenarioId);
    this.index++;
    const last = this.index >= this.queue.length;
    const lines = [
      picked,
      { who: "sprout" as const, text: o.reply },
      { who: "sprout" as const, text: this.otherWay(q, o) },
      { who: "sprout" as const, text: { vi: "Cây Hiền nở thêm một bông hoa! 🌼", en: "The Kindness Tree grew a new blossom! 🌼" } },
    ];
    this.show(() =>
      this.frame(
        lines,
        this.bar(
          "dlg-actions",
          last
            ? this.button(`👋 ${t(UI.goodbye)}`, () => this.close(), "btn btn-primary")
            : this.button(`${t(UI.quizNext)} ➜`, () => this.ask([]), "btn btn-primary"),
        ),
      ),
    );
  }
}
