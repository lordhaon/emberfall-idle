// Damage number: pops out white, cools to its colour as it hops up, hangs, then breaks up (dithers) and is
// gone. About 0.8 s. Centred on x, bottom on y. House style B.
import { drawText } from '../font.js';
export const mbfx = true;
// our red for damage taken; the scene passes a palette (8-9 steps, dark to light) for gold, heal, miss, frost
const RED = ['#14040a', '#4a0b16', '#7a1420', '#b8282e', '#ff5a4f', '#ff9a86', '#ffd0c4', '#ffffff'];
export const meta = { name: 'Damage number', size: [40, 24], origin: [20, 20], duration: 9 / 11, loop: false, options: { text: '27', palette: null } };

const RISE = [0, -3, -5, -6, -6, -6, -7, -8, -9, -10];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11);
  if (f > 8) return;
  const p = o.palette || RED, y = RISE[f];
  const cols = f === 0 ? { top: '#ffffff', base: '#ffffff', bottom: p[6], edge: p[2] }
    : f === 1 ? { top: '#ffffff', base: p[5], bottom: p[4], edge: p[1] }
    : { top: p[5], base: p[4], bottom: p[3], edge: p[1] };
  drawText(pen, o.text, 0, y, cols, 1, f === 8);
}
