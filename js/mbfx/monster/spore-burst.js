// Spore burst: a toadstool pushes up out of the floor, swells as its gills glow, squashes, and puffs a lumpy
// cloud of glowing spores that billows up and drifts down twinkling. Origin: the floor. About 1.5 s. House style B.
import { rng } from '../core.js';
import { hot, glowCols } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Spore burst', size: [90, 64], origin: [45, 58], duration: 16 / 11, loop: false, options: { palette: null, seed: 3 } };
const SPORE = ['#06141c', '#0c2a34', '#114a50', '#177268', '#22a28a', '#4ed2aa', '#aaf4d2', '#f0fff6'];
const CAP = ['#3a1a2a', '#6a2a3a', '#a8404a', '#d86a5a'], STEM = ['#8a7a70', '#c8b8a8', '#e8dccc'];

function toad(pen, sq, glow, H) {
  const h = Math.max(0, 6 - sq), w = 4 + sq;   // squash: shorter and wider
  for (let y = 1; y <= h; y++) pen.px(-1, -y, STEM[1]).px(0, -y, STEM[2]).px(1, -y, STEM[0]);
  for (let x = -w; x <= w; x++) { const cy = -h - 1 - Math.round(2.2 * Math.sqrt(Math.max(0, 1 - (x / (w + 0.5)) ** 2))); for (let y = cy; y <= -h - 1; y++) pen.px(x, y, y === cy ? CAP[3] : x < 0 ? CAP[2] : CAP[1]); }
  for (let x = -w + 1; x < w; x++) pen.px(x, -h, glow ? H[1] : H[4]);   // the gills
  pen.px(-2, -h - 3, '#f0e0d0').px(2, -h - 2, '#f0e0d0');
}

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || SPORE);
  if (f > 15) return;
  // 0-5: the toadstool rises, swells and glows, squashes on 5; gone (sunk) after 8
  if (f <= 8) {
    if (f >= 3 && f <= 5) pen.glow(0, -6, [10, 6], glowCols(H));
    const rise = [3, 1, 0, 0, 0, 0, 0, 2, 4][f];
    const p0 = pen.y; pen.y += rise;
    toad(pen, f === 4 ? -1 : f === 5 ? 2 : f > 5 ? 1 : 0, f >= 3 && f <= 5, H);
    pen.y = p0;
  }
  // 5+: the cloud of spores billows up and out, cools, and spores drift down twinkling
  if (f >= 5) {
    const t = f - 5, r = rng(o.seed), puffs = [];
    for (let i = 0; i < 12; i++) {
      const a = r.range(-Math.PI * 0.95, -Math.PI * 0.05), v = r.range(2, 4), ease = 1 - Math.pow(0.6, t + 1);
      const x = Math.cos(a) * v * 5 * ease, y = -8 + Math.sin(a) * v * 3.5 * ease - t * 0.6, R = Math.max(0, r.range(2.5, 4) + t * 0.3 - Math.max(0, t - 5) * 0.9);
      if (R >= 1) puffs.push([Math.min(6, 1 + Math.floor(t * 0.6 + r.range(0, 0.8))), x, y, R]);
    }
    puffs.sort((p, q) => q[0] - p[0]);
    for (const [s, x, y, R] of puffs) pen.disc(x, y, R, H[s]);
    const d = rng(o.seed + 50);
    for (let i = 0; i < 14; i++) {
      const x0 = d.range(-22, 22), y0 = -d.range(8, 24), born = d.range(0, 4) | 0, age = t - born;
      if (age < 0) continue;
      const x = x0 + Math.sin(age + i) * 1.5, y = y0 + age * 1.6;
      if (y > -1) continue;
      pen.px(x, y, (age + i) % 4 === 0 ? H[0] : H[2]);
    }
  }
}
