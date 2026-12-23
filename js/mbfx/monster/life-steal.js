// Life steal: the victim (at the origin) is struck and bleeds red orbs off its body; they hang a moment, then
// whip away as comet streaks to the drinker `reach` px off (+ right, - left), which flares crimson.
// height: the victim's body; to: the height on the drinker. About 1.2 s. House style B.
import { rng } from '../core.js';
import { hot, glowCols } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Life steal', size: [200, 60], origin: [20, 54], duration: 13 / 11, loop: false, options: { palette: null, reach: 100, height: 26, to: 18, seed: 11 } };
const BLOOD = ['#14040a', '#3a0a14', '#6a101c', '#a01824', '#d42a30', '#ff5a50', '#ff9a8a', '#ffe6de'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || BLOOD), R = o.reach, ty = -o.to;
  if (f > 12) return;
  if (f < 2) pen.glow(0, -o.height / 2, [10, 6], glowCols(H));
  const r = rng(o.seed);
  let arrived = 0;
  for (let i = 0; i < 6; i++) {
    const x0 = r.range(-5, 5), y0 = -r.range(o.height * 0.3, o.height * 0.9), go = 4 + (i % 3);
    // bleed out (0-2), hang (to go), then fly in 3 frames along a curve
    if (f < 1) continue;
    let x, y;
    if (f < go) { const s = Math.min(1, f / 2); x = x0 * (1 + s); y = y0 - s * 3 + Math.sin(f + i) * 0.6; pen.disc(x, y, f < 2 ? 1.5 : 2, H[2]).px(x, y - 1, H[0]); continue; }
    const u = (f - go) / 3;
    if (u > 1) { arrived++; continue; }
    const sx = x0 * 2, sy = y0 - 3, x1 = R, y1 = ty;
    const at = (v) => [sx + (x1 - sx) * v, sy + (y1 - sy) * v - Math.sin(v * Math.PI) * 10];
    [x, y] = at(u);
    for (let k = 8; k >= 1; k--) { const [bx, by] = at(Math.max(0, u - k * 0.04)); pen.disc(bx, by, Math.max(0.5, 2 - k * 0.2), H[Math.min(6, 1 + (k >> 1) + 1)]); }
    pen.disc(x, y, 2, H[1]).px(x, y, H[0]);
  }
  // the drinker flares as they arrive
  if (arrived > 0 && f < 12) { pen.glow(R, ty, [6 + arrived, 3 + arrived / 2], glowCols(H)); if (f % 2 === 0) pen.ring(R, ty, 3 + (f % 4), H[2], 1, 1); }
}
