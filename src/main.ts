import Phaser from "phaser";
import "./style.css";
import { VillageScene, type SceneHooks } from "./game/VillageScene.js";
import { Dialogue } from "./ui/dialogue.js";
import { Quiz } from "./ui/quiz.js";
import { mountHud, showTitle } from "./ui/hud.js";
import { LocalReasoner } from "./ai/reasoner.js";
import { quests } from "./quests.js";

const host = document.getElementById("app")!;
const scene = new VillageScene();
const dialogue = new Dialogue(host, new LocalReasoner());
const quiz = new Quiz(host);
const hud = mountHud(host, {
  guideEnabled: () => scene.guideEnabled(),
  toggleGuide: (on) => scene.setGuide(on),
});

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
              scene.setLocked(false);
              unlockQuests(npcId);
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

showTitle(host, () => scene.setLocked(false));

// Handy for debugging in the browser console.
(window as unknown as { village?: VillageScene }).village = scene;
