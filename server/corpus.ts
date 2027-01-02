import { SCENARIOS } from "../src/content/scenarios.js";

/**
 * What Mam may look up. Plain data, so a teacher can read, correct or remove any entry
 * without touching the model. Filtered on purpose: Đệ Tử Quy lines that ask for unquestioning
 * obedience are left out (Shek & Law, 2020). `moet` entries are short paraphrases of Grade 1–3
 * Đạo đức topics (MOET, 2018), not quotations, and should be reviewed by a teacher.
 */
export interface Passage {
  id: string;
  source: "dtq" | "moet" | "casel" | "scenario";
  vi: string;
  en: string;
  /** Original Hán-Việt line, for dtq only. Always shown word for word. */
  han?: string;
  grade?: 1 | 2 | 3;
  /** Scenarios this passage is written for. */
  scenarios?: string[];
}

const dtqFromScenes: Passage[] = [...new Map(SCENARIOS.map((s) => [s.dtq.han, s])).values()].map((s) => ({
  id: `dtq-${s.id}`,
  source: "dtq",
  han: s.dtq.han,
  vi: s.dtq.meaning.vi,
  en: s.dtq.meaning.en,
  scenarios: SCENARIOS.filter((x) => x.dtq.han === s.dtq.han).map((x) => x.id),
}));

const dtqExtra: Passage[] = [
  { id: "dtq-ask-yourself", source: "dtq", han: "Tương gia nhân, tiên vấn kỷ; kỷ bất dục, tức tốc dĩ.", vi: "Trước khi làm gì với người khác, hãy hỏi mình trước; nếu mình không muốn vậy thì dừng lại ngay.", en: "Before you do something to others, ask yourself first; if you would not want it, stop at once." },
  { id: "dtq-trust", source: "dtq", han: "Phàm xuất ngôn, tín vi tiên.", vi: "Khi nói ra điều gì, chữ tín là trước hết.", en: "Whenever you speak, being trustworthy comes first." },
  { id: "dtq-siblings", source: "dtq", han: "Huynh đạo hữu, đệ đạo cung.", vi: "Anh chị thì thân thiện với em, em thì tôn trọng anh chị.", en: "Older siblings are friendly to younger ones; younger ones are respectful to older ones." },
  { id: "dtq-possessions", source: "dtq", han: "Tài vật khinh, oán hà sinh.", vi: "Coi nhẹ của cải đồ đạc thì giận hờn không sinh ra.", en: "When we do not cling to things, resentment does not grow." },
  { id: "dtq-shortcomings", source: "dtq", han: "Nhân hữu đoản, thiết mạc yết.", vi: "Người khác có điểm chưa tốt thì đừng đem ra chê cười.", en: "When others have a weak point, do not expose it or mock it." },
  { id: "dtq-good-example", source: "dtq", han: "Kiến nhân thiện, tức tư tề.", vi: "Thấy người khác làm điều tốt thì nghĩ cách làm theo.", en: "When you see someone do good, think about doing the same." },
];

