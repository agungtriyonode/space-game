# WAYFARER: THE LAST RETURN

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/agungtriyonode/space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/agungtriyonode/space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete space exploration game for the [make.fun bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200): **"Make the best space exploration game"** — $175, 50 places, closes 7 Dec 2026 19:00 WIB.

## The game

How far do you dare to go — and can you make it back? Five worlds. One hundred seconds before the solar storm seals Haven Station. Every discovery spends the fuel you need to come home.

**Signature mechanic: RETURN WINDOW.** A live forward simulation of your trip home — fuel, time, and a ghost route on the map — with an OPEN / TIGHT / CLOSED verdict that changes with every decision. Fuel 0 is not the end: if your momentum can still carry you to the dock, you live.

- **Haven Station** — home base. Bring the data back here.
- **Cinder** — survey it to chart the Haven–Vesper ion lane.
- **Vesper** — a ringed giant; its anomaly reveals the Veil and a second lane.
- **Morrow** — Vesper's ice moon; a detour for cryo-fuel (+45, scan 4s + harvest 6s).
- **The Veil** — the far anomaly, 60 data, radiation eating your hull while you scan.

Win by scanning the Veil and docking at Haven before the storm closes. Lose ADRIFT (fuel gone and no coast home), LOST (the storm closes), or BREAKUP (hull 0). The death-cam names the cause, the place, and the last decision that led there.

## Controls

WASD thrust · Space afterburner · E hold to scan/harvest · Click a world to fly there · T autopilot · H fly home · R restart · P pause

## Play it

Static files, no network, no build step:

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

or open `game/index.html` from any static server. `?shot=cover|flight|discovery|return&seed=1` stages a screenshot scene.

## Build

`main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/src/core/` — tuning, seeded RNG, math, fixed-step loop, input
- `game/src/sim/` — the rules: ship physics, lanes, autopilot, return planner, scan, discoveries, hazards, docking, flow
- `game/src/render/` — space, bodies, ship, lanes, HUD, overlays (all canvas, no assets)
- `game/src/audio/` — a tiny WebAudio synth, no sound files
- `game/src/game/` — the four screenshot scenes, staged from the real simulation

## License

MIT — see [LICENSE](LICENSE).
