// Boot + input + frame loop for TWIN DOMES. Wires DOM events to the pure
// world (world.js), paints via render.js, plays synth sounds for world
// events, persists the best score, and stages deterministic screenshots
// when the page is opened with ?shot=cover|greenhouse|night|end|start.

import { PANEL_W, PANEL_H, PANEL_Y, PANEL_LX, PANEL_RX } from './config.js';
import {
  PHASE, createGame, startLevel, restartLevel, clickAt, useHint, tick,
  togglePause, toggleHelp, advance, levelOf, clampBest,
} from './world.js';
import { render, buttonRects, primaryRect } from './render.js';
import * as sfx from './audio.js';

const BEST_KEY = 'twin-domes-best-score';
const MUTE_KEY = 'twin-domes-muted';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const live = document.getElementById('live');

// localStorage can throw (blocked cookies / privacy mode) or hold junk;
// every access is guarded and the best score is clamped to a sane range.
function storageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function storageSet(key, value) {
  try { localStorage.setItem(key, value); } catch { /* play on without persistence */ }
}

const storedBest = clampBest(Number(storageGet(BEST_KEY) ?? '0'));
const game = createGame(storedBest);
game.muted = storageGet(MUTE_KEY) === '1';
sfx.setMuted(game.muted);

const ui = { hoverId: null, reticle: { x: PANEL_W / 2, y: PANEL_H / 2, side: 'a', visible: false } };
let shotMode = false;
let shotTimeS = 1.56; // hint pulse mid-expansion in the greenhouse shot

function announce(text) { if (text) live.textContent = text; }

function drainEvents() {
  for (const ev of game.events.splice(0)) {
    announce(ev.text);
    if (shotMode) continue;
    if (ev.type === 'found') sfx.playFound(game.combo);
    else if (ev.type === 'wrong') sfx.playWrong();
    else if (ev.type === 'hint') sfx.playHint();
    else if (ev.type === 'denied') sfx.playDenied();
    else if (ev.type === 'clear') sfx.playClear();
    else if (ev.type === 'win') sfx.playWin();
    else if (ev.type === 'timeup') sfx.playTimeUp();
    else if (ev.type === 'level') sfx.playClick();
  }
  if (game.best > storedBest) storageSet(BEST_KEY, String(game.best));
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}
const inside = (p, r) => r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function pressButton(id) {
  if (id === 'hint') useHint(game);
  else if (id === 'pause') togglePause(game);
  else if (id === 'help') toggleHelp(game);
  else if (id === 'mute') {
    game.muted = !game.muted;
    sfx.setMuted(game.muted);
    storageSet(MUTE_KEY, game.muted ? '1' : '0');
    announce(game.muted ? 'Sound off' : 'Sound on');
    if (!game.muted) sfx.playClick();
  } else if (id === 'primary') {
    if (game.phase === PHASE.HELP) toggleHelp(game);
    else advance(game);
    sfx.playClick();
  }
  drainEvents();
}

canvas.addEventListener('pointerdown', (event) => {
  canvas.focus();
  const p = canvasPoint(event);
  const primary = primaryRect(game);
  if (game.phase !== PHASE.PLAY && inside(p, primary)) { pressButton('primary'); return; }
  for (const b of buttonRects(game)) {
    if (!b.disabled && inside(p, b)) { pressButton(b.id); return; }
  }
  if (game.phase !== PHASE.PLAY) return;
  const side = p.x >= PANEL_RX ? 'b' : 'a';
  const originX = side === 'a' ? PANEL_LX : PANEL_RX;
  const localX = p.x - originX;
  const localY = p.y - PANEL_Y;
  if (localX < 0 || localX > PANEL_W || localY < 0 || localY > PANEL_H) return;
  ui.reticle = { x: localX, y: localY, side, visible: false };
  clickAt(game, localX, localY, side);
  drainEvents();
});

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  ui.hoverId = null;
  if (game.phase !== PHASE.PLAY && inside(p, primaryRect(game))) ui.hoverId = 'primary';
  for (const b of buttonRects(game)) if (inside(p, b)) ui.hoverId = b.id;
  canvas.style.cursor = ui.hoverId || game.phase === PHASE.PLAY ? 'pointer' : 'default';
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  const step = event.shiftKey ? 28 : 12;
  if (key.startsWith('arrow')) {
    event.preventDefault();
    ui.reticle.visible = true;
    if (key === 'arrowleft') ui.reticle.x = Math.max(0, ui.reticle.x - step);
    if (key === 'arrowright') ui.reticle.x = Math.min(PANEL_W, ui.reticle.x + step);
    if (key === 'arrowup') ui.reticle.y = Math.max(0, ui.reticle.y - step);
    if (key === 'arrowdown') ui.reticle.y = Math.min(PANEL_H, ui.reticle.y + step);
  } else if (key === 'tab') {
    event.preventDefault();
    ui.reticle.side = ui.reticle.side === 'a' ? 'b' : 'a';
    ui.reticle.visible = true;
  } else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    if (game.phase === PHASE.PLAY && ui.reticle.visible) {
      clickAt(game, ui.reticle.x, ui.reticle.y, ui.reticle.side);
      drainEvents();
    } else pressButton('primary');
  } else if (key === 'h') pressButton('hint');
  else if (key === 'p' || key === 'escape') {
    if (game.phase === PHASE.HELP) toggleHelp(game);
    else togglePause(game);
    drainEvents();
  } else if (key === 'm') pressButton('mute');
  else if (key === '?') pressButton('help');
  else if (key === 'r' && [PHASE.PLAY, PHASE.PAUSED, PHASE.TIMEUP].includes(game.phase)) {
    restartLevel(game); // score + stats roll back to the level-entry snapshot
    drainEvents();
  }
});

