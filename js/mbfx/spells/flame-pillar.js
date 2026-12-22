// Flame pillar: the floor cracks and glows, a column of fire erupts white-hot, roars, throws embers, then
// cools to smoke and falls. Origin: the floor at its foot. About 1 s. House style B.
import { FIRE, hot, rng , glowCols } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Flame pillar', size: [40, 64], origin: [20, 60], duration: 11 / 11, loop: false, options: { palette: null, height: 44, seed: 5 } };

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || FIRE), T = o.height;
  if (f > 10) return;
  // the crack: a jagged line of light on the floor, frames 0-2
  if (f < 3) { const r = rng(o.seed); let x = -9; for (let i = 0; i < 18; i++) { pen.px(x, -1 + Math.round(r.range(-0.6, 0.6)), f ? H[1] : H[3]); x++; } }
  if (f < 1) return;
  // the column: rows of puffs, tallest at frame 4, its heat by height and by age
  const top = T * Math.min(1, [0, 0.4, 0.8, 1, 1, 0.95, 0.85, 0.7, 0.5, 0.3][f] || 0.2), w = f < 3 ? 3 : f < 7 ? 5 : 4;
  if (f < 7) pen.glow(0, -top / 3, [top / 3 + 5, top / 3 + 1], glowCols(H));
  const r = rng(o.seed + f);
  for (let y = 0; y < top; y += 3) {
    const u = y / T, step = Math.min(6, Math.floor((f > 6 ? (f - 6) * 1.2 : 0) + u * 3));   // cooler higher up, then everything cools
    const sw = w * (1 - u * 0.35) + r.range(-0.8, 0.8);
    pen.disc(r.range(-1, 1), -y - 2, sw, H[Math.min(6, step + 1)]);
    if (step < 2 && f < 7) pen.disc(r.range(-0.5, 0.5), -y - 2, sw * 0.5, H[0]);
  }
  // embers thrown up and out
  const e = rng(o.seed + 40);
  for (let i = 0; i < 8; i++) {
    const born = 2 + (i % 4), age = f - born, a = e.range(-2.2, -0.9), v = e.range(3, 5);
    if (age < 0 || age > 4) continue;
    pen.px(Math.cos(a) * v * age, -T * 0.6 + Math.sin(a) * v * age + 0.6 * age * age, age < 2 ? H[0] : H[2]);
  }
}
