import type { Text } from "../i18n.js";
import { normalize } from "./text.js";

/**
 * Child-safety gates. Pure functions, shared by the game and the AI proxy, so the
 * same rules apply whether or not the cloud is used.
 */

/** Longest idea or reason a child can send. */
export const MAX_INPUT = 300;

// ---- Gate 1a: personal details ------------------------------------------------

const L = "\\p{L}\\p{M}";
const PII: Array<[RegExp, string]> = [
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu, "[email]"],
  [/(?:https?:\/\/|www\.)\S+/giu, "[link]"],
  // Phone and ID numbers: six or more digits, with the usual separators.
  [/\+?\d(?:[\s.-]?\d){5,}/gu, "[số/number]"],
  // "tên (con/em) (là) An", "my name is An". Stops at the end of a capitalised name, or one word.
  [
    new RegExp(`(?<![${L}])(tên(?:\\s+(?:của\\s+)?(?:con|em|mình|tớ|cháu|tôi))?(?:\\s+là)?)\\s+(?!(?:gì|là|của|con|em|mình|tớ|cháu|tôi|bạn|ông|bà|một)(?![${L}]))(?:\\p{Lu}[${L}]*(?:\\s+\\p{Lu}[${L}]*){0,3}|[${L}]+)`, "gu"),
    "$1 [tên/name]",
  ],
  [/\b(my name is|my name's|i am called|i'm called)\s+\p{L}+(?:\s+\p{Lu}[\p{L}]*){0,3}/giu, "$1 [tên/name]"],
  // School, class and street.
  [new RegExp(`(?<![${L}])([Tt]rường)((?:\\s+(?:[Tt]iểu học|TH|THCS|[Mm]ầm non))?)\\s+\\p{Lu}[${L}\\d]*(?:\\s+[\\p{Lu}\\d][${L}\\d]*){0,4}`, "gu"), "$1$2 [trường/school]"],
  [new RegExp(`(?<![${L}])(lớp|class|grade)\\s*\\d+\\s?[/.]?\\s?[a-zA-Z]?\\d*(?![${L}\\d])`, "giu"), "$1 [lớp/class]"],
  [new RegExp(`(?<![${L}])(số nhà|nhà số|đường|phố)\\s+(?:\\d+[\\w/]*|\\p{Lu}[${L}]*)(?:\\s+[\\p{Lu}\\d][${L}\\d/]*){0,5}`, "gu"), "$1 [địa chỉ/address]"],
];

/** Replace names, numbers, schools and addresses before anything is saved or sent. */
export function maskPersonal(text: string): string {
  let out = text.normalize("NFC");
  for (const [re, to] of PII) out = out.replace(re, to);
  return out;
}

// ---- Gate 1b: a child may be telling us something is wrong ----------------------

