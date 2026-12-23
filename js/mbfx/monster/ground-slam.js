// Ground slam: something lands hard. The floor flashes and cracks, two shock waves race out along it to
// `reach`, a dust wave rolls behind them, and rocks are thrown up, bounce and settle. Origin: the impact on
// the floor. About 1.1 s. House style B.
import { rng } from '../core.js';
import { hot, glowCols } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Ground slam', size: [180, 60], origin: [90, 54], duration: 12 / 11, loop: false, options: { palette: null, reach: 70, seed: 5 } };
const EARTH = ['#1a0e0c', '#2a1712', '#5e2c1c', '#a4502a', '#e8893a', '#ffc764', '#fff0b4', '#ffffff'];
const DUST = ['#2a2230', '#4a3e4a', '#6e6068', '#94868a', '#b8aaa8'];
const STONE = ['#2a2440', '#5a4f80', '#d0c8e8'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || EARTH), R = o.reach;
  if (f > 11) return;
  if (f < 3) pen.glow(0, -2, [[20, 10], [16, 8], [10, 5]][f], glowCols(H));
  // the crack: jagged lines out from the impact, glowing then cooling to dark
  const c = rng(o.seed);
  for (const side of [-1, 1]) {
    let x = 0, y = 0;
    const n = Math.min(14, 4 + f * 4);
    for (let i = 0; i < n; i++) { x += side; if (c.chance(0.3)) y = y ? 0 : 1; pen.px(x, -y, f < 2 ? H[0] : f < 5 ? H[2] : f < 8 ? H[4] : H[6]); }
  }
  if (f === 0) pen.disc(0, -3, 4, H[0]).disc(0, -3, 6, H[1]);
  // shock waves: bright crescents running out both ways, slowing, done by frame 7
  if (f >= 1 && f <= 7) {
    const d = R * (1 - Math.pow(0.62, f)), h = Math.max(2, 9 - f);
    for (const side of [-1, 1]) {
      const x = side * d;
      for (let k = 0; k < h; k++) pen.px(x - side * Math.floor(k / 2), -1 - k, k < 2 ? H[f < 4 ? 0 : 2] : H[3]);
      // the dust wave rolling behind it
      for (let k = 1; k < 4; k++) pen.disc(x - side * (k * 5), -2, Math.max(1, 3 - k * 0.6 + (f > 4 ? 1 : 0)), DUST[Math.min(4, k + (f > 4 ? 1 : 0))]);
    }
  }
  // a dust cloud over the impact, swelling and thinning
  if (f >= 1 && f <= 9) {
    const d = rng(o.seed + 9);
    for (let i = 0; i < 7; i++) { const x = d.range(-12, 12), y = -d.range(2, 8) - f * 0.8, r = Math.max(0, 2.5 + f * 0.35 - Math.max(0, f - 6) * 1.2); if (r >= 1) pen.disc(x, y, r, DUST[Math.min(4, 1 + (f >> 1))]); }
  }
  // rocks: thrown up out of the crack, bounce once, settle
  const r = rng(o.seed + 20);
  for (let i = 0; i < 9; i++) {
    const vx = (r.chance(0.5) ? 1 : -1) * r.range(2.5, 5.5), vy = r.range(-7, -4.5), s = r.chance(0.6) ? 2 : 1, t = f - 1;
    if (t < 0) continue;
    let x = vx * t, y = -2 + vy * t + 0.8 * t * t;
    if (y > -s) { const t1 = (-vy + Math.sqrt(vy * vy)) / 0.8, b = t - t1; y = Math.min(-s, -s + vy * 0.3 * b + 0.8 * b * b); x = vx * t1 + vx * 0.3 * Math.max(0, b); }
    if (s === 2) pen.px(x, y, STONE[2]).px(x + 1, y, STONE[2]).px(x, y + 1, STONE[1]).px(x + 1, y + 1, STONE[0]);
    else pen.px(x, y, STONE[2]).px(x, y + 1, STONE[0]);
  }
}
