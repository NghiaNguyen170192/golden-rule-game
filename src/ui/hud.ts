import { lang, onLangChange, setLang, t, UI } from "../i18n.js";
import { journal } from "../journal.js";
import { VALUE_NAMES } from "../ai/reasoner.js";

const GROWTH_ICON = { seed: "🌰", sprout: "🌱", bloom: "🌸" } as const;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Top bar (journal, language) and the Wisdom Journal panel. */
export function mountHud(host: HTMLElement): void {
  const bar = el("div", "hud");
  const journalBtn = el("button", "hud-btn");
  const langBtn = el("button", "hud-btn");
  const blossoms = el("div", "hud-blossoms");
  bar.append(blossoms, journalBtn, langBtn);
  host.append(bar);

  const panel = el("div", "journal hidden");
  host.append(panel);

  const render = () => {
    journalBtn.textContent = `📖 ${t(UI.journal)} (${journal.entries().length})`;
    langBtn.textContent = lang() === "vi" ? "🇬🇧 English" : "🇻🇳 Tiếng Việt";
    blossoms.textContent = `🌳 ${t(UI.blossoms, { n: String(journal.blossoms()) })}`;
    if (!panel.classList.contains("hidden")) renderJournal();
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
      const title = el("div", "page-title", `${GROWTH_ICON[e.growth]} ${t(e.title)} — ${t(e.npcName)}`);
      page.append(title);
      page.append(el("div", "page-row", `${t(UI.youDid)}: ${e.choiceEmoji} ${t(e.choice)}${e.repaired ? ` → 💪 ${t(UI.repaired)}` : ""}`));
      if (e.why) page.append(el("div", "page-row", `${t(UI.youSaid)}: “${e.why}”`));
      if (e.values.length) {
        const tags = el("div", "page-tags");
        for (const v of e.values) tags.append(el("span", "tag", `${VALUE_NAMES[v].emoji} ${VALUE_NAMES[v][lang()]}`));
        page.append(tags);
      }
      page.append(el("div", "page-lesson", `${t(UI.lesson)}: ${t(e.lesson)}`));
      list.append(page);
    }
    sheet.append(list);

    const reset = el("button", "btn btn-ghost", `↺ ${t(UI.reset)}`);
    reset.onclick = () => {
      if (confirm(t(UI.reset) + "?")) {
        journal.reset();
        location.reload();
      }
    };
    sheet.append(reset);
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

  journal.onChange(render);
  onLangChange(render);
  render();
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
        vi: "Mầm là bạn đồng hành của em. Mầm không chấm điểm, không la mắng — Mầm chỉ hỏi và cùng em suy nghĩ.",
        en: "Sprout is your companion. Sprout never scores or scolds — Sprout just asks questions and thinks with you.",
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
