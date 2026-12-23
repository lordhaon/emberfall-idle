// Acid splash: a gob of acid bursts into a crown on the floor and spatters, then the puddle boils into the
// floor, spitting bright beads, a pale curl of steam rising. Origin: the floor. About 1.1 s. House style B.
import { rng } from '../core.js';
import { hot, glowCols } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Acid splash', size: [64, 48], origin: [32, 42], duration: 12 / 11, loop: false, options: { palette: null, seed: 6 } };
const ACID = ['#0e1a06', '#24400c', '#3e6a14', '#5a9a1e', '#82c82a', '#b4ec4a', '#e0ff9a', '#ffffff'];
const STEAM = ['#c8d8b8', '#98a890', '#68786a'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || ACID);
  if (f > 11) return;
  if (f < 3) pen.glow(0, -3, [[10, 6], [12, 7], [9, 5]][f], glowCols(H));
  // the gob lands
  if (f === 0) pen.disc(0, -3, 3, H[2]).px(-1, -4, H[0]);
  // the crown: spikes up round a rim, frames 1-3
  if (f >= 1 && f <= 3) {
    const h = [5, 7, 4][f - 1];
    for (let i = -3; i <= 3; i++) { const x = i * 2.2, sh = h - Math.abs(i); for (let y = 0; y < sh; y++) pen.px(x, -1 - y, y === sh - 1 ? H[0] : H[3]); }
    pen.ring(0, -1, 7, H[2], 0.3);
  }
  // spatter: drops flying out and falling
  const r = rng(o.seed);
  for (let i = 0; i < 10; i++) {
    const a = r.range(-Math.PI * 0.92, -Math.PI * 0.08), v = r.range(2, 4), t = f - 1;
    if (t < 0 || t > 5) continue;
    const x = Math.cos(a) * v * t * 1.3, y = -2 + Math.sin(a) * v * t + 0.8 * t * t;
    if (y < 0) pen.px(x, y, t < 2 ? H[0] : H[2]).px(x, y - 1, H[4]); else pen.px(x, -1, H[3]).px(x + 1, -1, H[4]);
  }
  // the puddle eats into the floor: a flat pool, its edge glowing, shrinking
  if (f >= 2) {
    const w = Math.max(0, 9 - Math.max(0, f - 5) * 1.6);
    for (let x = -w; x <= w; x++) pen.px(x, -1, Math.abs(x) > w - 1.5 ? H[1] : H[3]).px(x, 0, H[5]);
    // bubbles and spat beads
    const b = rng(o.seed + f);
    for (let i = 0; i < 2; i++) { const x = b.range(-w, w); if (w > 1) pen.px(x, -2, H[1]).px(x, -3 - (f % 2) * 2, H[0]); }
  }
  // steam curling up
  if (f >= 4) {
    for (let k = 0; k < 3; k++) {
      const t = f - 4 - k * 1.5; if (t < 0 || t > 5) continue;
      const x = Math.sin(t * 1.2 + k * 2) * 2 + (k - 1) * 4, y = -3 - t * 2.5;
      pen.px(x, y, STEAM[Math.min(2, t >> 1)]).px(x + 1, y - 1, STEAM[Math.min(2, (t >> 1) + 1)]);
    }
  }
}
