// Crit number: slams in big and white over a spiky burst with a shake, cools to fire, holds with CRIT on top,
// then breaks up into sparks. About 1.2 s. Centred on x, bottom on y. House style B.
import { drawText, textWidth } from '../font.js';
import { rng } from '../core.js';
export const mbfx = true;
export const meta = { name: 'Crit number', size: [60, 40], origin: [30, 30], duration: 13 / 11, loop: false, options: { text: '128!', label: 'CRIT', seed: 3 } };

const FIRE = { top: '#ffd24a', base: '#ff8a2a', bottom: '#d8432c', edge: '#4a0b16' };
const HOT = { top: '#ffffff', base: '#ffffff', bottom: '#ffd24a', edge: '#7a1420' };

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11);
  if (f > 12) return;
  const sc = f === 0 ? 3 : 2, shake = [1, -1, 1, 0][f] || 0, y = -Math.floor(Math.max(0, f - 3) / 2), w = textWidth(o.text, sc);
  // the burst behind: spiky rays, red and orange, shrinking away over three frames
  if (f < 3) {
    // spikes from the middle, hidden behind the number, poking out round it: long and short, 2px thick
    const r = rng(o.seed), cy = y - 2.5 * sc, rx = w / 2 + 1, ry = 2.5 * sc + 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.13, long = i % 2 === 0, n = (long ? 9 : 5) - f * 3 + Math.round(r.range(0, 2));
      const ca = Math.cos(a), sa = Math.sin(a), c = f === 0 ? '#ffd24a' : long ? '#ff8a2a' : '#d8432c';
      for (let k = -4; k < n; k++) {
        const x = shake + ca * (rx + k), yy = cy + sa * (ry + k);
        pen.px(x, yy, c);
        if (k < n - 2) pen.px(x + sa, yy - ca, c);   // thick at the root, a point at the tip
      }
    }
  }
  if (f < 11) {
    const cols = f < 2 ? HOT : f === 2 ? { top: '#ffffff', base: FIRE.top, bottom: FIRE.base, edge: FIRE.edge } : FIRE;
    drawText(pen, o.text, shake, y, cols, sc, f === 10);
    if (o.label && f >= 1) drawText(pen, o.label, shake, y - 5 * sc - 3, f < 3 ? HOT : { top: '#ffffff', base: '#fff4c8', bottom: '#ffd24a', edge: '#7a1420' }, 1, f === 10);
  } else {
    // pop: the number bursts into sparks
    const r = rng(o.seed + 9), t = f - 10;
    for (let i = 0; i < 10; i++) {
      const a = r.range(0, Math.PI * 2), d = 3 + t * r.range(3, 6);
      pen.px(Math.cos(a) * (w / 2 + d * 0.6), y - 5 + Math.sin(a) * d * 0.7, t < 2 ? '#ffd24a' : '#d8432c');
    }
  }
}
