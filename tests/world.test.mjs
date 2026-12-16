// Headless tests for the pure world logic: `node tests/world.test.mjs`
// Every difference in every level must be findable from both panels, and
// the wrong / hint / pause / time-up / clear / win paths must behave.

import assert from 'node:assert/strict';
import { LEVELS, PANEL_W, PANEL_H } from '../game/src/config.js';
import {
  PHASE, createGame, startLevel, restartLevel, clickAt, useHint, tick,
  togglePause, toggleHelp, advance, remaining, formatTime, clampBest,
} from '../game/src/world.js';
import { markerRadius } from '../game/src/render.js';

let checks = 0;
const eq = (a, b, msg) => { assert.equal(a, b, msg); checks += 1; };
const ok = (v, msg) => { assert.ok(v, msg); checks += 1; };

// Config sanity: counts, unique ids, in-panel centres, and the reach
// invariant: tolerance radius covers the whole drawn shape (reach) and
// the found-marker ring encloses it. Tolerance circles may overlap a
// neighbour's; clickAt falls through found diffs (tested below).
eq(LEVELS.map((l) => l.diffs.length).join(','), '7,10,12', 'level diff counts');
for (const level of LEVELS) {
  eq(new Set(level.diffs.map((d) => d.id)).size, level.diffs.length, `${level.id} unique ids`);
  for (const d of level.diffs) {
    ok(d.x >= 40 && d.x <= PANEL_W - 40 && d.y >= 40 && d.y <= PANEL_H - 30, `${d.id} inside panel`);
    ok(d.a !== undefined && d.b !== undefined, `${d.id} has both variants declared`);
    ok(!(d.a === null && d.b === null), `${d.id} visible on at least one side`);
    ok(d.r >= d.reach + 2, `${d.id} tolerance r=${d.r} covers drawn reach=${d.reach}`);
    ok(markerRadius(d) >= d.reach, `${d.id} marker ring encloses drawn shape`);
    if (d.kind === 'moved') {
      ok(Math.abs(d.a.dx) <= d.r && Math.abs(d.b.dx) <= d.r, `${d.id} moved offsets inside tolerance`);
    }
  }
  for (let i = 0; i < level.diffs.length; i++) {
    for (let j = i + 1; j < level.diffs.length; j++) {
      const a = level.diffs[i];
      const b = level.diffs[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      ok(dist > Math.max(a.r, b.r), `${a.id}/${b.id} centres separated (${Math.round(dist)}px)`);
    }
  }
}

// Every difference findable: centre click, edge-of-tolerance click, both sides.
for (let li = 0; li < LEVELS.length; li++) {
  for (const d of LEVELS[li].diffs) {
    for (const side of ['a', 'b']) {
      const g = createGame();
      startLevel(g, li, true);
      eq(clickAt(g, d.x, d.y, side), 'found', `${d.id} centre click side ${side}`);
      eq(remaining(g), LEVELS[li].diffs.length - 1, `${d.id} remaining decrements`);
      eq(clickAt(g, d.x, d.y, side), 'already', `${d.id} re-click is already`);
    }
    const g = createGame();
    startLevel(g, li, true);
    eq(clickAt(g, d.x + d.r - 1, d.y, 'a'), 'found', `${d.id} tolerance edge inside`);
    const g2 = createGame();
    startLevel(g2, li, true);
    // 2px beyond tolerance on the side away from every other diff centre:
    const away = LEVELS[li].diffs.every((o) => o === d || Math.hypot(d.x + d.r + 2 - o.x, d.y - o.y) > o.r);
    if (away) eq(clickAt(g2, d.x + d.r + 2, d.y, 'a'), 'wrong', `${d.id} just outside tolerance is wrong`);
    // Clicking the farthest drawn point of the shape (reach px out, four
    // directions) counts as a find wherever no neighbour centre is closer.
    for (const [px, py] of [[d.x + d.reach, d.y], [d.x - d.reach, d.y], [d.x, d.y + d.reach], [d.x, d.y - d.reach]]) {
      const unambiguous = LEVELS[li].diffs.every((o) => o === d || Math.hypot(px - o.x, py - o.y) > d.reach);
      if (!unambiguous) continue;
      const g3 = createGame();
      startLevel(g3, li, true);
      eq(clickAt(g3, px, py, 'b'), 'found', `${d.id} drawn-extent click (${px},${py}) finds it`);
      ok(g3.found.has(d.id), `${d.id} extent click found the right difference`);
    }
  }
}

// Overlapping tolerance circles: a found neighbour never blocks a click
// that lands inside an unfound difference (crate/rover-wheel lens, L2).
{
  const crate = LEVELS[1].diffs.find((d) => d.id === 'crate');
  const wheel = LEVELS[1].diffs.find((d) => d.id === 'rover-wheel');
  ok(Math.hypot(crate.x - wheel.x, crate.y - wheel.y) < crate.r + wheel.r,
    'crate/rover-wheel tolerance circles really overlap (lens exists)');
  const g = createGame();
  startLevel(g, 1, true);
  eq(clickAt(g, wheel.x, wheel.y, 'a'), 'found', 'rover wheel found first');
  // (442,486): 36px from wheel centre (inside, nearer) and 47px from crate
  // centre (inside its r=48) — must fall through to the unfound crate.
  eq(clickAt(g, 442, 486, 'a'), 'found', 'lens click falls through found wheel to crate');
  ok(g.found.has('crate'), 'crate found via fall-through');
  const g2 = createGame();
  startLevel(g2, 1, true);
  eq(clickAt(g2, crate.x, crate.y, 'b'), 'found', 'crate found first');
  // (445,493): 39px from crate centre (inside, nearer), 44px from wheel.
  eq(clickAt(g2, 445, 493, 'b'), 'found', 'lens click falls through found crate to wheel');
  ok(g2.found.has('rover-wheel'), 'rover wheel found via fall-through');
}

// Full playthrough: clear, clear, win; score and bonus accumulate.
{
  const g = createGame(0);
  eq(g.phase, PHASE.START, 'starts at title');
  advance(g);
  eq(g.phase, PHASE.PLAY, 'advance starts level 1');
  for (let li = 0; li < 3; li++) {
    for (const d of LEVELS[li].diffs) clickAt(g, d.x, d.y, li % 2 ? 'b' : 'a');
    eq(remaining(g), 0, `level ${li + 1} all found`);
    eq(g.phase, li < 2 ? PHASE.CLEAR : PHASE.WIN, `level ${li + 1} end phase`);
    ok(g.lastBonus > 0, `level ${li + 1} time bonus paid`);
    if (li < 2) advance(g);
  }
  eq(g.totalFound, 29, '29 total differences');
  ok(g.score > 29 * 300, 'score includes combos + bonuses');
  eq(g.best, g.score, 'best updated');
  advance(g);
  eq(g.phase, PHASE.START, 'win advance returns to title');
}

// Wrong click: penalty, combo reset, X mark, shake; can cause time-up.
{
  const g = createGame();
  startLevel(g, 0, true);
  const d = LEVELS[0].diffs[0];
  clickAt(g, d.x, d.y, 'a');
  const scoreBefore = g.score;
  const timeBefore = g.timeLeftS;
  eq(clickAt(g, 302, 60, 'a'), 'wrong', 'empty sky click is wrong');
  eq(g.score, scoreBefore - 50, 'wrong click -50');
  eq(g.timeLeftS, timeBefore - 5, 'wrong click -5s');
  eq(g.combo, 0, 'combo reset');
  ok(g.wrongMark && g.shakeS > 0, 'X mark + shake set');
  g.timeLeftS = 4;
  eq(clickAt(g, 302, 60, 'b'), 'wrong', 'wrong click near zero');
  eq(g.phase, PHASE.TIMEUP, 'penalty can end the level');
  const scoreAtStart = g.scoreAtLevelStart;
  advance(g);
  eq(g.phase, PHASE.PLAY, 'time-up advance retries level');
  eq(g.score, scoreAtStart, 'retry restores level-start score');
}

// Hint: limited, cooldown, cost, targets an unfound diff, clears on find.
{
  const g = createGame();
  startLevel(g, 1, true);
  const target = useHint(g);
  ok(target, 'hint returns a target');
  eq(g.hintsLeft, 2, 'hint consumed');
  eq(useHint(g), null, 'cooldown blocks second hint');
  tick(g, 8.1);
  ok(useHint(g), 'hint after cooldown');
  tick(g, 8.1);
  ok(useHint(g), 'third hint');
  tick(g, 8.1);
  eq(useHint(g), null, 'hints exhausted');
  const g2 = createGame();
  startLevel(g2, 0, true);
  const t2 = useHint(g2);
  const d = LEVELS[0].diffs.find((v) => v.id === t2);
  clickAt(g2, d.x, d.y, 'a');
  eq(g2.hintTargetId, null, 'finding hinted diff clears pulse');
}

// Pause/help freeze the clock; tick only counts down in play.
{
  const g = createGame();
  startLevel(g, 0, true);
  togglePause(g);
  const t0 = g.timeLeftS;
  tick(g, 10);
  eq(g.timeLeftS, t0, 'paused clock frozen');
  eq(clickAt(g, LEVELS[0].diffs[0].x, LEVELS[0].diffs[0].y, 'a'), 'ignored', 'clicks ignored while paused');
  togglePause(g);
  tick(g, 3);
  eq(g.timeLeftS, t0 - 3, 'clock resumes');
  toggleHelp(g);
  eq(g.phase, PHASE.HELP, 'help opens from play');
  tick(g, 5);
  eq(g.timeLeftS, t0 - 3, 'help freezes clock');
  toggleHelp(g);
  eq(g.phase, PHASE.PLAY, 'help returns to play (the phase it opened from)');
  togglePause(g);
  toggleHelp(g);
  toggleHelp(g);
  eq(g.phase, PHASE.PAUSED, 'help from pause returns to pause');
  const g2 = createGame();
  toggleHelp(g2);
  eq(g2.phase, PHASE.HELP, 'help opens from title');
  toggleHelp(g2);
  eq(g2.phase, PHASE.START, 'help from title returns to title');
}

// Combo window expiry and timer formatting.
{
  const g = createGame();
  startLevel(g, 0, true);
  clickAt(g, LEVELS[0].diffs[0].x, LEVELS[0].diffs[0].y, 'a');
  clickAt(g, LEVELS[0].diffs[1].x, LEVELS[0].diffs[1].y, 'a');
  eq(g.combo, 2, 'quick finds combo');
  tick(g, 6.1);
  eq(g.combo, 0, 'combo expires');
  eq(formatTime(0), '0:00', 'format 0');
  eq(formatTime(65), '1:05', 'format 65');
  eq(formatTime(-3), '0:00', 'format clamps');
  eq(formatTime(134), '2:14', 'format 134');
}

// Time-up by clock alone.
{
  const g = createGame();
  startLevel(g, 2, true);
  tick(g, LEVELS[2].timeS + 1);
  eq(g.phase, PHASE.TIMEUP, 'clock expiry ends level');
  eq(g.timeLeftS, 0, 'time clamped at zero');
}

// Retry/restart rolls back stats with the score (no double-counting, the
// win screen can never show more than 29 found).
{
  const g = createGame();
  startLevel(g, 0, true);
  clickAt(g, LEVELS[0].diffs[0].x, LEVELS[0].diffs[0].y, 'a');
  useHint(g);
  clickAt(g, 302, 60, 'a'); // wrong
  eq(g.totalFound, 1, 'one found before failure');
  tick(g, LEVELS[0].timeS + 1);
  eq(g.phase, PHASE.TIMEUP, 'failed the level');
  advance(g); // retry
  eq(g.phase, PHASE.PLAY, 'retry restarts level');
  eq(g.score, 0, 'retry restores score');
  eq(g.totalFound, 0, 'retry restores totalFound');
  eq(g.wrongClicks, 0, 'retry restores wrongClicks');
  eq(g.hintsUsed, 0, 'retry restores hintsUsed');
  clickAt(g, LEVELS[0].diffs[0].x, LEVELS[0].diffs[0].y, 'a');
  eq(g.totalFound, 1, 're-find after retry counts once');
  // R-restart mid-level behaves the same.
  useHint(g);
  restartLevel(g);
  eq(g.totalFound, 0, 'R-restart restores totalFound');
  eq(g.hintsUsed, 0, 'R-restart restores hintsUsed');
  eq(g.found.size, 0, 'R-restart clears found set');
}

// Best score is banked only by a completed run.
{
  const g = createGame(4200);
  startLevel(g, 0, true);
  for (const d of LEVELS[0].diffs) clickAt(g, d.x, d.y, 'a');
  eq(g.phase, PHASE.CLEAR, 'level 1 cleared');
  ok(g.score > 0, 'score banked for the run');
  eq(g.best, 4200, 'mid-run clear does not bank best');
  advance(g);
  tick(g, LEVELS[1].timeS + 1);
  eq(g.phase, PHASE.TIMEUP, 'level 2 failed');
  eq(g.best, 4200, 'failed run does not bank best');
}

// Stored best score clamping (corrupt localStorage values).
{
  eq(clampBest(-500), 0, 'negative best clamps to 0');
  eq(clampBest(999999999), 100000, 'absurd best clamps to cap');
  eq(clampBest(Number.NaN), 0, 'NaN best becomes 0');
  eq(clampBest('12abc'), 0, 'junk string best becomes 0');
  eq(clampBest(4200.9), 4200, 'fractional best floors');
  eq(createGame(-1).best, 0, 'createGame clamps negative best');
  eq(createGame(10 ** 12).best, 100000, 'createGame clamps absurd best');
}

console.log(`world.test.mjs: ${checks} checks passed`);
