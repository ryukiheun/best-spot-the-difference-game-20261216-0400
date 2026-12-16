// All screen composition for TWIN DOMES: HUD with the big remaining
// counter, the twin panels with found markers, toast, buttons and the
// start / pause / help / clear / win / time-up overlays. Painting only —
// state lives in world.js, pictures in scene.js, input in main.js.

import { VIEW_W, VIEW_H, PANEL_W, PANEL_H, PANEL_Y, PANEL_LX, PANEL_RX, LEVELS } from './config.js';
import { PHASE, levelOf, remaining, formatTime } from './world.js';
import { drawPanel } from './scene.js';

const INK = '#101736';
const PAPER = '#fff8ec';
const AMBER = '#ffd23f';
const GREEN = '#22c55e';
const RED = '#e63946';
const TEAL = '#2ec4b6';
const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
}
function text(ctx, str, x, y, size, fill, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}

/** Bottom-bar buttons (also the hit rects main.js tests). */
export function buttonRects(g) {
  const y = 730;
  const defs = [
    { id: 'hint', label: `💡 HINT ×${g.hintsLeft}`, disabled: g.phase !== PHASE.PLAY || g.hintsLeft <= 0 || g.hintCooldownS > 0 },
    { id: 'pause', label: g.phase === PHASE.PAUSED ? '▶ RESUME' : '❚❚ PAUSE', disabled: ![PHASE.PLAY, PHASE.PAUSED].includes(g.phase) },
    { id: 'mute', label: g.muted ? '🔇 MUTED' : '🔊 SOUND', disabled: false },
    { id: 'help', label: '? HELP', disabled: ![PHASE.START, PHASE.PLAY, PHASE.PAUSED, PHASE.HELP].includes(g.phase) },
  ];
  return defs.map((d, i) => ({ ...d, x: VIEW_W - 24 - (defs.length - i) * 142 + 10, y, w: 132, h: 54 }));
}

/** Found-marker ring radius: encloses the whole drawn shape (config reach). */
export const markerRadius = (d) => Math.max(34, d.r - 2);

/** The one big primary button on overlay cards, or null during play. */
export function primaryRect(g) {
  if ([PHASE.PLAY].includes(g.phase)) return null;
  return { id: 'primary', x: VIEW_W / 2 - 170, y: g.phase === PHASE.PAUSED ? 478 : 556, w: 340, h: 72 };
}

function drawBackground(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#171e4a');
  grad.addColorStop(1, '#0b0f2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 70; i++) {
    const x = ((i * 173) % 1280) + 8;
    const y = ((i * 97) % 800) + 6;
    circle(ctx, x, y, i % 5 === 0 ? 2.2 : 1.2, 'rgba(255,255,255,0.35)');
  }
}

function drawHud(ctx, g, t) {
  text(ctx, 'TWIN DOMES', 24, 34, 36, PAPER, 'left', 900);
  text(ctx, levelOf(g).name, 26, 70, 19, TEAL, 'left', 800);
  // The counter: the single most important number on screen.
  const left = remaining(g);
  const pulse = left <= 3 && g.phase === PHASE.PLAY ? 1 + Math.sin(t * 6) * 0.03 : 1;
  ctx.save();
  ctx.translate(VIEW_W / 2, 44);
  ctx.scale(pulse, pulse);
  rr(ctx, -196, -36, 392, 72, 36, left === 0 ? GREEN : AMBER);
  ctx.lineWidth = 5; ctx.strokeStyle = PAPER;
  ctx.beginPath(); ctx.roundRect(-196, -36, 392, 72, 36); ctx.stroke();
  text(ctx, left === 0 ? '✓ ALL FOUND' : `${left} LEFT`, 0, 2, 48, INK, 'center', 900);
  ctx.restore();
  // found-progress dots under the counter
  const total = levelOf(g).diffs.length;
  const dotGap = 26;
  const startX = VIEW_W / 2 - ((total - 1) * dotGap) / 2;
  for (let i = 0; i < total; i++) {
    circle(ctx, startX + i * dotGap, 92, 7, i < g.found.size ? GREEN : 'rgba(255,255,255,0.28)');
  }
  // timer + score, right aligned
  const urgent = g.timeLeftS <= 30 && g.phase === PHASE.PLAY;
  const timerFill = urgent && Math.sin(t * 8) > 0 ? RED : PAPER;
  text(ctx, `⏱ ${formatTime(g.timeLeftS)}`, 1256, 34, 42, timerFill, 'right', 900);
  text(ctx, `SCORE ${g.score.toLocaleString('en-US')}`, 1256, 72, 21, AMBER, 'right', 800);
  // time bar across the top of the panels
  const frac = Math.max(0, Math.min(1, g.timeLeftS / levelOf(g).timeS));
  rr(ctx, 24, 98, VIEW_W - 48, 5, 3, 'rgba(255,255,255,0.18)');
  rr(ctx, 24, 98, (VIEW_W - 48) * frac, 5, 3, urgent ? RED : TEAL);
  // combo indicator: pill under the level name with a draining window bar,
  // so a +450 toast reads as a system the player can see building.
  if (g.combo >= 2 && g.phase === PHASE.PLAY) {
    const w = 210;
    rr(ctx, 24, 77, w, 24, 12, 'rgba(230,57,70,0.92)');
    ctx.lineWidth = 2; ctx.strokeStyle = PAPER;
    ctx.beginPath(); ctx.roundRect(24, 77, w, 24, 12); ctx.stroke();
    text(ctx, `🔥 COMBO ×${g.combo} · next +${300 + g.combo * 50}`, 24 + w / 2, 90, 16, '#ffffff', 'center', 900);
    const cw = Math.max(0, Math.min(1, g.comboTimerS / 6)) * (w - 16);
    rr(ctx, 32, 98, cw, 3, 2, AMBER);
  }
}

