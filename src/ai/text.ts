/** Lowercase, strip Vietnamese diacritics, collapse spaces. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Whole-word (or whole-phrase) search. Returns the index or -1. */
export function findPhrase(haystack: string, phrase: string): number {
  return ` ${haystack} `.indexOf(` ${phrase} `);
}

/** Split into clauses, so "not laugh, help" does not read as "not help". */
export function clauses(text: string): string[] {
  return text
    .split(/[.,;:!?\n]+/)
    .flatMap((part) => normalize(part).split(/ (?:but|and|then|so|nhung|ma|roi|va) /))
    .map((c) => c.trim())
    .filter(Boolean);
}

const NEGATORS = new Set([
  "khong", "ko", "kg", "khg", "hong", "chang", "chua",
  "not", "don't", "dont", "won't", "wont", "can't", "cant", "cannot", "never", "didn't", "didnt", "refuse",
]);
/** Words that may stand between "not" and the action it negates. */
const FILLERS = new Set([
  "bao", "gio", "muon", "them", "can", "phai", "he", "duoc", "dam", "thich", "nen", "se", "di", "co",
  "want", "to", "going", "gonna", "ever", "really", "even", "need", "have", "like", "be", "say", "would", "will",
]);

/** True when the words just before `at` negate what follows ("em khong muon ..."). */
export function negatedAt(haystack: string, at: number): boolean {
  const before = ` ${haystack} `.slice(0, at).split(" ").filter(Boolean);
  for (let i = before.length - 1; i >= 0; i--) {
    if (NEGATORS.has(before[i]!)) return true;
    if (!FILLERS.has(before[i]!)) return false;
  }
  return false;
}
