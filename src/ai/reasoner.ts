import type { Text } from "../i18n.js";
import type { Choice, Kind, Scenario, Value } from "../content/scenarios.js";

/**
 * The companion's brain. Local, deterministic and explainable: every line it says
 * comes from scenario data plus simple rules, so a teacher can read why it said it.
 * An LLM-backed reasoner can implement the same interface later.
 */
export interface Reasoner {
  /** Read a child's free-text idea and match it to the closest choice, if any. */
  classifyIdea(scenario: Scenario, text: string): IdeaReading;
  /** Reply to a feeling chip in the Socratic step. Never says "wrong". */
  reflectFeeling(step: "observe" | "golden", feeling: Feeling, scenario: Scenario, choice: Choice): Text;
  /** Open reasoning: the visible chain of thought shown to the child. */
  reasoningChain(scenario: Scenario, choice: Choice): ReasonStep[];
  /** Look at the child's "why" and name the kind of thinking it shows. */
  evaluateWhy(text: string, scenario: Scenario, choice: Choice, cardValues?: Value[]): WhyReading;
}

export type Feeling = "happy" | "sad" | "surprised" | "lonely" | "upset" | "unsure";

export interface IdeaReading {
  choice: Choice | null;
  /** The custom idea, as a synthetic choice, when nothing matched. */
  kind: Kind | "unknown";
  matched: string[];
}

export interface ReasonStep {
  icon: string;
  label: Text;
  text: Text;
}

export type Growth = "seed" | "sprout" | "bloom";

export interface WhyReading {
  values: Value[];
  perspective: boolean;
  growth: Growth;
  feedback: Text;
}

export const FEELINGS: Array<{ id: Feeling; emoji: string; label: Text }> = [
  { id: "happy", emoji: "😊", label: { vi: "Vui", en: "Happy" } },
  { id: "sad", emoji: "😢", label: { vi: "Buồn", en: "Sad" } },
  { id: "surprised", emoji: "😮", label: { vi: "Ngạc nhiên", en: "Surprised" } },
  { id: "lonely", emoji: "😔", label: { vi: "Cô đơn", en: "Lonely" } },
  { id: "upset", emoji: "😣", label: { vi: "Bực bội", en: "Upset" } },
  { id: "unsure", emoji: "🤔", label: { vi: "Chưa chắc", en: "Not sure" } },
];

export const VALUE_NAMES: Record<Value, Text & { emoji: string }> = {
  empathy: { vi: "thấu cảm", en: "empathy", emoji: "💗" },
  respect: { vi: "lễ phép, kính trọng", en: "respect", emoji: "🙇" },
  honesty: { vi: "trung thực", en: "honesty", emoji: "🌟" },
  fairness: { vi: "công bằng, chia sẻ", en: "fairness and sharing", emoji: "⚖️" },
  responsibility: { vi: "trách nhiệm", en: "responsibility", emoji: "🛠️" },
  care: { vi: "quan tâm, giúp đỡ", en: "caring and helping", emoji: "🤲" },
};

/** Lowercase, strip Vietnamese diacritics, collapse spaces. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Whole-word (or whole-phrase) search. Returns the index or -1. */
function findPhrase(haystack: string, phrase: string): number {
  const padded = ` ${haystack} `;
  const i = padded.indexOf(` ${phrase} `);
  return i < 0 ? -1 : i;
}

const VALUE_WORDS: Record<Value, string[]> = {
  empathy: [
    "buon", "vui", "cam thay", "cam xuc", "thay sao", "dau", "co don", "tui than", "thuong", "ton thuong", "lo lang", "so hai",
    "sad", "happy", "feel", "feels", "feeling", "hurt", "lonely", "upset", "scared", "worried", "cry",
  ],
  respect: [
    "le phep", "kinh trong", "ton trong", "lon tuoi", "nguoi lon", "ong ba", "bo me", "cung kinh", "vo le", "lich su",
    "respect", "polite", "elder", "elders", "older", "grandpa", "grandma", "parents", "rude", "manners",
  ],
  honesty: ["noi that", "trung thuc", "noi doi", "that tha", "nhan loi", "tin", "tin tuong", "truth", "honest", "lie", "lying", "trust", "admit"],
  fairness: ["chia", "chia se", "cong bang", "cua ban", "cua nguoi khac", "thay phien", "luot", "moi nguoi", "share", "sharing", "fair", "turn", "turns", "theirs", "everyone"],
  responsibility: ["trach nhiem", "sua", "don", "xin loi", "lam lai", "giup", "responsible", "fix", "clean", "sorry", "my job", "own it", "help"],
  care: ["quan tam", "giup do", "an ui", "bao ve", "cham soc", "yeu thuong", "care", "caring", "comfort", "protect", "look after", "kind", "love"],
};

const PERSPECTIVE_WORDS = [
  "neu minh", "neu em", "neu con", "neu chau", "neu to", "minh cung", "em cung", "dat minh", "vi tri",
  "if i", "if i were", "if it was me", "me too", "i would", "i'd", "in their shoes", "how they feel",
];

