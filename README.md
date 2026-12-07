# TIDEWARD SURVEY

[![make.fun bounty](https://img.shields.io/badge/make.fun-best--space--exploration--game-gold)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Node 22](https://img.shields.io/badge/node-22-brightgreen)](https://nodejs.org)

An entry to the make.fun bounty [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## The game

Captain Ines Vidal takes the survey ship **ISV Wrenlight** out of Bellfast Anchorage to chart
the **Threnody Expanse** — 21 sites in six classes: banded tide giants, cracked cinderglass
worlds, ringing choir moons, rustfield deserts, living reef worlds, and the hollow hulks of
ships that never came home. Somewhere past the charted rim, something tolls every 97.3
seconds. The crew calls it **the Ninth Bell**. Chart twelve sites, carry home two of its
relics, and its source will resolve on your chart. Go and answer it.

Tideward is flown **chart-first**: the great sector chart fills the frame — every sounded
system named, routes drawn with their fuel priced in, the Pale Line down the middle, and a
**glass storm wall** forever advancing across it. The flight scene lives in a small live
inset; the side column carries the standing **priced decision** (two doors, both with the
consequences printed on them), a **verb panel** (survey, sample, salvage — the ship does
more than fly), the station contracts and the priced hold. When the storm wall bears down,
the deck must choose: ride it out, or burn clear.

## Play

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

- **W / ↑** thrust · **A D / ← →** turn · **S / ↓** brake
- **E** scan — and hold **E** beside a world to survey it
- **J / K** the verb panel: latch a survey, sample a world, salvage a hulk
- **1 / 2** answer a standing decision when the deck is asked
- **F** dock at Bellfast Anchorage (refuel, repair, sell the hold, refit, contracts)
- Click any named system on the great chart to lay in a course
- Leave the helm alone and the Wrenlight flies herself.

Fuel and hull make every route a decision; the rock belts bite; the hold fills up.
Win by answering the bell. Lose by breaking up — or by drifting, out of fuel, in the dark.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored `vendor/makefun-game.ts`, unchanged from the kit.
