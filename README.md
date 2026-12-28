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
- Met someone already? **🚪 Exit** leaves the conversation without recording anything.
- **🧭 Route** (top bar) suggests where to go next and draws a dotted trail along the roads. Click it to turn it off.
- **🎯 Quests** are small games that practise the same values, with no timers and no failing:
  - 🐈 **Mướp the lost cat** (after meeting Grandma Năm): follow the “meow~”, find her in a bush, walk her home.
  - 🧹 **A tidy village** (after meeting Uncle Ba): walk over litter on the paths to pick it up.
  - 🌳 **Kindness Tree riddles**: each person you meet unlocks a riddle that moves their lesson to a new place. An unkind answer gets a Socratic hint and another try.
- 🇻🇳 / 🇬🇧 switches language at any time.

## Code map

| Path | What it does |
|---|---|
| `src/content/scenarios.ts` | All 7 scenarios as data: NPC, choices, Socratic questions, Đệ Tử Quy line, kind alternatives, repair |
| `src/ai/reasoner.ts` | `Reasoner` interface + `LocalReasoner`: reads free-text ideas, replies to feelings, builds the reasoning chain, evaluates the child's "why" |
| `src/game/VillageScene.ts` | Village map, houses, NPCs, proximity trigger, Kindness Tree, cat and litter games, route trail |
| `src/route.ts` | The suggested route: which person or quest comes next |
| `src/quests.ts` | Quest state (cat, litter, riddles), saved in `localStorage` |
| `src/content/quiz.ts` | Kindness Tree riddles, one per scene |
| `src/ui/quiz.ts` | The riddle window |
| `src/game/doll.ts` | Mana Seed paper-doll characters (body, outfit, hair) |
| `src/ui/dialogue.ts` | The conversation loop (choose → reflect → reason → why → repair → journal) |
| `src/ui/hud.ts` | Title screen, route chip, quests, Wisdom Journal, language toggle, Sprout's notes |
| `src/journal.ts` | Journal and NPC state, saved in `localStorage` |

## Assets

Copied from *3-kingdoms-chibi-td*: the Mana Seed Character Base demo (page 1) and the Gentle Forest tileset by Seliel the Shaper. The demo is free for commercial and non-commercial use (see `public/assets/characters/MANA_SEED_LICENSE.txt`). Houses are drawn in code.
