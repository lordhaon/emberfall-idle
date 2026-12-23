// Soul rise (the undead): a pale wisp lifts out of the body, a round head and a tail that ripples and thins,
// sheds motes, and climbs until it breaks into light. Origin: the floor under the body; height: its middle.
// About 1.5 s. House style B.
import { hot, glowCols, rng } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Soul rise', size: [40, 96], origin: [20, 90], duration: 16 / 11, loop: false, options: { palette: null, height: 16, seed: 27 } };
const SOUL = ['#101a33', '#1f3563', '#35609e', '#5c96d4', '#94c8f0', '#d2f0ff', '#ffffff', '#ffffff'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || SOUL), Y = -o.height;
  if (f > 15) return;
  const rise = f < 2 ? 0 : Math.pow(f - 2, 1.25) * 3, hx = Math.sin(f * 0.8) * 2, hy = Y - 2 - rise;
  // frames 0-1: the body's spot flares
  if (f < 2) { pen.glow(0, Y, [10, 6], glowCols(H)); pen.disc(0, Y, 2 + f, H[f ? 1 : 0]); return; }
  if (f < 13) {
    const R = f < 11 ? 3 : 2;
    pen.glow(hx, hy, [R + 5, R + 2], glowCols(H));
    // the tail: a chain of shrinking discs trailing down, rippling side to side
    for (let k = 1; k <= 5; k++) {
      const tx = hx + Math.sin(f * 0.8 - k * 0.9) * (1 + k * 0.6), ty = hy + k * 2.5, tr = R - k * 0.5;
      pen.disc(tx, ty, Math.max(0.5, tr), H[Math.min(6, 2 + k)]);
    }
    pen.disc(hx, hy, R, H[2]).disc(hx, hy - 0.5, R - 1, H[1]);
    // two dark eyes, while the soul is whole
    if (f < 10) pen.px(hx - 1, hy, H[5]).px(hx + 1, hy, H[5]);
  } else {
    // it breaks into light: a burst of four points, then a last ring
    const b = f - 13;
    if (b === 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 0; k < 4; k++) pen.px(hx + dx * k, hy + dy * k, k < 2 ? H[0] : H[3]);
    else pen.ring(hx, hy, 3 + b * 2, H[3], 1, 1);
  }
  // motes shed from the tail, drifting up slower than the soul and winking out
  for (let b = 2; b <= Math.min(f, 12); b++) {
    const r = rng(o.seed + b), age = f - b;
    if (age > 4) continue;
    const brise = Math.pow(b - 2, 1.25) * 3, x = Math.sin(b * 0.8) * 2 + r.range(-5, 5), y = Y - brise + r.range(2, 10) - age * 1.5;
    pen.px(x, y, age < 2 ? H[1] : H[4]);
  }
}