export class LocalReasoner implements Reasoner {
  classifyIdea(scenario: Scenario, text: string): IdeaReading {
    let rest = normalize(text);
    if (!rest) return { choice: null, kind: "unknown", matched: [] };

    // Longest keyword first, and consume what matched, so "khong chao" beats "chao".
    const pairs = scenario.choices
      .flatMap((choice) => choice.keywords.map((kw) => ({ kw: normalize(kw), choice })))
      .sort((a, b) => b.kw.length - a.kw.length);

    const score = new Map<string, number>();
    const matched: string[] = [];
    for (const { kw, choice } of pairs) {
      const at = findPhrase(rest, kw);
      if (at < 0) continue;
      score.set(choice.id, (score.get(choice.id) ?? 0) + kw.length);
      matched.push(kw);
      const padded = ` ${rest} `;
      rest = (padded.slice(0, at) + " ".repeat(kw.length + 2) + padded.slice(at + kw.length + 2)).trim();
    }

    let best: Choice | null = null;
    let bestScore = 0;
    for (const choice of scenario.choices) {
      const s = score.get(choice.id) ?? 0;
      if (s > bestScore) {
        best = choice;
        bestScore = s;
      }
    }
    return { choice: best, kind: best ? best.kind : "unknown", matched };
  }

  reflectFeeling(step: "observe" | "golden", feeling: Feeling, scenario: Scenario, choice: Choice): Text {
    const name = scenario.npc.name;
    const went = choice.kind === "ethical" ? "good" : "hard";

    if (step === "observe") {
      if (feeling === "unsure") {
        return {
          vi: `Không sao cả. Mình cùng nhìn lại nhé: ${choice.reaction.vi}`,
          en: `That's okay. Let's look again together: ${choice.reaction.en}`,
        };
      }
      const matches =
        (went === "good" && feeling === "happy") || (went === "hard" && feeling !== "happy");
      if (matches) {
        return {
          vi: `Em quan sát tinh lắm! Mầm cũng thấy vậy: ${choice.feel.vi}`,
          en: `Great noticing! Sprout saw that too: ${choice.feel.en}`,
        };
      }
      return {
        vi: `Hừm, mình nhìn kỹ gương mặt ${name.vi} thêm chút nữa nhé. ${choice.reaction.vi} Có lẽ ${choice.feel.vi.charAt(0).toLowerCase()}${choice.feel.vi.slice(1)}`,
        en: `Hmm, let's look a little closer at ${name.en}'s face. ${choice.reaction.en} Maybe ${choice.feel.en.charAt(0).toLowerCase()}${choice.feel.en.slice(1)}`,
      };
    }

    // Golden Rule: there is no wrong feeling about yourself. Validate, then bridge.
    const bridge: Record<Feeling, Text> = {
      happy: {
        vi: "Ồ, em thấy vui à? Có thể em là người rất dễ tính! Nhưng nhiều người sẽ thấy buồn đấy. Mỗi người cảm nhận khác nhau, nên mình hãy nhẹ nhàng với nhau.",
        en: "Oh, you'd feel happy? Maybe you're very easy-going! But many people would feel sad. Everyone feels things differently, so let's be gentle with each other.",
      },
      sad: { vi: "Đúng rồi, em sẽ buồn. Vậy {npc} cũng có thể buồn giống em.", en: "Right, you'd feel sad. So {npc} might feel sad just like you." },
      surprised: { vi: "Ừ, bất ngờ và hơi hụt hẫng nhỉ. {npc} cũng có thể thấy như vậy.", en: "Yes, surprised and a bit let down. {npc} might feel that way too." },
      lonely: { vi: "Cô đơn là cảm giác khó chịu lắm. {npc} cũng có thể thấy cô đơn.", en: "Lonely is a hard feeling. {npc} might feel lonely too." },
      upset: { vi: "Bực bội là bình thường. {npc} cũng có thể thấy bực như em.", en: "Feeling upset is normal. {npc} might feel upset like you." },
      unsure: { vi: "Chưa chắc cũng không sao. Thử nhắm mắt tưởng tượng mình là {npc} nhé.", en: "Not sure is okay. Try closing your eyes and imagining you are {npc}." },
    };
    const b = bridge[feeling];
    return { vi: b.vi.split("{npc}").join(name.vi), en: b.en.split("{npc}").join(name.en) };
  }

