// Magic missile: motes gather into an orb at the hand (height above the floor), it weaves to its target
// `reach` px ahead with a twisting ribbon behind, and bursts into a star. Origin: the floor under the hand.
// About 1 s. House style B.
import { ARCANE, hot, rng , glowCols } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Magic missile', size: [140, 50], origin: [10, 46], duration: 12 / 11, loop: false, options: { height: 26, reach: 112, palette: null, seed: 6 } };

const FLY = 6;   // frames in flight

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || ARCANE), R = Math.abs(o.reach), y0 = -o.height, y1 = -Math.min(o.height, 14);
  if (f > 11) return;
  const at = (u) => [R * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI * 2 + o.seed) * 5 * Math.sin(u * Math.PI)];
  if (f < 2) {
    // gathering: motes pulled in to the hand
    const r = rng(o.seed);
    for (let i = 0; i < 8; i++) { const a = r.range(0, Math.PI * 2), d = (2 - f) * 4 + r.range(0, 3); pen.px(Math.cos(a) * d, y0 + Math.sin(a) * d, H[f ? 1 : 3]); }
    pen.disc(0, y0, f + 1, H[2]).px(0, y0, H[0]);
    return;
  }
  const t = f - 2;
  if (t < FLY) {
    const u = (t + 1) / FLY, [x, y] = at(u);
    // the ribbon: the last few positions, thinning and darkening behind
    for (let k = 1; k <= 4; k++) {
      const [bx, by] = at(Math.max(0, u - k * 0.06));
      pen.disc(bx, by, Math.max(1, 3 - k * 0.5), H[1 + k]);
    }
    pen.glow(x, y, [8, 5], glowCols(H));
    pen.disc(x, y, 3.5, H[3]).disc(x, y, 2.5, H[1]).disc(x, y, 1, H[0]);
    return;
  }
  // the burst: a four-point star, then a ring, at the target
  const [x, y] = at(1), b = t - FLY;
  if (b === 0) { pen.glow(x, y, [9, 6], glowCols(H)); for (const [dx, dy, n] of [[1, 0, 6], [-1, 0, 6], [0, 1, 4], [0, -1, 4]]) for (let k = 0; k < n; k++) pen.px(x + dx * k, y + dy * k, k < 2 ? H[0] : H[2]); }
  else if (b < 4) { pen.ring(x, y, 2 + b * 3, b < 2 ? H[1] : H[4], 1, b > 1 ? 1 : 0); }
}
