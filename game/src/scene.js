// Procedural Canvas 2D art for TWIN DOMES. drawPanel paints one picture
// (side 'a' = left, 'b' = right) in panel-local px: shared backdrop first,
// then each config difference with that side's variant at its exact centre.
// No images, no fonts, no network — every shape is drawn here.

import { PANEL_W, PANEL_H } from './config.js';

const TAU = Math.PI * 2;

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, rot, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fillStyle = fill; ctx.fill();
}
function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function line(ctx, x1, y1, x2, y2, w, stroke) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = w; ctx.strokeStyle = stroke; ctx.lineCap = 'round'; ctx.stroke();
}
function ring(ctx, x, y, r, w, stroke) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.lineWidth = w; ctx.strokeStyle = stroke; ctx.stroke();
}
// Deterministic pseudo-random from an integer seed (stable every frame).
function seeded(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

/* ---------------- difference shapes (centred on 0,0) ---------------- */

const SHAPES = {
  flower(ctx, p) {
    const s = p.scale ?? 1;
    line(ctx, 0, 44 * s, 0, 4 * s, 7 * s, '#1d7a4f');
    ellipse(ctx, -14 * s, 26 * s, 15 * s, 7 * s, -0.6, '#27ae60');
    ellipse(ctx, 14 * s, 32 * s, 15 * s, 7 * s, 0.6, '#1d9e75');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ellipse(ctx, Math.cos(a) * 20 * s, -16 * s + Math.sin(a) * 20 * s, 13 * s, 9 * s, a, p.petal);
    }
    circle(ctx, 0, -16 * s, 13 * s, p.centre);
    circle(ctx, -4 * s, -20 * s, 3 * s, 'rgba(255,255,255,0.55)');
  },
  plant(ctx, p) {
    const s = p.scale ?? 1;
    poly(ctx, [[-20 * s, 18 * s], [20 * s, 18 * s], [14 * s, 46 * s], [-14 * s, 46 * s]], '#b5541e');
    rr(ctx, -23 * s, 10 * s, 46 * s, 12 * s, 4 * s, '#d2691e');
    for (let i = -2; i <= 2; i++) {
      const bend = i * 16 * s;
      ctx.beginPath();
      ctx.moveTo(0, 12 * s);
      ctx.quadraticCurveTo(bend * 0.4, -22 * s, bend, -40 * s + Math.abs(i) * 8 * s);
      ctx.lineWidth = 9 * s; ctx.strokeStyle = p.leaf; ctx.lineCap = 'round'; ctx.stroke();
      ellipse(ctx, bend, -42 * s + Math.abs(i) * 8 * s, 12 * s, 6 * s, i * 0.5, p.leaf);
    }
  },
  lamp(ctx, p) {
    line(ctx, 0, 42, 0, -6, 7, '#263238');
    rr(ctx, -16, 38, 32, 9, 3, '#263238');
    circle(ctx, 0, -20, 30, 'rgba(255,230,109,0.28)');
    circle(ctx, 0, -20, 17, p.glow);
    ring(ctx, 0, -20, 17, 4, '#263238');
    circle(ctx, -5, -26, 5, 'rgba(255,255,255,0.8)');
    poly(ctx, [[-20, -34], [20, -34], [10, -48], [-10, -48]], '#37474f');
  },
  tank(ctx, p) {
    rr(ctx, -34, -52, 68, 104, 16, '#eceff1');
    rr(ctx, -34, -16, 68, 30, 4, p.stripe);
    rr(ctx, -34, -52, 68, 18, 9, '#b0bec5');
    line(ctx, -18, 52, -24, 66, 7, '#546e7a');
    line(ctx, 18, 52, 24, 66, 7, '#546e7a');
    circle(ctx, 0, -1, 9, '#ffffff');
    circle(ctx, 0, -1, 5, p.stripe);
  },
  flag(ctx, p) {
    const d = p.dir ?? 1;
    line(ctx, 0, 46, 0, -46, 6, '#eceff1');
    circle(ctx, 0, -50, 6, '#ffd23f');
    poly(ctx, [[0, -46], [46 * d, -32], [0, -16]], p.cloth);
    circle(ctx, 15 * d, -31, 6, '#ffffff');
  },
  mushroom(ctx, p) {
    const s = p.scale ?? 1;
    rr(ctx, -9 * s, -2 * s, 18 * s, 34 * s, 7 * s, '#fff3e0');
    ctx.beginPath(); ctx.arc(0, 0, 34 * s, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = p.cap; ctx.fill();
    circle(ctx, -15 * s, -16 * s, 6 * s, 'rgba(255,255,255,0.85)');
    circle(ctx, 12 * s, -22 * s, 5 * s, 'rgba(255,255,255,0.85)');
    circle(ctx, 20 * s, -8 * s, 4 * s, 'rgba(255,255,255,0.7)');
    rr(ctx, 18 * s, 14 * s, 11 * s, 20 * s, 5 * s, '#fff3e0');
    ctx.beginPath(); ctx.arc(24 * s, 16 * s, 17 * s, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = p.cap; ctx.fill();
  },
  cat(ctx, p) {
    const suit = p.suit ?? '#f8f9fa';
    ellipse(ctx, 0, 26, 24, 20, 0, suit); // suit body
    rr(ctx, -26, 8, 52, 12, 6, '#e63946'); // belt stripe
    circle(ctx, 0, -14, 27, 'rgba(180,240,255,0.45)'); // helmet glass
    circle(ctx, 0, -12, 19, '#f4a261'); // cat head
    poly(ctx, [[-16, -24], [-8, -38], [-2, -25]], '#f4a261'); // ears
    poly(ctx, [[16, -24], [8, -38], [2, -25]], '#f4a261');
    poly(ctx, [[-13, -26], [-9, -33], [-5, -26]], '#ffafcc');
    poly(ctx, [[13, -26], [9, -33], [5, -26]], '#ffafcc');
    circle(ctx, -7, -14, 3, '#263238');
    circle(ctx, 7, -14, 3, '#263238');
    ellipse(ctx, 0, -6, 4, 3, 0, '#e63946'); // nose
    ring(ctx, 0, -14, 27, 5, '#eceff1'); // helmet rim
    line(ctx, 20, 20, 38, 2, 11, suit); // waving arm
    circle(ctx, 39, 0, 8, '#e63946');
    ellipse(ctx, -14, 48, 12, 7, 0, '#37474f'); // boots
    ellipse(ctx, 14, 48, 12, 7, 0, '#37474f');
    ctx.beginPath(); ctx.moveTo(-22, 34); ctx.quadraticCurveTo(-46, 30, -42, 6);
    ctx.lineWidth = 8; ctx.strokeStyle = '#f4a261'; ctx.lineCap = 'round'; ctx.stroke();
  },
  window(ctx, p) {
    circle(ctx, 0, 0, 30, '#37474f');
    circle(ctx, 0, 0, 24, p.glass);
    line(ctx, -24, 0, 24, 0, 5, '#37474f');
    line(ctx, 0, -24, 0, 24, 5, '#37474f');
    circle(ctx, -9, -10, 6, 'rgba(255,255,255,0.75)');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      circle(ctx, Math.cos(a) * 30, Math.sin(a) * 30, 3.5, '#ffd23f');
    }
  },
  fin(ctx, p) {
    poly(ctx, [[26, -58], [26, 52], [-34, 52], [-8, -6]], p.paint);
    poly(ctx, [[26, -58], [26, -18], [-2, -18], [-8, -6]], 'rgba(255,255,255,0.35)');
    circle(ctx, 2, 26, 11, '#ffffff');
    circle(ctx, 2, 26, 6, p.paint);
  },
  crate(ctx, p) {
    rr(ctx, -36, -30, 72, 62, 5, p.paint);
    line(ctx, -36, -30, 36, 32, 7, 'rgba(90,45,10,0.55)');
    line(ctx, 36, -30, -36, 32, 7, 'rgba(90,45,10,0.55)');
    rr(ctx, -36, -30, 72, 12, 5, 'rgba(90,45,10,0.45)');
    circle(ctx, 0, 1, 10, '#fff3e0');
    poly(ctx, [[0, -7], [7, 6], [-7, 6]], '#e63946');
  },
  wheel(ctx, p) {
    const s = p.scale ?? 1;
    circle(ctx, 0, 0, 34 * s, '#263238');
    circle(ctx, 0, 0, 24 * s, '#455a64');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      line(ctx, 0, 0, Math.cos(a) * 23 * s, Math.sin(a) * 23 * s, 6 * s, '#90a4ae');
    }
    circle(ctx, 0, 0, 10 * s, '#ffd23f');
  },
  antenna(ctx, p) {
    const d = p.dir ?? 1;
    line(ctx, 0, 54, 0, -8, 8, '#546e7a');
    line(ctx, -22, 54, 0, 16, 6, '#546e7a');
    line(ctx, 22, 54, 0, 16, 6, '#546e7a');
    ctx.beginPath();
    ctx.ellipse(16 * d, -26, 40, 17, -0.7 * d, 0, TAU);
    ctx.fillStyle = '#eceff1'; ctx.fill();
    ctx.beginPath();
    ctx.ellipse(16 * d, -26, 30, 12, -0.7 * d, 0, TAU);
    ctx.fillStyle = '#b0bec5'; ctx.fill();
    line(ctx, 8 * d, -18, 38 * d, -44, 5, '#37474f');
    circle(ctx, 40 * d, -46, 7, '#e63946');
  },
  balloon(ctx, p) {
    ellipse(ctx, 0, -18, 30, 36, 0, p.cloth);
    ellipse(ctx, 0, -18, 13, 36, 0, 'rgba(255,255,255,0.4)');
    ellipse(ctx, -11, -34, 8, 14, -0.4, 'rgba(255,255,255,0.65)');
    poly(ctx, [[-6, 16], [6, 16], [0, 26]], '#7a3b12');
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(10, 40, -2, 54);
    ctx.lineWidth = 3; ctx.strokeStyle = '#37474f'; ctx.stroke();
  },
  sign(ctx, p) {
    const d = p.dir ?? 1;
    line(ctx, 0, 48, 0, -34, 8, '#6d4c2f');
    poly(ctx, [[-8 * d, -44], [34 * d, -44], [48 * d, -28], [34 * d, -12], [-8 * d, -12]], '#ffd23f');
    poly(ctx, [[8 * d, -36], [26 * d, -28], [8 * d, -20]], '#123c69');
    rr(ctx, -26, 2, 52, 24, 5, '#0e7c86');
    circle(ctx, -14, 14, 5, '#ffffff'); circle(ctx, 0, 14, 5, '#ffd23f'); circle(ctx, 14, 14, 5, '#ffffff');
  },
  solar(ctx, p) {
    line(ctx, 0, 52, 0, 14, 8, '#546e7a');
    ctx.save(); ctx.translate(0, -16); ctx.transform(1, -0.18, 0, 1, 0, 0);
    rr(ctx, -46, -30, 92, 60, 5, '#263238');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      rr(ctx, -41 + i * 22, -25 + j * 18, 18, 14, 2, p.cells);
    }
    ctx.restore();
  },
  moon(ctx, p) {
    circle(ctx, 0, 0, 46, 'rgba(255,240,180,0.25)');
    circle(ctx, 0, 0, 38, '#f7ead1');
    circle(ctx, -14, -10, 8, '#e3d3ae');
    circle(ctx, 16, 14, 6, '#e3d3ae');
    if (p.crater) {
      circle(ctx, 12, -18, 11, '#d9c491');
      ring(ctx, 12, -18, 11, 3, '#c9ae72');
    }
    circle(ctx, -22, 16, 5, '#e3d3ae');
  },
  star(ctx, p) {
    const s = p.scale ?? 1;
    circle(ctx, 0, 0, 34 * s, 'rgba(255,230,109,0.25)');
    poly(ctx, starPts(0, 0, 30 * s, 13 * s), p.tint);
    circle(ctx, 0, 0, 6 * s, '#ffffff');
  },
  satellite(ctx, p) {
    rr(ctx, -14, -14, 28, 28, 5, '#ffd23f');
    rr(ctx, -52, -10, 34, 20, 3, '#1d4ed8');
    rr(ctx, 18, -10, 34, 20, 3, '#1d4ed8');
    line(ctx, -41, -10, -41, 10, 3, '#90caf9'); line(ctx, -29, -10, -29, 10, 3, '#90caf9');
    line(ctx, 29, -10, 29, 10, 3, '#90caf9'); line(ctx, 41, -10, 41, 10, 3, '#90caf9');
    circle(ctx, 0, 0, 7, '#e63946');
    line(ctx, 0, 14, 0, 30, 4, '#eceff1');
    circle(ctx, 0, 34, 5, '#4dd8ff');
  },
  telescope(ctx, p) {
    const d = p.dir ?? 1;
    line(ctx, 0, 16, -26, 54, 8, '#37474f');
    line(ctx, 0, 16, 26, 54, 8, '#37474f');
    line(ctx, 0, 16, 0, 54, 8, '#455a64');
    ctx.save(); ctx.rotate(-0.62 * d);
    rr(ctx, -16, -64, 32, 92, 12, '#eceff1');
    rr(ctx, -16, -64, 32, 20, 10, '#e63946');
    rr(ctx, -16, 8, 32, 14, 4, '#0e7c86');
    circle(ctx, 0, -58, 11, '#4dd8ff');
    ctx.restore();
    circle(ctx, 0, 14, 12, '#ffd23f');
  },
  rock(ctx, p) {
    poly(ctx, [[-42, 30], [-30, -14], [2, -34], [34, -10], [44, 30]], '#8d6e63');
    poly(ctx, [[-30, -14], [2, -34], [10, 30], [-20, 30]], 'rgba(255,255,255,0.18)');
    poly(ctx, [[-34, 8], [40, -2], [43, 12], [-38, 20]], p.stripe);
  },
  comet(ctx, p) {
    for (let i = 0; i < 4; i++) {
      line(ctx, -6 - i * 4, 4 + i * 3, -58, 34 + i * 7, 7 - i, `rgba(160,240,255,${0.75 - i * 0.16})`);
    }
    circle(ctx, 8, -4, 17, 'rgba(160,240,255,0.35)');
    circle(ctx, 8, -4, 11, p.tint);
    circle(ctx, 5, -8, 4, '#ffffff');
  },
};

