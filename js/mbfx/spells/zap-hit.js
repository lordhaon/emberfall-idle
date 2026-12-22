// Zap hit: a jagged bolt snaps in from the upper right onto the hit point (the origin), the point overloads
// into a knot of tiny zigzags, sparks jink away. About 0.6 s. House style B.
import { VOLT, hot, rng , glowCols } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Zap hit', size: [60, 50], origin: [20, 30], duration: 7 / 11, loop: false, options: { palette: null, seed: 3 } };

export function bolt(pen, x0, y0, x1, y1, seed, jag, cMain, cEdge) {
  const r = rng(seed), n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 5));
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const u = i / n, nx = x0 + (x1 - x0) * u + (i < n ? r.range(-jag, jag) : 0), ny = y0 + (y1 - y0) * u + (i < n ? r.range(-jag, jag) : 0);
    pen.line(px + 1, py, nx + 1, ny, cEdge).line(px, py, nx, ny, cMain);
    px = nx; py = ny;
  }
}

export function draw(pen, st, o) {
  const f = Math.round(st.t * 11), H = hot(o.palette || VOLT);
  if (f > 6) return;
  if (f < 3) pen.glow(0, 0, [[10, 6], [8, 5], [5, 3]][f], glowCols(H));
  if (f < 2) bolt(pen, 26, -26, 0, 0, o.seed + f * 7, 4, H[0], H[3]);
  // the knot: tiny zigzags flickering round the point
  if (f < 5) {
    const r = rng(o.seed + 20 + f);
    for (let i = 0; i < 5; i++) { const a = r.range(0, Math.PI * 2), d = r.range(2, 6 - f * 0.6); bolt(pen, 0, 0, Math.cos(a) * d, Math.sin(a) * d, o.seed + i + f * 11, 1.2, f < 2 ? H[0] : H[2], H[4]); }
    pen.disc(0, 0, f < 2 ? 2 : 1, H[0]);
  }
  // sparks jinking away
  const s = rng(o.seed + 50);
  for (let i = 0; i < 8; i++) {
    const a = s.range(0, Math.PI * 2), v = s.range(2.5, 4.5), t = f;
    if (t < 1 || t > 5) continue;
    const jx = (t % 2 ? 1 : -1) * Math.sin(a), x = Math.cos(a) * v * t + jx, y = Math.sin(a) * v * t + 0.3 * t * t;
    pen.px(x, y, t < 3 ? H[0] : H[3]);
  }
}
