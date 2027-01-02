# Ngôi Nhà Nhỏ & Khu Phố Ấm Áp (Little House & Warm Village)

[![CI](https://github.com/NghiaNguyen170192/golden-rule-game/actions/workflows/ci.yml/badge.svg)](https://github.com/NghiaNguyen170192/golden-rule-game/actions/workflows/ci.yml)

▶ **Play online:** https://nghianguyen170192.github.io/golden-rule-game/

A gentle Phaser game that teaches children the **Golden Rule** and **Đệ Tử Quy** through an open village, an AI companion (**Mầm / Sprout**), Socratic questions and open reasoning. Design principles: [PRINCIPLES.md](PRINCIPLES.md).

## Run

```powershell
npm install
npm run dev        # http://localhost:5180
npm test           # reasoner, guardrails, AI proxy, quests
npm run build      # static build in dist/
```

To try the AI locally, copy `.env.example` to `.env`, put your OpenAI key in it and run `npm run dev`. The dev server runs the proxy itself, so the key stays out of the browser. Without a key the game runs on its local rules.

## AI: how it works and how to deploy it

The game is a static site, so **anything in its build is public, including a key**. The key therefore lives in a small Cloudflare Worker (`server/`), and the game calls the Worker.

```
child's own words -> distress check + masking (in the browser)
   -> Worker: same checks, rate limit -> retrieval -> OpenAI (+ moderation) -> output checks
   -> game.  No consent, offline, over 10 s, or a failed check -> LocalReasoner
```

When a child types or says something, the AI answers it: the villager's reaction, the reasoning steps and the feedback. Picture cards use teacher-written lines. Words go to the AI only after a parent and the child agree.

**Deploy with GitHub** (Settings → Secrets and variables → Actions):

| Kind | Name | Value |
|---|---|---|
| Secret | `OPENAI_API_KEY` | OpenAI project key. Use a *secret*: a *variable* is readable and is not masked in logs. |
| Secret | `CLOUDFLARE_API_TOKEN` | Token made from the "Edit Cloudflare Workers" template |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Shown in the Cloudflare dashboard |
| Variable | `ENABLE_AI` | `true` to deploy the proxy and switch AI on; anything else keeps the game local-only |
| Variable | `AI_TIMEOUT_MS` | Optional: how long to wait for a reply, default `10000`. Replies usually take 2 to 5 seconds. |

Then push to `main` or run **Deploy to GitHub Pages**. Model, effort and allowed sites are in `server/wrangler.toml`.

**Before any child uses it with AI on:**

- OpenAI's [under-18 guidance](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance) says not to process personal data of children under 13 without **zero data retention** on the API account. `store: false` is set, but that is not the same thing. Automatic masking can miss a name.
- Set a monthly spending limit on the OpenAI project. The proxy address is public; the origin check and rate limit slow abuse down but do not stop it.
- Ask a teacher to review `server/corpus.ts`. The Đạo đức entries are paraphrases, not MOET text.

**Read-aloud** uses the voices on the device. Vietnamese needs a Vietnamese voice: most phones have one; on Windows use Microsoft Edge or add the Vietnamese speech pack. Without one the game stays silent in Vietnamese.

## How to play

- Walk with the arrow keys or WASD, or click where you want to go.
- Walk up to anyone in the village. The conversation opens on its own.
- Pick a choice (kind, half-way or unkind, shuffled), or write **your own idea**.
- Mầm asks three short questions (what happened, the Golden Rule swap, what we do at home), then thinks out loud step by step.
- Say *why* (a card, or your own words). Mầm names the kind of thinking it sees, and asks one gentle follow-up if the answer is unclear.
- After an unkind choice you can **go back and fix it**. Fixing counts as much as getting it right.
- Every reflection becomes a page in the **Wisdom Journal** and a blossom on the **Kindness Tree**. There are no scores.
- Met someone already? **🚪 Exit** leaves the conversation without recording anything.
- **🧭 Route** (top bar) suggests where to go next and puts a ⬇️ over the place. Click it to turn it off.
- **🎯 Quests** are small games that practise the same values, with no timers and no failing:
  - 🐈 **Mướp the lost cat** (after meeting Grandma Năm): follow the “meow~”, find her in a bush, walk her home.
  - 🧹 **A tidy village** (after meeting Uncle Ba): walk over litter on the paths to pick it up.
  - 🌳 **Kindness Tree riddles**: each person you meet unlocks a riddle that moves their lesson to a new place. Each has more than one kind answer. An unkind answer gets a Socratic hint and another try.
- 🔊 reads Mầm's lines and the cards aloud. 🎤 (after consent) lets a child speak instead of typing.
- After every two stories Mầm suggests a break and something kind to do offline.
- **👪 For parents & teachers** (inside the journal, behind a small sum): the Seed / Sprout / Bloom tags, which adults can correct, the AI switch and a data download for the pilot. Children never see the tags.
- 🇻🇳 / 🇬🇧 switches language at any time.

## Code map

| Path | What it does |
|---|---|
| `src/content/scenarios.ts` | All 7 scenarios as data: NPC, choices, Socratic questions, Đệ Tử Quy line, kind alternatives, repair |
| `src/ai/reasoner.ts` | `Reasoner` interface, the growth rubric, and `LocalReasoner` (offline rules) |
| `src/ai/hybrid.ts` | `HybridReasoner`: AI for the child's own words, falling back to `LocalReasoner` |
| `src/ai/guardrails.ts` | Masking, distress and injection checks, output checks. Shared by game and proxy |
| `server/` | AI proxy: `handler.ts` (stages, prompts), `retrieval.ts` (BM25 + embeddings, stage-gated), `corpus.ts` |
| `src/consent.ts`, `src/ui/adult.ts`, `src/ui/cards.ts` | Consent, adults' page, break card |
| `src/speech.ts`, `src/telemetry.ts` | Read-aloud and microphone; on-device pilot log |
| `src/game/VillageScene.ts` | Village map, houses, NPCs, proximity trigger, Kindness Tree, cat and litter games, route marker |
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