/* ---------- deterministic screenshot staging (?shot=...) ---------- */

function findById(id) {
  const d = levelOf(game).diffs.find((v) => v.id === id);
  clickAt(game, d.x, d.y, 'a');
}

// One honest playthrough, replayed through the real rules (clickAt /
// useHint / tick / advance) for every screenshot. No score, timer or stat
// is ever set directly: each shot is a marked moment in the same run, so
// score, clock, hints and wrong clicks agree across all four frames.
// Run summary: L1 clear 3,120 (bonus 970) -> cover at 4,370 / 2:21 ->
// L2 clear 7,830 (bonus 1,110) -> night at 10,380 / 0:51 -> win 12,150
// (bonus 270), 29 found, 3 wrong clicks, 2 hints, prior best 4,200.
const SHOT_SCRIPT = [
  // Level 1 · Greenhouse Dome (150 s)
  ['wait', 8], ['find', 'sunflower'], // +300
  ['wait', 4], ['find', 'flag'], // +350 combo x2
  ['wait', 9], ['wrong', 302, 60], // -50, -5 s
  ['hint'], // -150, pulses the dome lamp
  ['mark', 'greenhouse'], // 450 pts, 2:04, 2/7, HINT x2
  ['wait', 5], ['find', 'dome-lamp'], // +300
  ['wait', 4], ['find', 'fern'], // +350
  ['wait', 4], ['find', 'water-tank'], // +400
  ['wait', 10], ['find', 'mushrooms'], // +300
  ['wait', 4], ['find', 'cat'], // +350, clear: +970 time bonus
  ['next'],
  // Level 2 · Rocket Yard (180 s), entering at 3,120
  ['wait', 12], ['find', 'balloon'], // +300
  ['wait', 4], ['find', 'rocket-window'], // +350
  ['wait', 9], ['wrong', 560, 80], // -50, -5 s
  ['wait', 5], ['find', 'antenna'], // +300
  ['wait', 4], ['find', 'rover-wheel'], // +350 combo x2
  ['mark', 'cover'], // 4,370 pts, 2:21, 4/10, HINT x3
  ['wait', 4], ['find', 'solar'], // +400
  ['wait', 4], ['find', 'rocket-fin'], // +450
  ['wait', 10], ['find', 'gantry-lamp'], // +300
  ['wait', 4], ['find', 'crate'], // +350
  ['wait', 4], ['find', 'sign'], // +400
  ['wait', 4], ['find', 'sprout'], // +450, clear: +1,110 time bonus
  ['next'],
  // Level 3 · Night Observatory (210 s), entering at 7,830
  ['wait', 38], ['find', 'moon'], // +300
  ['wait', 4], ['find', 'star'], // +350
  ['wait', 34], ['wrong', 60, 60], // -50, -5 s
  ['hint'], // -150, pulses the satellite
  ['wait', 24], ['find', 'satellite'], // +300
  ['wait', 4], ['find', 'telescope'], // +350
  ['wait', 4], ['find', 'flag-night'], // +400
  ['wait', 38], ['find', 'lantern'], // +300
  ['wait', 4], ['find', 'rock'], // +350
  ['wait', 4], ['find', 'cat-night'], // +400 combo x3
  ['mark', 'night'], // 10,380 pts, 0:51, 8/12, HINT x2
  ['wait', 4], ['find', 'dome-window'], // +450
  ['wait', 12], ['find', 'glow-flower'], // +300
  ['wait', 4], ['find', 'mushroom-night'], // +350
  ['wait', 4], ['find', 'comet'], // +400, win: +270 time bonus
  ['mark', 'end'], // 12,150 pts, 0:27, 29 found, 3 wrong, 2 hints
];

function stageShot(name) {
  shotMode = true;
  game.best = 4200; // prior best, beaten only by the completed run
  const target = { play: 'greenhouse', close: 'night' }[name] ?? name;
  if (!['greenhouse', 'cover', 'night', 'end'].includes(target)) {
    game.phase = PHASE.START; // 'start' and anything unknown: title card
  } else {
    startLevel(game, 0, true);
    for (const [op, a, b] of SHOT_SCRIPT) {
      if (op === 'mark') { if (a === target) break; }
      else if (op === 'wait') tick(game, a);
      else if (op === 'find') findById(a);
      else if (op === 'wrong') clickAt(game, a, b, 'a');
      else if (op === 'hint') useHint(game);
      else if (op === 'next') advance(game);
    }
  }
  game.sparkles = target === 'end' ? [] : game.sparkles.slice(-2);
  if (game.toast) game.toast.ttlS = 99;
  game.events.length = 0;
  render(ctx, game, shotTimeS, ui);
  window.__shotReady = true;
}

/* ---------- frame loop ---------- */

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
} else {
  let lastMs = performance.now();
  const frame = (nowMs) => {
    const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
    lastMs = nowMs;
    tick(game, dt);
    drainEvents();
    render(ctx, game, nowMs / 1000, ui);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
// No game state is exposed on window: the only staging hook is
// window.__shotReady, set once in ?shot= mode for the screenshot tool.
