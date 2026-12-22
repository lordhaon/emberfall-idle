// Renders mbfx effects in node (no browser) to check them: writes .rgba strips that strip.py turns into PNGs.
// node engine_test.mjs  (from this folder)
import { writeFileSync } from 'fs';
import { createFx } from '../../js/mbfx/core.js';
import * as fireball from '../../js/mbfx/fire/fireball.js';

const W = 72, H = 32, N = 10, BGS = [0x1a1416, 0x3d2650, 0x7a9ac8];   // battle dark, dusk sky, pale snow sky
function run(name, o, stopAfter = null) {
  const out = Buffer.alloc(W * N * H * BGS.length * 4);
  BGS.forEach((bg, bi) => {
    const fx = createFx(fireball, { x: 56, y: 16, ...o });
    for (let i = 0; i < N; i++) {
      if (stopAfter !== null && i === stopAfter) fx.stop();
      const fr = { w: W, h: H, ox: 0, oy: 0, color: new Uint32Array(W * H), light: new Uint32Array(W * H) };
      fx.draw(fr, 'back'); fx.draw(fr, 'front');
      for (let p = 0; p < W * H; p++) {
        const c = fr.color[p], l = fr.light[p];
        let r = (bg >> 16) & 255, g = (bg >> 8) & 255, b = bg & 255;
        if (c >>> 24) { r = c & 255; g = (c >>> 8) & 255; b = (c >>> 16) & 255; }
        r = Math.min(255, r + (l & 255)); g = Math.min(255, g + ((l >>> 8) & 255)); b = Math.min(255, b + ((l >>> 16) & 255));
        const x = p % W, y = Math.floor(p / W), j = (((bi * H + y) * W * N) + i * W + x) * 4;
        out[j] = r; out[j + 1] = g; out[j + 2] = b; out[j + 3] = 255;
      }
      fx.update(1 / 11);
    }
  });
  writeFileSync(name + '.rgba', out);
  console.log(name, W * N, 'x', H * BGS.length);
}
run('eng_r4', {});
run('eng_r6', { radius: 6 });
run('eng_r3_stop', { radius: 3 }, 5);
run('eng_acid', { radius: 3, palette: ['#0e1a06', '#24400c', '#3e6a14', '#5a9a1e', '#82c82a', '#b4ec4a', '#e0ff9a', '#ffffff', '#ffffff'] });
