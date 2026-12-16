// TWIN DOMES — Mars Greenhouse: level + difference definitions.
//
// Single source of truth: every difference is declared ONCE here with its
// panel-local centre (x, y in px, panel is PANEL_W x PANEL_H), its click
// tolerance radius r (px), the shape drawn there, and the two variants
// (a = left panel, b = right panel). scene.js draws exactly these entries
// and world.js hit-tests exactly these entries, so a marker can never sit
// somewhere the art does not differ.
//
// `reach` is the farthest drawn point of the shape from the centre (px,
// including variant scale and moved offsets, after scene.js SHAPE_SCALE).
// Invariant, enforced by tests: r >= reach + 2, so clicking any visible
// part of a difference counts and the found-marker ring (radius r - 2)
// encloses the whole shape.
//
// Difference kinds: missing (only left), extra (only right), colour, flip,
// size, moved. A variant is a small param bag merged over the shape defaults.

export const VIEW_W = 1280; // px, logical canvas width
export const VIEW_H = 800; // px, logical canvas height
export const PANEL_W = 604; // px, one picture panel
export const PANEL_H = 604; // px
export const PANEL_Y = 104; // px, top edge of both panels
export const PANEL_LX = 24; // px, left panel left edge
export const PANEL_RX = 652; // px, right panel left edge (24 + 604 + 24 gap)

export const SCORE_FIND = 300; // points per difference found
export const SCORE_COMBO_STEP = 50; // extra points per combo level above 1
export const SCORE_WRONG = -50; // points per wrong click
export const SCORE_HINT = -150; // points per hint used
export const TIME_WRONG_PENALTY_S = 5; // seconds removed per wrong click
export const TIME_BONUS_PER_S = 10; // points per second left at level clear
export const COMBO_WINDOW_S = 6; // seconds between finds that keep a combo alive
export const HINTS_PER_LEVEL = 3; // hints granted each level
export const HINT_COOLDOWN_S = 8; // seconds between hints
export const HINT_PULSE_S = 1.8; // seconds a hint ring stays visible
export const WRONG_MARK_S = 0.8; // seconds a wrong-click X stays visible
export const TOAST_S = 2.6; // seconds a toast stays visible
export const BEST_SCORE_MAX = 100000; // sanity cap for a stored best score

