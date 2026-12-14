import Phaser from "phaser";
import { PLAYER_LOOK, SCENARIOS, type Mood, type Scenario } from "../content/scenarios.js";
import { journal, type NpcState } from "../journal.js";
import { onLangChange, t } from "../i18n.js";
import { Doll, facingToward, queueLook } from "./doll.js";

const TILE = 16;
const SCALE = 3;
const T = TILE * SCALE; // 48px on screen
export const MAP_COLS = 36;
export const MAP_ROWS = 26;

/** Frames on the Gentle Forest sheet (16 columns of 16px). */
const GRASS = [5 * 16 + 1, 5 * 16 + 2];
const DIRT = [1 * 16 + 2, 1 * 16 + 1];
const FLOWERS = [6 * 16 + 8, 6 * 16 + 9, 6 * 16 + 10];

const TALK_DIST = 70;
const RELEASE_DIST = 120;
const SPEED = 170;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface HouseDef {
  col: number;
  row: number;
  w: number;
  h: number;
  wall: number;
  roof: number;
  label?: { vi: string; en: string };
}

const HOUSES: HouseDef[] = [
  { col: 2, row: 3, w: 7, h: 5, wall: 0xf1dfb4, roof: 0xb5452f, label: { vi: "Nhà em", en: "Your home" } },
  { col: 24, row: 3, w: 7, h: 5, wall: 0xf3e3c3, roof: 0x9c3b2a, label: { vi: "Nhà bà", en: "Grandma's" } },
  { col: 25, row: 15, w: 7, h: 4, wall: 0xe9d7b0, roof: 0x7d5a3c, label: { vi: "Nhà bác Ba", en: "Uncle Ba's" } },
];

/** Kindness Tree in the village square. Grows a blossom per journal page. */
const TREE_TILE = { x: 22, y: 10 };

interface Npc {
  scenario: Scenario;
  doll: Doll;
  name: Phaser.GameObjects.Text;
  badge: Phaser.GameObjects.Text;
  prop?: Phaser.GameObjects.Text;
  emote: Phaser.GameObjects.Text;
  home: { x: number; y: number };
  wanderDir: number;
  /** Must walk away before this NPC can start talking again. */
  armed: boolean;
}

export interface SceneHooks {
  onTalk: (scenario: Scenario) => void;
}

function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const MOOD_EMOJI: Record<Mood, string> = { happy: "😊", neutral: "😐", sad: "😢", surprised: "😮", sleepy: "😴" };

export class VillageScene extends Phaser.Scene {
  private hooks!: SceneHooks;
  private player!: Doll;
  private sprout!: Phaser.GameObjects.Container;
  private npcs: Npc[] = [];
  private solids: Rect[] = [];
  private path = new Set<string>();
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private target: { x: number; y: number } | null = null;
  private marker!: Phaser.GameObjects.Arc;
  private locked = true;
  private blossomLayer!: Phaser.GameObjects.Container;
  private blossomCount = 0;
  private houseLabels: Array<{ text: Phaser.GameObjects.Text; def: HouseDef }> = [];

  constructor() {
    super("village");
  }

  init(data: SceneHooks): void {
    this.hooks = data;
  }

  preload(): void {
    this.load.spritesheet("forest", "assets/maps/forest.png", { frameWidth: TILE, frameHeight: TILE });
    this.load.spritesheet("trees", "assets/maps/trees.png", { frameWidth: 80, frameHeight: 96 });
    this.load.spritesheet("props", "assets/maps/props32.png", { frameWidth: 32, frameHeight: 32 });
    queueLook(this.load, PLAYER_LOOK);
    for (const s of SCENARIOS) queueLook(this.load, s.npc.look);
  }

