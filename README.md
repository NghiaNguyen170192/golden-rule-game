# Ngôi Nhà Nhỏ & Khu Phố Ấm Áp (Little House & Warm Village)

[![CI](https://github.com/NghiaNguyen170192/golden-rule-game/actions/workflows/ci.yml/badge.svg)](https://github.com/NghiaNguyen170192/golden-rule-game/actions/workflows/ci.yml)

▶ **Play online:** https://nghianguyen170192.github.io/golden-rule-game/

A gentle Phaser game that teaches children the **Golden Rule** and **Đệ Tử Quy** through an open village, an AI companion (**Mầm / Sprout**), Socratic questions and open reasoning. Design principles: [PRINCIPLES.md](PRINCIPLES.md).

## Run

```powershell
npm install
npm run dev        # http://localhost:5180
npm test           # reasoner tests
npm run build      # static build in dist/
```

## How to play

- Walk with the arrow keys or WASD, or click where you want to go.
- Walk up to anyone in the village. The conversation opens on its own.
- Pick a choice (kind, half-way or unkind, shuffled), or write **your own idea**.
- Mầm asks three short questions (what happened, the Golden Rule swap, what we do at home), then thinks out loud step by step.
- Say *why* (a card, or your own words). Mầm names the kind of thinking it sees.
- After an unkind choice you can **go back and fix it**. Fixing counts as much as getting it right.
- Every reflection becomes a page in the **Wisdom Journal** and a blossom on the **Kindness Tree**. There are no scores.
- 🔊 on any line reads it aloud. 🇻🇳 / 🇬🇧 switches language at any time.

## Code map

| Path | What it does |
|---|---|
| `src/content/scenarios.ts` | All 7 scenarios as data: NPC, choices, Socratic questions, Đệ Tử Quy line, kind alternatives, repair |
| `src/ai/reasoner.ts` | `Reasoner` interface + `LocalReasoner`: reads free-text ideas, replies to feelings, builds the reasoning chain, evaluates the child's "why" |
| `src/game/VillageScene.ts` | Village map, houses, NPCs, proximity trigger, Kindness Tree |
| `src/game/doll.ts` | Mana Seed paper-doll characters (body, outfit, hair) |
| `src/ui/dialogue.ts` | The conversation loop (choose → reflect → reason → why → repair → journal) |
| `src/ui/hud.ts` | Title screen, language toggle, Wisdom Journal |
| `src/journal.ts` | Journal and NPC state, saved in `localStorage` |

## Assets

Copied from *3-kingdoms-chibi-td*: the Mana Seed Character Base demo (page 1) and the Gentle Forest tileset by Seliel the Shaper. The demo is free for commercial and non-commercial use (see `public/assets/characters/MANA_SEED_LICENSE.txt`). Houses are drawn in code.
