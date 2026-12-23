// Cursed: a sigil turns on the floor (a dotted ring with four runes), and two dark tendrils coil up round
// the body, passing behind it and in front, to a sinking hex mark over the head. Origin: the floor under the
// character. Loops until stopped. House style B.
import { hot, glowCols, frames } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Cursed', size: [48, 64], origin: [24, 58], duration: 12 / 11, loop: true, tail: 0.3, options: { palette: null, height: 30 } };
const NECRO = ['#0a0a10', '#1a1030', '#30185a', '#4a2a8a', '#6a4ab8', '#9a7ae0', '#d0c0ff', '#ffffff'];
const RUNES = [['x.x', '.x.', 'x.x'], ['xxx', 'x..', 'xxx'], ['.x.', 'xxx', '.x.'], ['x..', 'xxx', '..x']];

function coil(pen, st, o, back) {
  const { f, stopF } = frames(st), H = hot(o.palette || NECRO), T = o.height;
  if (f >= stopF) return;
  // the floor sigil, behind everything
  if (back) {
    for (let i = 0; i < 16; i++) { const a = (i / 16 + f / 48) * Math.PI * 2; if (i % 2 === 0) pen.px(Math.cos(a) * 13, -1 + Math.sin(a) * 3, H[3]); }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4 + f / 48) * Math.PI * 2, x = Math.round(Math.cos(a) * 13), y = Math.round(-1 + Math.sin(a) * 3), g = RUNES[i];
      g.forEach((row, j) => { for (let k = 0; k < 3; k++) if (row[k] === 'x') pen.px(x - 1 + k, y - 3 + j, (f + i * 3) % 12 < 2 ? H[0] : H[2]); });
    }
  }
  // two tendrils: helixes climbing the body; a point is in front when its angle faces us
  for (let s = 0; s < 2; s++) {
    for (let k = 0; k < 40; k++) {
      const u = k / 39, a = u * Math.PI * 3 + f * 0.55 + s * Math.PI, front = Math.sin(a) > 0;
      if (front === back) continue;
      const x = Math.cos(a) * (10 - u * 4), y = -2 - u * T;
      const c = k > 34 ? H[1] : k > 22 ? H[3] : H[4];
      pen.px(x, y, back ? H[5] : c);
      if (k < 22) pen.px(x + 1, y, back ? H[6] : H[5]);
    }
  }
  // the hex mark over the head: a downward chevron that bobs and flares on the beat
  if (!back) {
    const y = -T - 7 + (f % 6 < 3 ? 0 : 1), hot2 = f % 12 < 2;
    if (hot2) pen.glow(0, y, [6, 3], glowCols(H));
    for (let k = 0; k < 4; k++) pen.px(-3 + k, y + k * 0.75, hot2 ? H[0] : H[2]).px(3 - k, y + k * 0.75, hot2 ? H[0] : H[2]);
    pen.px(0, y + 3, H[1]);
  }
}
export function drawBack(pen, st, o) { coil(pen, st, o, true); }
export function draw(pen, st, o) { coil(pen, st, o, false); }