function drawFoundMarker(ctx, x, y, r, t, index) {
  const wobble = 1 + Math.sin(t * 3 + index * 1.3) * 0.02;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(wobble, wobble);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.lineWidth = 7; ctx.strokeStyle = GREEN; ctx.stroke();
  // check badge at north-east of the ring
  const bx = r * 0.72;
  const by = -r * 0.72;
  circle(ctx, bx, by, 15, GREEN);
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 7, by);
  ctx.lineTo(bx - 2, by + 6);
  ctx.lineTo(bx + 8, by - 6);
  ctx.lineWidth = 4.5; ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawPanelFrame(ctx, g, side, originX, t, shakeX) {
  ctx.save();
  ctx.translate(originX + shakeX, PANEL_Y);
  // drop shadow + frame
  rr(ctx, -4, 6, PANEL_W + 8, PANEL_H + 8, 22, 'rgba(0,0,0,0.45)');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(0, 0, PANEL_W, PANEL_H, 18); ctx.clip();
  drawPanel(ctx, levelOf(g), side);
  // hint pulse
  if (g.hintTargetId && g.hintPulseS > 0) {
    const d = levelOf(g).diffs.find((v) => v.id === g.hintTargetId);
    if (d) {
      const phase = (t * 1.6) % 1;
      ctx.beginPath(); ctx.arc(d.x, d.y, 26 + phase * 34, 0, Math.PI * 2);
      ctx.lineWidth = 6; ctx.strokeStyle = `rgba(255,183,3,${0.95 - phase * 0.7})`;
      ctx.setLineDash([12, 9]); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(d.x, d.y, 24, 0, Math.PI * 2);
      ctx.lineWidth = 5; ctx.strokeStyle = AMBER; ctx.stroke();
    }
  }
  // found markers on BOTH panels
  levelOf(g).diffs.forEach((d, i) => {
    if (g.found.has(d.id)) drawFoundMarker(ctx, d.x, d.y, markerRadius(d), t, i);
  });
  // sparkles
  for (const s of g.sparkles) {
    if (s.side !== side) continue;
    const k = 1 - s.ttlS / 0.9;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + k * 0.8;
      const dist = 18 + k * 46;
      circle(ctx, s.x + Math.cos(a) * dist, s.y + Math.sin(a) * dist, 5 - k * 3, i % 2 ? AMBER : '#ffffff');
    }
  }
  // wrong-click X
  if (g.wrongMark && g.wrongMark.side === side) {
    const { x, y } = g.wrongMark;
    ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 22); ctx.lineTo(x + 22, y + 22);
    ctx.moveTo(x + 22, y - 22); ctx.lineTo(x - 22, y + 22);
    ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = RED;
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 22); ctx.lineTo(x + 22, y + 22);
    ctx.moveTo(x + 22, y - 22); ctx.lineTo(x - 22, y + 22);
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = PAPER;
  ctx.beginPath(); ctx.roundRect(0, 0, PANEL_W, PANEL_H, 18); ctx.stroke();
  // A / B chip
  rr(ctx, 12, 12, 46, 40, 12, INK);
  text(ctx, side === 'a' ? 'A' : 'B', 35, 33, 26, AMBER, 'center', 900);
  ctx.restore();
}

/**
 * Toast lives in the footer strip between the FOUND counter and the
 * buttons (panels end at y=708, footer starts below), so it can never
 * cover panel art or a found marker.
 */
