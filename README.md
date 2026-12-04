# Frost Drift — Chart the Pale Expanse

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/AryFlows/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/AryFlows/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Frost Drift is a 2D top-down space exploration game. You pilot a survey ship across the Pale Expanse, a star map of ten named sites — a cratered moon, a banded gas giant, a ringed planet, an ice world, a lava world, and more. Thrust burns fuel, drift saves it, and every route is a decision: near sites pay small, far sites pay big, and discoveries like a fuel cache, a chart fragment, or an Aegis shield change what you can reach next. Scan sites, fill the discovery log, chart five sites, and reach the Pale Beacon before the solar storm sweeps the map.

## How to play

- **W / ↑** thrust · **A D / ← →** turn · **S / ↓** brake · **Shift** boost (burns extra fuel)
- **E / Space** scan a site (fly close and slow down first)
- **Mouse** aim the scanner · **click a site** to plot its route line with a live fuel-cost estimate
- **M / Tab** star chart overlay · **R** restart the expedition
- **Goal:** chart 5 sites, then scan the Pale Beacon to win. Lose if your hull gives out, the storm catches you as the expedition clock ends, or you drift powerless with empty tanks. Pale Anchor Dock refuels for free — plan your hops around it.

## Features

- 10 chartable sites with distinct canvas-drawn planets, lore, and rewards
- Fuel-route decisions: live cost estimates, reachability warnings, and a route-decisions chart
- Scan-and-discover loop with a discovery log, reward popups, and three range-extending upgrades
- Drift physics with engine flame, particle trail, and a velocity vector
- Solar storm front, expedition clock, asteroid hazards, and lava heat
- Survey-console HUD: fuel/hull bars, credits, clock, objective, minimap, and star-chart overlay
- WebAudio bleeps (thrust hum, scan ping, discovery chime) — no audio files, no external assets
- Deterministic seeded world (`?seed=N`) and staged screenshot scenes (`?shot=cover|scan|discovery|chart&seed=1`)

## Screenshots

- `screenshots/1-cover.jpg` — mid-expedition: thrusting on a plotted route with three discoveries logged
- `screenshots/2-scan.jpg` — the scan ring answering with the Amber Giant's data card
- `screenshots/3-discovery.jpg` — a discovery burst, its reward figure, and the new log entry
- `screenshots/4-chart.jpg` — the star chart: charted vs uncharted sites, route costs, and the Beacon

Run `node serve.ts` and open the printed address, or hand in with `MAKEFUN_OUTPUT_DIR=<dir> node main.ts`.
