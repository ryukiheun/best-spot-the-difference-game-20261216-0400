// Tiny WebAudio synth for TWIN DOMES: chimes, buzzes and fanfares are
// generated, never loaded. The context is created on first user gesture
// (browser autoplay policy) and every call is a no-op while muted.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, startS, durS, type = 'sine', gain = 0.16) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + startS;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + durS);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + durS + 0.05);
}

/** Two-note sparkle chime; combo raises the pitch ladder. */
export function playFound(combo = 1) {
  const base = 660 * Math.pow(2, Math.min(combo - 1, 6) / 12);
  tone(base, 0, 0.22, 'sine', 0.18);
  tone(base * 1.5, 0.09, 0.3, 'sine', 0.16);
  tone(base * 2, 0.18, 0.36, 'triangle', 0.1);
}

export function playWrong() {
  tone(160, 0, 0.22, 'sawtooth', 0.07);
  tone(120, 0.05, 0.26, 'sawtooth', 0.06);
}

export function playHint() {
  tone(880, 0, 0.16, 'triangle', 0.12);
  tone(1174, 0.12, 0.24, 'triangle', 0.12);
}

export function playDenied() { tone(220, 0, 0.14, 'square', 0.05); }

export function playClear() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.15));
}

export function playWin() {
  [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.15, 0.5, 'triangle', 0.15));
}

export function playTimeUp() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.22, 0.45, 'sine', 0.14));
}

export function playClick() { tone(520, 0, 0.08, 'triangle', 0.08); }
