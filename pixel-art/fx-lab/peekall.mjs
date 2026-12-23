import { createFx, createFrame } from '../../pixelfx/core/index.js';
import { writeFileSync } from 'fs';
const names = ['slime', 'bat', 'snake', 'wisp', 'ghost', 'flying-skull', 'eyeball', 'frog'];
const out = [];
for (const n of names) {
  const M = await import(`../../pixelfx/fx/critters/${n}.js`);
  const [w, h] = M.meta.size, [ox, oy] = M.meta.origin, f = createFrame(w, h);
  createFx(M, { x: ox, y: oy }).draw(f);
  // body box: rows/cols with at least 3 filled pixels
  const rows = [], cols = [];
  for (let y = 0; y < h; y++) { let c = 0; for (let x = 0; x < w; x++) if (f.color[y*w+x] >>> 24) c++; if (c >= 3) rows.push(y); }
  for (let x = 0; x < w; x++) { let c = 0; for (let y = 0; y < h; y++) if (f.color[y*w+x] >>> 24) c++; if (c >= 3) cols.push(x); }
  console.log(n, 'body w', cols.at(-1) - cols[0] + 1, 'h', rows.at(-1) - rows[0] + 1, 'x', cols[0] - ox, '..', cols.at(-1) - ox, 'y', rows[0] - oy, '..', rows.at(-1) - oy);
  const b = Buffer.alloc(w * h * 4);
  for (let p = 0; p < w * h; p++) { const c = f.color[p]; b[p*4] = c & 255; b[p*4+1] = (c>>>8)&255; b[p*4+2] = (c>>>16)&255; b[p*4+3] = 255; }
  writeFileSync(n + '.peek', b); out.push([n, w, h]);
}
writeFileSync('peek.json', JSON.stringify(out));
