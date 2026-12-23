// Poof: the body bursts into dust. A pale flash ring, a ring of chunky puffs thrown out and up that swell,
// cool to grey and thin away, and a few twinkles. Origin: the floor under the body; height: its middle.
// About 0.9 s. House style B.
import { hot, glowCols, rng } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Poof', size: [64, 56], origin: [32, 50], duration: 10 / 11, loop: false, options: { palette: null, height: 14, size: 1, seed: 4 } };
const DUST = ['#1a1420', '#3a3040', '#6a6070', '#a8a0b0', '#d8d0e0', '#f0ecf4', '#ffffff', '#ffffff'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || DUST), Y = -o.height, k = o.size;
  if (f > 9) return;
  if (f < 2) pen.glow(0, Y, [12 * k, 7 * k], glowCols(H));
  if (f === 0) pen.disc(0, Y, 5 * k, H[1]).disc(0, Y, 3 * k, H[0]);
  if (f === 1) pen.ring(0, Y, 8 * k, H[1], 1, 0);
  if (f === 2) pen.ring(0, Y, 11 * k, H[3], 1, 1);
  const r = rng(o.seed), n = Math.round(12 * k), t = f - 1;
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r.range(-0.3, 0.3), v = r.range(2, 3.4) * k, R0 = r.range(2, 3.5) * k;
    if (t < 0) continue;
    const ease = 1 - Math.pow(0.6, t), d = v * 4 * ease;
    const x = Math.cos(a) * d, y = Y + Math.sin(a) * d * 0.7 - t * 0.9;   // flattened ring, drifting up
    const step = Math.min(6, 1 + Math.floor(t * 0.75 + r.range(0, 0.6))), R = Math.max(0, R0 + (t < 3 ? t * 0.6 : 1.8 - (t - 3) * 0.55));
    if (R >= 0.5) puffs.push([step, x, y, R]);
  }
  puffs.sort((p, q) => q[0] - p[0]);
  for (const [s, x, y, R] of puffs) pen.disc(x, y, R, H[s]);
  const tw = rng(o.seed + 30);
  for (let i = 0; i < 4; i++) {
    const x = tw.range(-14, 14) * k, y = Y + tw.range(-10, 6) * k, born = 2 + i;
    if (f === born || f === born + 1) pen.px(x, y, H[0]).px(x - 1, y, H[2]).px(x + 1, y, H[2]).px(x, y - 1, H[2]).px(x, y + 1, H[2]);
  }
}
