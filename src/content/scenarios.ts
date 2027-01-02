import type { Text } from "../i18n.js";

/** Ethical, half-way (kind intent but missing something), unethical, or a new idea nobody has judged. */
export type Kind = "ethical" | "partial" | "unethical" | "open";
export type Mood = "happy" | "neutral" | "sad" | "surprised" | "sleepy";
export type Value = "empathy" | "respect" | "honesty" | "fairness" | "responsibility" | "care";

export interface Look {
  body: string;
  outfit: string;
  hair: string;
}

export interface NpcDef {
  id: string;
  name: Text;
  role: Text;
  look: Look;
  /** Tile coordinates on the village map. */
  tile: { x: number; y: number };
  scale: number;
  /** Older than the child. Drives the "greet elders" norm. */
  older: boolean;
  /** Emoji prop drawn next to the NPC. */
  prop?: string;
  startMood: Mood;
  /** Walks back and forth this many tiles. */
  wander?: number;
}

export interface Choice {
  id: string;
  emoji: string;
  label: Text;
  kind: Kind;
  /** Lowercase, no diacritics (đ → d). Used to read a child's own idea. */
  keywords: string[];
  /** What the NPC does or says right after. */
  reaction: Text;
  mood: Mood;
  /** How the other person may feel. */
  feel: Text;
  /** What people may think of the child because of this action. */
  think: Text;
  /** What it does to the relationship next time. */
  bond: Text;
}

export interface ReasonCard {
  label: Text;
  values: Value[];
}

export interface Scenario {
  id: string;
  npc: NpcDef;
  title: Text;
  /** Narration shown before the NPC speaks. */
  situation: Text;
  npcLine: Text;
  choices: Choice[];
  /** Socratic step 1: notice what happened. */
  observe: Text;
  /** Socratic step 2: Golden Rule perspective swap. */
  golden: Text;
  /** Socratic step 3: family / community norm. */
  norm: Text;
  normChips: Text[];
  dtq: { han: string; meaning: Text };
  /** Several kind ways. Open reasoning: more than one good answer. */
  ways: Text[];
  repair: Text;
  repairReaction: Text;
  reasonCards: ReasonCard[];
  lesson: Text;
}

const KID = { body: "humn_v01", outfit: "fstr_v02", hair: "dap1_v13" } satisfies Look;
export const PLAYER_LOOK: Look = KID;