// Per-shape draw scale: keeps every shape's farthest drawn point inside its
// config `reach` (and therefore inside the tolerance radius r and the
// found-marker ring). Shapes not listed draw at natural size.
const SHAPE_SCALE = {
  flower: 0.88, plant: 0.82, lamp: 0.88, tank: 0.78, flag: 0.84,
  mushroom: 0.88, cat: 0.82, fin: 0.8, crate: 0.95, antenna: 0.78,
  balloon: 0.85, sign: 0.88, solar: 0.78, moon: 0.95, satellite: 0.72,
  telescope: 0.82, rock: 0.9, comet: 0.68,
};

function starPts(cx, cy, outer, inner) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i / 10) * TAU;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

/* ---------------- shared backdrops ---------------- */

function skyAndGround(ctx, level, night) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, level.sky[0]);
  grad.addColorStop(0.72, level.sky[1]);
  grad.addColorStop(0.721, level.ground);
  grad.addColorStop(1, level.groundDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  if (night) {
    // milky-way band + dense starfield (identical both panels)
    ctx.save();
    ctx.translate(302, 190); ctx.rotate(-0.42);
    for (let i = 0; i < 130; i++) {
      const x = (seeded(i * 11 + 5) - 0.5) * 760;
      const y = (seeded(i * 11 + 6) - 0.5) * 120;
      circle(ctx, x, y, 0.8 + seeded(i * 11 + 7) * 1.8, `rgba(220,225,255,${0.25 + seeded(i) * 0.6})`);
    }
    ctx.restore();
    for (let i = 0; i < 150; i++) {
      const x = seeded(i * 3 + 1) * PANEL_W;
      const y = seeded(i * 3 + 2) * 420;
      const r = 1 + seeded(i * 3 + 3) * 2.2;
      circle(ctx, x, y, r, `rgba(255,255,255,${0.45 + seeded(i) * 0.55})`);
    }
    // distant ridge + far domes on the horizon
    poly(ctx, [[-10, 436], [90, 386], [210, 414], [330, 378], [470, 412], [620, 388], [620, 436]], 'rgba(42,26,77,0.65)');
    for (const [x, r] of [[64, 34], [540, 42]]) {
      ctx.beginPath(); ctx.arc(x, 438, r, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = 'rgba(120,230,225,0.20)'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(46,196,182,0.55)'; ctx.stroke();
      circle(ctx, x, 438 - r + 12, 4, '#ffd23f');
    }
    // aurora ribbons
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      for (let x = 0; x <= PANEL_W; x += 24) {
        const y = 60 + band * 34 + Math.sin(x / 130 + band * 1.7) * 26;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineWidth = 20 - band * 4;
      ctx.strokeStyle = ['rgba(46,196,182,0.30)', 'rgba(77,216,255,0.24)', 'rgba(179,136,255,0.22)'][band];
      ctx.stroke();
    }
  } else {
    circle(ctx, 512, 86, 58, 'rgba(255,240,180,0.45)');
    circle(ctx, 512, 86, 42, '#fff3b0');
    // wind-blown dust motes across the sky (identical both panels)
    for (let i = 0; i < 70; i++) {
      const x = seeded(i * 13 + 2) * PANEL_W;
      const y = seeded(i * 13 + 3) * 420;
      circle(ctx, x, y, 1 + seeded(i * 13 + 4) * 2, `rgba(255,235,200,${0.25 + seeded(i) * 0.4})`);
    }
    // layered distant mesas + far colony domes on the horizon
    poly(ctx, [[-10, 436], [60, 382], [220, 382], [290, 436]], 'rgba(170,70,40,0.38)');
    poly(ctx, [[320, 436], [420, 392], [580, 392], [620, 436]], 'rgba(170,70,40,0.34)');
    poly(ctx, [[-10, 436], [70, 356], [190, 356], [250, 436]], 'rgba(140,50,30,0.55)');
    poly(ctx, [[360, 436], [450, 372], [560, 372], [620, 436]], 'rgba(140,50,30,0.45)');
    for (const [x, r] of [[286, 30], [566, 24]]) {
      ctx.beginPath(); ctx.arc(x, 438, r, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = 'rgba(120,230,225,0.28)'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(14,124,134,0.6)'; ctx.stroke();
      rr(ctx, x - 7, 420, 14, 18, 6, 'rgba(14,124,134,0.7)');
    }
    // drifting clouds + distant birds (identical both panels)
    for (const [cx, cy, s] of [[296, 82, 1], [452, 168, 0.75], [150, 196, 0.6], [96, 96, 0.55], [540, 286, 0.65], [356, 250, 0.5]]) {
      ellipse(ctx, cx, cy, 58 * s, 20 * s, 0, 'rgba(255,255,255,0.55)');
      ellipse(ctx, cx - 34 * s, cy + 6 * s, 38 * s, 15 * s, 0, 'rgba(255,255,255,0.5)');
      ellipse(ctx, cx + 36 * s, cy + 5 * s, 42 * s, 16 * s, 0, 'rgba(255,255,255,0.5)');
    }
    for (const [bx, by] of [[392, 116], [438, 92], [206, 128], [330, 150], [520, 210]]) {
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(38,50,56,0.65)'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(bx - 11, by, 11, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx + 11, by, 11, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    // small planet + ring, upper left sky furniture (identical both panels)
    circle(ctx, 70, 228, 19, '#2ec4b6');
    ellipse(ctx, 70, 234, 19, 6, 0, 'rgba(18,60,105,0.45)');
    ctx.beginPath(); ctx.ellipse(70, 228, 34, 9, -0.35, 0, TAU);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.stroke();
  }
  // ground craters + path stones (identical both panels)
  for (let i = 0; i < 16; i++) {
    const x = 24 + seeded(i * 7 + 11) * (PANEL_W - 48);
    const y = 452 + seeded(i * 7 + 12) * 136;
    ellipse(ctx, x, y, 12 + seeded(i) * 22, 5 + seeded(i + 40) * 6, 0, 'rgba(0,0,0,0.16)');
  }
  for (let i = 0; i < 9; i++) {
    ellipse(ctx, 60 + i * 62, 566 + (i % 2) * 16, 22, 8, 0, 'rgba(255,235,200,0.35)');
  }
  // pebbles, small rocks and dry tufts scattered over the ground band
  for (let i = 0; i < 46; i++) {
    const x = 16 + seeded(i * 17 + 21) * (PANEL_W - 32);
    const y = 446 + seeded(i * 17 + 22) * 146;
    ellipse(ctx, x, y, 3 + seeded(i * 17 + 23) * 7, 2 + seeded(i) * 3, 0,
      i % 3 ? 'rgba(0,0,0,0.20)' : 'rgba(255,220,180,0.30)');
  }
  for (let i = 0; i < 18; i++) {
    const x = 24 + seeded(i * 19 + 31) * (PANEL_W - 48);
    const y = 462 + seeded(i * 19 + 32) * 126;
    for (let b = -1; b <= 1; b++) {
      line(ctx, x, y, x + b * 7, y - 13 - Math.abs(b) * -3, 3,
        night ? 'rgba(46,196,182,0.55)' : 'rgba(120,70,30,0.55)');
    }
  }
  // horizon shadow strip where ground meets sky
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(0, 432, PANEL_W, 8);
}

function backdropGreenhouse(ctx, level) {
  skyAndGround(ctx, level, false);
  // the great teal dome
  ctx.beginPath(); ctx.arc(302, 470, 262, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = 'rgba(120,230,225,0.30)'; ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = '#0e7c86'; ctx.stroke();
  for (const f of [-0.72, -0.38, 0, 0.38, 0.72]) {
    ctx.beginPath();
    ctx.ellipse(302, 470, Math.abs(f) * 262 + 6, 262, 0, Math.PI, 0);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(14,124,134,0.65)'; ctx.stroke();
  }
  for (const h of [300, 386]) {
    ctx.beginPath();
    const w = Math.sqrt(262 * 262 - (470 - h) * (470 - h));
    ctx.moveTo(302 - w, h); ctx.lineTo(302 + w, h);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(14,124,134,0.5)'; ctx.stroke();
  }
  circle(ctx, 302, 208, 15, '#ffd23f');
  ring(ctx, 302, 208, 15, 5, '#0e7c86');
  // giant plants inside the dome (silhouette layer behind differences)
  for (const [x, s, c] of [[150, 1.5, '#147d5c'], [452, 1.35, '#147d5c'], [302, 1.1, '#1d9e75']]) {
    ctx.save(); ctx.translate(x, 452); ctx.scale(s, s);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(i * 12, -52, i * 26, -88 + Math.abs(i) * 16);
      ctx.lineWidth = 11; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke();
      ellipse(ctx, i * 26, -90 + Math.abs(i) * 16, 17, 8, i * 0.5, c);
    }
    ctx.restore();
  }
  // string lights across the dome
  ctx.beginPath(); ctx.moveTo(84, 300); ctx.quadraticCurveTo(302, 372, 520, 300);
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(38,50,56,0.7)'; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = (1 - t) * (1 - t) * 84 + 2 * (1 - t) * t * 302 + t * t * 520;
    const y = (1 - t) * (1 - t) * 300 + 2 * (1 - t) * t * 372 + t * t * 300;
    circle(ctx, x, y + 9, 7, ['#ffd23f', '#ff70a6', '#4dd8ff'][i % 3]);
  }
  // planter rows + watering robot silhouette
  rr(ctx, 52, 492, 500, 16, 7, '#7a3b12');
  for (let i = 0; i < 12; i++) {
    const x = 78 + i * 42;
    ellipse(ctx, x, 482, 13, 20, (i % 3 - 1) * 0.35, i % 2 ? '#2ec4b6' : '#1d9e75');
  }
  rr(ctx, 262, 512, 74, 44, 12, '#eceff1');
  circle(ctx, 284, 532, 8, '#123c69'); circle(ctx, 314, 532, 8, '#123c69');
  line(ctx, 336, 522, 366, 496, 8, '#90a4ae');
  circle(ctx, 368, 494, 9, '#4dd8ff');
  // hanging planters + side shelves with seedling pots (shared furniture)
  for (const [x, y] of [[120, 392], [486, 392], [302, 404]]) {
    line(ctx, x, y - 46, x, y - 8, 3, 'rgba(38,50,56,0.65)');
    poly(ctx, [[x - 22, y - 8], [x + 22, y - 8], [x + 14, y + 16], [x - 14, y + 16]], '#b5541e');
    for (let i = -2; i <= 2; i++) ellipse(ctx, x + i * 11, y - 16 - (2 - Math.abs(i)) * 5, 9, 15, i * 0.4, i % 2 ? '#2ec4b6' : '#1d9e75');
  }
  for (const x of [58, 500]) {
    rr(ctx, x, 452, 52, 8, 3, '#7a3b12');
    for (let i = 0; i < 3; i++) {
      poly(ctx, [[x + 4 + i * 17, 452], [x + 17 + i * 17, 452], [x + 14 + i * 17, 466], [x + 7 + i * 17, 466]], '#d2691e');
      ellipse(ctx, x + 10 + i * 17, 442, 7, 11, (i - 1) * 0.35, '#27ae60');
    }
  }
  // irrigation pipe running behind the planter row
  line(ctx, 40, 486, 564, 486, 6, 'rgba(84,110,122,0.8)');
  for (let x = 70; x < 560; x += 56) circle(ctx, x, 486, 5, '#90a4ae');
}

function backdropRocketYard(ctx, level) {
  skyAndGround(ctx, level, false);
  // small habitat dome, far left
  ctx.beginPath(); ctx.arc(92, 470, 78, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = 'rgba(120,230,225,0.35)'; ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = '#0e7c86'; ctx.stroke();
  rr(ctx, 76, 428, 32, 42, 12, '#0e7c86');
  // gantry tower behind the rocket
  for (const x of [372, 414]) line(ctx, x, 470, x, 118, 9, '#546e7a');
  for (let y = 150; y < 470; y += 52) {
    line(ctx, 372, y, 414, y + 40, 5, '#78909c');
    line(ctx, 414, y, 372, y + 40, 5, '#78909c');
  }
  rr(ctx, 356, 250, 76, 14, 4, '#37474f');
  rr(ctx, 356, 360, 76, 14, 4, '#37474f');
  line(ctx, 356, 257, 292, 257, 8, '#37474f');
  // the rocket: nose, body, bands, right fin, exhaust bells
  poly(ctx, [[252, 66], [300, 168], [204, 168]], '#e63946');
  circle(ctx, 252, 66, 12, '#ffd23f');
  rr(ctx, 204, 160, 96, 316, 26, '#f8f9fa');
  rr(ctx, 204, 286, 96, 30, 4, '#0e7c86');
  rr(ctx, 204, 392, 96, 22, 4, '#ffd23f');
  poly(ctx, [[300, 394], [300, 504], [362, 504], [336, 446]], '#e63946');
  poly(ctx, [[222, 476], [282, 476], [296, 522], [208, 522]], '#37474f');
  ellipse(ctx, 252, 524, 44, 12, 0, '#263238');
  // painted star badge on the body
  poly(ctx, starPts(252, 352, 24, 10), '#e63946');
  // rover body (its near wheel is a difference, drawn over this)
  rr(ctx, 392, 392, 118, 44, 14, '#eceff1');
  rr(ctx, 404, 402, 52, 24, 6, '#4dd8ff');
  line(ctx, 492, 392, 516, 348, 7, '#546e7a');
  circle(ctx, 518, 344, 11, '#ffd23f');
  line(ctx, 404, 436, 430, 452, 8, '#546e7a');
  line(ctx, 496, 436, 478, 458, 8, '#546e7a');
  circle(ctx, 482, 466, 27, '#263238');
  circle(ctx, 482, 466, 15, '#455a64');
  circle(ctx, 482, 466, 7, '#ffd23f');
  // fuel drums + crates stack (shared furniture)
  for (const [x, c] of [[130, '#0e7c86'], [168, '#f4a261']]) {
    rr(ctx, x, 506, 34, 56, 8, c);
    rr(ctx, x, 522, 34, 8, 3, 'rgba(255,255,255,0.5)');
  }
  rr(ctx, 508, 448, 62, 52, 5, '#c97b3f');
  line(ctx, 508, 448, 570, 500, 6, 'rgba(90,45,10,0.5)');
  line(ctx, 570, 448, 508, 500, 6, 'rgba(90,45,10,0.5)');
  // launch-pad markings, fuel hose, cones and a second drum row
  ctx.beginPath(); ctx.ellipse(252, 548, 150, 26, 0, 0, TAU);
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,210,63,0.55)'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(252, 548, 96, 16, 0, 0, TAU);
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,248,236,0.4)'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(330, 522); ctx.quadraticCurveTo(420, 566, 520, 540);
  ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(38,50,56,0.75)'; ctx.lineCap = 'round'; ctx.stroke();
  for (const x of [86, 356, 586]) {
    poly(ctx, [[x - 14, 580], [x + 14, 580], [x, 544]], '#f4a261');
    rr(ctx, x - 9, 562, 18, 7, 2, '#fff3e0');
  }
  for (const [x, c] of [[196, '#e63946'], [556, '#0e7c86']]) {
    rr(ctx, x, 516, 32, 50, 8, c);
    rr(ctx, x, 532, 32, 7, 3, 'rgba(255,255,255,0.5)');
  }
  // distant service mast with blinking-style beacon (shared, static)
  line(ctx, 588, 438, 588, 330, 6, '#546e7a');
  line(ctx, 568, 356, 608, 356, 5, '#78909c');
  circle(ctx, 588, 324, 7, '#e63946');
  circle(ctx, 588, 324, 13, 'rgba(230,57,70,0.3)');
}

function backdropObservatory(ctx, level) {
  skyAndGround(ctx, level, true);
  // observatory building + dome, right of centre
  rr(ctx, 348, 396, 196, 96, 10, '#5e3a7a');
  rr(ctx, 348, 396, 196, 18, 8, '#ffd23f');
  ctx.beginPath(); ctx.arc(446, 400, 104, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = '#7b4fa6'; ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = '#4a2a6d'; ctx.stroke();
  poly(ctx, [[428, 300], [466, 300], [486, 398], [446, 398]], '#2a1a4d'); // slit
  for (const x of [382, 512]) { rr(ctx, x, 432, 30, 40, 12, '#ffd23f'); }
  rr(ctx, 432, 444, 30, 48, 12, '#2a1a4d');
  // hill + telescope platform, left
  poly(ctx, [[-10, 492], [120, 402], [300, 402], [380, 492]], 'rgba(90,45,110,0.75)');
  rr(ctx, 118, 392, 196, 16, 6, '#37474f');
  // fence + path lanterns (shared ones; one extra lantern is a difference)
  for (let x = 36; x < PANEL_W - 20; x += 56) line(ctx, x, 516, x, 552, 6, '#2a1a4d');
  line(ctx, 20, 528, PANEL_W - 20, 528, 5, '#2a1a4d');
  for (const x of [196, 316, 556]) {
    line(ctx, x, 512, x, 470, 6, '#263238');
    circle(ctx, x, 458, 20, 'rgba(255,183,3,0.30)');
    circle(ctx, x, 458, 11, '#ffb703');
  }
  // pine silhouettes flanking the hill (shared furniture)
  for (const [x, s] of [[36, 1], [74, 0.75], [566, 0.9], [596, 0.65]]) {
    line(ctx, x, 500, x, 452, 7 * s, '#2a1a4d');
    for (let tier = 0; tier < 3; tier++) {
      const w = (44 - tier * 11) * s;
      const y = 470 - tier * 34 * s;
      poly(ctx, [[x - w, y], [x + w, y], [x, y - 46 * s]], tier % 2 ? '#1d3a5f' : '#17304f');
    }
    circle(ctx, x, 470 - 3 * 34 * s - 40 * s, 3.5, '#ffe66d');
  }
  // stepping-stone path to the observatory door
  for (let i = 0; i < 6; i++) {
    ellipse(ctx, 446 + (i % 2 ? 16 : -16), 512 + i * 15, 24 - i, 7, 0, 'rgba(255,235,200,0.28)');
  }
  // glowing ground plants
  for (let i = 0; i < 14; i++) {
    const x = 30 + seeded(i * 5 + 3) * (PANEL_W - 60);
    const y = 540 + seeded(i * 5 + 4) * 48;
    ellipse(ctx, x, y, 10, 16, (seeded(i) - 0.5) * 0.8, i % 2 ? 'rgba(46,196,182,0.8)' : 'rgba(255,112,166,0.75)');
    circle(ctx, x, y - 18, 4, '#ffe66d');
  }
}

const BACKDROPS = {
  greenhouse: backdropGreenhouse,
  'rocket-yard': backdropRocketYard,
  observatory: backdropObservatory,
};

/** Paint one panel. side 'a' draws variant a of each diff, 'b' variant b. */
export function drawPanel(ctx, level, side) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
  BACKDROPS[level.id](ctx, level);
  for (const d of level.diffs) {
    const variant = side === 'a' ? d.a : d.b;
    if (!variant) continue; // missing / extra: absent on this side
    ctx.save();
    ctx.translate(d.x + (variant.dx ?? 0), d.y + (variant.dy ?? 0));
    const s = SHAPE_SCALE[d.shape] ?? 1;
    if (s !== 1) ctx.scale(s, s);
    SHAPES[d.shape](ctx, variant);
    ctx.restore();
  }
  ctx.restore();
}