  reasoningChain(scenario: Scenario, choice: Choice): ReasonStep[] {
    const npc = scenario.npc.name;
    const steps: ReasonStep[] = [
      { icon: "👀", label: { vi: "Mầm thấy", en: "What I saw" }, text: choice.reaction },
      { icon: "💗", label: { vi: `${npc.vi} có thể thấy`, en: `How ${npc.en} may feel` }, text: choice.feel },
      { icon: "💭", label: { vi: "Người khác có thể nghĩ", en: "What others may think" }, text: choice.think },
      { icon: "🌱", label: { vi: "Lần sau thì sao", en: "What happens next time" }, text: choice.bond },
    ];

    if (choice.kind !== "ethical") {
      steps.push({ icon: "🔁", label: { vi: "Đổi chỗ thử xem", en: "Swap places" }, text: scenario.golden });
    }
    if (scenario.npc.older) {
      steps.push({
        icon: "🧓",
        label: { vi: "Vì người ấy lớn tuổi hơn", en: "Because they are older" },
        text: {
          vi: `${npc.vi} lớn tuổi hơn em. Người lớn đã chăm lo, dạy dỗ con cháu rất lâu, nên mình thể hiện sự kính trọng bằng lời nói và cử chỉ.`,
          en: `${npc.en} is older than you. Older people have cared for children for a long time, so we show respect with our words and actions.`,
        },
      });
    }
    steps.push({
      icon: "📜",
      label: { vi: "Ông bà xưa dạy (Đệ Tử Quy)", en: "Old wisdom (Đệ Tử Quy)" },
      text: { vi: `“${scenario.dtq.han}” — ${scenario.dtq.meaning.vi}`, en: `“${scenario.dtq.han}” — ${scenario.dtq.meaning.en}` },
    });
    steps.push({
      icon: "🌈",
      label: { vi: "Có nhiều cách tốt", en: "There are many kind ways" },
      text: {
        vi: scenario.ways.map((w) => `• ${w.vi}`).join("\n"),
        en: scenario.ways.map((w) => `• ${w.en}`).join("\n"),
      },
    });
    return steps;
  }

  evaluateWhy(text: string, scenario: Scenario, choice: Choice, cardValues: Value[] = []): WhyReading {
    const norm = normalize(text);
    const found = new Set<Value>(cardValues);
    for (const [value, words] of Object.entries(VALUE_WORDS) as Array<[Value, string[]]>) {
      if (words.some((w) => findPhrase(norm, w) >= 0)) found.add(value);
    }
    const perspective = PERSPECTIVE_WORDS.some((w) => findPhrase(norm, w) >= 0);
    if (perspective) found.add("empathy");

    const values = [...found];
    const depth = values.length + (perspective ? 1 : 0);
    const growth: Growth = depth === 0 ? "seed" : depth === 1 ? "sprout" : "bloom";

    const named = values.map((v) => `${VALUE_NAMES[v].emoji} ${VALUE_NAMES[v].vi}`).join(", ");
    const namedEn = values.map((v) => `${VALUE_NAMES[v].emoji} ${VALUE_NAMES[v].en}`).join(", ");

    let feedback: Text;
    if (growth === "seed") {
      feedback = {
        vi: `Cảm ơn em đã chia sẻ! Lần tới, thử nghĩ xem ${scenario.npc.name.vi} cảm thấy thế nào nhé — đó là hạt giống của lòng thấu cảm. 🌰`,
        en: `Thanks for sharing! Next time, try thinking about how ${scenario.npc.name.en} feels — that's the seed of empathy. 🌰`,
      };
    } else {
      const perspectiveNote: Text = perspective
        ? { vi: " Em còn biết đặt mình vào vị trí người khác — đúng là Quy tắc Vàng!", en: " You even put yourself in someone else's shoes — that's the Golden Rule!" }
        : { vi: "", en: "" };
      feedback = {
        vi: `Mầm thấy trong suy nghĩ của em có: ${named}.${perspectiveNote.vi} ${growth === "bloom" ? "Suy nghĩ của em đã nở hoa! 🌸" : "Một mầm non đang lớn! 🌱"}`,
        en: `Sprout can see in your thinking: ${namedEn}.${perspectiveNote.en} ${growth === "bloom" ? "Your thinking is in full bloom! 🌸" : "A little sprout is growing! 🌱"}`,
      };
    }
    if (choice.kind !== "ethical" && growth !== "seed") {
      feedback = {
        vi: `${feedback.vi} Hiểu được điều này là bước đầu để sửa sai rồi đấy.`,
        en: `${feedback.en} Understanding this is the first step to making it right.`,
      };
    }
    return { values, perspective, growth, feedback };
  }
}

/** Build a choice from a child's free idea that matched nothing, so the loop still runs. */
export function customChoice(scenario: Scenario, idea: string): Choice {
  const npc = scenario.npc.name;
  return {
    id: "custom",
    emoji: "✏️",
    label: { vi: idea, en: idea },
    kind: "partial",
    keywords: [],
    reaction: { vi: `${npc.vi} chăm chú nhìn em, chờ xem em làm gì.`, en: `${npc.en} watches you, curious about what you'll do.` },
    mood: "neutral",
    feel: { vi: `Mầm chưa chắc ${npc.vi} sẽ thấy thế nào. Mình cùng nghĩ nhé!`, en: `Sprout isn't sure how ${npc.en} will feel. Let's think together!` },
    think: {
      vi: "Ý tưởng mới rất đáng quý! Hãy tự hỏi: cách này có làm người kia vui và thấy được tôn trọng không?",
      en: "New ideas are great! Ask yourself: will this make the other person happy and feel respected?",
    },
    bond: {
      vi: "Nếu cách của em xuất phát từ sự quan tâm, mọi người sẽ cảm nhận được.",
      en: "If your idea comes from caring, people will feel it.",
    },
  };
}