function drawToast(ctx, g) {
  if (!g.toast || g.phase !== PHASE.PLAY) return;
  ctx.font = `900 21px ${FONT}`;
  const w = Math.min(486, ctx.measureText(g.toast.text).width + 44);
  const cx = 450; // centre of the free footer space (counter | buttons)
  const x = cx - w / 2;
  const y = 728;
  rr(ctx, x, y, w, 50, 25, 'rgba(16,23,54,0.96)');
  ctx.lineWidth = 3.5; ctx.strokeStyle = AMBER;
  ctx.beginPath(); ctx.roundRect(x, y, w, 50, 25); ctx.stroke();
  text(ctx, g.toast.text, cx, y + 26, 21, PAPER, 'center', 900);
}

function drawBottomBar(ctx, g, hoverId) {
  // End-of-level cards stand alone: no dimmed live buttons behind them
  // (a finished game showing "HINT ×3" only invites confusion).
  if ([PHASE.CLEAR, PHASE.WIN, PHASE.TIMEUP].includes(g.phase)) return;
  const total = levelOf(g).diffs.length;
  text(ctx, `FOUND ${g.found.size}/${total}`, 24, 748, 26, PAPER, 'left', 900);
  if (!g.toast || g.phase !== PHASE.PLAY) {
    text(ctx, 'Click either picture where they differ', 450, 755, 18, 'rgba(255,248,236,0.72)', 'center', 600);
  }
  for (const b of buttonRects(g)) {
    const hover = hoverId === b.id && !b.disabled;
    rr(ctx, b.x, b.y, b.w, b.h, 16, b.disabled ? 'rgba(255,255,255,0.10)' : hover ? TEAL : 'rgba(255,255,255,0.16)');
    ctx.lineWidth = 2.5; ctx.strokeStyle = b.disabled ? 'rgba(255,255,255,0.18)' : 'rgba(255,248,236,0.65)';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 16); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19,
      b.disabled ? 'rgba(255,248,236,0.4)' : PAPER, 'center', 900);
  }
}

function card(ctx, w, h) {
  ctx.fillStyle = 'rgba(8,10,34,0.60)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2;
  rr(ctx, x, y + 8, w, h, 28, 'rgba(0,0,0,0.4)');
  rr(ctx, x, y, w, h, 28, PAPER);
  ctx.lineWidth = 6; ctx.strokeStyle = AMBER;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.stroke();
  return { x, y, w, h };
}

function primaryButton(ctx, g, label, hoverId) {
  const r = primaryRect(g);
  if (!r) return;
  rr(ctx, r.x, r.y, r.w, r.h, 36, hoverId === 'primary' ? '#16a34a' : GREEN);
  ctx.lineWidth = 4; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 36); ctx.stroke();
  text(ctx, label, VIEW_W / 2, r.y + r.h / 2 + 2, 32, '#ffffff', 'center', 900);
}

function statRows(ctx, rows, cx, y) {
  rows.forEach(([label, value], i) => {
    text(ctx, label, cx - 190, y + i * 40, 22, '#475069', 'left', 700);
    text(ctx, value, cx + 190, y + i * 40, 24, INK, 'right', 900);
  });
}

