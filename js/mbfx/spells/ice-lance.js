// Ice lance (Ray of Frost): a faceted spear flying right, tip at the origin, a pulse of light running down it,
// thin rings of cold air shearing off the tip, crystals shed behind. With arrow: true it is a plain shaft:
// arrows, bolts and thrown weapons. House style B.
import { FROST, hot, frames, rng , glowCols } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Ice lance', size: [60, 16], origin: [50, 8], duration: 8 / 11, loop: true, tail: 0.3, options: { length: 16, palette: null, arrow: false, seed: 13 } };

export function draw(pen, st, o) {
  const { f, stopF } = frames(st), L = Math.round(o.length), live = f < stopF;
  if (o.arrow) {
    if (!live) return;
    const p = o.palette || ['#141218', '#2a2630', '#4a4450', '#6a6470', '#8a8490', '#aaa4b0', '#cac4d0', '#e8e4ec'];
    pen.line(-L, 0, -2, 0, '#8b5a2b');                       // the shaft
    pen.px(-1, 0, p[6]).px(0, 0, p[7]).px(-2, -1, p[5]).px(-2, 1, p[4]);   // the head
    pen.px(-L, -1, '#e8dcc0').px(-L - 1, -1, '#e8dcc0').px(-L, 1, '#b8a888').px(-L - 1, 1, '#b8a888');   // fletching
    return;
  }
  const H = hot(o.palette || FROST);                         // [white ... darkest]
  if (live) {
    pen.glow(-L / 3, 0, [L / 2.2, L / 3.2], glowCols(H));
    // the spear: a long diamond, light top facet, dark under facet, bright edge
    for (let x = -L; x <= 0; x++) {
      const u = (x + L) / L, half = Math.round(Math.min(u * 3, (1 - u) * 6, 2.4));
      for (let y = -half; y <= half; y++) pen.px(x, y, y < 0 ? H[2] : y === 0 ? H[1] : H[4]);
    }
    pen.px(0, 0, H[0]).px(-1, 0, H[0]);
    const pulse = -L + ((f * 5) % (L + 6));                  // a light pulse running to the tip
    for (let k = 0; k < 2; k++) pen.px(pulse - k, 0, H[0]).px(pulse - k, -1, H[1]);
    const ring = f % 4;                                        // a ring of cold air shearing off the tip, now and then
    if (ring < 2) pen.ring(-3 - ring * 4, 0, 1.5 + ring, ring ? H[4] : H[2], 2, ring);
  }
  // crystals shed behind: single pixels and small plus shapes drifting down, by absolute time
  for (let i = Math.max(0, f - 6); i <= Math.min(f, stopF); i++) {
    const r = rng(o.seed + i), age = f - i, x = -L * r.range(0.2, 1) - age * 3, y = r.range(-3, 3) + age * 0.8;
    if (age > 5) continue;
    if (r.chance(0.3) && age < 3) pen.px(x, y, H[1]).px(x - 1, y, H[3]).px(x + 1, y, H[3]).px(x, y - 1, H[3]).px(x, y + 1, H[3]);
    else pen.px(x, y, age < 3 ? H[1] : H[4]);
  }
}