export const SCENARIOS: Scenario[] = [
  {
    id: "grandpa-greeting",
    npc: {
      id: "grandpa",
      name: { vi: "Ông Tư", en: "Grandpa Tư" },
      role: { vi: "Ông hàng xóm, lớn tuổi hơn em", en: "Elderly neighbour, older than you" },
      look: { body: "humn_v04", outfit: "pfpn_v03", hair: "dap1_v01" },
      tile: { x: 11, y: 13 },
      scale: 2,
      older: true,
      prop: "🦯",
      startMood: "happy",
    },
    title: { vi: "Gặp ông trên đường", en: "Meeting Grandpa on the path" },
    situation: {
      vi: "Em đang vừa đi vừa chơi đồ chơi thì gặp ông Tư đang đi dạo. Ông nhìn em và mỉm cười.",
      en: "You are walking and playing with your toy when you meet Grandpa Tư on his walk. He looks at you and smiles.",
    },
    npcLine: { vi: "(Ông Tư mỉm cười nhìn em)", en: "(Grandpa Tư smiles at you)" },
    choices: [
      {
        id: "greet",
        emoji: "🙇",
        label: { vi: "Khoanh tay, cúi đầu: “Cháu chào ông ạ!”", en: "Fold my arms and bow: “Hello, Grandpa!”" },
        kind: "ethical",
        keywords: ["chao ong", "chao", "cui dau", "khoanh tay", "hoi tham", "hello", "greet", "bow", "good morning", "say hi to grandpa"],
        reaction: {
          vi: "Ông Tư cười tươi: “Ừ, cháu ngoan quá! Ông cho cháu quả ổi này nhé.”",
          en: "Grandpa Tư beams: “What a good child! Here, have a guava.”",
        },
        mood: "happy",
        feel: { vi: "Ông thấy vui và ấm lòng, như được cháu quan tâm.", en: "Grandpa feels happy and warm, like someone cares about him." },
        think: {
          vi: "Mọi người sẽ thấy em là bạn nhỏ lễ phép, biết kính trọng người lớn.",
          en: "People will see you as a polite child who respects older people.",
        },
        bond: {
          vi: "Lần sau gặp, ông sẽ vui mừng chào em trước. Lời chào nhỏ giữ mọi người gần nhau.",
          en: "Next time, Grandpa will happily greet you first. Small greetings keep people close.",
        },
      },
      {
        id: "hi-no-look",
        emoji: "👋",
        label: { vi: "Nói “Hi!” mà mắt vẫn nhìn đồ chơi", en: "Say “Hi!” while still looking at my toy" },
        kind: "partial",
        keywords: ["hi", "vay tay", "wave", "nhin do choi", "khong nhin"],
        reaction: { vi: "Ông Tư gật đầu, hơi ngập ngừng: “Ừ… chào cháu.”", en: "Grandpa Tư nods, a little unsure: “Oh… hello.”" },
        mood: "neutral",
        feel: {
          vi: "Ông thấy em thân thiện, nhưng chưa chắc em có thật sự để ý đến ông không.",
          en: "Grandpa sees you are friendly, but isn't sure you really noticed him.",
        },
        think: {
          vi: "Người lớn có thể nghĩ em chào cho có, vì mải chơi.",
          en: "Grown-ups may think you greeted just to get it over with, because you were busy playing.",
        },
        bond: {
          vi: "Nhìn vào mắt và chào rõ ràng sẽ làm lời chào ấm áp hơn nhiều.",
          en: "Looking at someone and greeting clearly makes it much warmer.",
        },
      },
      {
        id: "ignore",
        emoji: "🙈",
        label: { vi: "Lờ đi, đi thẳng qua", en: "Ignore him and walk past" },
        kind: "unethical",
        keywords: ["lo di", "lo ong", "=ke", "ke ong", "ke di", "bo qua", "di qua", "di thang", "khong chao", "im lang", "ignore", "walk past", "dont greet", "don't greet", "pretend"],
        reaction: { vi: "Nụ cười của ông Tư tắt dần. Ông nhìn xuống đất, lặng lẽ.", en: "Grandpa Tư's smile fades. He looks down quietly." },
        mood: "sad",
        feel: {
          vi: "Ông có thể thấy mình như vô hình, hoặc tự hỏi mình đã làm gì khiến em không vui.",
          en: "Grandpa may feel invisible, or wonder if he did something to upset you.",
        },
        think: {
          vi: "Ông, hay hàng xóm đang nhìn, có thể nghĩ em vô lễ, không lễ phép — dù thật ra em là bạn nhỏ ngoan chỉ đang mải chơi. Lờ đi khiến người khác hiểu lầm thái độ của mình.",
          en: "Grandpa, or neighbours watching, may think you are rude — even if you are really a kind child who was just busy. Ignoring makes people misjudge your attitude.",
        },
        bond: {
          vi: "Lần sau ông có thể không cười với em trước nữa. Khoảng cách giữa hai ông cháu sẽ xa dần.",
          en: "Next time Grandpa may not smile at you first. You and he may slowly drift apart.",
        },
      },
    ],
    observe: { vi: "Em có thấy gương mặt ông Tư không? Chuyện gì vừa xảy ra thế nhỉ?", en: "Did you see Grandpa Tư's face? What just happened?" },
    golden: {
      vi: "Nếu em chào một bạn mà bạn ấy không nhìn em, em sẽ thấy thế nào?",
      en: "If you said hello to a friend and they didn't look at you, how would you feel?",
    },
    norm: {
      vi: "Ở nhà mình, khi gặp ông bà hay người lớn tuổi, mình thường làm gì?",
      en: "At home, what do we usually do when we meet grandparents or older people?",
    },
    normChips: [
      { vi: "Khoanh tay chào ạ", en: "Fold arms and greet" },
      { vi: "Cười và chào thật rõ", en: "Smile and greet clearly" },
      { vi: "Hỏi thăm sức khỏe", en: "Ask how they are" },
    ],
    dtq: {
      han: "Lộ ngộ trưởng, tật xu ấp; trưởng vô ngôn, thoái cung lập.",
      meaning: {
        vi: "Gặp người lớn trên đường, hãy nhanh bước tới chào; nếu người lớn không nói gì, lùi lại đứng cung kính.",
        en: "When you meet an elder on the road, hurry forward and greet them; if they say nothing, step back and stand respectfully.",
      },
    },
    ways: [
      { vi: "Khoanh tay, cúi đầu: “Cháu chào ông ạ!”", en: "Fold your arms, bow: “Hello, Grandpa!”" },
      { vi: "Mỉm cười, nhìn vào mắt ông và chào thật rõ.", en: "Smile, look at him and greet clearly." },
      { vi: "Hỏi thăm: “Ông đi dạo ạ? Ông có khỏe không ạ?”", en: "Ask: “Are you out for a walk? How are you?”" },
      {
        vi: "Lỡ quên chào thì quay lại: “Cháu xin lỗi, lúc nãy cháu mải chơi. Cháu chào ông ạ!”",
        en: "If you forgot, go back: “Sorry, I was busy playing. Hello, Grandpa!”",
      },
    ],
    repair: {
      vi: "Em chạy lại, khoanh tay: “Cháu xin lỗi ông, lúc nãy cháu mải chơi. Cháu chào ông ạ!”",
      en: "You run back and fold your arms: “Sorry, Grandpa, I was busy playing. Hello!”",
    },
    repairReaction: { vi: "Ông Tư cười hiền: “Ừ, không sao. Biết sửa là ngoan lắm!”", en: "Grandpa Tư smiles kindly: “That's alright. Fixing it is what good children do!”" },
    reasonCards: [
      { label: { vi: "Vì ông sẽ vui khi được chào", en: "Because Grandpa feels happy when greeted" }, values: ["empathy"] },
      { label: { vi: "Vì người lớn tuổi cần được kính trọng", en: "Because older people deserve respect" }, values: ["respect"] },
      { label: { vi: "Vì nếu ai lờ mình, mình cũng buồn", en: "Because if someone ignored me, I'd be sad too" }, values: ["empathy"] },
      { label: { vi: "Để ông không hiểu lầm là mình vô lễ", en: "So Grandpa doesn't think I'm rude" }, values: ["respect", "care"] },
    ],
    lesson: {
      vi: "Gặp người lớn tuổi hơn mình, hãy chào hỏi lễ phép. Lời chào cho thấy mình kính trọng và quan tâm.",
      en: "When you meet someone older, greet them politely. A greeting shows respect and care.",
    },
  },

  {
    id: "mum-calls",
    npc: {
      id: "mum",
      name: { vi: "Mẹ", en: "Mum" },
      role: { vi: "Mẹ của em", en: "Your mum" },
      look: { body: "humn_v02", outfit: "fstr_v05", hair: "bob1_v11" },
      tile: { x: 5, y: 10 },
      scale: 2,
      older: true,
      prop: "🧺",
      startMood: "neutral",
    },
    title: { vi: "Mẹ gọi", en: "Mum is calling" },
    situation: {
      vi: "Em đang chơi vui thì mẹ đứng ở cửa gọi. Tay mẹ đang ôm một rổ rau rất nặng.",
      en: "You are having fun when Mum calls from the door. She is holding a heavy basket of vegetables.",
    },
    npcLine: { vi: "“Con ơi, lại đây giúp mẹ một tay với!”", en: "“Sweetie, come and give me a hand!”" },
    choices: [
      {
        id: "answer",
        emoji: "🏃",
        label: { vi: "“Dạ, con đến ngay!” rồi chạy lại giúp mẹ", en: "“Coming, Mum!” and run to help" },
        kind: "ethical",
        keywords: ["=da", "da me", "da con", "da vang", "den ngay", "giup me", "chay lai", "vang", "coming", "help mum", "help mom", "help her", "yes mum"],
        reaction: { vi: "Mẹ thở phào, xoa đầu em: “Cảm ơn con, có con mẹ đỡ mệt hẳn!”", en: "Mum smiles and pats your head: “Thank you, that makes it so much easier!”" },
        mood: "happy",
        feel: { vi: "Mẹ thấy nhẹ nhõm và được con yêu thương.", en: "Mum feels relieved and loved." },
        think: { vi: "Mẹ tin em là đứa con biết lắng nghe và có trách nhiệm.", en: "Mum trusts you as a child who listens and is responsible." },
        bond: { vi: "Mẹ con hiểu nhau hơn, mẹ sẽ yên tâm cho em chơi lâu hơn.", en: "You and Mum understand each other more. She'll feel easy letting you play longer." },
      },
      {
        id: "in-a-minute",
        emoji: "⏳",
        label: { vi: "“Dạ, mẹ chờ con một phút ạ, con cất đồ chơi đã”", en: "“Yes Mum, give me one minute to put my toys away”" },
        kind: "partial",
        keywords: ["mot phut", "cho con", "lat nua", "one minute", "in a minute", "wait"],
        reaction: { vi: "Mẹ gật đầu: “Ừ, nhanh nhé con, rổ nặng lắm.”", en: "Mum nods: “Okay, quickly please, it's heavy.”" },
        mood: "neutral",
        feel: { vi: "Mẹ vui vì em trả lời, nhưng tay mẹ vẫn đang mỏi.", en: "Mum is glad you answered, but her arms are still tired." },
        think: { vi: "Mẹ thấy em lễ phép, nhưng chưa thấy em nhận ra mẹ đang cần gấp.", en: "Mum sees you're polite, but not that you noticed she needs help now." },
        bond: { vi: "Trả lời là tốt rồi. Nhìn xem mẹ có cần gấp không sẽ còn tốt hơn nữa.", en: "Answering is good. Checking whether Mum needs help right now is even better." },
      },
      {
        id: "pretend",
        emoji: "🙉",
        label: { vi: "Giả vờ không nghe thấy, chơi tiếp", en: "Pretend not to hear and keep playing" },
        kind: "unethical",
        keywords: ["gia vo", "khong nghe", "choi tiep", "ke me", "lo di", "pretend", "ignore", "keep playing", "not hear"],
        reaction: { vi: "Mẹ gọi thêm hai lần, rồi lặng lẽ tự xách rổ vào. Mẹ thở dài.", en: "Mum calls twice more, then quietly carries the basket in herself. She sighs." },
        mood: "sad",
        feel: { vi: "Mẹ thấy mệt, và buồn vì con không trả lời.", en: "Mum feels tired, and sad that you didn't answer." },
        think: {
          vi: "Mẹ có thể nghĩ em không quan tâm đến mẹ, hoặc không còn nghe lời — dù em rất thương mẹ.",
          en: "Mum may think you don't care or don't listen anymore — even though you love her very much.",
        },
        bond: { vi: "Lần sau mẹ có thể khó tin lời em hơn.", en: "Next time it may be harder for Mum to trust what you say." },
      },
    ],
    observe: { vi: "Em có thấy mẹ đang ôm gì không? Mẹ trông thế nào?", en: "Did you see what Mum is carrying? How does she look?" },
    golden: { vi: "Nếu em cần giúp mà gọi mãi không ai trả lời, em sẽ thấy sao?", en: "If you needed help and called and nobody answered, how would you feel?" },
    norm: { vi: "Khi bố mẹ gọi, nhà mình thường trả lời thế nào?", en: "When parents call, how do we usually answer at home?" },
    normChips: [
      { vi: "“Dạ!” thật to", en: "Say “Yes!” loudly" },
      { vi: "Chạy lại ngay", en: "Come right away" },
      { vi: "Hỏi mẹ cần gì", en: "Ask what she needs" },
    ],
    dtq: {
      han: "Phụ mẫu hô, ứng vật hoãn; phụ mẫu mệnh, hành vật lãn.",
      meaning: { vi: "Cha mẹ gọi, trả lời ngay; cha mẹ bảo, làm ngay, đừng lười biếng.", en: "When parents call, answer without delay; when they ask, act without laziness." },
    },
    ways: [
      { vi: "“Dạ!” rồi chạy lại ngay.", en: "Say “Yes!” and come right away." },
      { vi: "Hỏi: “Mẹ cần con giúp gì ạ?”", en: "Ask: “What can I help with, Mum?”" },
      { vi: "Đỡ một bên rổ cùng mẹ.", en: "Hold one side of the basket with her." },
    ],
    repair: { vi: "Em đặt đồ chơi xuống, chạy lại: “Mẹ ơi, con xin lỗi, để con xách giúp mẹ!”", en: "You put your toy down and run over: “Sorry Mum, let me carry it!”" },
    repairReaction: { vi: "Mẹ mỉm cười: “Cảm ơn con. Biết nhận lỗi là giỏi lắm.”", en: "Mum smiles: “Thank you. Saying sorry is very brave.”" },
    reasonCards: [
      { label: { vi: "Vì mẹ đang mệt và cần giúp", en: "Because Mum is tired and needs help" }, values: ["empathy", "care"] },
      { label: { vi: "Vì con nên trả lời khi bố mẹ gọi", en: "Because I should answer when my parents call" }, values: ["respect"] },
      { label: { vi: "Vì giúp đỡ là việc của cả nhà", en: "Because helping is everyone's job at home" }, values: ["responsibility"] },
    ],
    lesson: { vi: "Khi bố mẹ gọi, hãy “Dạ” và đến ngay. Lắng nghe là cách thể hiện yêu thương.", en: "When parents call, answer and come right away. Listening is a way of showing love." },
  },

  {
    id: "grandma-cakes",
    npc: {
      id: "grandma",
      name: { vi: "Bà Năm", en: "Grandma Năm" },
      role: { vi: "Bà nội của em", en: "Your grandma" },
      look: { body: "humn_v01", outfit: "pfpn_v05", hair: "bob1_v01" },
      tile: { x: 27, y: 9 },
      scale: 2,
      older: true,
      prop: "🥮",
      startMood: "happy",
    },
    title: { vi: "Đĩa bánh của bà", en: "Grandma's plate of cakes" },
    situation: {
      vi: "Bà Năm vừa làm một đĩa bánh thơm phức. Cả nhà sắp ngồi ăn cùng nhau. Bánh trông ngon quá!",
      en: "Grandma Năm has just made a plate of delicious cakes. The family is about to eat together. They look so yummy!",
    },
    npcLine: { vi: "“Bánh chín rồi đây, cả nhà ăn đi!”", en: "“The cakes are ready, everyone dig in!”" },
    choices: [
      {
        id: "elders-first",
        emoji: "🙏",
        label: { vi: "Mời bà ăn trước, rồi chia cho mọi người", en: "Offer Grandma first, then share with everyone" },
        kind: "ethical",
        keywords: ["moi ba", "moi", "chia", "ba an truoc", "nhuong", "offer", "share", "grandma first", "elders first", "give"],
        reaction: { vi: "Bà cười móm mém: “Cháu bà ngoan quá! Bà ăn một cái, phần cháu cái to nhất nhé.”", en: "Grandma laughs: “Such a thoughtful child! I'll take one, you get the biggest one.”" },
        mood: "happy",
        feel: { vi: "Bà thấy được quý trọng, công làm bánh thật đáng.", en: "Grandma feels appreciated; baking was worth it." },
        think: { vi: "Cả nhà thấy em biết nghĩ cho người khác.", en: "The family sees that you think of others." },
        bond: { vi: "Bữa ăn vui hơn, ai cũng có phần.", en: "Mealtime is happier and everyone gets some." },
      },
      {
        id: "take-one",
        emoji: "🍪",
        label: { vi: "Lấy một cái cho mình trước, phần còn lại để đó", en: "Take one for myself first and leave the rest" },
        kind: "partial",
        keywords: ["lay mot", "mot cai", "take one", "one for me"],
        reaction: { vi: "Bà gật gù: “Ừ, ăn đi cháu.” Nhưng ông và bố chưa ai lấy.", en: "Grandma nods: “Go on, eat.” But Grandpa and Dad haven't had any yet." },
        mood: "neutral",
        feel: { vi: "Bà không buồn, nhưng bà nhớ ngày xưa con cháu hay mời người lớn trước.", en: "Grandma isn't sad, but remembers when children offered elders first." },
        think: { vi: "Mọi người thấy em không tham, nhưng chưa thấy em mời ai.", en: "People see you're not greedy, but you didn't offer anyone." },
        bond: { vi: "Một lời mời nhỏ làm bữa ăn ấm áp hơn nhiều.", en: "A small offer makes a meal much warmer." },
      },
      {
        id: "take-all",
        emoji: "😋",
        label: { vi: "Lấy hết bánh mang ra chỗ khác ăn", en: "Take all the cakes and eat them somewhere else" },
        kind: "unethical",
        keywords: ["lay het", "an het", "mot minh", "giau", "take all", "eat all", "all the cakes", "keep them"],
        reaction: { vi: "Đĩa trống trơn. Bà ngơ ngác nhìn, cả nhà chẳng còn gì để ăn.", en: "The plate is empty. Grandma looks surprised; nobody else has anything to eat." },
        mood: "sad",
        feel: { vi: "Bà buồn vì làm bánh cho cả nhà mà chỉ một người được ăn.", en: "Grandma is sad: she baked for everyone, but only one person ate." },
        think: { vi: "Mọi người có thể nghĩ em ích kỷ, chỉ nghĩ cho mình.", en: "People may think you are selfish and only think of yourself." },
        bond: { vi: "Lần sau mọi người có thể ngại ăn chung với em.", en: "Next time people may not want to share with you." },
      },
    ],
    observe: { vi: "Nhìn quanh bàn xem, ai đã có bánh, ai chưa có?", en: "Look around the table. Who has a cake, and who doesn't?" },
    golden: { vi: "Nếu em làm bánh cả buổi mà không ai mời em ăn, em thấy sao?", en: "If you baked all afternoon and nobody offered you any, how would you feel?" },
    norm: { vi: "Trong bữa ăn ở nhà mình, ai thường được mời trước?", en: "At family meals, who do we usually offer food to first?" },
    normChips: [
      { vi: "Mời ông bà trước", en: "Grandparents first" },
      { vi: "Chia đều cho mọi người", en: "Share equally" },
      { vi: "Cảm ơn người nấu", en: "Thank the cook" },
    ],
    dtq: {
      han: "Hoặc ẩm thực, hoặc tọa tẩu, trưởng giả tiên, ấu giả hậu.",
      meaning: { vi: "Khi ăn uống, ngồi hay đi, người lớn trước, người nhỏ sau.", en: "When eating, sitting or walking, elders go first, the young after." },
    },
    ways: [
      { vi: "Mời: “Cháu mời bà ăn bánh ạ!”", en: "Offer: “Please have a cake, Grandma!”" },
      { vi: "Chia bánh ra đĩa cho từng người.", en: "Put a cake on each person's plate." },
      { vi: "Cảm ơn bà đã làm bánh.", en: "Thank Grandma for baking." },
    ],
    repair: { vi: "Em mang đĩa bánh quay lại: “Cháu xin lỗi. Cháu mời bà và cả nhà ăn ạ!”", en: "You bring the plate back: “I'm sorry. Grandma, everyone, please have some!”" },
    repairReaction: { vi: "Bà xoa đầu em: “Biết chia sẻ là bà vui rồi.”", en: "Grandma pats your head: “Sharing makes me happy.”" },
    reasonCards: [
      { label: { vi: "Vì bà đã vất vả làm bánh", en: "Because Grandma worked hard to bake" }, values: ["empathy", "respect"] },
      { label: { vi: "Vì ai cũng muốn được ăn", en: "Because everyone wants some" }, values: ["fairness"] },
      { label: { vi: "Vì người lớn được mời trước", en: "Because elders are offered first" }, values: ["respect"] },
    ],
    lesson: { vi: "Khi ăn uống, hãy mời người lớn trước và chia sẻ với mọi người.", en: "At meals, offer elders first and share with everyone." },
  },

  {
    id: "neighbour-rest",
    npc: {
      id: "bacba",
      name: { vi: "Bác Ba", en: "Uncle Ba" },
      role: { vi: "Bác hàng xóm, vừa đi làm ca đêm về", en: "Neighbour, just home from a night shift" },
      look: { body: "humn_v06", outfit: "fstr_v03", hair: "dap1_v00" },
      tile: { x: 28, y: 19 },
      scale: 2,
      older: true,
      prop: "🥁",
      startMood: "sleepy",
    },
    title: { vi: "Tiếng trống buổi trưa", en: "The noon-time drum" },
    situation: {
      vi: "Em tìm thấy một cái trống và gõ thật to ngay cạnh nhà bác Ba. Bác Ba vừa làm ca đêm về, đang ngủ trưa. Bác giật mình mở cửa sổ.",
      en: "You found a drum and are banging it loudly right next to Uncle Ba's house. He just came home from a night shift and is napping. He jumps and opens the window.",
    },
    npcLine: { vi: "“Ơ… ai mà gõ trống to thế…” (bác dụi mắt)", en: "“Huh… who's drumming so loud…” (he rubs his eyes)" },
    choices: [
      {
        id: "quiet-sorry",
        emoji: "🤫",
        label: { vi: "Ngừng gõ, xin lỗi bác và ra chỗ xa chơi", en: "Stop, say sorry and play somewhere far away" },
        kind: "ethical",
        keywords: ["ngung", "dung", "xin loi", "nho", "nhe", "ra cho khac", "cho xa", "stop", "sorry", "quiet", "softly", "somewhere else", "play far"],
        reaction: { vi: "Bác Ba mỉm cười buồn ngủ: “Cảm ơn cháu nhé, chiều bác chơi trống cùng cháu.”", en: "Uncle Ba smiles sleepily: “Thank you. I'll play drums with you this afternoon.”" },
        mood: "happy",
        feel: { vi: "Bác thấy được thông cảm và được nghỉ ngơi.", en: "Uncle Ba feels understood and can rest." },
        think: { vi: "Hàng xóm thấy em là bạn nhỏ biết nghĩ cho người khác.", en: "Neighbours see you as a child who thinks about others." },
        bond: { vi: "Bác Ba quý em hơn, còn hứa chơi trống cùng em.", en: "Uncle Ba likes you more and even promises to drum with you." },
      },
      {
        id: "softer",
        emoji: "🔉",
        label: { vi: "Gõ nhỏ lại một chút nhưng vẫn gõ", en: "Drum a bit softer but keep going" },
        kind: "partial",
        keywords: ["go nho", "nho lai", "bot", "softer", "a bit quieter", "lower"],
        reaction: { vi: "Bác Ba trở mình, vẫn chưa ngủ lại được.", en: "Uncle Ba turns over, but still can't fall back asleep." },
        mood: "neutral",
        feel: { vi: "Bác thấy em đã cố, nhưng bác vẫn chưa ngủ được.", en: "Uncle Ba sees you tried, but he still can't sleep." },
        think: { vi: "Bác thấy em có để ý, nhưng chưa thật sự nghĩ bác cần gì.", en: "He sees you noticed, but not what he really needs." },
        bond: { vi: "Hỏi bác cần gì sẽ giúp em chọn cách tốt nhất.", en: "Asking what he needs helps you pick the best way." },
      },
      {
        id: "keep-banging",
        emoji: "🥁",
        label: { vi: "Kệ bác, gõ tiếp thật to vì vui", en: "Ignore him and keep drumming loudly, it's fun" },
        kind: "unethical",
        keywords: ["go tiep", "to hon", "ke bac", "=ke", "ke di", "van go", "keep drumming", "louder", "keep playing", "dont care", "don't care"],
        reaction: { vi: "Bác Ba thở dài, đóng sập cửa sổ. Cả buổi chiều bác mệt mỏi.", en: "Uncle Ba sighs and shuts the window. He is tired all afternoon." },
        mood: "sad",
        feel: { vi: "Bác thấy mệt mỏi và hơi bực mình vì không được nghỉ.", en: "Uncle Ba feels exhausted and a bit upset he couldn't rest." },
        think: { vi: "Hàng xóm có thể nghĩ em không biết tôn trọng người khác.", en: "Neighbours may think you don't respect other people." },
        bond: { vi: "Lần sau bác có thể ngại cho em chơi gần nhà bác.", en: "Next time he may not want you to play near his house." },
      },
    ],
    observe: { vi: "Bác Ba vừa làm gì khi nghe tiếng trống? Trông bác thế nào?", en: "What did Uncle Ba do when he heard the drum? How does he look?" },
    golden: { vi: "Nếu em đang rất mệt muốn ngủ mà bên ngoài có tiếng trống thật to, em sẽ thấy thế nào?", en: "If you were very tired and wanted to sleep, but someone was drumming loudly outside, how would you feel?" },
    norm: { vi: "Trong xóm mình, khi mọi người đang nghỉ trưa thì mình nên giữ yên lặng ra sao?", en: "In our neighbourhood, how should we keep things quiet when people are resting?" },
    normChips: [
      { vi: "Chơi nhỏ tiếng", en: "Play quietly" },
      { vi: "Ra chỗ xa chơi", en: "Play further away" },
      { vi: "Chờ mọi người dậy", en: "Wait until people wake" },
    ],
    dtq: {
      han: "Phàm thị nhân, giai tu ái.",
      meaning: { vi: "Phàm là con người, đều nên thương yêu nhau.", en: "All people, without exception, should be cared for." },
    },
    ways: [
      { vi: "Ngừng gõ và nói nhỏ: “Cháu xin lỗi bác ạ.”", en: "Stop and whisper: “Sorry, Uncle.”" },
      { vi: "Mang trống ra sân xa để chơi.", en: "Take the drum to a field far away." },
      { vi: "Chơi trò khác yên lặng, chiều hẵng gõ trống.", en: "Play something quiet now, drum later." },
    ],
    repair: { vi: "Em đặt trống xuống, nói nhỏ qua cửa sổ: “Cháu xin lỗi bác, cháu ra sân xa chơi ạ.”", en: "You put the drum down and whisper: “Sorry, Uncle, I'll play far away.”" },
    repairReaction: { vi: "Bác Ba vẫy tay, mỉm cười rồi ngủ ngon lành.", en: "Uncle Ba waves, smiles and falls fast asleep." },
    reasonCards: [
      { label: { vi: "Vì bác đang mệt cần ngủ", en: "Because Uncle Ba is tired and needs sleep" }, values: ["empathy", "care"] },
      { label: { vi: "Vì mình cũng không thích bị đánh thức", en: "Because I don't like being woken up either" }, values: ["empathy"] },
      { label: { vi: "Vì cả xóm cần sống hòa thuận", en: "Because the whole street should get along" }, values: ["respect", "responsibility"] },
    ],
    lesson: { vi: "Đặt mình vào vị trí người khác: điều mình không thích, đừng làm cho người khác.", en: "Put yourself in others' shoes: don't do to others what you wouldn't like." },
  },

  {
    id: "sister-vase",
    npc: {
      id: "lan",
      name: { vi: "Chị Lan", en: "Big sister Lan" },
      role: { vi: "Chị gái của em", en: "Your older sister" },
      look: { body: "humn_v01", outfit: "pfpn_v02", hair: "bob1_v13" },
      tile: { x: 12, y: 7 },
      scale: 1.75,
      older: true,
      prop: "🏺",
      startMood: "surprised",
    },
    title: { vi: "Chiếc bình bị vỡ", en: "The broken vase" },
    situation: {
      vi: "Em chạy nhảy trong sân và lỡ làm vỡ chiếc bình hoa của mẹ. Chị Lan chạy ra hỏi.",
      en: "You were running in the yard and accidentally broke Mum's flower vase. Big sister Lan runs out to ask.",
    },
    npcLine: { vi: "“Ơ, ai làm vỡ bình của mẹ thế này?”", en: "“Oh no, who broke Mum's vase?”" },
    choices: [
      {
        id: "tell-truth",
        emoji: "🙋",
        label: { vi: "“Em làm vỡ ạ, em xin lỗi. Em dọn giúp nhé!”", en: "“I did it, I'm sorry. Let me help clean up!”" },
        kind: "ethical",
        keywords: ["em lam vo", "nhan loi", "xin loi", "noi that", "thanh that", "don", "i did it", "tell the truth", "admit", "sorry", "clean"],
        reaction: { vi: "Chị Lan thở ra: “Cảm ơn em đã nói thật. Cẩn thận mảnh vỡ, để chị lấy chổi.”", en: "Lan relaxes: “Thanks for telling the truth. Careful of the pieces, I'll get a broom.”" },
        mood: "happy",
        feel: { vi: "Chị thấy tin tưởng em, và không lo lắng nữa.", en: "Lan trusts you and stops worrying." },
        think: { vi: "Mọi người thấy em trung thực và dũng cảm.", en: "Everyone sees you are honest and brave." },
        bond: { vi: "Lần sau mọi người sẽ tin lời em nói.", en: "Next time people will believe what you say." },
      },
      {
        id: "silent",
        emoji: "😶",
        label: { vi: "Đứng im, không nói gì", en: "Stand still and say nothing" },
        kind: "partial",
        keywords: ["dung im", "khong noi", "im", "say nothing", "silent", "quiet"],
        reaction: { vi: "Chị Lan nhìn em, chờ đợi. Mảnh vỡ vẫn nằm đó.", en: "Lan looks at you and waits. The pieces are still there." },
        mood: "neutral",
        feel: { vi: "Chị bối rối, không biết chuyện gì đã xảy ra.", en: "Lan is confused; she doesn't know what happened." },
        think: { vi: "Chị có thể đoán là em, nhưng chưa chắc em có định nói thật không.", en: "She may guess it was you, but isn't sure you'll be honest." },
        bond: { vi: "Im lặng thì vẫn chưa sửa được gì. Nói ra sẽ nhẹ lòng hơn.", en: "Silence doesn't fix anything. Saying it will feel lighter." },
      },
      {
        id: "blame-cat",
        emoji: "🐱",
        label: { vi: "“Con mèo làm vỡ đấy!”", en: "“The cat broke it!”" },
        kind: "unethical",
        keywords: ["con meo", "meo", "do loi", "noi doi", "giau", "the cat", "blame", "lie", "hide"],
        reaction: { vi: "Chị Lan nhìn con mèo đang ngủ say ở góc nhà, rồi nhìn em, nhíu mày.", en: "Lan looks at the cat fast asleep in the corner, then at you, frowning." },
        mood: "sad",
        feel: { vi: "Chị thấy buồn vì nghĩ em không nói thật với chị.", en: "Lan feels sad because she thinks you weren't honest with her." },
        think: { vi: "Chị có thể nghĩ em hay nói dối — dù đây chỉ là lần em sợ bị mắng.", en: "She may think you tell lies — even though you were just scared of being scolded." },
        bond: { vi: "Lần sau, dù em nói thật, chị cũng có thể nghi ngờ.", en: "Next time, even when you tell the truth, she may doubt you." },
      },
    ],
    observe: { vi: "Chị Lan đang nhìn cái gì? Em nghĩ chị đang lo điều gì?", en: "What is Lan looking at? What do you think she's worried about?" },
    golden: { vi: "Nếu ai đó làm hỏng đồ của em rồi đổ lỗi cho người khác, em thấy sao?", en: "If someone broke your things and blamed someone else, how would you feel?" },
    norm: { vi: "Ở nhà mình, khi lỡ làm sai thì mình thường làm gì?", en: "At home, what do we do when we make a mistake?" },
    normChips: [
      { vi: "Nói thật", en: "Tell the truth" },
      { vi: "Xin lỗi", en: "Say sorry" },
      { vi: "Giúp sửa lại", en: "Help fix it" },
    ],
    dtq: {
      han: "Quá năng cải, quy ư vô; thảng yểm sức, tăng nhất cô.",
      meaning: { vi: "Biết sửa lỗi thì lỗi sẽ mất; nếu che giấu, lỗi sẽ thành hai.", en: "A mistake you correct disappears; a mistake you hide becomes two mistakes." },
    },
    ways: [
      { vi: "Nói thật: “Em làm vỡ ạ.”", en: "Tell the truth: “I broke it.”" },
      { vi: "Xin lỗi và giúp dọn (cẩn thận mảnh vỡ!).", en: "Say sorry and help clean up (careful with the pieces!)." },
      { vi: "Kể cho mẹ khi mẹ về và hứa sẽ cẩn thận hơn.", en: "Tell Mum when she's home and promise to be more careful." },
    ],
    repair: { vi: "Em hít một hơi thật sâu: “Chị ơi, thật ra em làm vỡ. Em xin lỗi.”", en: "You take a deep breath: “Lan, actually it was me. I'm sorry.”" },
    repairReaction: { vi: "Chị Lan ôm em: “Nói thật khó lắm, em giỏi lắm. Mình cùng dọn nhé.”", en: "Lan hugs you: “Telling the truth is hard. Well done. Let's clean up together.”" },
    reasonCards: [
      { label: { vi: "Vì nói dối làm mọi người mất lòng tin", en: "Because lying makes people stop trusting you" }, values: ["honesty"] },
      { label: { vi: "Vì con mèo không có lỗi", en: "Because the cat did nothing wrong" }, values: ["fairness", "honesty"] },
      { label: { vi: "Vì mình làm thì mình nhận và sửa", en: "Because if I did it, I should own it and fix it" }, values: ["responsibility"] },
    ],
    lesson: { vi: "Lỡ làm sai, hãy nói thật và sửa lỗi. Che giấu sẽ làm lỗi thành hai.", en: "When you make a mistake, tell the truth and fix it. Hiding it doubles the mistake." },
  },

  {
    id: "little-na",
    npc: {
      id: "na",
      name: { vi: "Bé Na", en: "Little Na" },
      role: { vi: "Em bé nhà bên, nhỏ tuổi hơn em", en: "The little girl next door, younger than you" },
      look: { body: "humn_v03", outfit: "fstr_v01", hair: "bob1_v05" },
      tile: { x: 6, y: 20 },
      scale: 1.3,
      older: false,
      prop: "💧",
      startMood: "sad",
    },
    title: { vi: "Bé Na bị ngã", en: "Little Na fell down" },
    situation: {
      vi: "Bé Na chạy theo con bướm thì vấp ngã, đầu gối trầy xước. Bé ngồi khóc. Vài bạn khác đứng xem.",
      en: "Little Na was chasing a butterfly, tripped and scraped her knee. She's sitting and crying. Some kids are watching.",
    },
    npcLine: { vi: "“Huhu… đau quá…”", en: "“Waaah… it hurts…”" },
    choices: [
      {
        id: "help-up",
        emoji: "🤝",
        label: { vi: "Đỡ bé dậy, hỏi bé có đau không", en: "Help her up and ask if she's hurt" },
        kind: "ethical",
        keywords: ["do be", "do day", "giup", "hoi", "an ui", "om", "help", "comfort", "ask if", "hug"],
        reaction: { vi: "Bé Na nín khóc, nắm tay em: “Cảm ơn anh/chị…”", en: "Na stops crying and holds your hand: “Thank you…”" },
        mood: "happy",
        feel: { vi: "Bé thấy được an toàn và được quan tâm.", en: "Na feels safe and cared for." },
        think: { vi: "Mọi người thấy em là anh/chị lớn tốt bụng.", en: "Everyone sees you are a kind big kid." },
        bond: { vi: "Bé Na sẽ luôn tin tưởng và quý mến em.", en: "Na will always trust and like you." },
      },
      {
        id: "call-adult",
        emoji: "📣",
        label: { vi: "Chạy đi gọi mẹ của bé đến", en: "Run and get her mum" },
        kind: "ethical",
        keywords: ["goi me", "goi nguoi lon", "bao nguoi lon", "call", "get her mum", "get her mom", "tell an adult", "get an adult", "get a grown up"],
        reaction: { vi: "Mẹ bé Na chạy đến, băng vết xước cho bé: “Cảm ơn cháu đã gọi cô!”", en: "Na's mum rushes over to bandage her: “Thank you for getting me!”" },
        mood: "happy",
        feel: { vi: "Bé thấy yên tâm vì có người lớn đến.", en: "Na feels better because a grown-up came." },
        think: { vi: "Người lớn thấy em biết cách giúp đỡ đúng lúc.", en: "Grown-ups see you know how to help at the right time." },
        bond: { vi: "Cả hai nhà đều quý em hơn.", en: "Both families like you even more." },
      },
      {
        id: "laugh",
        emoji: "😂",
        label: { vi: "Cười bé vì trông buồn cười quá", en: "Laugh at her, it looked funny" },
        kind: "unethical",
        keywords: ["cuoi", "che", "trieu", "buon cuoi", "laugh", "tease", "funny", "make fun"],
        reaction: { vi: "Bé Na khóc to hơn, cúi gằm mặt xấu hổ.", en: "Na cries louder and hides her face, embarrassed." },
        mood: "sad",
        feel: { vi: "Bé thấy đau, lại còn xấu hổ và cô đơn.", en: "Na hurts, and now feels embarrassed and alone too." },
        think: { vi: "Các bạn đang nhìn có thể nghĩ em hay bắt nạt em nhỏ.", en: "The kids watching may think you are a bully." },
        bond: { vi: "Bé Na có thể sợ, không muốn chơi với em nữa.", en: "Na may be scared and not want to play with you anymore." },
      },
    ],
    observe: { vi: "Bé Na đang làm gì? Đầu gối bé thế nào?", en: "What is Na doing? How is her knee?" },
    golden: { vi: "Nếu em bị ngã đau mà có người cười em, em sẽ thấy thế nào?", en: "If you fell and got hurt and someone laughed, how would you feel?" },
    norm: { vi: "Khi em nhỏ hơn mình gặp chuyện, anh chị lớn nên làm gì?", en: "When a younger child is in trouble, what should older kids do?" },
    normChips: [
      { vi: "Hỏi bé có đau không", en: "Ask if they're hurt" },
      { vi: "Gọi người lớn", en: "Get a grown-up" },
      { vi: "Ở bên an ủi", en: "Stay and comfort" },
    ],
    dtq: {
      han: "Phàm thị nhân, giai tu ái.",
      meaning: { vi: "Phàm là con người, đều nên thương yêu nhau.", en: "All people, without exception, should be cared for." },
    },
    ways: [
      { vi: "Đỡ bé dậy, hỏi: “Em có đau không?”", en: "Help her up: “Are you hurt?”" },
      { vi: "Gọi người lớn đến giúp.", en: "Get a grown-up to help." },
      { vi: "Ngồi cạnh an ủi đến khi bé nín.", en: "Sit with her until she feels better." },
    ],
    repair: { vi: "Em ngồi xuống cạnh bé: “Anh/chị xin lỗi vì đã cười. Để anh/chị đỡ em dậy nhé.”", en: "You sit beside her: “Sorry I laughed. Let me help you up.”" },
    repairReaction: { vi: "Bé Na lau nước mắt, khẽ gật đầu và nắm tay em.", en: "Na wipes her tears, nods, and takes your hand." },
    reasonCards: [
      { label: { vi: "Vì bé đang đau", en: "Because she is hurting" }, values: ["empathy"] },
      { label: { vi: "Vì anh chị lớn nên bảo vệ em nhỏ", en: "Because big kids should look after little ones" }, values: ["care", "responsibility"] },
      { label: { vi: "Vì mình ngã cũng muốn được giúp", en: "Because if I fell, I'd want help too" }, values: ["empathy"] },
    ],
    lesson: { vi: "Thấy người khác gặp khó khăn, hãy giúp đỡ chứ đừng chê cười.", en: "When someone is in trouble, help them, don't laugh." },
  },

  {
    id: "friend-kite",
    npc: {
      id: "minh",
      name: { vi: "Bạn Minh", en: "Minh" },
      role: { vi: "Bạn cùng lớp của em", en: "Your classmate" },
      look: { body: "humn_v05", outfit: "fstr_v04", hair: "dap1_v11" },
      tile: { x: 16, y: 21 },
      scale: 1.6,
      older: false,
      prop: "🪁",
      startMood: "happy",
      wander: 3,
    },
    title: { vi: "Chiếc diều của Minh", en: "Minh's kite" },
    situation: {
      vi: "Minh có một chiếc diều mới rất đẹp. Em cũng rất muốn thả diều!",
      en: "Minh has a beautiful new kite. You really want to fly it too!",
    },
    npcLine: { vi: "“Diều mới của tớ đấy, đẹp không?”", en: "“Look at my new kite, isn't it cool?”" },
    choices: [
      {
        id: "ask",
        emoji: "🙂",
        label: { vi: "“Đẹp quá! Cho tớ mượn thả một lúc được không?”", en: "“So cool! Can I borrow it for a little while?”" },
        kind: "ethical",
        keywords: ["muon", "cho to", "duoc khong", "hoi", "xin", "ask", "borrow", "can i", "may i", "please"],
        reaction: { vi: "Minh cười: “Được chứ! Mình thay phiên nhé.”", en: "Minh grins: “Sure! Let's take turns.”" },
        mood: "happy",
        feel: { vi: "Minh thấy được tôn trọng và vui vì có bạn chơi cùng.", en: "Minh feels respected and happy to have someone to play with." },
        think: { vi: "Minh thấy em là bạn tốt, biết hỏi trước.", en: "Minh sees you as a good friend who asks first." },
        bond: { vi: "Hai bạn thân nhau hơn, lần sau Minh sẽ rủ em chơi.", en: "You become closer, and Minh will invite you next time." },
      },
      {
        id: "play-together",
        emoji: "🤗",
        label: { vi: "“Mình cùng thả chung nhé, tớ giữ dây giúp cậu!”", en: "“Let's fly it together, I'll help hold the string!”" },
        kind: "ethical",
        keywords: ["cung tha", "choi chung", "chung", "together", "help hold", "play together"],
        reaction: { vi: "Minh gật đầu lia lịa: “Hay đấy, hai đứa thả sẽ bay cao hơn!”", en: "Minh nods: “Great idea, it'll fly higher with two of us!”" },
        mood: "happy",
        feel: { vi: "Minh thấy vui vì có bạn đồng hành.", en: "Minh is happy to have a teammate." },
        think: { vi: "Minh thấy em biết hợp tác.", en: "Minh sees you know how to cooperate." },
        bond: { vi: "Chơi chung làm tình bạn thêm bền.", en: "Playing together makes the friendship stronger." },
      },
      {
        id: "grab",
        emoji: "✊",
        label: { vi: "Giật lấy chiếc diều rồi chạy đi", en: "Grab the kite and run off" },
        kind: "unethical",
        keywords: ["giat", "lay", "cuop", "chay di", "grab", "take it", "snatch", "steal", "run off"],
        reaction: { vi: "Minh hét lên: “Trả tớ đây!” rồi òa khóc.", en: "Minh shouts “Give it back!” and bursts into tears." },
        mood: "sad",
        feel: { vi: "Minh thấy sợ, tức và buồn vì mất đồ quý.", en: "Minh feels scared, angry and sad about losing something precious." },
        think: { vi: "Các bạn có thể nghĩ em lấy đồ người khác, như là ăn trộm.", en: "Other kids may think you take things, like stealing." },
        bond: { vi: "Minh sẽ không muốn cho em chơi cùng nữa.", en: "Minh won't want to play with you anymore." },
      },
    ],
    observe: { vi: "Minh đang cảm thấy thế nào khi khoe diều?", en: "How does Minh feel showing off the kite?" },
    golden: { vi: "Nếu ai đó lấy đồ chơi của em mà không hỏi, em sẽ thấy sao?", en: "If someone took your toy without asking, how would you feel?" },
    norm: { vi: "Muốn dùng đồ của người khác thì mình nên làm gì trước?", en: "What should we do before using someone else's things?" },
    normChips: [
      { vi: "Hỏi mượn", en: "Ask to borrow" },
      { vi: "Chờ đến lượt", en: "Wait for a turn" },
      { vi: "Trả lại và cảm ơn", en: "Give back and say thanks" },
    ],
    dtq: {
      han: "Dụng nhân vật, tu minh cầu; thảng bất vấn, tức vi thâu.",
      meaning: { vi: "Dùng đồ của người khác phải hỏi rõ ràng; không hỏi mà lấy tức là ăn trộm.", en: "To use someone's things, ask clearly; taking without asking is stealing." },
    },
    ways: [
      { vi: "Hỏi mượn: “Cho tớ thả một lúc được không?”", en: "Ask: “Can I fly it for a bit?”" },
      { vi: "Rủ chơi chung, thay phiên nhau.", en: "Suggest playing together and taking turns." },
      { vi: "Mượn xong thì trả lại và cảm ơn.", en: "Give it back and say thank you." },
    ],
    repair: { vi: "Em quay lại, trả diều: “Tớ xin lỗi Minh. Cho tớ mượn một lúc được không?”", en: "You come back with the kite: “Sorry, Minh. Can I borrow it for a bit?”" },
    repairReaction: { vi: "Minh lau nước mắt: “Ừ… được, mình thay phiên nhé.”", en: "Minh wipes his eyes: “Okay… let's take turns.”" },
    reasonCards: [
      { label: { vi: "Vì đó là đồ của Minh", en: "Because it's Minh's kite" }, values: ["fairness", "respect"] },
      { label: { vi: "Vì mình cũng không thích bị giật đồ", en: "Because I wouldn't like my things grabbed" }, values: ["empathy"] },
      { label: { vi: "Vì chơi chung vui hơn", en: "Because playing together is more fun" }, values: ["care", "fairness"] },
    ],
    lesson: { vi: "Muốn dùng đồ của người khác, hãy hỏi trước. Không hỏi mà lấy là sai.", en: "Ask before using other people's things. Taking without asking is wrong." },
  },
];

export function scenarioById(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
