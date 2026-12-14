import Phaser from "phaser";
import type { Look } from "../content/scenarios.js";

/**
 * Mana Seed paper doll (page 1 only: stand + walk), as in 3-kingdoms-chibi-td.
 * Sheets are 512×512 with 64×64 frames, feet on row 44 of the cell.
 * Stand is rows 0–3, walk rows 4–7, both ordered down, up, right, left.
 */
export const FRAME = 64;
const COLS = 8;
const FEET_ROW = 44;

/** 0 down, 1 left, 2 right, 3 up. */
export type Facing = 0 | 1 | 2 | 3;
const SHEET_ROW: Record<Facing, number> = { 0: 0, 1: 3, 2: 2, 3: 1 };

type Layer = "0bas" | "1out" | "4har";

export function sheetPath(layer: Layer, code: string): string {
  const file = `char_a_p1_${layer}_${code}.png`;
  return layer === "0bas" ? `assets/characters/p1/${file}` : `assets/characters/p1/${layer}/${file}`;
}

export function sheetKey(layer: Layer, code: string): string {
  return `p1:${layer}:${code}`;
}

export function queueLook(loader: Phaser.Loader.LoaderPlugin, look: Look): void {
  const parts: Array<[Layer, string]> = [
    ["0bas", look.body],
    ["1out", look.outfit],
    ["4har", look.hair],
  ];
  for (const [layer, code] of parts) {
    const key = sheetKey(layer, code);
    if (!loader.textureManager.exists(key)) loader.spritesheet(key, sheetPath(layer, code), { frameWidth: FRAME, frameHeight: FRAME });
  }
}

export function facingToward(dx: number, dy: number): Facing {
  if (Math.abs(dx) > Math.abs(dy)) return dx >= 0 ? 2 : 1;
  return dy >= 0 ? 0 : 3;
}

export class Doll {
  readonly container: Phaser.GameObjects.Container;
  private layers: Phaser.GameObjects.Sprite[];
  private facing: Facing = 0;
  private moving = false;
  private clock = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, look: Look, scale: number) {
    const shadow = scene.add.ellipse(0, 0, 22 * scale, 8 * scale, 0x000000, 0.25);
    this.layers = [
      scene.add.sprite(0, 0, sheetKey("0bas", look.body), 0),
      scene.add.sprite(0, 0, sheetKey("1out", look.outfit), 0),
      scene.add.sprite(0, 0, sheetKey("4har", look.hair), 0),
    ];
    for (const s of this.layers) {
      // Anchor at the feet so the container's y is the ground line.
      s.setOrigin(0.5, FEET_ROW / FRAME);
      s.setScale(scale);
    }
    this.container = scene.add.container(x, y, [shadow, ...this.layers]);
    this.applyFrame();
  }

  get x(): number {
    return this.container.x;
  }
  get y(): number {
    return this.container.y;
  }

  setFacing(f: Facing): void {
    if (f === this.facing) return;
    this.facing = f;
    this.applyFrame();
  }

  setMoving(on: boolean): void {
    if (on === this.moving) return;
    this.moving = on;
    this.clock = 0;
    this.applyFrame();
  }

  update(dtMs: number): void {
    this.container.setDepth(this.container.y);
    if (!this.moving) return;
    this.clock += dtMs;
    this.applyFrame();
  }

  private applyFrame(): void {
    const row = SHEET_ROW[this.facing];
    const frame = this.moving
      ? (4 + row) * COLS + (Math.floor(this.clock / 120) % 6)
      : row * COLS;
    for (const s of this.layers) s.setFrame(frame);
  }
}