function drawOverlay(ctx, g, hoverId) {
  const cx = VIEW_W / 2;
  if (g.phase === PHASE.START) {
    const c = card(ctx, 760, 560);
    text(ctx, 'TWIN DOMES', cx, c.y + 74, 72, INK, 'center', 900);
    text(ctx, '🌵  MARS GREENHOUSE  ·  SPOT THE DIFFERENCE  🚀', cx, c.y + 128, 21, '#0e7c86', 'center', 900);
    text(ctx, 'Two pictures of the colony. They look the same — they are not.', cx, c.y + 176, 23, '#333a5e', 'center', 600);
    text(ctx, 'Click either picture where they differ. Wrong clicks cost 5 seconds.', cx, c.y + 210, 23, '#333a5e', 'center', 600);
    LEVELS.forEach((lv, i) => {
      const x = cx - 330 + i * 228;
      rr(ctx, x, c.y + 248, 212, 104, 18, ['#ffe3c2', '#ffd9c9', '#ddd6fe'][i]);
      text(ctx, `LEVEL ${i + 1}`, x + 106, c.y + 276, 19, '#7a3b12', 'center', 900);
      text(ctx, lv.short, x + 106, c.y + 306, 21, INK, 'center', 900);
      text(ctx, `${lv.diffs.length} differences · ${formatTime(lv.timeS)}`, x + 106, c.y + 334, 17, '#475069', 'center', 700);
    });
    if (g.best > 0) text(ctx, `★ Best score ${g.best.toLocaleString('en-US')}`, cx, c.y + 384, 22, '#b45309', 'center', 900);
    text(ctx, 'Keys: H hint · P pause · M sound · arrows + Enter to mark', cx, c.y + 416, 18, '#475069', 'center', 600);
    primaryButton(ctx, g, '▶  START HUNTING', hoverId);
  } else if (g.phase === PHASE.PAUSED) {
    const c = card(ctx, 560, 420);
    text(ctx, '❚❚ PAUSED', cx, c.y + 92, 56, INK, 'center', 900);
    text(ctx, `${remaining(g)} differences still hiding`, cx, c.y + 158, 24, '#333a5e', 'center', 700);
    text(ctx, 'The clock is frozen. Breathe.', cx, c.y + 198, 21, '#475069', 'center', 600);
    primaryButton(ctx, g, '▶  RESUME', hoverId);
  } else if (g.phase === PHASE.HELP) {
    const c = card(ctx, 720, 540);
    text(ctx, 'HOW TO PLAY', cx, c.y + 64, 48, INK, 'center', 900);
    const lines = [
      '🖱  Click A or B where the two pictures differ.',
      '✓  Found differences get a green ring on both pictures.',
      '✗  A wrong click costs 5 seconds and 50 points.',
      '💡  H or the HINT button pulses one hiding difference (−150).',
      '🔥  Find differences quickly in a row for combo bonuses.',
      '⏱  Clear a level to bank 10 points per second left.',
      '⌨  Arrows move the reticle, Enter marks, P pauses, M mutes.',
    ];
    lines.forEach((ln, i) => text(ctx, ln, cx - 310, c.y + 132 + i * 44, 22, '#333a5e', 'left', 600));
    primaryButton(ctx, g, '✓  GOT IT', hoverId);
  } else if (g.phase === PHASE.CLEAR) {
    const c = card(ctx, 620, 500);
    text(ctx, '🎉 LEVEL CLEAR!', cx, c.y + 78, 54, INK, 'center', 900);
    text(ctx, `${levelOf(g).short} — every difference found`, cx, c.y + 132, 23, '#0e7c86', 'center', 800);
    statRows(ctx, [
      ['Time bonus', `+${g.lastBonus.toLocaleString('en-US')}`],
      ['Score', g.score.toLocaleString('en-US')],
      ['Wrong clicks', String(g.wrongClicks)],
      ['Next', LEVELS[g.levelIndex + 1].short],
    ], cx, c.y + 196);
    primaryButton(ctx, g, `▶  LEVEL ${g.levelIndex + 2}`, hoverId);
  } else if (g.phase === PHASE.WIN) {
    const c = card(ctx, 640, 520);
    text(ctx, '🏆 COLONY SAVED!', cx, c.y + 76, 54, INK, 'center', 900);
    text(ctx, 'All 29 differences across 3 levels — sharp eyes, gardener.', cx, c.y + 128, 22, '#0e7c86', 'center', 800);
    statRows(ctx, [
      ['Final score', g.score.toLocaleString('en-US')],
      ['Best score', g.best.toLocaleString('en-US')],
      ['Differences found', String(g.totalFound)],
      ['Wrong clicks · hints', `${g.wrongClicks} · ${g.hintsUsed}`],
    ], cx, c.y + 192);
    primaryButton(ctx, g, '↻  PLAY AGAIN', hoverId);
  } else if (g.phase === PHASE.TIMEUP) {
    const c = card(ctx, 620, 500);
    text(ctx, '⏰ TIME UP!', cx, c.y + 78, 56, RED, 'center', 900);
    text(ctx, `${remaining(g)} differences were still hiding in ${levelOf(g).short}.`, cx, c.y + 134, 23, '#333a5e', 'center', 700);
    statRows(ctx, [
      ['Score', g.score.toLocaleString('en-US')],
      ['Found this level', `${g.found.size}/${levelOf(g).diffs.length}`],
      ['Best score', g.best.toLocaleString('en-US')],
    ], cx, c.y + 200);
    primaryButton(ctx, g, '↻  TRY AGAIN', hoverId);
  }
}

/** Paint the whole frame. ui = {hoverId, reticle:{x,y,side,visible}}. */
export function render(ctx, g, t, ui = {}) {
  drawBackground(ctx);
  const shakeX = g.shakeS > 0 ? Math.sin(t * 70) * 7 * (g.shakeS / 0.35) : 0;
  drawHud(ctx, g, t);
  drawPanelFrame(ctx, g, 'a', PANEL_LX, t, shakeX);
  drawPanelFrame(ctx, g, 'b', PANEL_RX, t, shakeX);
  if (ui.reticle && ui.reticle.visible && g.phase === PHASE.PLAY) {
    const { x, y, side } = ui.reticle;
    const ox = side === 'a' ? PANEL_LX : PANEL_RX;
    ctx.save();
    ctx.translate(ox + x, PANEL_Y + y);
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = RED;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
    for (const [x1, y1, x2, y2] of [[-38, 0, -16, 0], [16, 0, 38, 0], [0, -38, 0, -16], [0, 16, 0, 38]]) {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    }
    ctx.restore();
  }
  drawToast(ctx, g);
  drawBottomBar(ctx, g, ui.hoverId);
  drawOverlay(ctx, g, ui.hoverId);
}
