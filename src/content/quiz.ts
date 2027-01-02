import type { Text } from "../i18n.js";
import type { Value } from "./scenarios.js";

/**
 * Riddles at the Kindness Tree. Each one carries a lesson the child has already lived
 * into a new place, so it reviews the conversation instead of competing with it.
 * A kind answer is praised and explained; any other answer gets a gentle hint and
 * another try. Nobody fails.
 */
export interface QuizOption {
  emoji: string;
  label: Text;
  good: boolean;
  /** For the kind answer: why it is kind. For the others: a Socratic hint. */
  reply: Text;
}

export interface QuizQuestion {
  scenarioId: string;
  value: Value;
  question: Text;
  options: QuizOption[];
}

export const QUIZ: QuizQuestion[] = [
  {
    scenarioId: "grandpa-greeting",
    value: "respect",
    question: {
      vi: "Em đến nhà bạn chơi, gặp bố mẹ của bạn ở cổng. Em sẽ làm gì?",
      en: "You visit a friend and meet their parents at the gate. What do you do?",
    },
    options: [
      {
        emoji: "🙇",
        label: { vi: "Khoanh tay chào: “Cháu chào cô chú ạ!”", en: "Fold my arms and say: “Hello, auntie and uncle!”" },
        good: true,
        reply: {
          vi: "Đúng rồi! Giống như khi gặp ông Tư, lời chào cho cô chú thấy em lễ phép và quý mến họ.",
          en: "Yes! Just like with Grandpa Tư, a greeting shows them you are polite and that you care.",
        },
      },
      {
        emoji: "👋",
        label: { vi: "Mỉm cười, nhìn cô chú và chào thật rõ", en: "Smile, look at them and say hello clearly" },
        good: true,
        reply: {
          vi: "Ấm áp lắm! Nhìn vào mắt và mỉm cười cũng là một cách chào lễ phép.",
          en: "So warm! Looking at someone and smiling is a polite greeting too.",
        },
      },
      {
        emoji: "🏃",
        label: { vi: "Chạy thẳng vào tìm bạn", en: "Run straight in to find my friend" },
        good: false,
        reply: {
          vi: "Hmm, nếu em là cô chú, thấy một bạn nhỏ chạy vụt qua mà không chào, em sẽ nghĩ gì nhỉ?",
          en: "Hmm, if you were the parents and a child ran past without a word, what would you think?",
        },
      },
      {
        emoji: "🤐",
        label: { vi: "Đứng im, chờ cô chú hỏi trước", en: "Stand still and wait for them to speak first" },
        good: false,
        reply: {
          vi: "Đứng ngoan là tốt rồi! Nhưng ai nên chào trước nhỉ: người nhỏ tuổi hay người lớn tuổi?",
          en: "Standing nicely is a good start! But who usually greets first: the younger one or the older one?",
        },
      },
    ],
  },
  {
    scenarioId: "mum-calls",
    value: "respect",
    question: {
      vi: "Em đang xem hoạt hình thì bố gọi ra ăn cơm. Em sẽ làm gì?",
      en: "You're watching cartoons when Dad calls you for dinner. What do you do?",
    },
    options: [
      {
        emoji: "🙋",
        label: { vi: "“Dạ!” rồi tắt ti vi, ra ngay", en: "Say “Coming!”, switch off the TV and go" },
        good: true,
        reply: {
          vi: "Tuyệt! Trả lời và đến ngay cho bố biết em đang lắng nghe. Cả nhà được ăn cơm nóng cùng nhau.",
          en: "Great! Answering and coming right away shows Dad you're listening. The family eats a warm meal together.",
        },
      },
      {
        emoji: "🗨️",
        label: { vi: "“Dạ, con ra ngay ạ! Con cất đồ một chút thôi”", en: "“Coming, Dad! I just need a moment to tidy up”" },
        good: true,
        reply: {
          vi: "Hay đấy! Em trả lời ngay nên bố biết em đã nghe và sắp ra.",
          en: "Nice! You answered right away, so Dad knows you heard and are on your way.",
        },
      },
      {
        emoji: "⏳",
        label: { vi: "“Chờ con xem hết đã!”", en: "“Wait until my show is over!”" },
        good: false,
        reply: {
          vi: "Mầm hiểu, phim đang hay mà! Nhưng cả nhà đang chờ em, mọi người sẽ thấy thế nào nhỉ?",
          en: "Sprout understands, the show is exciting! But the family is waiting for you. How might they feel?",
        },
      },
      {
        emoji: "🙉",
        label: { vi: "Giả vờ không nghe thấy", en: "Pretend I didn't hear" },
        good: false,
        reply: {
          vi: "Nếu em gọi một người mà người đó làm ngơ, em có buồn không? Thử chọn lại nhé.",
          en: "If you called someone and they ignored you, would you feel sad? Try again.",
        },
      },
    ],
  },
  {
    scenarioId: "grandma-cakes",
    value: "fairness",
    question: {
      vi: "Trên bàn có đĩa trái cây ngon, cả nhà đang ngồi quanh. Em sẽ làm gì?",
      en: "There's a plate of tasty fruit and the whole family is at the table. What do you do?",
    },
    options: [
      {
        emoji: "🍊",
        label: { vi: "Mời ông bà, bố mẹ trước rồi mới ăn", en: "Offer it to grandparents and parents first" },
        good: true,
        reply: {
          vi: "Hay quá! Giống như đĩa bánh của bà Năm: mời người lớn trước và chia cho mọi người cùng vui.",
          en: "Lovely! Just like Grandma Năm's cakes: offer elders first and share so everyone enjoys it.",
        },
      },
      {
        emoji: "🍽️",
        label: { vi: "Chia đều ra đĩa cho từng người", en: "Put some on a plate for each person" },
        good: true,
        reply: {
          vi: "Công bằng ghê! Ai cũng có phần thì cả nhà cùng vui.",
          en: "How fair! When everyone gets some, the whole family is happy.",
        },
      },
      {
        emoji: "🤲",
        label: { vi: "Lấy miếng to nhất cho mình", en: "Take the biggest piece for myself" },
        good: false,
        reply: {
          vi: "Ai cũng thích miếng to! Nhưng nếu người khác lấy hết miếng to, em sẽ thấy sao?",
          en: "Everyone likes the big piece! But if someone else took all the big ones, how would you feel?",
        },
      },
      {
        emoji: "😋",
        label: { vi: "Ăn nhanh trước khi mọi người kịp lấy", en: "Eat fast before anyone else can" },
        good: false,
        reply: {
          vi: "Ăn một mình thì đĩa hết nhanh lắm. Ăn cùng nhau thì vui hơn hay buồn hơn nhỉ?",
          en: "Eating alone empties the plate quickly. Is it more fun or less fun to eat together?",
        },
      },
    ],
  },
  {
    scenarioId: "neighbour-rest",
    value: "empathy",
    question: {
      vi: "Em bé nhà mình đang ngủ trưa, em muốn chơi xe đồ chơi kêu rất to. Em sẽ làm gì?",
      en: "Your baby sibling is napping and you want to play with a very noisy toy car. What do you do?",
    },
    options: [
      {
        emoji: "🧩",
        label: { vi: "Chơi trò yên lặng, như xếp hình", en: "Play something quiet, like a puzzle" },
        good: true,
        reply: {
          vi: "Chu đáo quá! Giống như với bác Ba, em nghĩ đến giấc ngủ của người khác. Lát nữa em vẫn chơi xe được mà.",
          en: "So thoughtful! Just like with Uncle Ba, you thought about someone else's sleep. You can play with the car later.",
        },
      },
      {
        emoji: "🌳",
        label: { vi: "Mang xe ra sân xa để chơi", en: "Take the car outside, far away" },
        good: true,
        reply: {
          vi: "Hay quá! Em vẫn được chơi mà em bé vẫn ngủ ngon.",
          en: "Great thinking! You still get to play and the baby keeps sleeping.",
        },
      },
      {
        emoji: "🚗",
        label: { vi: "Cứ chơi to, vì em thích", en: "Play loudly anyway, because I want to" },
        good: false,
        reply: {
          vi: "Nếu em đang ngủ ngon mà có tiếng ồn to bên cạnh, em có thích không?",
          en: "If you were sleeping and something loud started next to you, would you like it?",
        },
      },
      {
        emoji: "⏰",
        label: { vi: "Đánh thức em bé dậy chơi cùng", en: "Wake the baby up to play" },
        good: false,
        reply: {
          vi: "Em muốn có bạn chơi, dễ thương ghê! Nhưng em bé đang mệt và cần ngủ. Có cách nào chờ được không?",
          en: "Wanting a playmate is sweet! But the baby is tired and needs sleep. Is there a way to wait?",
        },
      },
    ],
  },
  {
    scenarioId: "sister-vase",
    value: "honesty",
    question: {
      vi: "Em lỡ làm rách quyển sách của bạn. Em sẽ làm gì?",
      en: "You accidentally tore your friend's book. What do you do?",
    },
    options: [
      {
        emoji: "🗣️",
        label: { vi: "Nói thật, xin lỗi và nhờ người lớn dán lại", en: "Tell the truth, say sorry and ask a grown-up to tape it" },
        good: true,
        reply: {
          vi: "Dũng cảm lắm! Giống như chiếc bình của chị Lan: nói thật và sửa lỗi giúp bạn tin em hơn.",
          en: "Very brave! Just like sister Lan's vase: telling the truth and fixing it helps your friend trust you more.",
        },
      },
      {
        emoji: "💌",
        label: { vi: "Viết lời xin lỗi và đưa sách cho bạn", en: "Write a sorry note and give the book back" },
        good: true,
        reply: {
          vi: "Chân thành lắm! Nói ra bằng chữ cũng là nói thật.",
          en: "So sincere! Telling the truth in writing counts too.",
        },
      },
      {
        emoji: "🎒",
        label: { vi: "Giấu quyển sách vào cặp", en: "Hide the book in my bag" },
        good: false,
        reply: {
          vi: "Lúc lỡ làm hỏng, mình hay sợ bị mắng. Nhưng nếu bạn tìm mãi không thấy sách, bạn sẽ thấy thế nào?",
          en: "When we break something we often feel scared. But if your friend kept looking for the book, how would they feel?",
        },
      },
      {
        emoji: "🤷",
        label: { vi: "Nói là sách tự rách", en: "Say the book tore by itself" },
        good: false,
        reply: {
          vi: "Hmm, sách có tự rách được không nhỉ? Nếu bạn biết sự thật sau đó, bạn còn tin em không?",
          en: "Hmm, can a book tear by itself? If your friend found out the truth later, would they still trust you?",
        },
      },
    ],
  },
  {
    scenarioId: "little-na",
    value: "care",
    question: {
      vi: "Bạn cùng lớp làm rơi hết bút màu xuống đất. Em sẽ làm gì?",
      en: "A classmate drops all their crayons on the floor. What do you do?",
    },
    options: [
      {
        emoji: "🤝",
        label: { vi: "Cúi xuống nhặt giúp bạn", en: "Bend down and help pick them up" },
        good: true,
        reply: {
          vi: "Tốt bụng quá! Giống như khi bé Na bị ngã, giúp một tay làm bạn thấy mình không một mình.",
          en: "So kind! Just like when Little Na fell, helping out shows your friend they're not alone.",
        },
      },
      {
        emoji: "🗣️",
        label: { vi: "Hỏi: “Cậu có cần tớ giúp không?”", en: "Ask: “Do you need any help?”" },
        good: true,
        reply: {
          vi: "Tinh tế quá! Hỏi trước giúp bạn được chọn điều bạn cần.",
          en: "How thoughtful! Asking first lets your friend choose what they need.",
        },
      },
      {
        emoji: "😆",
        label: { vi: "Cười thật to", en: "Laugh out loud" },
        good: false,
        reply: {
          vi: "Nếu chính em làm rơi đồ mà các bạn cười to, em sẽ thấy thế nào?",
          en: "If you dropped your things and everyone laughed, how would you feel?",
        },
      },
      {
        emoji: "🚶",
        label: { vi: "Đi chỗ khác", en: "Walk away" },
        good: false,
        reply: {
          vi: "Không cười bạn là tốt rồi! Nhưng nhặt một mình thì lâu lắm. Em có thể làm gì thêm không?",
          en: "Not laughing is good! But picking them up alone takes ages. Could you do something more?",
        },
      },
    ],
  },
  {
    scenarioId: "friend-kite",
    value: "fairness",
    question: {
      vi: "Em rất thích cục tẩy hình con mèo của bạn. Em sẽ làm gì?",
      en: "You really like your friend's cat-shaped eraser. What do you do?",
    },
    options: [
      {
        emoji: "🙏",
        label: { vi: "Hỏi mượn bạn, dùng xong trả lại", en: "Ask to borrow it and give it back after" },
        good: true,
        reply: {
          vi: "Đúng vậy! Giống như chiếc diều của Minh: hỏi trước thì bạn vui, lần sau bạn còn cho mượn nữa.",
          en: "That's it! Just like Minh's kite: asking first makes your friend happy, and they'll lend it again.",
        },
      },
      {
        emoji: "🤝",
        label: { vi: "Rủ bạn cùng dùng chung, thay phiên nhau", en: "Suggest sharing it and taking turns" },
        good: true,
        reply: {
          vi: "Vui đấy! Thay phiên thì cả hai cùng được dùng.",
          en: "Fun! When you take turns, you both get to use it.",
        },
      },
      {
        emoji: "🫣",
        label: { vi: "Lấy luôn khi bạn không để ý", en: "Take it when they aren't looking" },
        good: false,
        reply: {
          vi: "Nếu đồ em thích nhất tự nhiên biến mất, em sẽ thấy sao nhỉ?",
          en: "If your favourite thing suddenly disappeared, how would you feel?",
        },
      },
      {
        emoji: "✊",
        label: { vi: "Giật lấy xem một chút", en: "Grab it for a quick look" },
        good: false,
        reply: {
          vi: "Em chỉ muốn xem thôi, Mầm hiểu! Nhưng bị giật đồ thì bạn có vui không? Có cách nào nhẹ nhàng hơn?",
          en: "You only want a look, Sprout understands! But would your friend like having it grabbed? Is there a gentler way?",
        },
      },
    ],
  },
];
