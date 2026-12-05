# space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/zykll18/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/zykll18/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Survey — a complete, original space exploration game for make.fun's
best-space-exploration-game-20261204-1200 bounty. It runs in a desktop browser
from static files, offline, played with keyboard and mouse. Entered on
[make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## Run it

```sh
python3 -m http.server 8000 --directory game  # then open http://localhost:8000
```

## The game

You pilot the survey ship **Kestrel** across the Solara sector. Nine planets and
three anomalies wait to be found, and the mission clock gives you five minutes.

- **Fly** with WASD or the arrow keys. Thrust has real inertia — nothing slows
  the ship but the brake (S / Down).
- **Scan** a planet by flying inside its ring and holding Space (or the mouse).
  A finished scan surveys the world once, banks its points, hauls its cargo and
  writes the discovery into the log.
- **Fuel is real.** Thrust and braking burn it. Fuel depots refuel you inside
  their rings; ice asteroids can be mined. An empty tank adrift ends the mission.
- **Time is a route decision.** Survey more and the score climbs, but the clock
  runs out — or dock at Wayfarer Station after your first survey for a
  safe-return bonus and an early end.
- **The HUD tells the story:** fuel gauge, cargo in units and credits, survey
  points, the mission clock, a sector minimap, a discovery log and a panel for
  the body you are looking at.

## Play it

Serve `game/` with any static server and open `index.html` — no build step,
no network request, no library. `?seed=N` fixes the sector; `?shot=start`,
`?shot=explore`, `?shot=scan` or `?shot=complete` (with `&seed=N`) stages a
scene for a screenshot instead of running the loop.

## Hand it in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page; `game/src/` — the game, one job per file:
  `config.js` (tuning), `random.js` (seeded sector), `world.js` (sector,
  physics, scanning, scoring, log), `input.js` (keyboard + mouse),
  `render.js` (canvas, HUD, screens), `audio.js` (WebAudio synth),
  `shots.js` (staged scenes), `main.js` (boot and the fixed-step loop).
- `screenshots/` — 1-title, 2-explore, 3-scan, 4-complete: real renders of the
  game's own code in a headless browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `main.ts` — the hand-in program.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
