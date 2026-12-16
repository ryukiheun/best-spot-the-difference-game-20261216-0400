// Pure game state for TWIN DOMES: no DOM, no canvas, no timers of its own.
// main.js feeds it clicks (panel-local px) and dt seconds; tests drive the
// same functions headlessly. All difference geometry comes from config.js.

import {
  LEVELS, SCORE_FIND, SCORE_COMBO_STEP, SCORE_WRONG, SCORE_HINT,
  TIME_WRONG_PENALTY_S, TIME_BONUS_PER_S, COMBO_WINDOW_S,
  HINTS_PER_LEVEL, HINT_COOLDOWN_S, HINT_PULSE_S, WRONG_MARK_S, TOAST_S,
  BEST_SCORE_MAX,
} from './config.js';

export const PHASE = {
  START: 'start', PLAY: 'play', PAUSED: 'paused', HELP: 'help',
  CLEAR: 'clear', WIN: 'win', TIMEUP: 'timeup',
};

/** Clamp a stored best score to a sane range; junk becomes 0. */
export function clampBest(value) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(BEST_SCORE_MAX, Math.max(0, Math.floor(n)));
}

/** Fresh run state at the title screen. best = stored best score (points). */
export function createGame(best = 0) {
  return {
    phase: PHASE.START,
    helpFrom: PHASE.START,
    levelIndex: 0,
    score: 0,
    best: clampBest(best),
    found: new Set(),
    timeLeftS: LEVELS[0].timeS,
    hintsLeft: HINTS_PER_LEVEL,
    hintCooldownS: 0,
    hintTargetId: null,
    hintPulseS: 0,
    combo: 0,
    comboTimerS: 0,
    wrongMark: null, // {x, y, side, ttlS} panel-local px
    toast: null, // {text, ttlS}
    shakeS: 0,
    sparkles: [], // {x, y, side, ttlS} panel-local px
    lastBonus: 0,
    totalFound: 0,
    wrongClicks: 0,
    hintsUsed: 0,
    elapsedS: 0,
    muted: false,
    scoreAtLevelStart: 0,
    statsAtLevelStart: { totalFound: 0, wrongClicks: 0, hintsUsed: 0, elapsedS: 0 },
    events: [], // drained by main.js for sound + aria-live: {type, text}
  };
}

export const levelOf = (g) => LEVELS[g.levelIndex];
export const remaining = (g) => levelOf(g).diffs.length - g.found.size;

function emit(g, type, text) { g.events.push({ type, text }); }
function toast(g, text) { g.toast = { text, ttlS: TOAST_S }; }

/** Begin (or restart) a level, keeping the run score unless resetScore. */
export function startLevel(g, index, resetScore = false) {
  g.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  if (resetScore) { g.score = 0; g.totalFound = 0; g.wrongClicks = 0; g.hintsUsed = 0; g.elapsedS = 0; }
  g.found = new Set();
  g.timeLeftS = levelOf(g).timeS;
  g.hintsLeft = HINTS_PER_LEVEL;
  g.hintCooldownS = 0;
  g.hintTargetId = null;
  g.hintPulseS = 0;
  g.combo = 0;
  g.comboTimerS = 0;
  g.wrongMark = null;
  g.shakeS = 0;
  g.sparkles = [];
  g.lastBonus = 0;
  g.scoreAtLevelStart = g.score;
  g.statsAtLevelStart = {
    totalFound: g.totalFound, wrongClicks: g.wrongClicks,
    hintsUsed: g.hintsUsed, elapsedS: g.elapsedS,
  };
  g.phase = PHASE.PLAY;
  toast(g, `${levelOf(g).short} — find ${levelOf(g).diffs.length} differences!`);
  emit(g, 'level', toastText(g));
  return g;
}

export function toastText(g) { return g.toast ? g.toast.text : ''; }

