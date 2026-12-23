// bounding box of a pixelfx critter's drawn pixels over its loop
import { createFx, createFrame } from '../../pixelfx/core/index.js';
const names = ['slime', 'bat', 'snake', 'wisp', 'ghost', 'flying-skull', 'eyeball', 'frog'];
for (const n of names) {
  const M = await import(`../../pixelfx/fx/critters/${n}.js`);
  const [w, h] = M.meta.size, [ox, oy] = M.meta.origin;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, colors = new Set();
  const fx = createFx(M, { x: ox, y: oy });
  for (let i = 0; i < 1; i++) {
    const f = createFrame(w, h); fx.draw(f); fx.update(1 / 15);
    for (let p = 0; p < w * h; p++) if (f.color[p] >>> 24) { const x = p % w, y = (p / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); colors.add(f.color[p]); }
  }
  console.log(n, 'w', x1 - x0 + 1, 'h', y1 - y0 + 1, 'from origin x', x0 - ox, '..', x1 - ox, 'y', y0 - oy, '..', y1 - oy, 'colours', colors.size, 'dur', M.meta.duration);
}
