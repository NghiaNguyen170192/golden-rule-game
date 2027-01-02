export type Lang = "vi" | "en";
export interface Text {
  vi: string;
  en: string;
}

const store: Pick<Storage, "getItem" | "setItem"> =
  typeof localStorage !== "undefined" ? localStorage : { getItem: () => null, setItem: () => {} };
let current: Lang = (store.getItem("grv:lang") as Lang) || "vi";
const listeners = new Set<() => void>();

export function lang(): Lang {
  return current;
}

export function setLang(next: Lang): void {
  current = next;
  store.setItem("grv:lang", next);
  for (const fn of listeners) fn();
}

export function onLangChange(fn: () => void): void {
  listeners.add(fn);
}

/** Pick the current language, filling {name}-style slots. */
export function t(text: Text, vars: Record<string, string> = {}): string {
  let out = text[current];
  for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(v);
  return out;
}

export const UI = {
  title: { vi: "Ngôi Nhà Nhỏ & Khu Phố Ấm Áp", en: "Little House & Warm Village" },
  subtitle: {
    vi: "Đi dạo quanh xóm. Lại gần mọi người để trò chuyện nhé!",
    en: "Walk around the village. Go near people to talk!",
  },
  controls: {
    vi: "Di chuyển: phím mũi tên / WASD, hoặc bấm vào chỗ muốn đến",
    en: "Move: arrow keys / WASD, or click where you want to go",
  },
  start: { vi: "Bắt đầu chơi", en: "Start playing" },
  journal: { vi: "Nhật ký Trí Tuệ", en: "Wisdom Journal" },
  journalEmpty: {
    vi: "Chưa có trang nào. Hãy đi gặp mọi người trong xóm nhé!",
    en: "No pages yet. Go and meet people in the village!",
  },
  close: { vi: "Đóng", en: "Close" },
  next: { vi: "Tiếp", en: "Next" },
  ownIdea: { vi: "Ý của em…", en: "My own idea…" },
  ownIdeaPlaceholder: { vi: "Em sẽ làm gì? Viết vào đây… (đừng viết tên thật nhé)", en: "What would you do? Type here… (no real names, please)" },
  whyPlaceholder: { vi: "Vì sao em nghĩ vậy? (có thể bỏ trống)", en: "Why do you think so? (optional)" },
  readAloud: { vi: "Đọc to", en: "Read aloud" },
  noVoice: { vi: "Máy này chưa có giọng đọc tiếng Việt.", en: "This device has no English voice." },
  speak: { vi: "Nói", en: "Speak" },
  listening: { vi: "Đang nghe…", en: "Listening…" },
  understood: { vi: "Em hiểu rồi", en: "I understand" },
  adults: { vi: "Cho phụ huynh & thầy cô", en: "For parents & teachers" },
  send: { vi: "Gửi", en: "Send" },
  companion: { vi: "Mầm", en: "Sprout" },
  thinking: { vi: "Mầm đang suy nghĩ…", en: "Sprout is thinking…" },
  fixNow: { vi: "Quay lại sửa ngay", en: "Go back and fix it" },
  later: { vi: "Để lát nữa", en: "Maybe later" },
  goodbye: { vi: "Tạm biệt!", en: "Bye for now!" },
  repaired: { vi: "đã sửa sai", en: "made it right" },
  youDid: { vi: "Em đã", en: "You chose" },
  youSaid: { vi: "Em nghĩ", en: "You thought" },
  lesson: { vi: "Bài học", en: "Lesson" },
  quizTitle: { vi: "Câu đố của Cây Hiền", en: "Kindness Tree riddles" },
  quizStart: { vi: "Bắt đầu", en: "Let's go" },
  quizNext: { vi: "Câu tiếp", en: "Next riddle" },
  quests: { vi: "Nhiệm vụ", en: "Quests" },
  guide: { vi: "Gợi ý", en: "Next" },
  guideOff: { vi: "Chỉ đường: tắt", en: "Route: off" },
  allDone: { vi: "Em đã đi hết xóm rồi! 🎉", en: "You've done everything in the village! 🎉" },
  exit: { vi: "Thoát", en: "Exit" },
  blossoms: { vi: "Cây Hiền đã nở {n} bông hoa", en: "The Kindness Tree has {n} blossoms" },
  reset: { vi: "Chơi lại từ đầu", en: "Start over" },
  whyAsk: { vi: "Em nghĩ vì sao như vậy? Chọn một ý, hoặc tự viết nhé.", en: "Why do you think so? Pick one, or write your own." },
  skip: { vi: "Em chưa biết", en: "I'm not sure" },
} satisfies Record<string, Text>;