/**
 * Restart the current level from its entry snapshot: score AND run stats
 * (totalFound / wrongClicks / hintsUsed / elapsedS) roll back together, so
 * a retry can never double-count finds or bank stats from a failed attempt.
 */
export function restartLevel(g) {
  g.score = g.scoreAtLevelStart;
  g.totalFound = g.statsAtLevelStart.totalFound;
  g.wrongClicks = g.statsAtLevelStart.wrongClicks;
  g.hintsUsed = g.statsAtLevelStart.hintsUsed;
  g.elapsedS = g.statsAtLevelStart.elapsedS;
  return startLevel(g, g.levelIndex);
}

/**
 * A click at panel-local (x, y) px on side 'a' (left) or 'b' (right).
 * Returns 'found' | 'wrong' | 'already' | 'ignored'.
 */
export function clickAt(g, x, y, side) {
  if (g.phase !== PHASE.PLAY) return 'ignored';
  const diffs = levelOf(g).diffs;
  // Nearest UNFOUND difference whose tolerance circle contains the click
  // wins. Tolerance circles may overlap a neighbour's; a found difference
  // never blocks a click that also lands inside an unfound neighbour.
  let hit = null;
  let hitDist = Infinity;
  let foundHit = false;
  for (const d of diffs) {
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist > d.r) continue;
    if (g.found.has(d.id)) { foundHit = true; continue; }
    if (dist < hitDist) { hit = d; hitDist = dist; }
  }
  if (!hit && foundHit) return 'already';
  if (!hit) {
    g.wrongClicks += 1;
    g.score = Math.max(0, g.score + SCORE_WRONG);
    g.timeLeftS = Math.max(0, g.timeLeftS - TIME_WRONG_PENALTY_S);
    g.combo = 0;
    g.wrongMark = { x, y, side, ttlS: WRONG_MARK_S };
    g.shakeS = 0.35;
    toast(g, `Not there — −${TIME_WRONG_PENALTY_S}s`);
    emit(g, 'wrong', toastText(g));
    if (g.timeLeftS <= 0) timeUp(g);
    return 'wrong';
  }
  g.found.add(hit.id);
  g.totalFound += 1;
  g.combo = g.comboTimerS > 0 ? g.combo + 1 : 1;
  g.comboTimerS = COMBO_WINDOW_S;
  const gained = SCORE_FIND + (g.combo - 1) * SCORE_COMBO_STEP;
  g.score += gained;
  if (g.hintTargetId === hit.id) { g.hintTargetId = null; g.hintPulseS = 0; }
  for (const s of ['a', 'b']) g.sparkles.push({ x: hit.x, y: hit.y, side: s, ttlS: 0.9 });
  const left = remaining(g);
  toast(g, left > 0
    ? `FOUND: ${hit.label}  +${gained}  ·  ${left} LEFT`
    : `FOUND: ${hit.label}  +${gained}  ·  ALL FOUND!`);
  emit(g, 'found', toastText(g));
  if (left === 0) clearLevel(g);
  return 'found';
}

/** Spend a hint: pulse one unfound difference. Returns its id or null. */
export function useHint(g) {
  if (g.phase !== PHASE.PLAY) return null;
  if (g.hintsLeft <= 0) { toast(g, 'No hints left this level'); emit(g, 'denied', toastText(g)); return null; }
  if (g.hintCooldownS > 0) { toast(g, `Hint recharging… ${Math.ceil(g.hintCooldownS)}s`); emit(g, 'denied', toastText(g)); return null; }
  const unfound = levelOf(g).diffs.filter((d) => !g.found.has(d.id));
  if (unfound.length === 0) return null;
  const target = unfound[0];
  g.hintsLeft -= 1;
  g.hintsUsed += 1;
  g.hintCooldownS = HINT_COOLDOWN_S;
  g.hintTargetId = target.id;
  g.hintPulseS = HINT_PULSE_S;
  g.score = Math.max(0, g.score + SCORE_HINT);
  toast(g, `Hint: look for the ${target.label.toLowerCase()}  (${SCORE_HINT})`);
  emit(g, 'hint', toastText(g));
  return target.id;
}

