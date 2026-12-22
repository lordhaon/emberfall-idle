// Render any mbfx effect to a frame sheet, to look at before it goes in the game.
// node render.mjs <module path> <out name> [W H ox oy frames '{"opt":1}']  -> <out>.rgba + <out>.json, then sheet.py
import { writeFileSync } from 'fs';
import { createFx } from '../../js/mbfx/core.js';
const [mod, out, W = 120, H = 90, ox = 60, oy = 84, N = 14, opts = '{}'] = process.argv.slice(2);
const M = await import(new URL(mod, import.meta.url));
const w = +W, h = +H, n = +N, BGS = [0x1a1416, 0x3d2650, 0x7a9ac8];
const buf = Buffer.alloc(w * n * h * BGS.length * 4);
BGS.forEach((bg, bi) => {
  const fx = createFx(M, { x: +ox, y: +oy, ...JSON.parse(opts) });
  for (let i = 0; i < n; i++) {
    const fr = { w, h, ox: 0, oy: 0, color: new Uint32Array(w * h), light: new Uint32Array(w * h) };
    fx.draw(fr, 'back'); fx.draw(fr, 'front');
    for (let p = 0; p < w * h; p++) {
      const c = fr.color[p], l = fr.light[p];
      let r = (bg >> 16) & 255, g = (bg >> 8) & 255, b = bg & 255;
      if (p % w === 0 || Math.floor(p / w) === +oy) { r = Math.max(r, 60); }   // ground line marker
      if (c >>> 24) { r = c & 255; g = (c >>> 8) & 255; b = (c >>> 16) & 255; }
      r = Math.min(255, r + (l & 255)); g = Math.min(255, g + ((l >>> 8) & 255)); b = Math.min(255, b + ((l >>> 16) & 255));
      const x = p % w, y = Math.floor(p / w), j = ((bi * h + y) * w * n + i * w + x) * 4;
      buf[j] = r; buf[j + 1] = g; buf[j + 2] = b; buf[j + 3] = 255;
    }
    fx.update(1 / 11);
  }
});
writeFileSync(out + '.rgba', buf);
writeFileSync(out + '.json', JSON.stringify({ w: w * n, h: h * BGS.length }));
