// Heal: petals of light open under the feet, a hoop of light rises up the body leaving sparkles, and motes
// float up and pop into tiny hearts. Origin: the floor under the character. About 1.1 s. House style B.
import { HOLY, hot, rng , glowCols } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Heal', size: [40, 48], origin: [20, 44], duration: 12 / 11, loop: false, options: { palette: null, height: 26, seed: 2 } };

const HEART = ['x.x', 'xxx', '.x.'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || HOLY), T = o.height;
  if (f > 11) return;
  // petals: a flat flower of light on the floor, opening then closing
  const pr = [3, 6, 8, 8, 7, 5, 3][f];
  if (pr) { pen.ring(0, -1, pr, H[2], 0.3); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; pen.px(Math.cos(a) * pr * 0.6, -1 + Math.sin(a) * pr * 0.18, H[1]); } }
  // the hoop: a flat ring rising from the feet to the head over frames 1-6, with light round it
  if (f >= 1 && f <= 6) {
    const y = -((f - 1) / 5) * T;
    pen.glow(0, y, [9, 6], glowCols(H));
    pen.ring(0, y, 8, f < 5 ? H[0] : H[2], 0.3);
  }
  // sparkles left behind the hoop: small plus shapes that twinkle out
  const s = rng(o.seed);
  for (let i = 0; i < 7; i++) {
    const born = 2 + (i % 5), x = s.range(-8, 8), y = -s.range(2, T), age = f - born;
    if (age < 0 || age > 3) continue;
    if (age < 2) pen.px(x, y, H[0]).px(x - 1, y, H[2]).px(x + 1, y, H[2]).px(x, y - 1, H[2]).px(x, y + 1, H[2]);
    else pen.px(x, y, H[3]);
  }
  // motes rising off the head that pop into tiny hearts
  const m = rng(o.seed + 9);
  for (let i = 0; i < 3; i++) {
    const born = 5 + i, x = m.range(-6, 6), age = f - born;
    if (age < 0) continue;
    const y = -T - 2 - age * 2;
    if (age < 2) pen.px(x, y, H[1]);
    else if (age < 4) HEART.forEach((row, j) => { for (let k = 0; k < 3; k++) if (row[k] === 'x') pen.px(x - 1 + k, y + j, j === 0 ? '#ffb0b8' : '#ff6a7a'); });
  }
}
