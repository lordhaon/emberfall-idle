// Poisoned: sickly bubbles seep off the body, rise and pop into specks; every tick the body throbs green
// and a drip falls from it. Origin: the floor under the character. Loops until stopped. House style B.
import { hot, glowCols, rng, frames } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Poisoned', size: [40, 60], origin: [20, 56], duration: 9 / 11, loop: true, tail: 0.5, options: { palette: null, height: 30, seed: 5 } };
const ACID = ['#0e1a06', '#24400c', '#3e6a14', '#5a9a1e', '#82c82a', '#b4ec4a', '#e0ff9a', '#ffffff'];

export function draw(pen, st, o) {
  const { f, stopF } = frames(st), H = hot(o.palette || ACID), T = o.height;
  if (f < stopF && f % 9 === 0) pen.glow(0, -T / 2, [5, 3], glowCols(H));   // a small throb in the gut, once a tick
  // bubbles: born on a schedule by absolute time, so the loop has no seam; none born after stop()
  for (let b = Math.max(0, f - 7); b <= Math.min(f, stopF); b++) {
    if (b % 2) continue;
    const r = rng(o.seed + b), age = f - b, side = r.chance(0.5) ? 1 : -1;
    const x = side * r.range(3, 8) + Math.round(Math.sin((age + b) * 1.3)), y = -r.range(T * 0.3, T * 0.9) - age * 2, R = age < 2 ? 1 : 2;
    if (age < 6) { pen.ring(x, y, R, H[2]); pen.px(x - (R > 1 ? 1 : 0), y - (R > 1 ? 1 : 0), H[0]); }
    else if (age === 6) pen.px(x - 2, y, H[3]).px(x + 2, y, H[3]).px(x, y - 2, H[3]).px(x, y + 2, H[4]);   // pop
  }
  // a drip off the body each tick: swells, falls, splats
  const tk = Math.floor(f / 9), d = f % 9, dr = rng(o.seed + 99 + tk), dx = dr.range(-5, 5);
  if (tk * 9 <= stopF) {
    if (d < 2) pen.px(dx, -T * 0.4, H[1]).px(dx, -T * 0.4 + 1, H[3]);
    else if (d < 5) { const y = -T * 0.4 + (d - 1) * (d - 1) * 3; if (y < -1) pen.px(dx, y, H[1]).px(dx, y - 1, H[3]); else pen.px(dx - 1, -1, H[2]).px(dx + 1, -1, H[2]).px(dx, -1, H[1]); }
    else if (d < 7) pen.px(dx - 2, -1, H[4]).px(dx + 2, -1, H[4]);
  }
}
