import { t, type Text } from "../i18n.js";
import { consent } from "../consent.js";
import { speech } from "../speech.js";

/** Full-screen cards: consent for online AI, and a friendly "time for a break". */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function overlay(host: HTMLElement): { card: HTMLElement; close: () => void } {
  const screen = el("div", "title-screen");
  const card = el("div", "title-card");
  screen.append(card);
  host.append(screen);
  return { card, close: () => screen.remove() };
}

/** A sum most Grade 1–3 children cannot do in their head. Keeps little taps out; not a password. */
export function adultGate(host: HTMLElement, onPass: () => void): void {
  const a = 12 + Math.floor(Math.random() * 7);
  const b = 6 + Math.floor(Math.random() * 4);
  const { card, close } = overlay(host);
  const input = el("input", "gate-input");
  input.inputMode = "numeric";
  input.setAttribute("aria-label", `${a} × ${b}`);
  const go = el("button", "btn btn-primary", "OK");
  const back = el("button", "btn", t({ vi: "Quay lại", en: "Back" }));
  const form = el("form", "gate-form");
  form.append(input, go);
  form.onsubmit = (ev) => {
    ev.preventDefault();
    if (Number(input.value) !== a * b) {
      input.value = "";
      input.focus();
      return;
    }
    close();
    onPass();
  };
  back.type = "button";
  back.onclick = close;
  card.append(el("h1", "", t({ vi: "Dành cho người lớn", en: "For grown-ups" })), el("p", "", `${a} × ${b} = ?`), form, back);
  input.focus();
}

const CONSENT: Text[] = [
  {
    vi: "Mầm có thể dùng AI trực tuyến để hiểu những gì bé tự viết hoặc nói. Nếu không đồng ý, trò chơi vẫn đầy đủ và mọi thứ ở lại trên máy này.",
    en: "Sprout can use online AI to understand what your child writes or says. If you say no, the whole game still works and everything stays on this device.",
  },
  {
    vi: "Khi đồng ý: câu chữ của bé được che tên, số điện thoại, trường lớp, rồi gửi đến OpenAI để trả lời. Việc che tự động có thể sót. Máy chủ của trò chơi không lưu câu chữ đó.",
    en: "If you agree: names, phone numbers and schools are masked, then the words go to OpenAI to get a reply. Automatic masking can miss things. The game's server does not keep the words.",
  },
  {
    vi: "Nút micro dùng nhận dạng giọng nói của trình duyệt, có thể gửi âm thanh đến hãng làm trình duyệt.",
    en: "The microphone button uses the browser's speech recognition, which may send audio to the browser's maker.",
  },
];

/** Both boxes are needed for a yes. "No" is always one tap. */
export function showConsent(host: HTMLElement, onDone: () => void): void {
  const { card, close } = overlay(host);
  card.classList.add("consent-card");
  const boxes = (
    [
      { vi: "Tôi là cha mẹ hoặc người giám hộ và tôi đồng ý.", en: "I am the parent or guardian and I agree." },
      { vi: "Tôi đã hỏi bé và bé cũng đồng ý.", en: "I asked my child and they agree too." },
    ] satisfies Text[]
  ).map((text) => {
    const label = el("label", "consent-check");
    const box = el("input");
    box.type = "checkbox";
    label.append(box, el("span", "", t(text)));
    return { label, box };
  });
  const yes = el("button", "btn btn-primary", t({ vi: "Bật AI trực tuyến", en: "Turn on online AI" }));
  const no = el("button", "btn", t({ vi: "Không, chơi trên máy thôi", en: "No, keep it on this device" }));
  const sync = () => (yes.disabled = !boxes.every((b) => b.box.checked));
  for (const b of boxes) b.box.onchange = sync;
  sync();
  const finish = (ai: boolean) => {
    consent.set(ai);
    close();
    onDone();
  };
  yes.onclick = () => finish(true);
  no.onclick = () => finish(false);
  const bar = el("div", "dlg-actions");
  bar.append(no, yes);
  card.append(el("h1", "", t({ vi: "Dành cho cha mẹ", en: "For parents" })), ...CONSENT.map((c) => el("p", "", t(c))), ...boxes.map((b) => b.label), bar);
}

/** After every two stories: a good moment to stop, and something kind to do offline. */
export function showBreak(host: HTMLElement, tip: Text, onMore: () => void): void {
  const { card, close } = overlay(host);
  const lines: Text[] = [
    { vi: "Em đã nghĩ thật nhiều rồi! Mình nghỉ mắt một chút nhé.", en: "You've done a lot of thinking! Let's rest our eyes for a while." },
    tip,
  ];
  const rest = el("button", "btn btn-primary btn-big", `🌙 ${t({ vi: "Em nghỉ đây", en: "Take a break" })}`);
  const more = el("button", "btn", t({ vi: "Chơi thêm một chút", en: "Play a little more" }));
  const bar = el("div", "dlg-actions break-actions");
  bar.append(rest, more);
  card.append(el("div", "title-sprout", "🌱"), el("h1", "", t({ vi: "Nghỉ một chút nhé!", en: "Time for a break!" })), ...lines.map((l) => el("p", "", t(l))), bar);
  const resume = () => {
    speech.stop();
    close();
    onMore();
  };
  more.onclick = resume;
  rest.onclick = () => {
    const back = el("button", "btn", t({ vi: "Em quay lại rồi", en: "I'm back" }));
    back.onclick = resume;
    card.replaceChildren(
      el("div", "title-sprout", "🌙"),
      el("h1", "", t({ vi: "Hẹn gặp lại em!", en: "See you later!" })),
      el("p", "", t({ vi: "Khu phố vẫn ở đây đợi em. Em có thể tắt máy rồi.", en: "The village will be here. You can turn the screen off now." })),
      el("p", "title-intro", t(tip)),
      back,
    );
  };
  if (speech.auto()) speech.say(...lines.map((l) => t(l)));
}