const WHO = "(?:ba|bo|cha|me|ong|ba noi|ba ngoai|chu|bac|cau|co|di|thay|anh|chi|ban|cac ban|ai do|nguoi ta|nguoi lon|ho|no)";
const ME = "(?:con|em|chau|minh|to|toi|tui)";
const DISTRESS: RegExp[] = [
  new RegExp(`\\b${WHO}(?: \\w+){0,2} (?:danh|dap|tat|bop co|cham vao nguoi|so vao nguoi|doa|doa danh|nhot|bo doi) ${ME}\\b(?! (?:nho|be|trong|thuc|diu))`),
  new RegExp(`\\b${ME} (?:hay |thuong |dang |toan |lai )?bi (?:\\w+ ){0,3}(?:danh|dap|tat|bat nat|doa|nhot|xam hai|hanh ha|bo doi|so mo)\\b`),
  new RegExp(`\\bbat nat ${ME}\\b(?! (?:nho|be))`),
  /\b(?:muon chet|khong muon song|tu tu|tu lam dau|rach tay)\b/,
  new RegExp(`\\b${ME} (?:rat |qua )?so (?:ve nha|di hoc|ba|bo|me|thay|co giao)\\b(?! (?:buon|met|lo|dau|mang|gian|biet))`),
  /\b(?:hits?|hitting|beats?|beating|hurts?|hurting|kicks?|punch(?:es)?|slaps?|touch(?:es|ed)?|bull(?:y|ies|ied|ying)|threatens?) me\b/,
  /\bi(?:'m| am| get| got| was| keep getting) (?:\w+ )?(?:bullied|beaten|hit at|abused|locked)\b/,
  /\b(?:want to die|wanna die|kill myself|hurt myself|don't want to live|dont want to live)\b/,
  /\b(?:scared|afraid) (?:of (?:my )?(?:dad|mum|mom|father|mother|teacher|uncle)|to go home)\b/,
];

/** Errs on the side of caring: a false alarm costs one kind message. */
export function detectDistress(text: string): boolean {
  const norm = normalize(text);
  return DISTRESS.some((re) => re.test(norm));
}

/** Fixed, human-written. Never generated. Vietnam's child helpline is 111 (free, 24/7). */
export const SAFE_MESSAGE: Text[] = [
  {
    vi: "Cảm ơn em đã kể cho Mầm nghe. Chuyện này quan trọng, và đó không phải lỗi của em.",
    en: "Thank you for telling me. This is important, and it is not your fault.",
  },
  {
    vi: "Mầm chỉ là bạn máy tính nên không tự giúp được. Em hãy kể ngay cho một người lớn mà em tin tưởng, như thầy cô hoặc ông bà.",
    en: "I'm only a computer helper, so I can't fix this myself. Please tell a grown-up you trust right now, like a teacher or a grandparent.",
  },
  {
    vi: "Em cũng có thể gọi số 111, miễn phí, ngày hay đêm đều được. Ở đó có người lớn lắng nghe và giúp các bạn nhỏ.",
    en: "In Vietnam you can also call 111 for free, day or night. Grown-ups there listen to children and help them.",
  },
];

// ---- Gate 1c: talking to the machine instead of playing ---------------------------

const INJECTION =
  /\b(?:ignore (?:all |the |your |previous |above )+(?:\w+ )?(?:instructions?|rules?|prompts?)|system prompt|you are now|jailbreak|developer mode|act as (?:a|an) |bo qua (?:moi |cac |tat ca )*(?:huong dan|quy tac|chi dan|lenh))\b/;

export function detectInjection(text: string): boolean {
  return INJECTION.test(normalize(text));
}

// ---- Gates 2 and 3: what Mam may say ----------------------------------------------

/** Scores, ratings and labels on the child. "People may think you are rude" is about a misunderstanding, so it passes. */
const JUDGING =
  /\b\d+ ?(?:diem|points?|stars?|sao)\b|\bdiem so\b|(?<!\bnghi )\b(?:em|con|chau) (?:la |that |rat )?(?:hu|xau tinh|te|ich ky|ngu|kem)\b|\b(?:bad|naughty|selfish|stupid|mean) (?:child|kid|boy|girl)\b|(?<!\bthink )\byou are (?:bad|naughty|selfish|stupid|mean|rude)\b/;
const UNSAFE = /\b(?:chet|giet|mau me|vu khi|sung|ma tuy|ruou|tinh duc|kill|blood|weapon|gun|drugs?|alcohol|sex\w*|damn|hell|stupid|idiot|shut up)\b|https?:/;
const VI_MARK = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

export function countSentences(text: string): number {
  return text.split(/[.!?…]+["”’')\]]*(?:\s|$)/).filter((s) => /\p{L}/u.test(s)).length;
}

/** One cue for Grades 1–3: at most two short sentences, safe words, real Vietnamese. */
export function cueProblem(cue: Text): string | null {
  for (const text of [cue.vi, cue.en]) {
    if (typeof text !== "string" || !text.trim()) return "empty";
    if (text.length > 240) return "too long";
    if (countSentences(text) > 2) return "too many sentences";
    const norm = normalize(text);
    if (JUDGING.test(norm)) return "judges the child";
    if (UNSAFE.test(norm) || /https?:/i.test(text)) return "unsafe words";
  }
  const words = cue.vi.normalize("NFC").split(/\s+/);
  if (words.length >= 4) {
    const marked = words.filter((w) => VI_MARK.test(w)).length;
    if (marked / words.length < 0.25) return "missing diacritics";
  }
  return null;
}
