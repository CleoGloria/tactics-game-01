# 🌊 TIDEWARD

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/CleoGloria/tactics-game-01/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/CleoGloria/tactics-game-01/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Entered in [Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) on make.fun.

**Every round the tide floods the shore — fight from high ground or drown.**

A complete, original turn-based tactics game that plays offline in a
desktop browser from static files. Command a shore-warden crew against
the drowned across a 6-map campaign. The twist: on round 3 the sea
takes every shore and sandbar tile — flooded ground deals 3 damage a
round, costs triple to cross, and leaves you easy to hit. Tiles that
flood next round pulse blue, so every plan is a race against the water.

## The game

- **6 maps, 3 objectives** — rout the drowned, survive 6 rounds on the
  sandbar against reinforcements, and slay the LEVIATHAN that raises
  the tide. Heroes heal between maps and grow +4 HP / +1 damage every
  two maps.
- **6 heroes, 6 signature abilities** — Warden (Shieldwall taunt),
  Lancer (Piercing Lunge through two foes), Archer (Arrow Rain 3×3),
  Pyre Mage (Fireball plus-shape), Tidecaller (Surge: heal an ally or
  shove a foe into the flood), Scout (Shadowstep teleport, then attack).
- **6 enemy kinds with real AI** — Husks, poison Spitters, the Brute,
  terrain-ignoring Wraiths, mending Cultists and the splashing
  Leviathan. Foes score every reachable tile (expected damage, kills,
  wounded targets, cover, flood avoidance) and dashed intent lines show
  who each one is hunting.
- **Positioning is the game** — forest cover −25% to be hit, hills
  +10% hit and +1 damage, flanking +15% and +3 damage, flooded targets
  +10% to hit. Every modifier is named in the damage preview before
  you commit, and misses explain themselves in the battle log.
- **Readable at a glance** — bright sunlit board, chunky silhouettes per
  class, HP numbers on every unit, turn-order strip, blue move tiles /
  red attack range / purple ability tiles that never hide the board.
- **Seeded** (`?seed=yourword`), mouse + keyboard (A attack, Q ability,
  W wait, Space end turn, Tab/1–6 select, M mute), canvas art and a
  full WebAudio synth. No assets, no network, no build step.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Hand in / build the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

One job per file under `game/src/`: `data-classes.js` and
`data-maps.js` (content), `board.js` (terrain, tide, movement,
range), `combat.js` (hit/damage maths, abilities), `ai.js` (enemy
brain), `game-state.js` (turn flow), `render-board.js`,
`render-units.js`, `render-ui.js` (drawing), `input.js`, `audio.js`,
`shots.js` (screenshot staging) and `main.js` (boot + loop).
