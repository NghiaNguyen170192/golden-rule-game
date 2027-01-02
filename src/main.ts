import Phaser from "phaser";
import "./style.css";
import { VillageScene, type SceneHooks } from "./game/VillageScene.js";
import { Dialogue } from "./ui/dialogue.js";
import { Quiz } from "./ui/quiz.js";
import { mountHud, showTitle } from "./ui/hud.js";
import { HybridReasoner } from "./ai/hybrid.js";
import { AI_URL, consent } from "./consent.js";
import { showBreak, showConsent } from "./ui/cards.js";
import { OFFLINE } from "./content/offline.js";
import { quests } from "./quests.js";

const host = document.getElementById("app")!;
const scene = new VillageScene();
const dialogue = new Dialogue(
  host,
  new HybridReasoner({ url: AI_URL, allowed: consent.ai, timeoutMs: Number(import.meta.env.VITE_AI_TIMEOUT_MS) || undefined }),
);
const quiz = new Quiz(host);
const hud = mountHud(host, {
  guideEnabled: () => scene.guideEnabled(),
  toggleGuide: (on) => scene.setGuide(on),
});

/** Stories finished since the page opened. Every second one is a good place to stop. */
let stories = 0;
const STORIES_BEFORE_BREAK = 2;

/** Meeting someone can open a mini-game they ask for help with. */
function unlockQuests(npcId: string): void {
  if (npcId === "grandma" && quests.kitten() === "locked") {
    quests.setKitten("open");
    hud.toast({
      vi: "👵 Bà Năm nhờ: “Mèo Mướp của bà đi lạc đâu mất rồi. Cháu tìm giúp bà nhé!” 🐈",
      en: "👵 Grandma Năm asks: “My cat Mướp has wandered off. Could you help me find her?” 🐈",
    });
  }
  if (npcId === "bacba" && !quests.litterOpen()) {
    quests.openLitter();
    hud.toast({
      vi: "👨 Bác Ba nhờ: “Đường xóm mình có ít rác, cháu nhặt giúp bác cho sạch nhé!” 🧹",
      en: "👨 Uncle Ba asks: “There's some litter on our paths. Could you help me tidy up?” 🧹",
    });
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#2f6a32",
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [],
  callbacks: {
    postBoot: (game) => {
      game.scene.add("village", scene, true, {
        onTalk: (scenario) =>
          dialogue.open(scenario, {
            react: (npcId, mood) => scene.react(npcId, mood),
            finish: (npcId, done, mood) => {
              scene.setNpcState(npcId, done ? "done" : "needs-repair", mood);
              scene.release(npcId);
              unlockQuests(npcId);
              if (++stories % STORIES_BEFORE_BREAK === 0) showBreak(host, OFFLINE[scenario.id]!, () => scene.setLocked(false));
              else scene.setLocked(false);
            },
            leave: (npcId) => {
              scene.restoreMood(npcId);
              scene.release(npcId);
              scene.setLocked(false);
            },
          }),
        onTree: () =>
          quiz.open(() => {
            scene.releaseTree();
            scene.setLocked(false);
          }),
        onToast: (text) => hud.toast(text),
        onGuide: (s) => hud.setGuide(s),
      } satisfies SceneHooks);
    },
  },
});

showTitle(host, () => {
  const play = () => scene.setLocked(false);
  if (consent.available() && !consent.decided()) showConsent(host, play);
  else play();
});

// Handy for debugging in the browser console.
(window as unknown as { village?: VillageScene }).village = scene;