// Each level: palette + backdrop key for scene.js, time budget, differences.
// Generous tolerance circles may overlap a neighbour's; world.js resolves a
// click to the nearest UNFOUND centre inside tolerance, and a found
// difference never blocks a click meant for an unfound neighbour.
export const LEVELS = [
  {
    id: 'greenhouse',
    name: 'LEVEL 1 · GREENHOUSE DOME',
    short: 'Greenhouse Dome',
    timeS: 150,
    sky: ['#ff9a5c', '#ffd9a0'],
    ground: '#c1442e',
    groundDark: '#9c3220',
    accent: '#0e7c86',
    diffs: [
      { id: 'sunflower', label: 'Sunflower', kind: 'missing', shape: 'flower', x: 108, y: 452, r: 52, reach: 50, a: { petal: '#ffd23f', centre: '#7a3b12', scale: 1.15 }, b: null },
      { id: 'dome-lamp', label: 'Dome lamp', kind: 'colour', shape: 'lamp', x: 164, y: 262, r: 46, reach: 44, a: { glow: '#ffe66d' }, b: { glow: '#4dd8ff' } },
      { id: 'water-tank', label: 'Water tank stripe', kind: 'colour', shape: 'tank', x: 492, y: 430, r: 54, reach: 52, a: { stripe: '#0e7c86' }, b: { stripe: '#e63946' } },
      { id: 'fern', label: 'Giant fern', kind: 'size', shape: 'plant', x: 214, y: 356, r: 57, reach: 55, a: { scale: 1.12, leaf: '#1d9e75' }, b: { scale: 0.68, leaf: '#1d9e75' } },
      { id: 'flag', label: 'Survey flag', kind: 'flip', shape: 'flag', x: 446, y: 312, r: 49, reach: 47, a: { dir: 1, cloth: '#e63946' }, b: { dir: -1, cloth: '#e63946' } },
      { id: 'mushrooms', label: 'Glow mushrooms', kind: 'extra', shape: 'mushroom', x: 356, y: 528, r: 45, reach: 43, a: null, b: { cap: '#b388ff', scale: 1.1 } },
      { id: 'cat', label: 'Astronaut cat', kind: 'moved', shape: 'cat', x: 96, y: 548, r: 58, reach: 56, a: { dx: -12 }, b: { dx: 12 } },
    ],
  },
  {
    id: 'rocket-yard',
    name: 'LEVEL 2 · ROCKET YARD',
    short: 'Rocket Yard',
    timeS: 180,
    sky: ['#ff7e5f', '#feb47b'],
    ground: '#a83a24',
    groundDark: '#7e2a18',
    accent: '#123c69',
    diffs: [
      { id: 'rocket-window', label: 'Rocket window', kind: 'colour', shape: 'window', x: 252, y: 196, r: 44, reach: 34, a: { glass: '#4dd8ff' }, b: { glass: '#ffd23f' } },
      { id: 'rocket-fin', label: 'Rocket fin stripe', kind: 'colour', shape: 'fin', x: 168, y: 452, r: 53, reach: 51, a: { paint: '#e63946' }, b: { paint: '#0e7c86' } },
      { id: 'gantry-lamp', label: 'Gantry lamp', kind: 'missing', shape: 'lamp', x: 392, y: 132, r: 46, reach: 44, a: { glow: '#ffe66d' }, b: null },
      { id: 'crate', label: 'Supply crate', kind: 'extra', shape: 'crate', x: 458, y: 530, r: 48, reach: 46, a: null, b: { paint: '#f4a261' } },
      { id: 'rover-wheel', label: 'Rover wheel', kind: 'size', shape: 'wheel', x: 430, y: 452, r: 44, reach: 34, a: { scale: 1 }, b: { scale: 0.62 } },
      { id: 'antenna', label: 'Dish antenna', kind: 'flip', shape: 'antenna', x: 530, y: 250, r: 55, reach: 53, a: { dir: 1 }, b: { dir: -1 } },
      { id: 'balloon', label: 'Weather balloon', kind: 'moved', shape: 'balloon', x: 130, y: 150, r: 56, reach: 54, a: { dx: -12, dy: -6, cloth: '#e63946' }, b: { dx: 12, dy: 6, cloth: '#e63946' } },
      { id: 'sign', label: 'Yard sign', kind: 'flip', shape: 'sign', x: 318, y: 540, r: 51, reach: 49, a: { dir: 1 }, b: { dir: -1 } },
      { id: 'solar', label: 'Solar panel', kind: 'colour', shape: 'solar', x: 96, y: 330, r: 56, reach: 54, a: { cells: '#1d4ed8' }, b: { cells: '#7c3aed' } },
      { id: 'sprout', label: 'Lucky sprout', kind: 'missing', shape: 'plant', x: 548, y: 392, r: 42, reach: 39, a: { scale: 0.8, leaf: '#2ec4b6' }, b: null },
    ],
  },
  {
    id: 'observatory',
    name: 'LEVEL 3 · NIGHT OBSERVATORY',
    short: 'Night Observatory',
    timeS: 210,
    sky: ['#141b4d', '#3b2a6d'],
    ground: '#4a2545',
    groundDark: '#33182f',
    accent: '#ffd23f',
    diffs: [
      { id: 'moon', label: 'Moon crater', kind: 'missing', shape: 'moon', x: 500, y: 110, r: 50, reach: 44, a: { crater: true }, b: { crater: false } },
      { id: 'star', label: 'Bright star', kind: 'size', shape: 'star', x: 120, y: 104, r: 44, reach: 41, a: { scale: 1.2, tint: '#ffe66d' }, b: { scale: 0.6, tint: '#ffe66d' } },
      { id: 'satellite', label: 'Satellite', kind: 'moved', shape: 'satellite', x: 300, y: 92, r: 56, reach: 54, a: { dx: -16, dy: -6 }, b: { dx: 16, dy: 6 } },
      { id: 'telescope', label: 'Telescope', kind: 'flip', shape: 'telescope', x: 212, y: 336, r: 56, reach: 54, a: { dir: 1 }, b: { dir: -1 } },
      { id: 'dome-window', label: 'Dome window', kind: 'colour', shape: 'window', x: 428, y: 330, r: 44, reach: 34, a: { glass: '#ffd23f' }, b: { glass: '#4dd8ff' } },
      { id: 'lantern', label: 'Path lantern', kind: 'extra', shape: 'lamp', x: 96, y: 478, r: 46, reach: 44, a: null, b: { glow: '#ffb703' } },
      { id: 'glow-flower', label: 'Glow flower', kind: 'colour', shape: 'flower', x: 552, y: 492, r: 48, reach: 46, a: { petal: '#ff70a6', centre: '#ffe66d', scale: 1.05 }, b: { petal: '#4dd8ff', centre: '#ffe66d', scale: 1.05 } },
      { id: 'rock', label: 'Striped rock', kind: 'missing', shape: 'rock', x: 356, y: 538, r: 50, reach: 48, a: { stripe: '#ffd23f' }, b: null },
      { id: 'flag-night', label: 'Night flag', kind: 'flip', shape: 'flag', x: 140, y: 250, r: 49, reach: 47, a: { dir: 1, cloth: '#2ec4b6' }, b: { dir: -1, cloth: '#2ec4b6' } },
      { id: 'mushroom-night', label: 'Moon mushrooms', kind: 'size', shape: 'mushroom', x: 452, y: 548, r: 51, reach: 49, a: { cap: '#4dd8ff', scale: 1.25 }, b: { cap: '#4dd8ff', scale: 0.7 } },
      { id: 'cat-night', label: 'Astronaut cat', kind: 'colour', shape: 'cat', x: 252, y: 512, r: 52, reach: 50, a: { suit: '#f8f9fa' }, b: { suit: '#ffd23f' } },
      { id: 'comet', label: 'Comet tail', kind: 'extra', shape: 'comet', x: 392, y: 196, r: 56, reach: 54, a: null, b: { tint: '#a0f0ff' } },
    ],
  },
];
