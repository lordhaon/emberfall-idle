// Spark arc: crackling lightning wrapped round a target, from the floor (origin) up its body. Loops until
// stopped. House style B.
import { VOLT, hot, frames , glowCols } from './_lib.js';
import { bolt } from './zap-hit.js';
export const mbfx = true;
export const meta = { name: 'Spark arc', size: [40, 40], origin: [20, 36], duration: 6 / 11, loop: true, tail: 0, options: { palette: null, height: 26, seed: 2 } };

export function draw(pen, st, o) {
  const { f, stopF } = frames(st), H = hot(o.palette || VOLT);
  if (f >= stopF) return;
  pen.glow(0, -o.height / 2, [12, 8], glowCols(H));
  // two arcs climbing the body from either side, re-struck every frame
  bolt(pen, -6, 0, 3, -o.height, o.seed + f * 13, 3, f % 2 ? H[0] : H[1], H[3]);
  bolt(pen, 6, -2, -4, -o.height + 4, o.seed + f * 17 + 5, 3, H[1], H[4]);
  if (f % 3 === 0) pen.ring(0, -1, 7, H[2], 0.25, 1);       // a crackle on the floor
}
