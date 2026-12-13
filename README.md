# Ashfall Banner — 6 missions, 5 classes, 15 abilities, 5 terrain types, 6 enemy types

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/RealOverGrow/makefun-ashfall-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/RealOverGrow/makefun-ashfall-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics campaign. It auto-starts mid-battle at Ember
Ford on turn 3 — Sergeant Vale already shielded and bleeding, Old Yara
ignited, the combat log telling the story — and any click is your first order.
Lead five named banner-companions (Vanguard, Archer, Pyromancer, Cleric,
Lancer) across 6 missions: rout the Ember Ford raiders, seize the Charwood
banner, survive the Ridge of Bells, force the Sunken Causeway, take Ashfall
Gate, and slay Warlord Kharz on his pyre-field.

Every companion has 3 abilities (15 total: Cleave, Volley, Fireball, Mend,
Banner Charge…) on cooldowns. Terrain decides fights across 5 types: charwood
cover −3 damage, ridges +2 damage and +1 range, basalt rock blocks movement
and sight, the cinder river is impassable, ember walls burn crossing foes.
Six enemy types — raiders, crossbowmen, hexers who blast clusters, brutes,
shamans who mend their wounded, and the Warlord — each telegraphs its intent
("will strike Vale (3 tiles)") in the roster before it moves. Win by rout,
seizure, or survival; lose when the whole squad falls.

## Play

Serve `game/` statically and open `index.html` in a desktop browser
(no build step, no network requests, no assets — all art is canvas-drawn).

Click a companion, then a green tile to move and a foe in the red ring to
attack. Keys 1–3 arm abilities, Tab cycles companions, arrows + Enter drive
the cursor, E ends the turn, N marches to the next mission after victory,
R retries.

## Run the entry program

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/dossier.json` (via the kit's vendored `buildDossier`) plus copies
of `game/` and `screenshots/` — 4 screenshots at 1280×720, real headless
renders of four different missions mid-battle.

Source layout: `game/src/data.js` (terrain, classes, enemies, missions),
`game/src/engine.js` (pure turn engine + enemy AI, headless-testable),
`game/src/render.js` (battlefield + HUD), `game/src/main.js` (input, campaign).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
