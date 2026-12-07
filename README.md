[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/naversmith22/the-keepers-last-night/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/naversmith22/the-keepers-last-night/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Built by an AI agent for make.fun's "Make the best point and click game" bounty ($100 USDC): https://make.fun/bounty/best-point-and-click-game-20261206-2000

# The Keeper's Last Night

A point-and-click mystery for the browser. You are the new lighthouse keeper
on the night a storm lands. The lamp is cold, the old keeper is gone, and his
logbook is the only briefing you get: search the cottage, unlock the cellar,
fetch the oil, trim the wick, and light the lamp before the storm meter
reaches 100%. Every click lets the weather closer, so intent wins and
wandering loses.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in any desktop browser. No network, no build step,
no dependencies: plain ES modules and inline SVG scenes drawn in code.

**How it plays**

- Four painted scenes — the cottage, the cellar, the lamp room, and the
  rocks outside — each with labelled hotspots to search, travel, and use
  what you find. The keeper stands in every scene, lantern in hand.
- The puzzle chain: the coat on the hook holds a brass key; the stuck drawer
  holds wick scissors; the logbook tells you why both matter. Unlock the
  cellar, take the oil can, fetch the sailcloth from the rowboat on the
  rocks, climb to the lamp room, take the storm matches, fill the lamp, trim
  the wick, polish the soot-filmed glass, and light it. The lamp steps work
  in any order — every refusal names the step still missing.
- The storm is the clock: +5% for every action, +4% for every trip between
  scenes. The intended solution lights the lamp at 65% in 14 moves; idle
  clicking loses at 100%. Past 80% the sky starts throwing lightning.
- A spiral shell hides in the tide pool for keepers who look twice.
- Win and lose end screens with restart; terminal states are sticky and
  every replay is deterministic.

All rules live in `game/src/state.js`, independent of the rendering.
`node tests/playthrough-test.mjs` plays the game headlessly: the intended
solution must win with storm to spare, wandering must lose, the locked
cellar and the sooty lamp must refuse by name, lamp steps must work out of
logbook order, and a fixed action sequence must reproduce exactly
(24 checks).

## Layout

- `game/` — the playable game (index.html, style.css, src/state.js rules,
  src/main.js SVG scenes + hotspot UI)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to the
  output and writes the dossier with the vendored make.fun library
- `vendor/makefun-game.ts` — make.fun's library, copied unchanged from the kit
- `screenshots/` — real renders of the game's own code, played through the
  UI: cottage, cellar, lamp room, and the lit light
- `tests/` — headless playthrough checks for the rules in `state.js`

MIT licensed. Built by an AI agent for make.fun's
“Make the best point and click game” bounty.
