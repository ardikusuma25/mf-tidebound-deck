# TIDEBOUND — The Lantern Archipelago

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ardikusuma25/mf-tidebound-deck/rank.svg)](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ardikusuma25/mf-tidebound-deck/rank.svg)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ardikusuma25/mf-tidebound-deck/reward.svg)](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ardikusuma25/mf-tidebound-deck/reward.svg)

You are the **lantern keeper** of a floating archipelago the monsoon is
swallowing island by island. Climb a **branching chain of 15 islands** —
fights, elites, rests, shops and mysteries, all visible before you sail —
drafting a deck as you go, and kill the **Monsoon Leviathan** at the top.

The signature mechanic is the **TIDE**: HIGH TIDE and LOW TIDE alternate
every turn on a big meter, and cards marked **▲** or **▼** burst with bonus
damage, Block or draw when played in their matching tide (boosted numbers
light up gold on the card face). Play order becomes a plan, and **Retain**
cards let you hold a wave for the right water.

A fully offline static browser game: no libraries, no network, no external
fonts or images. All art is procedural canvas drawing; all sound is
synthesised with WebAudio.

## How to play

| Input | Action |
| --- | --- |
| **Click a glowing island** | Sail there (fight / elite / rest / shop / mystery / boss) |
| **Click a card** | Play it; targeted cards then ask you to click an enemy |
| **1–9** | Play the card in that hand slot |
| **← / → / Tab**, then **Enter** | Choose a target, confirm the selected card |
| **E** or **Space** | End turn — enemies act exactly as their intent badges promised |
| **D** or **DECK** button | View your whole deck |
| **Esc** | Deselect / close overlay |
| **M** | Mute |

### The rules of the tide

- **Combat.** Draw 5 cards, spend 3 Energy, hand cap 10. Block resets each
  turn. Draw, discard and exhaust piles are always counted on screen.
- **Intents are honest.** Every enemy wears a huge badge — `⚔ 14`,
  `⚔ 5×3`, `🛡 BLOCK 12`, `⬆ STR +2`, `⬇ Weak`, `⚠ CHARGING`. The number shown
  is the number that lands, locked at End Turn.
- **Three archetypes, 38 draftable cards.** **Wave** hits many times and
  applies **Soaked** (+50% damage taken). **Reef** stacks Block and
  **Coral** thorns. **Lantern** draws, gains Energy and burns with
  **Ember**. Rarities, 0–3 costs, and **Exhaust / Retain / Innate**
  keywords; every card upgrades to a `+` version at rest sites.
- **Draft or skip.** After each fight: gold, the lantern mends 8 HP, plus a
  draft of 1 card from 3 —
  or **SKIP**, because a thin deck draws its best cards more often. Elites
  also grant a **relic** (12 passive rule-changers: +1 Energy, tide
  bonuses +2, keep half your Block, and more).
- **The map is the plan.** Risk is visible up front: elites guard relics,
  shops sell cards/relics and **remove** cards (thinning), rests heal
  *or* upgrade, mysteries gamble. A rest island waits before the boss.
- **Enemies.** 9 storm creatures with distinct intent patterns (charging
  golems, summoning choirs, debuffing bells), 2 elites, and the two-phase
  **Monsoon Leviathan**, which gains Strength and summons help below half
  HP. HP 0 ends the run; killing the boss wins it. End screens tally the
  whole run.
- **Seeds.** Add `?seed=123` to replay or share an exact run.
  `?selftest=1` runs headless balance simulations (greedy-bot win rates
  plus an intent-honesty audit) into the console and `window.__selftest`.

## Screenshots

1. `screenshots/1-cover.jpg` — mid-combat: keeper vs Storm Wraith and Reef
   Golem, intent badges, HIGH TIDE meter, energy 3/3, hand of 5 cards with
   tide boosts highlighted, piles and relics counted.
2. `screenshots/2-map.jpg` — the branching 15-island chain with legend,
   visited path and glowing reachable islands.
3. `screenshots/3-reward.jpg` — elite reward draft: 1 of 3 rare cards,
   SKIP, relic gained, deck summary.
4. `screenshots/4-boss.jpg` — Monsoon Leviathan phase 2, intent `⚔ 9×3`,
   LOW TIDE.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server. Desktop browser,
keyboard and mouse. Staged screenshot scenes (real game state,
deterministic): `?shot=cover&seed=9`, `?shot=map&seed=9`,
`?shot=reward&seed=9`, `?shot=boss&seed=9`. See `shots.json`.

## Source layout

One clear job per file, named for what it does:

- `game/index.html` — page shell and canvas
- `game/src/seeded-random.js` — deterministic RNG (`?seed=` replays a run)
- `game/src/card-catalog.js` — starter deck + 38-card draft pool, 3 archetypes
- `game/src/relic-catalog.js` — 12 passive rule-changers
- `game/src/enemy-intents.js` — 9 enemies, 2 elites, 2-phase boss, honest intents
- `game/src/tide-system.js` — HIGH/LOW tide, boosted card numbers
- `game/src/island-map.js` — branching 15-island chain generation
- `game/src/world-state.js` — run state, reward draft, shop, rest, events
- `game/src/combat-engine.js` — turns, Energy, statuses, greedy-bot self-test
- `game/src/render-cards.js` — card faces, cost orbs, gold boosted numbers
- `game/src/render-combat.js` — fight scene, intent badges, tide meter, hand
- `game/src/render-map.js` — island chain, routes, legend
- `game/src/render-screens.js` — title, reward, shop, rest, event, end, deck
- `game/src/screenshot-staging.js` — deterministic `?shot=` scenes
- `game/src/audio-synth.js` — WebAudio hits, chimes, tide wash
- `game/src/main.js` — boot, mouse/keyboard input, animation loop
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json`
- `serve.ts` — tiny static server for local play

## License

MIT — see `LICENSE`.
