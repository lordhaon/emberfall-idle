// Ice shatter: frost bursts on the target. A white flash at the hit point, angular shards that fly out and
// bounce, and a low roll of ice dust on the floor. Origin: the floor under the hit. About 0.9 s. House style B.
import { FROST, hot, rng , glowCols } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Ice shatter', size: [64, 40], origin: [32, 36], duration: 10 / 11, loop: false, options: { palette: null, height: 14, seed: 6 } };

const SHARDS = [['xx', 'x.'], ['.x', 'xx'], ['xxx', '.x.'], ['x', 'x'], ['xx', '.x'], ['x.', 'xx', 'x.']];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || FROST), Y = -o.height;
  if (f > 9) return;
  if (f < 3) pen.glow(0, Y, [[10, 6], [9, 5], [6, 3]][f], glowCols(H));
  if (f === 0) pen.disc(0, Y, 4, H[1]).disc(0, Y, 2.5, H[0]);
  if (f === 1) { pen.disc(0, Y, 3, H[2]); pen.ring(0, Y, 6, H[0], 1, 1); }
  // shards: thrown out and up, falling, bouncing once off the floor, cooling from white to deep blue
  const r = rng(o.seed);
  for (let i = 0; i < 10; i++) {
    const a = r.range(-Math.PI * 0.95, -Math.PI * 0.05) + (r.chance(0.3) ? Math.PI * 0.6 : 0), v = r.range(2, 4.5), sh = SHARDS[i % SHARDS.length];
    const t = f - 1;
    if (t < 0) continue;
    let x = Math.cos(a) * v * t, y = Y + Math.sin(a) * v * t + 0.7 * t * t;
    if (y > -1) { const over = y + 1; y = -1 - Math.min(3, over * 0.3); x = Math.max(-26, Math.min(26, x * 1.1)); }   // bounce and skid, not far
    const c = t < 2 ? H[0] : t < 4 ? H[2] : t < 6 ? H[3] : H[5];
    sh.forEach((row, j) => { for (let k = 0; k < row.length; k++) if (row[k] === 'x') pen.px(x + k, y + j, j === 0 ? c : H[4]); });
  }
  // ice dust rolling along the floor
  if (f >= 2) {
    const d = rng(o.seed + 5);
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, x = side * (4 + d.range(0, 4) + (f - 2) * d.range(1.5, 3)), size = f < 6 ? 2 : 1;
      if (f > 8) continue;
      pen.disc(x, -2, size, f < 5 ? H[3] : H[5]);
    }
  }
}
