import Phaser from "phaser";
import "./style.css";
import { VillageScene } from "./game/VillageScene.js";
import { Dialogue } from "./ui/dialogue.js";
import { mountHud, showTitle } from "./ui/hud.js";
import { LocalReasoner } from "./ai/reasoner.js";

const host = document.getElementById("app")!;
const scene = new VillageScene();
const dialogue = new Dialogue(host, new LocalReasoner());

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
        onTalk: (scenario: import("./content/scenarios.js").Scenario) =>
          dialogue.open(scenario, {
            react: (npcId, mood) => scene.react(npcId, mood),
            finish: (npcId, done, mood) => {
              scene.setNpcState(npcId, done ? "done" : "needs-repair", mood);
              scene.release(npcId);
              scene.setLocked(false);
            },
          }),
      });
    },
  },
});

mountHud(host);
showTitle(host, () => scene.setLocked(false));

// Handy for debugging in the browser console.
(window as unknown as { village?: VillageScene }).village = scene;
