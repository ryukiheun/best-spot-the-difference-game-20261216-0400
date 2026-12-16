# best-spot-the-difference-game-20261216-0400

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/ryukiheun/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/ryukiheun/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**TWIN DOMES — Mars Greenhouse**, an original spot-the-difference game. Two
pictures of a Mars colony sit side by side; they look the same, and they are
not. Click either picture where they differ and a green ring with a check
badge lands on both panels while the big counter ticks down. Three levels —
Greenhouse Dome (7 differences), Rocket Yard (10), Night Observatory (12) —
with missing/extra/colour/flip/size/moved differences, a countdown clock,
combo bonuses for fast finds, limited recharging hints, wrong-click time
penalties, synthesized chimes, pause/help overlays, keyboard reticle play,
and a persistent best score. All art is procedural Canvas 2D drawn from a
single difference config; no images, fonts, libraries, or network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Hand-in (writes `out/dossier.json` plus copies of `game/` and `screenshots/`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Tests (headless world-logic checks):

```sh
node tests/world.test.mjs
```

## How it is built

- `game/index.html` — page shell, canvas, aria-live announcer.
- `game/src/config.js` — levels and every difference declared once: panel-local
  centre (px), tolerance radius (px), shape, and the two panel variants.
  Scene drawing and click hit-testing read the same entries, so a marker can
  never sit where the art does not differ.
- `game/src/world.js` — pure game state (no DOM): clicks, hints, combos,
  timer, pause/help/clear/win/time-up transitions. Unit-tested headlessly.
- `game/src/scene.js` — procedural backdrops (greenhouse dome, rocket yard,
  night observatory) and the difference shapes (astronaut cat, balloon,
  satellite, telescope, …), drawn identically except for config variants.
- `game/src/render.js` — HUD with the large remaining counter, twin panels,
  found markers, hint pulse, toast, buttons, and overlay cards.
- `game/src/audio.js` — WebAudio synth: find chimes (pitch rises with combo),
  wrong buzz, hint ping, clear/win/time-up phrases. Mute persists.
- `game/src/main.js` — boot, pointer/keyboard input, frame loop, best-score
  persistence, and deterministic `?shot=cover|start|play|night|end` staging
  used for the screenshots (real renders of this code).
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)
  under the scorer caps. It never removes the output root.
- `tests/world.test.mjs` — 503 headless checks: every difference findable
  from both panels at centre and tolerance edge, wrong/hint/pause/time-up/
  clear/win paths, config separation invariants.

### Constants (units)

| Constant | Value | Meaning |
| --- | --- | --- |
| Panel size | 604 × 604 px | one picture; canvas is 1280 × 800 px |
| Difference tolerance | 42–52 px radius | generous click target per difference |
| Find score | 300 points | +50 points per combo level above 1 |
| Combo window | 6 s | max gap between finds that keeps a combo |
| Wrong click | −50 points, −5 s | plus X mark and screen shake |
| Hint | 3 per level, −150 points | 8 s cooldown, 1.8 s pulse ring |
| Time bonus | 10 points/s | per second left when a level clears |
| Level clocks | 150 s / 180 s / 210 s | for 7 / 10 / 12 differences |

### Edge cases handled

- Overlapping tolerance circles resolve to the nearest centre; config keeps
  centres separated so clicks are never ambiguous between two differences.
- `moved` differences offset symmetrically (±dx) so both pictures' copies
  stay inside the one tolerance circle and its marker ring.
- Re-clicking a found difference is a no-op (`already`), never a penalty.
- A wrong-click penalty can itself trigger time-up; retrying restores the
  score held at level start (no score farming by failing).
- Pause and help freeze the clock, combo, and hint cooldown; help returns
  to the phase it was opened from.
- Score never drops below zero; timer clamps at 0:00; best score and mute
  preference persist in `localStorage` and survive corrupt values.
- Audio context is created on first gesture (autoplay policy) and every
  sound is a no-op while muted or if WebAudio is unavailable.
- `main.ts` is deterministic (byte-identical dossier across runs) and does
  not delete the output directory, which may be a mount point in grading.

### Alternatives considered

- **Raster/photo scenes** — rejected: licensing risk, large files, and
  differences that cannot be regenerated from one config. Procedural shapes
  keep art and hit-testing in lockstep.
- **One giant inline script** — rejected: the source outline should show one
  clear job per file (config / world / scene / render / audio / main).
- **Canvas library (Phaser/Pixi)** — rejected: plain Canvas 2D covers this
  game with zero vendored weight and no build step.

### Goals / Non-goals

- Goals: instantly readable twin panels and remaining counter at thumbnail
  size; fair-but-not-obvious differences; satisfying find feedback; a full
  three-level arc that stays fun after ten finds.
- Non-goals: multiplayer, accounts, leaderboards, procedural level
  generation, mobile-first layout (desktop keyboard + mouse per the brief).

### Risks

- Differences are hand-placed; a future level must keep centre separation
  and in-panel margins (the test suite enforces both).
- Emoji in HUD/buttons depend on the player's system font; every control
  also carries a text label, so meaning survives a missing glyph.
- Screenshot staging (`?shot=`) is deterministic but is not a gameplay
  path; normal play never reads it beyond the initial branch.

---

<sub>Entered on [make.fun](https://make.fun/?ref=r5cs55h2&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
