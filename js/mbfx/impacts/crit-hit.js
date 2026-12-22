// Critical hit: a jagged white starburst that overshoots, a ring that breaks into flying arcs, streaking
// sparks and shards that drop to the floor. About 0.8 s. House style B.
import { rng } from '../core.js';
import { FIRE as F, GLOW, ray, sparks } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Critical hit', size: [80, 60], origin: [24, 56], duration: 9 / 11, loop: false, options: { height: 26, seed: 3 } };

const RAYS = [[0, 12], [0.8, 6], [1.57, 8], [2.4, 5], [3.14, 7], [3.9, 5], [4.71, 9], [5.5, 6]];   // [angle, length]: jagged

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), X = 6, Y = -o.height;
  if (f > 8) return;
  if (f < 3) pen.glow(X, Y, [[10, 6, 3], [12, 7, 4], [8, 4]][f], GLOW.slice(0, f === 2 ? 2 : 3));
  // the starburst: in white, overshoots on frame 1, then breaks up
  const grow = [1, 1.4, 1.1, 0.8][f] || 0;
  if (grow) for (const [a, n] of RAYS) {
    const len = Math.round(n * grow), cols = f === 0 ? [F.white] : f === 1 ? [F.white, F.white, F.yellow] : [F.yellow, F.orange];
    ray(pen, X, Y, a, f > 1 ? 3 + f : 1, len, cols, f > 2);
  }
  if (f < 2) pen.disc(X, Y, f ? 2.5 : 2, F.white);
  else if (f === 2) pen.disc(X, Y, 1.5, F.yellow);
  // the ring: whole on frame 1, then four arcs flying apart
  if (f === 1) pen.ring(X, Y, 7, F.white);
  if (f >= 2 && f <= 5) {
    const rr = 7 + (f - 1) * 4, c = f < 4 ? F.yellow : F.red;
    for (let q = 0; q < 4; q++) for (let s = -3; s <= 3; s++) {
      const a = q * Math.PI / 2 + Math.PI / 4 + s * 0.09;
      pen.px(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.9, c);
    }
  }
  sparks(pen, f, o.seed, 12, X + 2, Y, -0.3, 1.4, 3.5, 6.5, 0.8, 6, [F.white, F.yellow, F.orange, F.red]);
  // shards: 2x2 hot chips that fall and lie on the floor, cooling
  const r = rng(o.seed + 50);
  for (let i = 0; i < 5; i++) {
    const vx = r.range(-2.5, 3.5), vy = r.range(-3, -1), t = f - 1;
    if (t < 0) continue;
    const x = X + vx * t, y = Math.min(-1, Y + vy * t + 0.9 * t * t);
    const c = t < 3 ? F.yellow : t < 5 ? F.orange : F.red;
    pen.px(x, y, c).px(x + 1, y, c).px(x, y + 1, F.red).px(x + 1, y + 1, F.ember);
  }
}
