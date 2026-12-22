// Records pixelfx effects frame by frame into raw RGBA files (for study only; nothing here ships).
import { createFrame, clearFrame, createFx, composite } from '../../pixelfx/core/index.js';
import { writeFileSync } from 'fs';
const list = process.argv.slice(2);
const BG = 0xff1a1416; // the battle scene's dark, as ABGR
for (const path of list) {
  const mod = await import('../../pixelfx/fx/' + path + '.js');
  const m = mod.meta, [w, h] = m.size, [ox, oy] = m.origin ?? [w / 2, h / 2];
  const fx = createFx(mod, { x: ox, y: oy, seed: m.options?.seed });
  const f = createFrame(w, h), n = 8, out = new Uint8ClampedArray(w * h * 4), frames = [];
  const D = m.duration ?? 1, dt = 1 / 60;
  let t = 0;
  for (let i = 0; i < n; i++) {
    const target = (D * (i + 0.5)) / n;
    while (t < target) { fx.update(dt); t += dt; }
    clearFrame(f); fx.draw(f); composite(f, out, BG, m.options?.light ?? 1);
    frames.push(Buffer.from(out));
  }
  writeFileSync(path.replace('/', '__') + '.rgba', Buffer.concat(frames));
  writeFileSync(path.replace('/', '__') + '.json', JSON.stringify({ w, h, n, name: m.name, desc: m.desc, palette: m.options?.palette }));
  console.log(path, w + 'x' + h, m.name);
}
