// Boot + input + frame loop for TWIN DOMES. Wires DOM events to the pure
// world (world.js), paints via render.js, plays synth sounds for world
// events, persists the best score, and stages deterministic screenshots
// when the page is opened with ?shot=cover|start|play|night|end.

import { PANEL_W, PANEL_H, PANEL_Y, PANEL_LX, PANEL_RX } from './config.js';
import {
  PHASE, createGame, startLevel, clickAt, useHint, tick,
  togglePause, toggleHelp, advance, levelOf,
} from './world.js';
import { render, buttonRects, primaryRect } from './render.js';
import * as sfx from './audio.js';

const BEST_KEY = 'twin-domes-best-score';
const MUTE_KEY = 'twin-domes-muted';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const live = document.getElementById('live');

const storedBest = Number.parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10);
const game = createGame(Number.isFinite(storedBest) ? storedBest : 0);
game.muted = localStorage.getItem(MUTE_KEY) === '1';
sfx.setMuted(game.muted);

const ui = { hoverId: null, reticle: { x: PANEL_W / 2, y: PANEL_H / 2, side: 'a', visible: false } };
let shotMode = false;
let shotTimeS = 1.25;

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
  if (game.best > storedBest) localStorage.setItem(BEST_KEY, String(game.best));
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
    localStorage.setItem(MUTE_KEY, game.muted ? '1' : '0');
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
    game.score = game.scoreAtLevelStart;
    startLevel(game, game.levelIndex);
    drainEvents();
  }
});

/* ---------- deterministic screenshot staging (?shot=...) ---------- */

function findById(id) {
  const d = levelOf(game).diffs.find((v) => v.id === id);
  clickAt(game, d.x, d.y, 'a');
}

function stageShot(name) {
  shotMode = true;
  game.best = Math.max(game.best, 4200);
  if (name === 'start') {
    game.phase = PHASE.START;
  } else if (name === 'play') {
    startLevel(game, 0, true);
    findById('sunflower');
    findById('flag');
    game.timeLeftS = 96;
    game.combo = 0; game.comboTimerS = 0;
    useHint(game); // pulses the dome lamp, toast explains the hint
    game.hintPulseS = 1.8;
  } else if (name === 'night' || name === 'close') {
    startLevel(game, 2, true);
    game.score = 3650;
    for (const id of ['moon', 'star', 'telescope', 'lantern', 'rock', 'flag-night', 'cat-night', 'comet']) findById(id);
    game.timeLeftS = 58;
    game.combo = 0; game.comboTimerS = 0;
  } else if (name === 'end') {
    startLevel(game, 2, true);
    game.score = 5400;
    game.timeLeftS = 74;
    for (const d of [...levelOf(game).diffs]) clickAt(game, d.x, d.y, 'b');
    game.totalFound = 29;
    game.wrongClicks = 3;
    game.hintsUsed = 2;
    game.toast = null;
  } else { // cover: mid-game Rocket Yard, 4 found, 6 still hiding
    startLevel(game, 1, true);
    game.score = 350;
    for (const id of ['balloon', 'rocket-window', 'antenna', 'rover-wheel']) findById(id);
    game.timeLeftS = 134;
    game.combo = 0; game.comboTimerS = 0;
  }
  game.sparkles = name === 'end' ? [] : game.sparkles.slice(-2);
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

// Exposed for automated play-tests; harmless in normal play.
window.__game = game;
window.__twinDomes = { startLevel, clickAt, useHint, PHASE };