  create(): void {
    const rand = mulberry32(20261214);
    this.layPaths();
    this.drawGround(rand);
    for (const h of HOUSES) this.drawHouse(h);
    this.drawKindnessTree();
    this.scatterNature(rand);
    this.spawnNpcs();

    const start = this.tileCenter(19, 15);
    this.player = new Doll(this, start.x, start.y, PLAYER_LOOK, 1.6);
    this.sprout = this.makeSprout(start.x - 30, start.y - 50);

    this.marker = this.add.circle(0, 0, 8, 0xffffff, 0.5).setVisible(false).setDepth(1);

    const worldW = MAP_COLS * T;
    const worldH = MAP_ROWS * T;
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player.container, true, 0.12, 0.12);
    this.cameras.main.setRoundPixels(true);

    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keys = kb.addKeys("W,A,S,D") as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (this.locked) return;
      this.target = { x: p.worldX, y: p.worldY };
      this.marker.setPosition(p.worldX, p.worldY).setVisible(true).setAlpha(0.6);
    });

    journal.onChange(() => this.syncBlossoms(true));
    onLangChange(() => this.relabel());
  }

  // ---- Public API used by the dialogue -----------------------------------

  setLocked(on: boolean): void {
    this.locked = on;
    this.target = null;
    this.marker?.setVisible(false);
    if (on) this.player?.setMoving(false);
    // Keep the child and the NPC visible above the dialogue box.
    const cam = this.cameras?.main;
    if (cam && this.player) {
      const lift = on ? Math.round(this.scale.height * 0.22) : 0;
      cam.setFollowOffset(0, -lift);
      cam.setBounds(0, 0, MAP_COLS * T, MAP_ROWS * T + lift);
    }
  }

  /** NPC reacts with a mood emote and keeps that face. */
  react(npcId: string, mood: Mood): void {
    const npc = this.npcs.find((n) => n.scenario.npc.id === npcId);
    if (!npc) return;
    npc.emote.setText(MOOD_EMOJI[mood]).setScale(0.2).setAlpha(1);
    this.tweens.add({ targets: npc.emote, scale: 1, duration: 350, ease: "Back.Out" });
    if (mood === "happy") this.hearts(npc.doll.x, npc.doll.y - 90);
  }

  setNpcState(npcId: string, state: NpcState, mood: Mood): void {
    journal.setNpc(npcId, state, mood);
    const npc = this.npcs.find((n) => n.scenario.npc.id === npcId);
    if (npc) this.applyBadge(npc);
  }

  /** Called when a conversation ends: the NPC waits until the child walks away. */
  release(npcId: string): void {
    const npc = this.npcs.find((n) => n.scenario.npc.id === npcId);
    if (npc) npc.armed = false;
  }

  /** Player and NPC turn to face each other. */
  faceEachOther(npcId: string): void {
    const npc = this.npcs.find((n) => n.scenario.npc.id === npcId);
    if (!npc) return;
    this.player.setFacing(facingToward(npc.doll.x - this.player.x, npc.doll.y - this.player.y));
    npc.doll.setFacing(facingToward(this.player.x - npc.doll.x, this.player.y - npc.doll.y));
    npc.doll.setMoving(false);
  }

  // ---- Frame loop ---------------------------------------------------------

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    if (!this.locked) this.movePlayer(dt);
    this.player.update(delta);

    // Sprout floats beside the player.
    const sx = this.player.x - 34;
    const sy = this.player.y - 70 + Math.sin(this.time.now / 300) * 5;
    this.sprout.x += (sx - this.sprout.x) * Math.min(1, dt * 4);
    this.sprout.y += (sy - this.sprout.y) * Math.min(1, dt * 4);
    this.sprout.setDepth(this.player.y + 1);

    for (const npc of this.npcs) {
      this.wander(npc, delta);
      npc.doll.update(delta);
      const top = npc.doll.y - 28 * npc.scenario.npc.scale - 22;
      npc.name.setPosition(npc.doll.x, top).setDepth(10000);
      npc.badge.setPosition(npc.doll.x - 14, top - 26).setDepth(10000);
      npc.emote.setPosition(npc.doll.x + 14, top - 26).setDepth(10001);
      npc.prop?.setPosition(npc.doll.x + 22, npc.doll.y - 6).setDepth(npc.doll.y + 1);

      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.doll.x, npc.doll.y);
      if (!npc.armed && d > RELEASE_DIST) npc.armed = true;
      if (!this.locked && npc.armed && d < TALK_DIST) {
        npc.armed = false;
        this.setLocked(true);
        this.faceEachOther(npc.scenario.npc.id);
        this.hooks.onTalk(npc.scenario);
      }
    }
    if (this.marker.visible) this.marker.setAlpha(Math.max(0, this.marker.alpha - dt * 0.6));
  }

  private movePlayer(dt: number): void {
    let vx = 0;
    let vy = 0;
    const k = this.keys;
    if (this.cursors.left.isDown || k.A!.isDown) vx -= 1;
    if (this.cursors.right.isDown || k.D!.isDown) vx += 1;
    if (this.cursors.up.isDown || k.W!.isDown) vy -= 1;
    if (this.cursors.down.isDown || k.S!.isDown) vy += 1;

    if (vx || vy) {
      this.target = null;
      this.marker.setVisible(false);
    } else if (this.target) {
      const dx = this.target.x - this.player.x;
      const dy = this.target.y - this.player.y;
      const d = Math.hypot(dx, dy);
      if (d < 6) {
        this.target = null;
        this.marker.setVisible(false);
      } else {
        vx = dx / d;
        vy = dy / d;
      }
    }

    if (!vx && !vy) {
      this.player.setMoving(false);
      return;
    }
    const len = Math.hypot(vx, vy);
    const step = SPEED * dt;
    const mx = (vx / len) * step;
    const my = (vy / len) * step;
    const c = this.player.container;
    const nx = c.x + mx;
    const ny = c.y + my;
    let moved = false;
    if (!this.blocked(nx, c.y)) {
      c.x = nx;
      moved = true;
    }
    if (!this.blocked(c.x, ny)) {
      c.y = ny;
      moved = true;
    }
    if (!moved) this.target = null;
    this.player.setMoving(moved);
    this.player.setFacing(facingToward(mx, my));
  }

  private blocked(x: number, y: number): boolean {
    const foot: Rect = { x: x - 10, y: y - 6, w: 20, h: 10 };
    if (foot.x < 8 || foot.y < 40 || foot.x + foot.w > MAP_COLS * T - 8 || foot.y + foot.h > MAP_ROWS * T - 8) return true;
    return this.solids.some((r) => foot.x < r.x + r.w && foot.x + foot.w > r.x && foot.y < r.y + r.h && foot.y + foot.h > r.y);
  }

  private wander(npc: Npc, delta: number): void {
    const range = npc.scenario.npc.wander;
    if (!range || this.locked) {
      if (range) npc.doll.setMoving(false);
      return;
    }
    const c = npc.doll.container;
    c.x += npc.wanderDir * 50 * (delta / 1000);
    if (Math.abs(c.x - npc.home.x) > range * T) {
      c.x = npc.home.x + Math.sign(c.x - npc.home.x) * range * T;
      npc.wanderDir *= -1;
    }
    npc.doll.setMoving(true);
    npc.doll.setFacing(npc.wanderDir > 0 ? 2 : 1);
  }

  // ---- World building -------------------------------------------------------

  private tileCenter(col: number, row: number): { x: number; y: number } {
    return { x: col * T + T / 2, y: row * T + T / 2 };
  }

  private layPaths(): void {
    const add = (c0: number, r0: number, c1: number, r1: number) => {
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) this.path.add(`${c},${r}`);
    };
    add(1, 13, 34, 14); // main road
    add(18, 2, 19, 24); // north–south road
    add(5, 8, 5, 12); // home door
    add(27, 8, 27, 12); // grandma door
    add(28, 15, 28, 20); // Uncle Ba door → main road (under the house roof is hidden by the house)
    add(6, 15, 7, 21); // path to the meadow
    add(8, 20, 17, 21); // meadow lane
  }

  private drawGround(rand: () => number): void {
    const data: number[][] = [];
    for (let r = 0; r < MAP_ROWS; r++) {
      const line: number[] = [];
      for (let c = 0; c < MAP_COLS; c++) {
        if (this.path.has(`${c},${r}`)) line.push(DIRT[rand() < 0.8 ? 0 : 1]!);
        else line.push(GRASS[rand() < 0.5 ? 0 : 1]!);
      }
      data.push(line);
    }
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const tiles = map.addTilesetImage("forest")!;
    map.createLayer(0, tiles, 0, 0)!.setScale(SCALE).setDepth(-10);

    for (let r = 1; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if (this.path.has(`${c},${r}`) || rand() > 0.07) continue;
        this.add
          .image(c * T, r * T, "forest", FLOWERS[Math.floor(rand() * FLOWERS.length)])
          .setOrigin(0)
          .setScale(SCALE)
          .setDepth(-9);
      }
    }
  }

  private drawHouse(h: HouseDef): void {
    const x = h.col * T;
    const y = h.row * T;
    const w = h.w * T;
    const hh = h.h * T;
    const roofH = hh * 0.55;
    const g = this.add.graphics();
    g.setDepth(y + hh);

    // Walls.
    g.fillStyle(0x5b3a24, 1).fillRect(x + 6, y + roofH - 6, w - 12, hh - roofH + 6);
    g.fillStyle(h.wall, 1).fillRect(x + 10, y + roofH - 4, w - 20, hh - roofH);
    // Door.
    const doorX = x + w / 2 - 18;
    g.fillStyle(0x6b3f22, 1).fillRoundedRect(doorX, y + hh - 62, 36, 58, { tl: 14, tr: 14, bl: 0, br: 0 });
    g.fillStyle(0xe2b04a, 1).fillCircle(doorX + 28, y + hh - 32, 3);
    // Windows.
    for (const wx of [x + 26, x + w - 26 - 40]) {
      g.fillStyle(0x5b3a24, 1).fillRect(wx - 3, y + roofH + 14, 46, 38);
      g.fillStyle(0xa8dcef, 1).fillRect(wx, y + roofH + 17, 40, 32);
      g.lineStyle(3, 0x5b3a24, 1).lineBetween(wx + 20, y + roofH + 17, wx + 20, y + roofH + 49);
      g.fillStyle(0x3f8f3a, 1).fillRect(wx - 3, y + roofH + 50, 46, 8);
      g.fillStyle(0xff7aa8, 1).fillCircle(wx + 8, y + roofH + 50, 4).fillCircle(wx + 30, y + roofH + 50, 4);
    }
    // Roof, with tile rows.
    g.fillStyle(0x3a1f14, 1).fillTriangle(x - 12, y + roofH + 2, x + w / 2, y - 18, x + w + 12, y + roofH + 2);
    g.fillStyle(h.roof, 1).fillTriangle(x - 6, y + roofH - 2, x + w / 2, y - 12, x + w + 6, y + roofH - 2);
    g.lineStyle(2, 0x000000, 0.18);
    for (let i = 1; i < 5; i++) {
      const ly = y - 12 + ((roofH + 10) * i) / 5;
      const half = ((ly - (y - 12)) / (roofH + 10)) * (w / 2 + 6);
      g.lineBetween(x + w / 2 - half, ly, x + w / 2 + half, ly);
    }

    if (h.label) {
      const text = this.add
        .text(x + w / 2, y + roofH * 0.55, t(h.label), {
          fontFamily: "Nunito, Arial",
          fontSize: "16px",
          color: "#fff8e6",
          stroke: "#3a1f14",
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(y + hh + 1);
      this.houseLabels.push({ text, def: h });
    }
    // Solid body; the door gap is not needed because NPCs stand outside.
    this.solids.push({ x: x + 4, y: y + roofH * 0.6, w: w - 8, h: hh - roofH * 0.6 });
  }

  private drawKindnessTree(): void {
    const p = this.tileCenter(TREE_TILE.x, TREE_TILE.y);
    this.add.image(p.x, p.y + 10, "trees", 0).setOrigin(0.5, 0.95).setScale(2).setDepth(p.y + 10);
    this.blossomLayer = this.add.container(p.x, p.y + 10).setDepth(p.y + 11);
    this.solids.push({ x: p.x - 20, y: p.y - 6, w: 40, h: 18 });
    const sign = this.add
      .text(p.x, p.y + 30, "🌸", { fontSize: "18px" })
      .setOrigin(0.5)
      .setDepth(p.y + 12);
    sign.setInteractive();
    this.syncBlossoms(false);
  }

  private syncBlossoms(animate: boolean): void {
    const want = journal.blossoms();
    if (want < this.blossomCount) {
      this.blossomLayer.removeAll(true);
      this.blossomCount = 0;
    }
    const rand = mulberry32(7);
    // Skip the random numbers already used by existing blossoms.
    for (let i = 0; i < this.blossomCount * 2; i++) rand();
    while (this.blossomCount < want) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 62;
      const bx = Math.cos(a) * r;
      const by = -120 + Math.sin(a) * r * 0.8;
      const flower = this.add.text(bx, by, this.blossomCount % 3 === 2 ? "🌼" : "🌸", { fontSize: "22px" }).setOrigin(0.5);
      this.blossomLayer.add(flower);
      if (animate) {
        flower.setScale(0);
        this.tweens.add({ targets: flower, scale: 1, duration: 700, ease: "Back.Out", delay: 200 });
      }
      this.blossomCount++;
    }
  }

  private scatterNature(rand: () => number): void {
    const blockedTile = (c: number, r: number) => {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (this.path.has(`${c + dc},${r + dr}`)) return true;
      for (const h of HOUSES) if (c >= h.col - 1 && c <= h.col + h.w && r >= h.row - 2 && r <= h.row + h.h + 1) return true;
      if (Math.abs(c - TREE_TILE.x) < 3 && Math.abs(r - TREE_TILE.y) < 4) return true;
      for (const s of SCENARIOS) {
        const range = s.npc.wander ?? 0;
        if (Math.abs(c - s.npc.tile.x) <= 2 + range && Math.abs(r - s.npc.tile.y) <= 2) return true;
      }
      return false;
    };

    const tree = (c: number, r: number, scale: number) => {
      const x = c * T + T / 2 + (rand() - 0.5) * 16;
      const y = r * T + T / 2;
      this.add.image(x, y, "trees", rand() < 0.5 ? 0 : 1).setOrigin(0.5, 0.95).setScale(scale).setDepth(y);
      this.solids.push({ x: x - 14, y: y - 12, w: 28, h: 16 });
    };

    // Forest edge.
    for (let c = 0; c < MAP_COLS; c += 2) {
      if (!this.path.has(`${c},0`) && !this.path.has(`${c + 1},1`)) tree(c, 1, 1.5);
      if (!this.path.has(`${c},${MAP_ROWS - 1}`)) tree(c, MAP_ROWS - 1, 1.5);
    }
    for (let r = 3; r < MAP_ROWS - 1; r += 2) {
      if (!this.path.has(`0,${r}`) && !this.path.has(`1,${r}`)) tree(0, r, 1.5);
      if (!this.path.has(`${MAP_COLS - 1},${r}`) && !this.path.has(`${MAP_COLS - 2},${r}`)) tree(MAP_COLS - 1, r, 1.5);
    }

    // Groves, bushes and rocks inside the village.
    for (let i = 0; i < 70; i++) {
      const c = 2 + Math.floor(rand() * (MAP_COLS - 4));
      const r = 3 + Math.floor(rand() * (MAP_ROWS - 5));
      if (blockedTile(c, r)) continue;
      const roll = rand();
      if (roll < 0.3) tree(c, r, 1.3);
      else {
        const x = c * T + T / 2;
        const y = r * T + T / 2;
        const frame = roll < 0.65 ? 2 : roll < 0.8 ? 1 : roll < 0.9 ? 3 : 0;
        this.add.image(x, y, "props", frame).setOrigin(0.5, 0.85).setScale(1.5).setDepth(y);
        if (frame !== 3) this.solids.push({ x: x - 16, y: y - 14, w: 32, h: 16 });
      }
    }
  }

  private spawnNpcs(): void {
    for (const scenario of SCENARIOS) {
      const def = scenario.npc;
      const p = this.tileCenter(def.tile.x, def.tile.y);
      const doll = new Doll(this, p.x, p.y, def.look, def.scale);
      const name = this.add
        .text(p.x, p.y, t(def.name), {
          fontFamily: "Nunito, Arial",
          fontSize: "14px",
          color: "#ffffff",
          backgroundColor: "#00000066",
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);
      const badge = this.add.text(p.x, p.y, "", { fontSize: "22px" }).setOrigin(0.5);
      const emote = this.add.text(p.x, p.y, MOOD_EMOJI[journal.npcMood(def.id) ?? def.startMood], { fontSize: "22px" }).setOrigin(0.5);
      const prop = def.prop ? this.add.text(p.x, p.y, def.prop, { fontSize: "22px" }).setOrigin(0.5, 1) : undefined;
      const npc: Npc = { scenario, doll, name, badge, emote, prop, home: { ...p }, wanderDir: 1, armed: true };
            this.applyBadge(npc);
      this.npcs.push(npc);
    }
  }

  private applyBadge(npc: Npc): void {
    const state = journal.npcState(npc.scenario.npc.id);
    npc.badge.setText(state === "new" ? "💬" : state === "needs-repair" ? "💭" : "💖");
  }

  private relabel(): void {
    for (const npc of this.npcs) npc.name.setText(t(npc.scenario.npc.name));
    for (const { text, def } of this.houseLabels) if (def.label) text.setText(t(def.label));
  }

  private makeSprout(x: number, y: number): Phaser.GameObjects.Container {
    const glow = this.add.circle(0, 0, 16, 0xbaff8a, 0.35);
    const core = this.add.circle(0, 0, 9, 0xe9ffd2, 0.95);
    const leaf = this.add.text(0, -2, "🌱", { fontSize: "16px" }).setOrigin(0.5);
    this.tweens.add({ targets: glow, scale: 1.35, alpha: 0.15, duration: 900, yoyo: true, repeat: -1 });
    return this.add.container(x, y, [glow, core, leaf]);
  }

  private hearts(x: number, y: number): void {
    for (let i = 0; i < 5; i++) {
      const h = this.add.text(x + (Math.random() - 0.5) * 50, y, "💗", { fontSize: "16px" }).setOrigin(0.5).setDepth(20000);
      this.tweens.add({
        targets: h,
        y: y - 60 - Math.random() * 30,
        alpha: 0,
        duration: 1300,
        delay: i * 120,
        onComplete: () => h.destroy(),
      });
    }
  }
}
