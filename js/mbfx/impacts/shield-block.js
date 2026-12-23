// Shield block: a blow is caught on a curved ward of light in front of the hero. Its diamond lattice flashes
// white, a ripple runs up and down it from the hit, sparks glance off, it hums for a moment, then blinks out
// cell by cell. Origin: the floor under the hero, who faces right; height: the body. About 0.9 s. House style B.
import { rng } from '../core.js';
import { hot, glowCols } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Shield block', size: [60, 60], origin: [10, 56], duration: 10 / 11, loop: false, options: { palette: null, height: 30, seed: 7 } };
const FROST = ['#151a3d', '#212f6b', '#2c58aa', '#3a8bd8', '#62c8f4', '#a6ecff', '#dcfbff', '#ffffff'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || FROST), T = o.height + 4, cy = -T / 2, R = T / 2 + 2, hitY = Math.round(cy - 2);
  if (f > 9) return;
  if (f < 3) pen.glow(20, hitY, [[12, 7], [10, 6], [7, 4]][f], glowCols(H));
  const gone = rng(o.seed + f);
  // the ward: a band 3 px thick on a flat arc, bulging out to the right
  for (let y = Math.ceil(cy - R); y <= cy + R; y++) {
    const u = (y - cy) / R; if (Math.abs(u) > 1) continue;
    const xo = Math.round(14 + 9 * Math.sqrt(1 - u * u));
    const ripple = f >= 1 && f <= 4 && Math.abs(Math.abs(y - hitY) - (f - 1) * 6) < 2;
    if (f < 6) for (let x = xo - 9; x < xo - 4; x++) pen.lit(x, y, f < 2 ? H[4] : H[6]);   // the dome's faint light inside
    for (let d = 0; d < 5; d++) {
      const x = xo - d, cell = (x + y) % 4 === 0 || (x - y + 400) % 4 === 0;
      if (f >= 6 && gone.chance((f - 5) * 0.25)) continue;          // blinking out
      let c;
      if (f === 0) c = d < 2 ? H[0] : H[1];
      else if (ripple) c = H[0];
      else if (cell) c = d === 0 ? H[2] : H[3];
      else if (d === 0) c = H[4];
      else continue;                                                // open between the lattice lines
      pen.px(x, y, c);
    }
  }
  // the hit: a white star on the ward, then sparks glancing off up and down to the right
  if (f < 2) for (const [dx, dy, n] of [[1, 0, 5], [0, 1, 3], [0, -1, 3], [1, 1, 2], [1, -1, 2]]) for (let k = 0; k < n; k++) pen.px(22 + dx * k, hitY + dy * k, k < 2 ? H[0] : H[2]);
  const s = rng(o.seed);
  for (let i = 0; i < 7; i++) {
    const a = s.range(-1.3, 1.3), v = s.range(3, 5), t = f;
    if (t < 1 || t > 5) continue;
    const x = 22 + Math.cos(a) * v * t, y = hitY + Math.sin(a) * v * t + 0.5 * t * t;
    pen.px(x, y, t < 3 ? H[0] : H[3]).px(x - Math.cos(a), y - Math.sin(a), H[3]);
  }
}