const moet: Passage[] = [
  { id: "moet-1-family", source: "moet", grade: 1, vi: "Quan tâm, chăm sóc người thân trong gia đình: hỏi thăm, giúp việc vừa sức, lễ phép với ông bà, cha mẹ, anh chị.", en: "Caring for family: asking how they are, helping with small jobs, being polite to grandparents, parents and older siblings." },
  { id: "moet-1-honesty", source: "moet", grade: 1, vi: "Thật thà: không nói dối, không tự ý lấy đồ của người khác, biết nhận lỗi.", en: "Honesty: not lying, not taking others' things without asking, owning up to mistakes." },
  { id: "moet-1-self", source: "moet", grade: 1, vi: "Tự giác làm việc của mình ở nhà và ở trường, không đợi nhắc nhở.", en: "Doing your own jobs at home and school without being reminded." },
  { id: "moet-1-safety", source: "moet", grade: 1, vi: "Phòng tránh tai nạn, thương tích: cẩn thận với vật sắc nhọn, khi có người bị đau thì gọi người lớn.", en: "Avoiding accidents and injury: be careful with sharp things; if someone is hurt, get a grown-up." },
  { id: "moet-2-friends", source: "moet", grade: 2, vi: "Kính trọng thầy cô và yêu quý bạn bè: giúp đỡ, chia sẻ, không trêu chọc bạn.", en: "Respecting teachers and valuing friends: helping, sharing and not teasing." },
  { id: "moet-2-fix", source: "moet", grade: 2, vi: "Nhận lỗi và sửa lỗi: dám nói ra, xin lỗi và làm điều gì đó để sửa.", en: "Admitting and fixing mistakes: saying it, apologising and doing something to put it right." },
  { id: "moet-2-feelings", source: "moet", grade: 2, vi: "Thể hiện cảm xúc bản thân: gọi tên cảm xúc và bày tỏ sao cho không làm tổn thương người khác.", en: "Showing feelings: naming them and expressing them without hurting others." },
  { id: "moet-2-help", source: "moet", grade: 2, vi: "Tìm kiếm sự hỗ trợ: khi gặp khó khăn ở nhà, ở trường hay nơi công cộng thì nhờ người lớn tin cậy.", en: "Seeking support: when something is hard at home, school or outside, ask a trusted grown-up." },
  { id: "moet-2-public", source: "moet", grade: 2, vi: "Tuân thủ quy định nơi công cộng: giữ trật tự, giữ vệ sinh, không làm phiền người khác.", en: "Following rules in public places: staying orderly, keeping clean and not disturbing others." },
  { id: "moet-3-neighbours", source: "moet", grade: 3, vi: "Quan tâm hàng xóm láng giềng: chào hỏi, giúp đỡ, không gây ồn khi người khác nghỉ ngơi.", en: "Caring about neighbours: greeting, helping and not making noise when others rest." },
  { id: "moet-3-promise", source: "moet", grade: 3, vi: "Giữ lời hứa: đã hứa thì cố gắng làm, không làm được thì nói rõ và xin lỗi.", en: "Keeping promises: try to do what you promised; if you cannot, explain and say sorry." },
  { id: "moet-3-conflict", source: "moet", grade: 3, vi: "Xử lí bất hoà với bạn bè: bình tĩnh, lắng nghe, nói chuyện để cùng tìm cách giải quyết.", en: "Handling disagreements with friends: stay calm, listen and talk to find a way together." },
];

const casel: Passage[] = [
  { id: "casel-social-awareness", source: "casel", vi: "Nhận thức xã hội: đặt mình vào vị trí của người khác và thấu cảm.", en: "Social awareness: taking someone else's perspective and empathising." },
  { id: "casel-relationship", source: "casel", vi: "Kĩ năng quan hệ: giao tiếp rõ ràng, hợp tác, đề nghị và nhận sự giúp đỡ.", en: "Relationship skills: communicating clearly, cooperating, offering and seeking help." },
  { id: "casel-self-management", source: "casel", vi: "Tự quản lí: dừng lại và bình tĩnh trước khi hành động.", en: "Self-management: pausing and calming down before acting." },
  { id: "casel-decisions", source: "casel", vi: "Quyết định có trách nhiệm: nghĩ xem việc mình làm ảnh hưởng đến ai.", en: "Responsible decisions: thinking about who our actions affect." },
];

const scenes: Passage[] = SCENARIOS.map((s) => ({
  id: `scene-${s.id}`,
  source: "scenario",
  vi: `${s.title.vi}. ${s.lesson.vi} ${s.ways.map((w) => w.vi).join(" ")}`,
  en: `${s.title.en}. ${s.lesson.en} ${s.ways.map((w) => w.en).join(" ")}`,
  scenarios: [s.id],
}));

export const CORPUS: Passage[] = [...dtqFromScenes, ...dtqExtra, ...moet, ...casel, ...scenes];
