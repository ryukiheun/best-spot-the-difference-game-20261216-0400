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
combo bonuses for fast finds (with a visible combo pill and draining
window bar in the HUD), limited hints on a cooldown, wrong-click time
penalties, synthesized chimes, pause/help overlays, keyboard reticle play,
and a persistent best score. All art is procedural Canvas 2D drawn from a
single difference config; no images, fonts, libraries, or network requests.

## Run it

```sh
node serve.ts   # Node 22.18+ (native TypeScript stripping)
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
- `game/src/main.js` — boot, pointer/keyboard input, frame loop, guarded
  best-score persistence, and deterministic `?shot=cover|greenhouse|night|end`
  staging used for the screenshots: one scripted playthrough replayed
  through the real click/hint/tick rules, so every frame's score, clock,
  hints and stats agree (real renders of this code, nothing set by hand).
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)
  under the scorer caps. It never removes the output root.
- `tests/world.test.mjs` — 817 headless checks: every difference findable
  from both panels at centre, tolerance edge and drawn-shape extent,
  overlapping-tolerance fall-through, wrong/hint/pause/help/time-up/clear/win
  paths, retry stat rollback, best-score rules and config reach invariants.

### Constants (units)

| Constant | Value | Meaning |
| --- | --- | --- |
| Panel size | 604 × 604 px | one picture; canvas is 1280 × 800 px |
| Difference tolerance | 42–58 px radius | covers each shape's whole drawn extent (`reach` in config) |
| Find score | 300 points | +50 points per combo level above 1 |
| Combo window | 6 s | max gap between finds that keeps a combo |
| Wrong click | −50 points, −5 s | plus X mark and screen shake |
| Hint | 3 per level, −150 points | 8 s cooldown, 1.8 s pulse ring |
| Time bonus | 10 points/s | per second left when a level clears |
| Level clocks | 150 s / 180 s / 210 s | for 7 / 10 / 12 differences |

### Edge cases handled

- Tolerance radius covers each shape's whole drawn extent (config `reach`,
  test-enforced), and the found-marker ring encloses the shape. Generous
  circles may overlap a neighbour's: a click resolves to the nearest
  *unfound* centre, so a found difference never blocks a click meant for
  an unfound neighbour; re-clicking only a found difference is a no-op
  (`already`), never a penalty.
- `moved` differences offset symmetrically (±dx) so both pictures' copies
  stay inside the one tolerance circle and its marker ring.
- A wrong-click penalty can itself trigger time-up; retrying (or R) restores
  the score *and* run stats held at level start, so finds are never
  double-counted and the win screen can never show more than 29.
- Best score is banked only by a completed (won) run — never by a mid-run
  level clear or a failed attempt.
- Pause and help freeze the clock, combo, hint cooldown and feedback marks;
  help returns to the exact phase it was opened from.
- The toast lives in the footer strip below the panels, so it never covers
  panel art or markers; end-of-level cards hide the live button row.
- Score never drops below zero; timer clamps at 0:00; best score and mute
  preference persist in `localStorage` behind try/catch guards, and a
  corrupt stored best is clamped to a sane range (0–100,000) or reset.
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

- Differences are hand-placed; a future level must keep each shape inside
  its declared `reach`, in-panel margins, and centre separation (the test
  suite enforces all three).
- Emoji in HUD/buttons depend on the player's system font; every control
  also carries a text label, so meaning survives a missing glyph.
- Screenshot staging (`?shot=`) is deterministic but is not a gameplay
  path; normal play never reads it beyond the initial branch.

---

<sub>Entered on [make.fun](https://make.fun/?ref=r5cs55h2&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
