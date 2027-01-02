import { lang, t, type Text } from "../i18n.js";
import { journal, type JournalEntry } from "../journal.js";
import { growthOf, VALUE_NAMES } from "../ai/reasoner.js";
import { VALUES } from "../ai/contract.js";
import { consent } from "../consent.js";
import { telemetry } from "../telemetry.js";
import { showConsent } from "./cards.js";

/** Parents' and teachers' page: the tags a child never sees, and the power to change them. */
const GROWTH: Record<"seed" | "sprout" | "bloom" | "none", Text> = {
  seed: { vi: "🌰 Hạt giống", en: "🌰 Seed" },
  sprout: { vi: "🌱 Mầm non", en: "🌱 Sprout" },
  bloom: { vi: "🌸 Nở hoa", en: "🌸 Bloom" },
  none: { vi: "❔ Chưa rõ, không gắn nhãn", en: "❔ Unclear, not tagged" },
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function download(): void {
  const data = { exportedAt: new Date().toISOString(), note: "Formative only. Not a grade.", journal: journal.entries(), visits: telemetry.visits() };
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = `little-house-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function showAdult(host: HTMLElement): void {
  const panel = el("div", "journal");
  const sheet = el("div", "journal-sheet");
  panel.append(sheet);
  host.append(panel);

  const entryRow = (e: JournalEntry, index: number): HTMLElement => {
    const page = el("div", "page");
    page.append(el("div", "page-title", t(e.title)));
    page.append(el("div", "page-row", `${t({ vi: "Bé chọn", en: "Child chose" })}: ${t(e.choice)}${e.repaired ? " → 💪" : ""}`));
    page.append(el("div", "page-row", `${t({ vi: "Lý do", en: "Reason" })}: ${e.why ? `“${e.why}”` : "—"}`));
    const by = e.reviewed ? { vi: "người lớn đã xem lại", en: "reviewed by an adult" } : e.source === "ai" ? { vi: "AI gợi ý", en: "suggested by AI" } : { vi: "quy tắc trên máy gợi ý", en: "suggested by on-device rules" };
    page.append(el("div", "page-row", `${t(GROWTH[e.growth ?? "none"])} · ${t(by)}`));
    const tags = el("div", "page-tags");
    const save = (values: JournalEntry["values"], perspective: boolean) => {
      journal.review(index, { values, perspective, growth: growthOf(values, perspective) });
      render();
    };
    for (const v of VALUES) {
      const on = e.values.includes(v);
      const b = el("button", `tag tag-edit${on ? "" : " off"}`, `${VALUE_NAMES[v].emoji} ${VALUE_NAMES[v][lang()]}`);
      b.setAttribute("aria-pressed", String(on));
      b.onclick = () => save(on ? e.values.filter((x) => x !== v) : [...e.values, v], !!e.perspective);
      tags.append(b);
    }
    const p = el("button", `tag tag-edit${e.perspective ? "" : " off"}`, `🔁 ${t({ vi: "đặt mình vào vị trí người khác", en: "takes another's view" })}`);
    p.setAttribute("aria-pressed", String(!!e.perspective));
    p.onclick = () => save(e.values, !e.perspective);
    tags.append(p);
    page.append(tags);
    return page;
  };

  const render = () => {
    const scroll = sheet.querySelector(".journal-list")?.scrollTop ?? 0;
    const head = el("div", "journal-head");
    const close = el("button", "btn", t({ vi: "Đóng", en: "Close" }));
    close.onclick = () => panel.remove();
    head.append(el("h2", "", `👪 ${t({ vi: "Cho phụ huynh & thầy cô", en: "For parents & teachers" })}`), close);

    const list = el("div", "journal-list");
    list.append(el("p", "adult-note", t({
      vi: "Các nhãn này chỉ là gợi ý để trò chuyện với bé, không phải điểm số và có thể sai. Hãy bấm vào nhãn để sửa. Bé không nhìn thấy trang này.",
      en: "These tags are prompts for talking with the child. They are not grades and can be wrong. Tap a tag to change it. Children do not see this page.",
    })));
    if (consent.available()) {
      const row = el("div", "adult-row");
      row.append(el("span", "", consent.ai() ? t({ vi: "AI trực tuyến: đang bật", en: "Online AI: on" }) : t({ vi: "AI trực tuyến: đang tắt", en: "Online AI: off" })));
      const b = el("button", "btn", consent.ai() ? t({ vi: "Tắt", en: "Turn off" }) : t({ vi: "Bật…", en: "Turn on…" }));
      b.onclick = () => {
        if (consent.ai()) {
          consent.set(false);
          render();
        } else showConsent(host, render);
      };
      row.append(b);
      list.append(row);
    }
    const entries = journal.entries();
    if (!entries.length) list.append(el("p", "journal-empty", t({ vi: "Chưa có trang nào.", en: "No pages yet." })));
    for (let i = entries.length - 1; i >= 0; i--) list.append(entryRow(entries[i]!, i));

    const bar = el("div", "dlg-actions");
    const save = el("button", "btn", `⬇️ ${t({ vi: "Tải dữ liệu (JSON)", en: "Download data (JSON)" })}`);
    save.onclick = download;
    bar.append(save);
    sheet.replaceChildren(head, list, bar);
    list.scrollTop = scroll;
  };
  render();
}
