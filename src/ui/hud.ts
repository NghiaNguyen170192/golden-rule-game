import { lang, onLangChange, setLang, t, UI, type Text } from "../i18n.js";
import { journal } from "../journal.js";
import { SCENARIOS } from "../content/scenarios.js";
import { QUIZ } from "../content/quiz.js";
import { LITTER, quests, totalBlossoms } from "../quests.js";
import type { Suggestion } from "../route.js";
import { speech } from "../speech.js";
import { telemetry } from "../telemetry.js";
import { adultGate } from "./cards.js";
import { showAdult } from "./adult.js";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export interface HudApi {
  /** A short note from Sprout that fades away by itself. */
  toast: (text: Text) => void;
  /** Show the suggested next step. */
  setGuide: (s: Suggestion | null) => void;
}

export interface HudOptions {
  guideEnabled: () => boolean;
  toggleGuide: (on: boolean) => void;
}

/** Top bar (route, quests, journal, language), the panels and Sprout's notes. */
export function mountHud(host: HTMLElement, opts: HudOptions): HudApi {
  const bar = el("div", "hud");
  const guideBtn = el("button", "hud-btn hud-guide");
  const questBtn = el("button", "hud-btn");
  const journalBtn = el("button", "hud-btn");
  const voiceBtn = el("button", "hud-btn");
  const langBtn = el("button", "hud-btn");
  const blossoms = el("div", "hud-blossoms");
  bar.append(blossoms, guideBtn, questBtn, journalBtn, voiceBtn, langBtn);
  host.append(bar);

  const panel = el("div", "journal hidden");
  host.append(panel);
  const questPanel = el("div", "journal hidden");
  host.append(questPanel);
  const toasts = el("div", "toast-stack");
  host.append(toasts);

  let suggestion: Suggestion | null = null;
  const renderGuide = () => {
    const on = opts.guideEnabled();
    guideBtn.classList.toggle("off", !on);
    guideBtn.textContent = !on ? `🧭 ${t(UI.guideOff)}` : suggestion ? `🧭 ${t(UI.guide)}: ${t(suggestion.label)}` : `🧭 ${t(UI.allDone)}`;
  };
  guideBtn.onclick = () => {
    opts.toggleGuide(!opts.guideEnabled());
    renderGuide();
  };

  const questList = () => {
    const met = SCENARIOS.filter((s) => journal.npcState(s.npc.id) !== "new").length;
    const k = quests.kitten();
    const litterN = quests.litterPicked().length;
    const quizN = quests.quizAnswered().length;
    return [
      {
        icon: "👋",
        name: { vi: "Làm quen cả xóm", en: "Meet the whole village" },
        desc: { vi: "Đi gặp và trò chuyện với từng người.", en: "Visit and talk with everyone." },
        n: met,
        of: SCENARIOS.length,
        locked: false,
      },
      {
        icon: "🐈",
        name: { vi: "Mèo Mướp đi lạc", en: "Mướp the lost cat" },
        desc:
          k === "locked"
            ? { vi: "Mở khi em gặp bà Năm.", en: "Unlocks when you meet Grandma Năm." }
            : k === "done"
              ? { vi: "Mướp đã về với bà rồi. Cảm ơn em!", en: "Mướp is home with Grandma. Thank you!" }
              : k === "carrying"
              ? { vi: "Mướp đang đi theo em. Đưa Mướp về cho bà nhé!", en: "Mướp is following you. Take her to Grandma!" }
              : { vi: "Nghe tiếng “meo~” và tìm trong bụi cây.", en: "Listen for “meow~” and look in the bushes." },
        n: k === "done" ? 2 : k === "carrying" ? 1 : 0,
        of: 2,
        locked: k === "locked",
      },
      {
        icon: "🧹",
        name: { vi: "Xóm sạch đẹp", en: "A tidy village" },
        desc: quests.litterOpen()
          ? { vi: "Đi qua rác trên đường để nhặt.", en: "Walk over litter on the paths to pick it up." }
          : { vi: "Mở khi em gặp bác Ba.", en: "Unlocks when you meet Uncle Ba." },
        n: litterN,
        of: LITTER.length,
        locked: !quests.litterOpen(),
      },
      {
        icon: "🌳",
        name: { vi: "Câu đố của Cây Hiền", en: "Kindness Tree riddles" },
        desc: {
          vi: `Mỗi người em gặp mở thêm một câu đố. Đang chờ: ${quests.quizWaiting().length}.`,
          en: `Each person you meet unlocks a riddle. Waiting: ${quests.quizWaiting().length}.`,
        },
        n: quizN,
        of: QUIZ.length,
        locked: quests.quizUnlocked().length === 0,
      },
    ];
  };

  const renderQuests = () => {
    questPanel.replaceChildren();
    const sheet = el("div", "journal-sheet");
    const head = el("div", "journal-head");
    head.append(el("h2", "", `🎯 ${t(UI.quests)}`));
    const close = el("button", "btn", t(UI.close));
    close.onclick = () => questPanel.classList.add("hidden");
    head.append(close);
    sheet.append(head);
    const list = el("div", "journal-list");
    for (const q of questList()) {
      const done = q.n >= q.of;
      const row = el("div", `quest${done ? " done" : ""}${q.locked ? " locked" : ""}`);
      row.append(el("div", "quest-icon", done ? "✅" : q.locked ? "🔒" : q.icon));
      const inner = el("div", "");
      inner.style.flex = "1";
      inner.append(el("div", "quest-name", `${t(q.name)} (${q.n}/${q.of})`), el("div", "quest-desc", t(q.desc)));
      const barEl = el("div", "quest-bar");
      const fill = el("span");
      fill.style.width = `${Math.round((100 * q.n) / q.of)}%`;
      barEl.append(fill);
      inner.append(barEl);
      row.append(inner);
      list.append(row);
    }
    sheet.append(list);
    questPanel.append(sheet);
  };
  voiceBtn.onclick = () => {
    speech.setAuto(!speech.auto());
    render();
    if (speech.auto() && !speech.ready()) toast(UI.noVoice);
  };
  questBtn.onclick = () => {
    questPanel.classList.remove("hidden");
    renderQuests();
  };
  questPanel.onclick = (ev) => {
    if (ev.target === questPanel) questPanel.classList.add("hidden");
  };

  const render = () => {
    const ql = questList();
    questBtn.textContent = `🎯 ${t(UI.quests)} (${ql.filter((q) => q.n >= q.of).length}/${ql.length})`;
    journalBtn.textContent = `📖 ${t(UI.journal)} (${journal.entries().length})`;
    voiceBtn.textContent = speech.auto() ? "🔊" : "🔇";
    voiceBtn.title = t(UI.readAloud);
    voiceBtn.setAttribute("aria-label", t(UI.readAloud));
    voiceBtn.setAttribute("aria-pressed", String(speech.auto()));
    langBtn.textContent = lang() === "vi" ? "🇬🇧 English" : "🇻🇳 Tiếng Việt";
    blossoms.textContent = `🌳 ${t(UI.blossoms, { n: String(totalBlossoms()) })}`;
    renderGuide();
    if (!panel.classList.contains("hidden")) renderJournal();
    if (!questPanel.classList.contains("hidden")) renderQuests();
  };

  const renderJournal = () => {
    panel.replaceChildren();
    const sheet = el("div", "journal-sheet");
    const head = el("div", "journal-head");
    head.append(el("h2", "", `📖 ${t(UI.journal)}`));
    const close = el("button", "btn", t(UI.close));
    close.onclick = () => panel.classList.add("hidden");
    head.append(close);
    sheet.append(head);

    const list = el("div", "journal-list");
    const entries = [...journal.entries()].reverse();
    if (!entries.length) list.append(el("p", "journal-empty", t(UI.journalEmpty)));
    for (const e of entries) {
      const page = el("div", "page");
      const title = el("div", "page-title", `📄 ${t(e.title)} — ${t(e.npcName)}`);
      page.append(title);
      page.append(el("div", "page-row", `${t(UI.youDid)}: ${e.choiceEmoji} ${t(e.choice)}${e.repaired ? ` → 💪 ${t(UI.repaired)}` : ""}`));
      if (e.why) page.append(el("div", "page-row", `${t(UI.youSaid)}: “${e.why}”`));
      page.append(el("div", "page-lesson", `${t(UI.lesson)}: ${t(e.lesson)}`));
      list.append(page);
    }
    sheet.append(list);

    const reset = el("button", "btn btn-ghost", `↺ ${t(UI.reset)}`);
    reset.onclick = () => {
      if (confirm(t(UI.reset) + "?")) {
        journal.reset();
        quests.reset();
        telemetry.reset();
        location.reload();
      }
    };
    const adults = el("button", "btn btn-ghost", `👪 ${t(UI.adults)}`);
    adults.onclick = () => adultGate(host, () => showAdult(host));
    const foot = el("div", "journal-foot");
    foot.append(adults, reset);
    sheet.append(foot);
    panel.append(sheet);
  };

  journalBtn.onclick = () => {
    panel.classList.remove("hidden");
    renderJournal();
  };
  panel.onclick = (ev) => {
    if (ev.target === panel) panel.classList.add("hidden");
  };
  langBtn.onclick = () => setLang(lang() === "vi" ? "en" : "vi");

  const toast = (text: Text) => {
    const note = el("div", "toast", `🌱 ${t(text)}`);
    toasts.append(note);
    while (toasts.children.length > 3) toasts.firstElementChild?.remove();
    window.setTimeout(() => note.classList.add("bye"), 4500);
    window.setTimeout(() => note.remove(), 5100);
  };

  journal.onChange(render);
  quests.onChange(render);
  onLangChange(render);
  render();

  return {
    toast,
    setGuide(s: Suggestion | null) {
      suggestion = s;
      renderGuide();
    },
  };
}

export function showTitle(host: HTMLElement, onStart: () => void): void {
  const screen = el("div", "title-screen");
  const card = el("div", "title-card");
  const render = () => {
    card.replaceChildren(
      el("div", "title-sprout", "🌱"),
      el("h1", "", t(UI.title)),
      el("p", "", t(UI.subtitle)),
      el("p", "title-intro", t({
        vi: "Mầm là bạn máy tính nhỏ của em, không phải người thật. Mầm không chấm điểm, không la mắng — Mầm chỉ hỏi và cùng em suy nghĩ.",
        en: "Sprout is your little computer helper, not a real person. Sprout never scores or scolds — Sprout just asks questions and thinks with you.",
      })),
      el("p", "title-controls", `🎮 ${t(UI.controls)}`),
    );
    const go = el("button", "btn btn-primary btn-big", `▶ ${t(UI.start)}`);
    go.onclick = () => {
      screen.remove();
      onStart();
    };
    card.append(go);
  };
  onLangChange(render);
  render();
  screen.append(card);
  host.append(screen);
}
