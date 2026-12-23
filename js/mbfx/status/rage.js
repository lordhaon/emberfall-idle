// Rage: heat boils off the body in red tongues that rise behind it, the body glows on a heartbeat (a double
// thump), and an anger mark throbs by the head. Origin: the floor under the character. Loops for the whole
// fight, so it stays low-key. House style B.
import { hot, glowCols, rng } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Rage', size: [48, 64], origin: [24, 58], duration: 12 / 11, loop: true, tail: 0, options: { palette: null, height: 30, seed: 8 } };
const RED = ['#1a0408', '#3a0810', '#6a0e1c', '#a8182c', '#e03040', '#ff7a7a', '#ffd0d0', '#ffffff'];
const BEAT = [1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0];   // lub-dub, then rest

export function drawBack(pen, st, o) {
  const f = Math.round(st.abs * 11), H = hot(o.palette || RED), T = o.height;
  // heat tongues: born every frame round the body's edge, rising and cooling, by absolute time
  const beat = BEAT[f % 12];
  for (let b = Math.max(0, f - 5); b <= f; b++) for (let j = 0; j < 2; j++) {
    const r = rng(o.seed + b * 3 + j), age = f - b, side = j ? 1 : -1;
    const x = side * r.range(5, 9) - side * age * 0.7, y = -r.range(4, T) - age * 2.5;
    const c = [beat ? H[1] : H[2], H[3], H[4], H[5], H[6], H[6]][age];
    pen.disc(x, y, age < 2 ? 2 : age < 4 ? 1.5 : 1, c);
  }
}
export function draw(pen, st, o) {
  const f = Math.round(st.abs * 11), H = hot(o.palette || RED), T = o.height;
  // the anger mark: four little curved strokes, big on the beat
  const big = BEAT[f % 12], x = 8, y = -T - 2;
  const c = big ? H[1] : H[3];
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    pen.px(x + sx, y + sy * 2, c).px(x + sx * 2, y + sy, c);
    if (big) pen.px(x + sx * 2, y + sy * 2, H[0]);
  }
}
