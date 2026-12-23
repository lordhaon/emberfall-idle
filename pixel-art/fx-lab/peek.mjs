import { createFx, createFrame } from '../../pixelfx/core/index.js';
import { writeFileSync } from 'fs';
const M = await import(`../../pixelfx/fx/critters/${process.argv[2]}.js`);
const [w, h] = M.meta.size, [ox, oy] = M.meta.origin, f = createFrame(w, h);
createFx(M, { x: ox, y: oy }).draw(f);
const b = Buffer.alloc(w * h * 4);
for (let p = 0; p < w * h; p++) { const c = f.color[p]; b[p*4] = c & 255; b[p*4+1] = (c>>>8)&255; b[p*4+2] = (c>>>16)&255; b[p*4+3] = 255; }
writeFileSync('peek.rgba', b); console.log(w, h);
