// Swing trail: a crescent smear of light behind a swung weapon. The scene feeds it the weapon's tip and hand
// each frame (pts: [{tip, hand, t}], screen px; now: the clock); it fills the band the blade swept in the
// last moment, white at the leading edge, cooling to steel blue and dusk violet, then breaking up. Only where
// the blade moves fast, so a held weapon leaves nothing. House style B.
export const mbfx = true;
export const meta = { name: 'Swing trail', size: [256, 144], origin: [0, 0], duration: 60, loop: false, options: { pts: [], now: 0, palette: null, life: 0.14, inner: 0.62 } };
// newest to oldest
const STEEL = ['#ffffff', '#e4eeff', '#b8c8f0', '#8494d0', '#5a5a9a', '#3a3264'];

function tri(pen, a, b, c, col) {
  const y0 = Math.ceil(Math.min(a[1], b[1], c[1])), y1 = Math.floor(Math.max(a[1], b[1], c[1]));
  for (let y = y0; y <= y1; y++) {
    let lo = Infinity, hi = -Infinity;
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      if ((p[1] <= y && q[1] >= y) || (q[1] <= y && p[1] >= y)) {
        const x = p[1] === q[1] ? Math.min(p[0], q[0]) : p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]);
        const x2 = p[1] === q[1] ? Math.max(p[0], q[0]) : x;
        lo = Math.min(lo, x); hi = Math.max(hi, x2);
      }
    }
    for (let x = Math.round(lo); x <= Math.round(hi); x++) pen.px(x, y, col);
  }
}

export function draw(pen, st, o) {
  const C = o.palette || STEEL, pts = o.pts.filter((p) => o.now - p.t < o.life);
  if (pts.length < 2) return;
  const mid = (p) => [p.hand[0] + (p.tip[0] - p.hand[0]) * o.inner, p.hand[1] + (p.tip[1] - p.hand[1]) * o.inner];
  // oldest first, so the newest band lies on top
  const n = pts.length - 1;
  for (let i = Math.max(0, n - 4); i < n; i++) {
    const A = pts[i], B = pts[i + 1], moved = Math.hypot(B.tip[0] - A.tip[0], B.tip[1] - A.tip[1]);
    if (moved < 2.5) continue;
    const back = n - 1 - i, age = (o.now - B.t) / o.life;           // back: 0 for the newest band
    const step = Math.min(C.length - 1, 1 + back + (age > 0.5 ? 1 : 0)), col = C[step], edge = C[Math.max(0, step - 2)];
    // the blade turns round the hand: sweep the angle between the two samples (the short way), so even a
    // one-frame snap leaves a curved crescent, not a straight chord
    const aA = Math.atan2(A.tip[1] - A.hand[1], A.tip[0] - A.hand[0]), aB = Math.atan2(B.tip[1] - B.hand[1], B.tip[0] - B.hand[0]);
    let d = aB - aA; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const rA = Math.hypot(A.tip[0] - A.hand[0], A.tip[1] - A.hand[1]), rB = Math.hypot(B.tip[0] - B.hand[0], B.tip[1] - B.hand[1]);
    const k = Math.max(1, Math.ceil(Math.abs(d) / 0.25));
    const at = (u) => {
      const a = aA + d * u, r = rA + (rB - rA) * u, hx = A.hand[0] + (B.hand[0] - A.hand[0]) * u, hy = A.hand[1] + (B.hand[1] - A.hand[1]) * u;
      return { tip: [hx + Math.cos(a) * r, hy + Math.sin(a) * r], hand: [hx, hy] };
    };
    let P = at(0);
    for (let j = 1; j <= k; j++) {
      const Q = at(j / k), mp = mid(P), mq = mid(Q);
      tri(pen, P.tip, Q.tip, mq, col); tri(pen, P.tip, mq, mp, col);
      pen.line(P.tip[0], P.tip[1], Q.tip[0], Q.tip[1], edge);        // the bright outer edge
      P = Q;
    }
  }
}
