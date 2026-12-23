// Coin drop: coins pop up out of the body, spinning, arc down, bounce once, and lie on the floor with a
// glint before they wink out (into the purse). Origin: the floor under the body. About 1.5 s. House style B.
import { glowCols, rng } from '../spells/_lib.js';
export const mbfx = true;
export const meta = { name: 'Coin drop', size: [80, 60], origin: [40, 54], duration: 17 / 11, loop: false, options: { coins: 5, height: 14, seed: 3 } };
// the gold ramp, dark to light
const G = ['#2a1405', '#5c3008', '#9a5a0e', '#d48e18', '#f5b92c', '#ffde5e', '#fff4bc', '#ffffff'];

function coin(pen, x, y, spin) {
  x = Math.round(x); y = Math.round(y);
  if (spin === 0) {        // face on: a round coin, lit top-left, a dark rim below, a mark in the middle
    pen.px(x, y - 1, G[5]).px(x - 1, y, G[5]).px(x, y, G[3]).px(x + 1, y, G[4]).px(x, y + 1, G[2]);
    pen.px(x - 1, y - 1, G[6]).px(x + 1, y - 1, G[4]).px(x - 1, y + 1, G[3]).px(x + 1, y + 1, G[1]);
  } else if (spin === 1) { // turning: narrow
    pen.px(x, y - 1, G[5]).px(x, y, G[4]).px(x, y + 1, G[2]).px(x + 1, y, G[2]);
  } else {                 // edge on: a thin line
    pen.px(x, y - 1, G[4]).px(x, y, G[3]).px(x, y + 1, G[2]);
  }
}

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), r = rng(o.seed), n = Math.max(1, o.coins | 0), Y = -o.height;
  if (f > 16) return;
  for (let i = 0; i < n; i++) {
    const delay = i % 3, vx = r.range(-2.6, 2.6), vy = r.range(-4.5, -3), gl = r.range(0, 4) | 0;
    const t = f - delay;
    if (t < 0) continue;
    // fly, then a bounce of a third the height, then lie flat on the floor
    let x = vx * t, y = Y + vy * t + 0.7 * t * t, spin = t % 3, land = false;
    if (y > -2) {
      const t1 = (-vy + Math.sqrt(vy * vy + 2.8 * (-2 - Y))) / 1.4, b = t - t1, bv = vy * 0.35;
      y = -2 + bv * b + 0.7 * b * b; x = vx * t1 + vx * 0.5 * b;
      if (y > -2) { y = -2; x = vx * t1 + vx * 0.5 * (-bv / 0.7); land = true; }
    }
    if (land) spin = 0;
    if (f > 13 + (i % 3)) {   // winks out: a little sparkle, then gone
      if (f === 14 + (i % 3)) pen.px(x, y, G[7]).px(x - 1, y, G[5]).px(x + 1, y, G[5]).px(x, y - 1, G[5]);
      continue;
    }
    coin(pen, x, y, spin);
    if (land && (f + gl) % 5 === 0) pen.px(x - 1, y - 1, G[7]).px(x - 2, y - 1, G[6]).px(x - 1, y - 2, G[6]);   // a glint
  }
  if (f < 2) pen.glow(0, Y, [8, 4], glowCols(['#ffffff', '#fff4bc', '#ffde5e', '#f5b92c', '#d48e18', '#9a5a0e', '#5c3008']));
}
