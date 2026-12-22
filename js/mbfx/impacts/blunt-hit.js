// Blunt hit: a heavy soft thud. A white-hot lumpy blob cools to cream, thick wedges jab out and snap back,
// a flat ring of dust puffs swells and drifts, clods drop. About 0.7 s. House style B.
import { rng } from '../core.js';
import { GLOW } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Blunt hit', size: [48, 40], origin: [24, 36], duration: 8 / 11, loop: false, options: { height: 22, seed: 9 } };

const C = { white: '#fff8ea', cream: '#f6ead2', tan: '#dccab4', dust: '#b7a8a6', dust2: '#7d6a66', clod: '#6e5a5a' };
const WEDGES = [-0.6, -2.5, 0.5, 2.6, -1.57];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), X = 0, Y = -o.height;
  if (f > 7) return;
  if (f < 3) pen.glow(X, Y, [[8, 5], [9, 6], [6, 0]][f].filter(Boolean), [GLOW[0], GLOW[1]]);
  // the blob: lumpy, white then cream then tan, shrinking
  const blob = [[3.5, C.white], [4, C.cream], [3, C.tan], [2, C.tan]][f];
  if (blob) {
    const [r, c] = blob;
    pen.disc(X, Y, r, c).disc(X + r * 0.6, Y - r * 0.5, r * 0.6, c).disc(X - r * 0.6, Y + r * 0.4, r * 0.55, c);
    if (f < 2) pen.disc(X - 0.5, Y - 0.5, r * 0.45, '#ffffff');
  }
  // wedges: 2px thick spikes that jab out (frame 1) and snap back (frame 2)
  const wl = [0, 6, 3][f] || 0;
  for (const a of WEDGES) for (let i = 0; i < wl; i++) {
    const d = 4 + i, x = X + Math.cos(a) * d, y = Y + Math.sin(a) * d, c = i < wl / 2 ? C.cream : C.tan;
    pen.px(x, y, c); if (i < wl - 2) pen.px(x + Math.sin(a), y - Math.cos(a), c);
  }
  // dust: a squashed ring of puffs round the hit, swelling and drifting up, going grey
  if (f >= 1 && f <= 5) {
    const r = rng(o.seed), rr = 6 + f * 2;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + r.range(-0.2, 0.2), sz = f > 3 ? 1 : r.range(1.8, 2.6);   // late puffs are 2x2 bits, never "+" sparkles
      pen.disc(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.4 - f * 0.7, sz, f < 4 ? C.dust : C.dust2);
    }
  }
  // clods dropping to the floor
  const c = rng(o.seed + 3);
  for (let i = 0; i < 3; i++) {
    const vx = c.range(-2, 2), t = f;
    const x = X + vx * t, y = Math.min(-1, Y + c.range(-2, 0) * t + 0.9 * t * t);
    if (t >= 1) pen.px(x, y, C.clod).px(x + 1, y, C.clod);
  }
}
