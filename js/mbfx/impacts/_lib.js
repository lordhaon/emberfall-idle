// Shared bits for hits, house style B: rays, sparks, chips. Hit point at (0, -height); blows travel +x.
import { rng } from '../core.js';

export const FIRE = { white: '#fff4c8', yellow: '#ffd24a', orange: '#ff8a2a', red: '#d8432c', ember: '#7a2a3a' };
export const GLOW = ['#2a0e04', '#4a1c08', '#6a2c0c'];

/** A ray of n pixels from (x, y) along angle a, starting `gap` out; colours inner to outer. dotted skips every other. */
export function ray(pen, x, y, a, gap, n, cols, dotted = false) {
  const dx = Math.cos(a), dy = Math.sin(a);
  for (let i = 0; i < n; i++) {
    if (dotted && i % 2) continue;
    pen.px(x + dx * (gap + i), y + dy * (gap + i), cols[Math.min(cols.length - 1, Math.floor((i / n) * cols.length))]);
  }
}

/** Sparks: single pixels flung in a cone round angle `aim` (spread each side), falling under gravity g,
 *  white > yellow > orange > red with age; a 2px streak while fast. Stops at the ground (y = 0). */
export function sparks(pen, f, seed, count, x0, y0, aim, spread, vmin, vmax, g, life, cols) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const a = aim + r.range(-spread, spread), v = r.range(vmin, vmax), l = r.range(life * 0.6, life), b = r.chance(0.3) ? 1 : 0;
    const t = f - b;
    if (t < 1 || t > l) continue;
    const x = x0 + Math.cos(a) * v * t, y = Math.min(0, y0 + Math.sin(a) * v * t + g * t * t);
    const c = cols[Math.min(cols.length - 1, Math.floor((t / l) * cols.length))];
    pen.px(x, y, c);
    if (t < 2.5 && y < 0) pen.px(x - Math.cos(a), y - Math.sin(a), c);
  }
}
