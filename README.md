# STARLIGHT SURVEY

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/weni2601/starlight-survey-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/weni2601/starlight-survey-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A top-down 2D star-system survey game, made for the
[make.fun space exploration bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
Pilot the survey ship SS Meridian across a seeded star map, scan unknown
worlds, survey them for samples and credits, and mind your fuel — the
farther worlds pay more, but getting home costs fuel too.

## How to play

- **Thrust:** WASD / arrow keys. Thrust burns fuel; drifting is free.
- **Scan:** SPACE — reveals `???` worlds within range (costs 2 fuel).
- **Survey / refuel:** hold E near a scanned world to survey it
  (+samples, +credits, logged). Hold E docked at Harbor Station to refuel.
- **Autopilot:** click anywhere on the map and the ship flies there.
- **Goal:** survey all 6 worlds before your fuel runs out. Fuel 0 away
  from the station strands the ship.

## Worlds (near to far)

Veyra, Talos Minor, Ilya-3, Kethra Prime (ringed giant), Nereid Deep,
Ostara's Veil (rare garden world). All names are invented.

## Files

- `game/` — the static game: `index.html` plus one module per job
  (`config.js` tuning, `random.js` seeded RNG, `world.js` rules,
  `render.js` canvas + HUD, `input.js` keyboard + mouse, `shots.js`
  deterministic screenshot scenes, `main.js` loop). Vanilla JS, no
  libraries, no network requests, fully deterministic (seed 7).
- `screenshots/` — 4 renders from the game itself. `1-play.jpg` is the
  cover: mid-game, scanning Ilya-3, log full, fuel 62.
- `main.ts` — hand-in program (Node 22 stdlib only): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`.
- `vendor/makefun-game.ts` — kit library, unchanged.
- `serve.ts` — tiny local static server for play-testing
  (`node serve.ts`, then http://localhost:8080/).
- `shots.json` — the 4 screenshot scenes.

## Run locally

```sh
node serve.ts
# open http://localhost:8080/ — or ?shot=play&seed=7 for the cover scene,
# ?autoplay=1 for an autopilot run.
```
