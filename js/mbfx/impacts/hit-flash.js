// Hit flash: someone takes damage. Comic hit lines jab in at them from the side the blow came from and
// snap away. (The scene already blinks the character red; this is the lines.) About 0.35 s. House style B.
import { rng } from '../core.js';
export const mbfx = true;
export const meta = { name: 'Hit flash', size: [48, 48], origin: [24, 44], duration: 4 / 11, loop: false, options: { side: 1, lines: 5, seed: 17 } };

const COLS = ['#ffffff', '#ff9a8a', '#ff5a50', '#a01824'];

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11);
  if (f > 3) return;
  const r = rng(o.seed), from = o.side < 0 ? 1 : -1;   // side -1: the blow came from the right
  for (let i = 0; i < o.lines; i++) {
    const a = (from > 0 ? 0 : Math.PI) + r.range(-0.9, 0.9), d0 = r.range(10, 13), n = Math.round(r.range(5, 8));
    const cx = from * 3, cy = -14, ca = Math.cos(a), sa = Math.sin(a);
    // jab in two frames, then the line shrinks away from the body
    const near = d0 - [0, 4, 4, 4][f], len = [n, n, Math.ceil(n / 2), 2][f], skip = [0, 0, Math.floor(n / 2), n - 2][f];
    for (let k = skip; k < skip + len; k++) {
      const x = cx + ca * (near + k), y = cy + sa * (near + k) * 1.2;
      pen.px(x, y, COLS[f]);
      if (f < 2 && k < skip + 2) pen.px(x, y + 1, COLS[f + 1]);   // a thicker point where it strikes
    }
  }
}