function clearLevel(g) {
  // Bonus matches the displayed clock (formatTime rounds up): clearing with
  // 0:01 on screen pays for that second.
  g.lastBonus = Math.ceil(Math.max(0, g.timeLeftS)) * TIME_BONUS_PER_S;
  g.score += g.lastBonus;
  g.phase = g.levelIndex >= LEVELS.length - 1 ? PHASE.WIN : PHASE.CLEAR;
  // Best score is banked only by a completed (won) run, never mid-run.
  if (g.phase === PHASE.WIN && g.score > g.best) g.best = g.score;
  emit(g, g.phase === PHASE.WIN ? 'win' : 'clear',
    g.phase === PHASE.WIN ? `You win! Final score ${g.score}` : `Level clear! Time bonus +${g.lastBonus}`);
}

function timeUp(g) {
  g.timeLeftS = 0;
  g.phase = PHASE.TIMEUP;
  // A failed run never banks a best score (see clearLevel).
  emit(g, 'timeup', `Time up! ${remaining(g)} differences were still hidden.`);
}

/** Advance clocks by dt seconds (only while playing; overlays freeze time). */
export function tick(g, dt) {
  // Everything freezes outside PLAY (clock, combo, toast, marks alike), so
  // pausing or opening help never silently eats feedback.
  if (g.phase !== PHASE.PLAY) return g;
  if (g.toast) { g.toast.ttlS -= dt; if (g.toast.ttlS <= 0) g.toast = null; }
  if (g.shakeS > 0) g.shakeS = Math.max(0, g.shakeS - dt);
  if (g.wrongMark) { g.wrongMark.ttlS -= dt; if (g.wrongMark.ttlS <= 0) g.wrongMark = null; }
  g.sparkles = g.sparkles.filter((s) => (s.ttlS -= dt) > 0);
  g.elapsedS += dt;
  g.timeLeftS -= dt;
  if (g.comboTimerS > 0) { g.comboTimerS -= dt; if (g.comboTimerS <= 0) g.combo = 0; }
  if (g.hintCooldownS > 0) g.hintCooldownS = Math.max(0, g.hintCooldownS - dt);
  if (g.hintPulseS > 0) { g.hintPulseS -= dt; if (g.hintPulseS <= 0) g.hintTargetId = null; }
  if (g.timeLeftS <= 0) timeUp(g);
  return g;
}

export function togglePause(g) {
  if (g.phase === PHASE.PLAY) { g.phase = PHASE.PAUSED; emit(g, 'pause', 'Paused'); }
  else if (g.phase === PHASE.PAUSED) { g.phase = PHASE.PLAY; emit(g, 'resume', 'Resumed'); }
  return g.phase;
}

export function toggleHelp(g) {
  if (g.phase === PHASE.HELP) g.phase = g.helpFrom;
  else if ([PHASE.START, PHASE.PLAY, PHASE.PAUSED].includes(g.phase)) {
    // Help returns to the exact phase it was opened from (PLAY included);
    // the clock stays frozen while help is open.
    g.helpFrom = g.phase;
    g.phase = PHASE.HELP;
  }
  return g.phase;
}

/** Primary advance action (Enter / big button) for the current phase. */
export function advance(g) {
  if (g.phase === PHASE.START) startLevel(g, 0, true);
  else if (g.phase === PHASE.CLEAR) startLevel(g, g.levelIndex + 1);
  else if (g.phase === PHASE.WIN) { g.phase = PHASE.START; }
  else if (g.phase === PHASE.TIMEUP) restartLevel(g);
  else if (g.phase === PHASE.PAUSED) togglePause(g);
  return g.phase;
}

/** mm:ss for a seconds count, clamped at 0:00. */
export function formatTime(s) {
  const t = Math.max(0, Math.ceil(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
