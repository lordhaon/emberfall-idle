// A breath cone streaming right from the mouth (origin), turned by `angle`. Puffs are born every frame by
// absolute time (no loop seam), fly out along the cone, swell and cool through the ramp; frost puffs sink and
// wind streaks race through, fire throws sparks. Nothing new is born after stop(); the cone finishes.
import { rng, rot, hot, frames , glowCols } from './_lib.js';

export function breath(pen, st, o, s) {
  const { f, stopF } = frames(st), H = hot(o.palette || s.palette), A = o.angle || 0;
  const P = (x, y) => rot(x, y, A);
  if (f < stopF) { const [gx, gy] = P(10, 0); pen.glow(gx, gy, [12, 8], glowCols(H)); }
  const puffs = [];
  for (let b = Math.max(0, f - s.life); b <= Math.min(f, stopF); b++) {
    for (let j = 0; j < s.perFrame; j++) {
      const r = rng(o.seed + b * 7 + j), age = f - b;
      if (age > s.life) continue;
      const a = r.range(-o.spread, o.spread), v = r.range(s.v * 0.8, s.v * 1.2), d = 2 + v * age;
      const sink = s.sink * age * age;
      const [x, y] = P(Math.cos(a) * d, Math.sin(a) * d + sink);
      const step = Math.min(6, Math.floor(age * s.cool + r.range(0, 0.8)));
      puffs.push([step, x, y, Math.max(1, s.r0 + age * s.grow)]);
    }
  }
  puffs.sort((p, q) => q[0] - p[0]);
  for (const [step, x, y, rr] of puffs) pen.disc(x, y, rr, H[step]);
  if (f < stopF) { const [mx, my] = P(1, 0); pen.disc(mx, my, 2, H[0]); }   // the white-hot mouth
  // accents: frost wind streaks or fire sparks, ahead of the cone
  for (let b = Math.max(0, f - 3); b <= Math.min(f, stopF); b++) {
    const r = rng(o.seed + 900 + b), age = f - b, a = r.range(-o.spread * 1.3, o.spread * 1.3), d = 6 + s.v * 1.6 * age;
    const [x, y] = P(Math.cos(a) * d, Math.sin(a) * d);
    if (s.streaks) { const [dx, dy] = P(-3, 0); pen.line(x + dx, y + dy, x, y, H[1]); }
    else pen.px(x, y, age < 2 ? H[0] : H[2]);
  }
}
