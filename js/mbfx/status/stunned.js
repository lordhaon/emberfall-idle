// Stunned: three stars wheel round over the head on a flat orbit, bright in front, small and dim behind.
// Origin: the floor under the character; height: its body. Loops until stopped. House style B.
import { hot, glowCols } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Stunned', size: [40, 60], origin: [20, 56], duration: 12 / 11, loop: true, tail: 0, options: { palette: null, height: 30 } };
const GOLD = ['#2a1405', '#5c3008', '#9a5a0e', '#d48e18', '#f5b92c', '#ffde5e', '#fff4bc', '#ffffff'];

function star(pen, x, y, H, big) {
  if (!big) { pen.px(x, y, H[3]); return; }
  pen.px(x, y, H[0]).px(x - 1, y, H[1]).px(x + 1, y, H[1]).px(x, y - 1, H[1]).px(x, y + 1, H[1]);
  pen.px(x - 2, y, H[3]).px(x + 2, y, H[3]).px(x, y - 2, H[3]).px(x, y + 2, H[3]);
}
function orbit(pen, st, o, back) {
  const f = Math.round(st.abs * 11), H = hot(o.palette || GOLD), cy = -o.height - 5;
  if (st.stopped !== null) return;
  for (let i = 0; i < 3; i++) {
    const a = (f / 12 + i / 3) * Math.PI * 2, x = Math.cos(a) * 9, y = cy + Math.sin(a) * 3, front = Math.sin(a) > -0.2;
    if (front === back) continue;
    star(pen, x, y, H, front);
    // a short dotted trail behind each front star
    if (front) for (let k = 1; k <= 2; k++) { const b = a - k * 0.35; pen.px(Math.cos(b) * 9, cy + Math.sin(b) * 3, H[3 + k]); }
  }
}
export function drawBack(pen, st, o) { orbit(pen, st, o, true); }
export function draw(pen, st, o) { orbit(pen, st, o, false); }
