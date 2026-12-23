// Level up: gold motes gather at the feet, burst up as a pillar of light round the hero with rings climbing
// it, then LEVEL UP! drops in letter by letter over the head, a shine sweeps it, sparkles twinkle, and it
// dithers away. Origin: the floor under the hero; height: the body. About 2.2 s. House style B.
import { drawText, textWidth } from '../font.js';
import { rng } from '../core.js';
import { hot, glowCols } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Level up', size: [90, 80], origin: [45, 74], duration: 24 / 11, loop: false, options: { palette: null, text: 'LEVEL UP!', height: 30, seed: 5 } };
const GOLD = ['#2a1405', '#5c3008', '#9a5a0e', '#d48e18', '#f5b92c', '#ffde5e', '#fff4bc', '#ffffff'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || GOLD), T = o.height;
  if (f > 23) return;
  // 0-2: motes drawn in to the feet
  if (f < 3) {
    const r = rng(o.seed);
    pen.glow(0, -1, [10 - f * 2, 5 - f], glowCols(H));
    for (let i = 0; i < 10; i++) { const a = r.range(0, Math.PI * 2), d = (3 - f) * 5 + r.range(0, 3); pen.px(Math.cos(a) * d, -1 + Math.sin(a) * d * 0.3, H[f < 2 ? 2 : 0]); }
  }
  // 2-9: the pillar of light, added light so the hero shows through it, with bright edges
  if (f >= 2 && f <= 9) {
    const w = [3, 7, 8, 8, 7, 5, 3, 2][f - 2], top = -Math.min(T + 24, (f - 1) * 16);
    pen.glow(0, -T / 2, [w + 6, w + 2], glowCols(H));
    for (let y = -1; y >= top; y--) {
      for (let x = -w; x <= w; x++) pen.lit(x, y, Math.abs(x) < w / 2 ? H[5] : H[6]);
      if (f < 8) pen.px(-w - 1, y, H[2]).px(w + 1, y, H[2]);
    }
    // rings climbing the pillar
    for (let k = 0; k < 2; k++) { const y = -((f - 2) * 7 + k * 12) % (T + 16); pen.ring(0, y - 2, w + 4, k ? H[2] : H[0], 0.3); }
  }
  // 4+: the text drops in letter by letter, a shine sweeps it at 12-14, dithers away at 22
  const text = o.text, sc = 2, w = textWidth(text, sc), baseY = -T - 8;
  for (let i = 0; i < text.length; i++) {
    const born = 4 + i * 0.6, age = f - born;
    if (age < 0) continue;
    const cx = Math.round(-w / 2 + textWidth(text.slice(0, i + 1), sc) - textWidth(text[i], sc) / 2), y = baseY - [6, 2, -1][Math.floor(age)] || baseY;
    const shine = f >= 12 && f <= 14 && Math.abs(cx - (-w / 2 + (f - 12) * w / 2)) < 6;
    const cols = age < 1 || shine ? { top: H[0], base: H[0], bottom: H[1], edge: H[4] } : { top: H[0], base: H[1], bottom: H[3], edge: H[6] };
    drawText(pen, text[i], cx, age < 3 ? baseY - [6, 2, -1][Math.floor(age)] : baseY, cols, sc, f >= 22);
  }
  // sparkles round the text and the body
  const s = rng(o.seed + 40);
  for (let i = 0; i < 9; i++) {
    const x = s.range(-w / 2 - 4, w / 2 + 4), y = s.range(baseY - 14, -4), born = 6 + i * 1.6 | 0, age = f - born;
    if (age < 0 || age > 2) continue;
    if (age < 2) pen.px(x, y, H[0]).px(x - 1, y, H[2]).px(x + 1, y, H[2]).px(x, y - 1, H[2]).px(x, y + 1, H[2]);
    else pen.px(x, y, H[3]);
  }
}
