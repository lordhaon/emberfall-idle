// Hit spark: the everyday hit. A lopsided cross flare with a long ray along the blow round a white core,
// a ring popping out, then a cone of sparks that fall. About 0.45 s. House style B.
import { FIRE as F, GLOW, ray, sparks } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Hit spark', size: [48, 40], origin: [16, 36], duration: 5 / 11, loop: false, options: { height: 20, seed: 4 } };

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), X = 0, Y = -o.height;
  if (f > 4) return;
  if (f < 2) pen.glow(X, Y, f ? [7, 4] : [6, 3], GLOW.slice(0, 2));
  if (f === 0) {
    ray(pen, X, Y, 0, 1, 7, [F.white, F.yellow]); ray(pen, X, Y, Math.PI, 1, 3, [F.yellow]);
    ray(pen, X, Y, -Math.PI / 2, 1, 4, [F.white, F.yellow]); ray(pen, X, Y, Math.PI / 2, 1, 3, [F.yellow]);
    pen.disc(X, Y, 1, F.white);
  } else if (f === 1) {
    ray(pen, X, Y, 0, 2, 10, [F.white, F.yellow, F.orange]); ray(pen, X, Y, Math.PI, 2, 4, [F.yellow, F.orange]);
    ray(pen, X, Y, -Math.PI / 2, 2, 6, [F.yellow, F.orange]); ray(pen, X, Y, Math.PI / 2, 2, 4, [F.yellow, F.orange]);
    pen.disc(X, Y, 1.5, F.yellow).px(X, Y, F.white).ring(X, Y, 4, F.white, 1, 1);
  } else if (f === 2) {
    ray(pen, X, Y, 0, 7, 6, [F.orange, F.red], true); ray(pen, X, Y, -Math.PI / 2, 5, 3, [F.red], true);
    pen.ring(X, Y, 6, F.orange, 1, 2);
  }
  sparks(pen, f, o.seed, 7, X + 2, Y, -0.25, 0.9, 3, 5, 0.9, 5, [F.white, F.yellow, F.orange, F.red]);
}
