// Emberfall Idle: the hero, the allies and the humanoid monsters, drawn by our own 3D figure renderer
// (Midnight Bitworks, house style Look B). Replaces js/avatar.js (a fork of pixelfx's rig) with our own code;
// it keeps that file's API, its body proportions and the same pose data, so the scene and every look work as before.
//
// How a figure is made:
//   1. solve: a pose (hand and foot targets, lean, crouch, weapon angle...) becomes a skeleton in 3D,
//      x forward (screen right), y up, z toward the viewer, feet at the origin.
//   2. shapes: every body part is a capsule or an ellipsoid; each pixel keeps its nearest surface (depth, normal, part).
//   3. finish: each part's material gives a hue-shifted 5-step ramp; light bands from the upper left, far limbs a
//      step darker, lines where a nearer part crosses a farther one, and a selective outline (dark on the shadow side,
//      the part's own darkest step on the lit side).

// ---- colours (0xAABBGGRR, as canvas ImageData reads them)
const hexToInt = (h) => { const v = parseInt(h.slice(1), 16); return (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >>> 16)) >>> 0; };
const R_ = (c) => c & 255, G_ = (c) => (c >>> 8) & 255, B_ = (c) => (c >>> 16) & 255;
const pack = (r, g, b) => (0xff000000 | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
const blend = (a, b, k) => pack(R_(a) + (R_(b) - R_(a)) * k, G_(a) + (G_(b) - G_(a)) * k, B_(a) + (B_(b) - B_(a)) * k);
const toHex = (c) => '#' + [R_(c), G_(c), B_(c)].map((v) => v.toString(16).padStart(2, '0')).join('');
function rgbToHsv(c) {
  const r = R_(c) / 255, g = G_(c) / 255, b = B_(c) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx ? d / mx : 0, mx];
}
function hsvToRgb(h, s, v) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); v = Math.max(0, Math.min(1, v));
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return pack(f(5) * 255, f(3) * 255, f(1) * 255);
}
// hue moved toward a target hue, the short way, by at most deg
const towardHue = (h, to, deg) => { const d = ((to - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), deg); };
/** Look B ramp from one base colour: 5 steps, darkest first; shadows lean violet, lights lean warm. */
function rampOf(base) {
  const [h, s, v] = rgbToHsv(hexToInt(base));
  const grey = s < 0.08;
  const step = (k) => {   // k: -2..2
    const hh = grey ? h : k < 0 ? towardHue(h, 255, -k * 14) : towardHue(h, 50, k * 10);
    const ss = grey ? s + (k < 0 ? 0.04 * -k : 0) : s * (k < 0 ? 1 + 0.08 * -k : 1 - 0.16 * k);
    const vv = k < 0 ? v * (1 - 0.24 * -k) : Math.min(1, v * (1 + 0.2 * k) + 0.03 * k);
    return hsvToRgb(hh, ss, vv);
  };
  return [step(-2), step(-1), step(0), step(1), step(2)];
}
const INK = hexToInt('#0e0c14');

// ---- small 3D maths
const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]) };
v3.norm = (a) => v3.scale(a, 1 / (v3.len(a) || 1e-9));
v3.lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// a turn is three column vectors (x, y, z axes of a frame) in world space
const yaw = (t) => [[Math.cos(t), 0, Math.sin(t)], [0, 1, 0], [-Math.sin(t), 0, Math.cos(t)]];   // turning toward us
const roll = (t) => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]];   // leaning forward
const apply = (F, v) => [F[0][0] * v[0] + F[1][0] * v[1] + F[2][0] * v[2], F[0][1] * v[0] + F[1][1] * v[1] + F[2][1] * v[2], F[0][2] * v[0] + F[1][2] * v[1] + F[2][2] * v[2]];
const chain = (A, B) => [apply(A, B[0]), apply(A, B[1]), apply(A, B[2])];   // B's axes taken into A
const DEG = Math.PI / 180;

// ---- bodies: the hero's build (unchanged from before: the owner picked it again, 2026-12-22)
const BUILD = { pelvis: 19.7, spine1: 2.8, spine2: 4.6, shoulderUp: 2.5, shoulderOut: 5.9, neckUp: 4.0, headUp: 3.1,
  hipDown: 1.1, hipOut: 2.8, thigh: 8.6, shin: 8.3, upper: 7.6, fore: 7.4, turn: 36 * DEG };
// leg, torso, arm: lengths; girth: thickness; head: head size
export const BODIES = {
  human: { leg: 1, torso: 1, arm: 1, girth: 1, head: 1 },
  dwarf: { leg: 0.7, torso: 0.92, arm: 0.86, girth: 1.28, head: 1.12 },
  elf: { leg: 1.07, torso: 1.03, arm: 1.04, girth: 0.88, head: 0.96 },
  halfling: { leg: 0.68, torso: 0.72, arm: 0.72, girth: 0.86, head: 1.0 },
  gnome: { leg: 0.62, torso: 0.68, arm: 0.68, girth: 0.86, head: 1.08 },
  halforc: { leg: 1.06, torso: 1.08, arm: 1.08, girth: 1.22, head: 1.06 },
  tiefling: { leg: 1.02, torso: 1, arm: 1, girth: 0.96, head: 1 },
  dragonborn: { leg: 1.06, torso: 1.08, arm: 1.06, girth: 1.14, head: 1.08 },
  goblin: { leg: 0.6, torso: 0.7, arm: 0.78, girth: 0.82, head: 1.15 },
  bullywug: { leg: 0.7, torso: 0.8, arm: 0.85, girth: 1.0, head: 1.2 },
  skeleton: { leg: 1, torso: 1, arm: 1, girth: 0.62, head: 0.95 },
  ogre: { leg: 1.3, torso: 1.45, arm: 1.4, girth: 1.75, head: 1.2 },
  boneking: { leg: 1.25, torso: 1.3, arm: 1.25, girth: 0.8, head: 1.15 },
  hobgoblin: { leg: 1, torso: 1.02, arm: 1, girth: 1.02, head: 1 },
  bugbear: { leg: 1.15, torso: 1.2, arm: 1.3, girth: 1.3, head: 1.15 },
  zombie: { leg: 1, torso: 1, arm: 1.08, girth: 0.95, head: 1 },
  ghoul: { leg: 0.95, torso: 0.95, arm: 1.15, girth: 0.68, head: 0.95 },
};
function measure(b) {
  const m = {};
  for (const k of ['pelvis', 'hipDown', 'thigh', 'shin']) m[k] = BUILD[k] * b.leg;
  for (const k of ['spine1', 'spine2', 'shoulderUp', 'neckUp']) m[k] = BUILD[k] * b.torso;
  for (const k of ['upper', 'fore']) m[k] = BUILD[k] * b.arm;
  m.shoulderOut = BUILD.shoulderOut * b.girth; m.hipOut = BUILD.hipOut * b.girth; m.headUp = BUILD.headUp * b.head; m.turn = BUILD.turn;
  m.g = b.girth; m.ga = Math.sqrt(b.girth); m.hs = b.head; m.torso = b.torso;
  return m;
}
const shoulderHeight = (b) => BUILD.pelvis * b.leg + (BUILD.spine1 + BUILD.spine2 + BUILD.shoulderUp) * b.torso;
/** A pose made for a human, scaled to another body: hands by shoulder height and reach, feet by leg length. */
export function fitPose(pose, b) {
  const up = shoulderHeight(b) / shoulderHeight(BODIES.human), out = { ...pose };
  const sc = (keys, k) => { for (const key of keys) if (typeof out[key] === 'number') out[key] *= k; };
  sc(['fy', 'by'], up); sc(['fx', 'bx'], (b.arm + up) / 2); sc(['ffx', 'ffy', 'fbx', 'fby', 'crouch', 'x', 'y'], b.leg);
  return out;
}
export const STAND = { lean: 0, crouch: 0, yaw: 0, fx: -3, fy: -15, bx: 5, by: -15, ffx: -2, ffy: -4, fbx: 3, fby: -4 };

// ---- the skeleton for a pose
// two-bone reach: from root toward target with lengths a, b; the middle joint bends toward hint
function reach2(root, target, a, b, hint) {
  let d = v3.sub(target, root), dist = v3.len(d);
  const most = a + b - 0.02;
  if (dist > most) { d = v3.scale(d, most / dist); dist = most; }
  dist = Math.max(dist, Math.abs(a - b) + 0.05);
  const dir = v3.norm(d);
  const cosA = Math.max(-1, Math.min(1, (a * a + dist * dist - b * b) / (2 * a * dist))), ang = Math.acos(cosA);
  let side = v3.sub(hint, v3.scale(dir, v3.dot(hint, dir)));
  if (v3.len(side) < 1e-4) side = v3.cross(dir, [0, 0, 1]);
  side = v3.norm(side);
  const mid = v3.add(root, v3.add(v3.scale(dir, a * Math.cos(ang)), v3.scale(side, a * Math.sin(ang))));
  return { mid, end: v3.add(root, d), side };
}
// a frame along a bone from p to q, its y axis toward hint
function along(p, q, hint) {
  const x = v3.norm(v3.sub(q, p));
  let y = v3.sub(hint, v3.scale(x, v3.dot(hint, x)));
  if (v3.len(y) < 1e-4) y = v3.cross(x, [0, 0, 1]);
  y = v3.norm(y);
  return { at: p, F: [x, y, v3.cross(x, y)] };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function skeleton(pose, m) {
  const q = { ...STAND, ...pose };
  const W = q.weapon && WEAPONS[q.weapon], OW = q.offWeapon && WEAPONS[q.offWeapon];
  // the weapon's line: angle sa in the picture plane, wl how much of it lies in that plane (the rest points at us)
  const sa = q.sa ?? 0, wl = q.wl ?? 1;
  const axis = [Math.cos(sa) * wl, -Math.sin(sa) * wl, Math.sqrt(Math.max(0, 1 - wl * wl)) * (q.wz ?? 1)];
  const across = [-Math.sin(sa), -Math.cos(sa), 0];
  const two = !!(q.two && W);
  // the chest turns with the arms: reaching forward shows more profile, a far hand forward opens it to us
  const reachF = (q.fx - STAND.fx) / 24, farF = two ? 0 : (q.bx - STAND.bx) / 22;
  let turn = q.turn ?? (m.turn - clamp(reachF, 0, 1) * 44 * DEG + clamp(-reachF * 1.8, 0, 1) * 28 * DEG + clamp(farF, 0, 1) * 34 * DEG + (q.twist ?? 0) * 4 * DEG);
  const hipTurn = m.turn + (turn - m.turn) * 0.45, tilt = Math.atan2(q.lean, 13);
  const Fp = chain(roll(tilt * 0.25), yaw(hipTurn)), Fc = chain(roll(tilt), yaw(turn));
  // feet, then the pelvis drops if the legs cannot reach them
  const footN = [q.ffx, -q.ffy - 1.8, q.fzz ?? 2.4 * m.g], footF = [q.fbx, -q.fby - 1.8, q.bzz ?? -2.4 * m.g];
  const legLen = (m.thigh + m.shin) * 0.995;
  let pelvis = [q.lean * 0.2, m.pelvis - q.crouch, 0];
  const hip = (s, p) => v3.add(p, apply(Fp, [0, -m.hipDown, s * m.hipOut]));
  for (const [s, f] of [[1, footN], [-1, footF]]) {
    const h = hip(s, pelvis), flat = (h[0] - f[0]) ** 2 + (h[2] - f[2]) ** 2;
    if (flat < legLen * legLen) { const top = f[1] + Math.sqrt(legLen * legLen - flat); if (h[1] > top) pelvis[1] -= h[1] - top; }
  }
  const waist = v3.add(pelvis, [Math.sin(tilt * 0.45) * m.spine1, Math.cos(tilt * 0.45) * m.spine1, 0]);
  const chest = v3.add(waist, [Math.sin(tilt) * m.spine2, Math.cos(tilt) * m.spine2, 0]);
  const neck = v3.add(chest, apply(Fc, [0, m.neckUp, 0]));
  const Fh = chain(roll(tilt * 0.35 + (q.hy ?? 0) * 7 * DEG + (q.hx ?? 0) * 7 * DEG), yaw(m.turn * 0.9 + (turn - m.turn) * 0.35));
  const head = v3.add(neck, apply(Fh, [0.15, m.headUp, 0]));
  // hands: the near hand holds the weapon; the far one the shield, the other grip of a two-hander, or hangs
  const nearT = [q.fx, -q.fy, q.fz ?? (two ? 3 : 4.5)];
  const farT = two ? v3.add(nearT, v3.scale(axis, W.two)) : [q.bx, -q.by, q.bz ?? (q.armsFront ? 5.5 : -4.5)];
  const shoulder = (s, T) => {
    const base = v3.add(chest, apply(Fc, [0, m.shoulderUp, s * m.shoulderOut])), d = v3.sub(T, base);
    return v3.add(base, v3.scale(v3.norm(d), Math.min(1.8, Math.max(0, v3.len(d) - 11) * 0.35)));   // a shoulder follows a long reach
  };
  const sN = shoulder(1, nearT), sF = shoulder(-1, farT);
  // where an elbow points: down and back at rest, out to the side as the hand rises; holding something, it turns
  // away from the grip's line so the forearm meets the handle across, not along it
  const elbowHint = (s, T, sh, grip) => {
    const up = clamp((T[1] - sh[1] + 2) / 10, 0, 1);
    let h = [-0.55 + up * 1.1, -1 + up * 0.9, s * (0.45 + up * 0.5)];
    if (grip) { const g = v3.norm(grip); h = v3.add(v3.sub(h, v3.scale(g, v3.dot(h, g) * 0.8)), v3.scale(v3.norm(v3.sub(sh, T)), 0.3)); }
    return h;
  };
  const gripN = W ? (W.across ? across : axis) : null;
  const gripF = two ? gripN : OW ? [Math.cos(q.sb ?? Math.PI), -Math.sin(q.sb ?? Math.PI), 0] : null;
  const armN = reach2(sN, nearT, m.upper, m.fore, elbowHint(1, nearT, sN, gripN));
  const armF = reach2(sF, farT, m.upper, m.fore, elbowHint(-1, farT, sF, gripF));
  const hN = hip(1, pelvis), hF = hip(-1, pelvis);
  const legN = reach2(hN, footN, m.thigh, m.shin, apply(Fp, [1, 0, 0.35])), legF = reach2(hF, footF, m.thigh, m.shin, apply(Fp, [1, 0, -0.35]));
  const footFrame = (s, at, toe) => ({ at, F: chain(yaw(hipTurn * 0.6 + s * 8 * DEG), roll(toe ? 55 * DEG : 0)) });
  return {
    q, W, OW, axis, across, turn, m,
    pelvis: { at: pelvis, F: Fp }, waist: { at: waist, F: chain(roll(tilt * 0.6), yaw((turn + hipTurn) / 2)) }, chest: { at: chest, F: Fc },
    neck: { at: neck, F: Fh }, head: { at: head, F: Fh },
    sN, sF, armN, armF, hN, hF, legN, legF, footN: footFrame(1, legN.end, q.toeF), footF: footFrame(-1, legF.end, q.toeB),
  };
}
const pt = (fr, v) => v3.add(fr.at, apply(fr.F, v));
function turnWhole(S, a) {
  const F = yaw(a), P = (v) => apply(F, v), Fr = (fr) => { fr.at = P(fr.at); fr.F = chain(F, fr.F); };
  for (const k of ['pelvis', 'waist', 'chest', 'neck', 'head', 'footN', 'footF']) Fr(S[k]);
  for (const A of [S.armN, S.armF, S.legN, S.legF]) { A.mid = P(A.mid); A.end = P(A.end); }
  for (const k of ['sN', 'sF', 'hN', 'hF', 'axis', 'across']) S[k] = P(S[k]);
}

// ---- drawing shapes into one buffer: each pixel keeps its nearest surface
const BW = 300, BH = 260, CX = 150, CY = 200;   // buffer size and where the feet are
const N = BW * BH;
const depth = new Float32Array(N), light = new Float32Array(N), part = new Uint8Array(N), kind = new Uint8Array(N);
const wx = new Int16Array(N), wy = new Int16Array(N), col = new Uint32Array(N), glow = new Uint8Array(N);
const used = [];
const SUN = v3.norm([-0.55, 0.72, 0.5]);   // light from the upper left, a little toward us
const pen = { floor: false, weaponFloor: false, glow: 0 };
// kind: 0 a lit surface, 1 a joint (one step darker), 2 a flat colour (weapons)
function put(x, y, z, lit, p, k, c = 0) {
  if (pen.floor && y < 1.5 && k !== 2) return;
  const i = (CY - y) * BW + (CX + x);
  if (i < 0 || i >= N || x < -CX || x >= BW - CX) return;
  if (part[i] === 0) used.push(i);
  else if (z <= depth[i]) return;
  depth[i] = z; light[i] = lit; part[i] = p; kind[i] = k; wx[i] = x; wy[i] = y; col[i] = c; glow[i] = pen.glow;
}
// a capsule from a (radius ra) to b (radius rb), bulging by bulge in the middle: every pixel takes its front-most point
function capsule(a, b, ra, rb, p, k = 0, bulge = 0) {
  const big = Math.max(ra, rb) + bulge;
  const x0 = Math.floor(Math.min(a[0], b[0]) - big), x1 = Math.ceil(Math.max(a[0], b[0]) + big);
  const y0 = Math.floor(Math.min(a[1], b[1]) - big), y1 = Math.ceil(Math.max(a[1], b[1]) + big);
  const steps = Math.max(2, Math.ceil(v3.len(v3.sub(b, a)) / 0.35));
  const cs = [];
  for (let s = 0; s <= steps; s++) { const t = s / steps; cs.push([v3.lerp(a, b, t), ra + (rb - ra) * t + bulge * Math.sin(t * Math.PI)]); }
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      let bestZ = -1e9, bn = null;
      for (const [c, r] of cs) {
        const dx = x - c[0], dy = y - c[1], d2 = dx * dx + dy * dy;
        if (d2 > r * r) continue;
        const dz = Math.sqrt(r * r - d2);
        if (c[2] + dz > bestZ) { bestZ = c[2] + dz; bn = [dx / r, dy / r, dz / r]; }
      }
      if (bn) put(x, y, bestZ, v3.dot(bn, SUN), p, k);
    }
}
const ball = (c, r, p, k = 0) => capsule(c, c, r, r, p, k);
// an ellipsoid at c with frame F and half-sizes s: the ray from the viewer meets its front
function egg(c, F, s, p, k = 0) {
  const big = Math.max(s[0], s[1], s[2]);
  for (let y = Math.floor(c[1] - big); y <= Math.ceil(c[1] + big); y++)
    for (let x = Math.floor(c[0] - big); x <= Math.ceil(c[0] + big); x++) {
      // in the egg's own axes, scaled to a unit ball: o + t*d
      const o = [], d = [], rel = [x - c[0], y - c[1], 0];
      for (let i = 0; i < 3; i++) { o.push(v3.dot(rel, F[i]) / s[i]); d.push(F[i][2] / s[i]); }
      const A = v3.dot(d, d), B = 2 * v3.dot(o, d), Cc = v3.dot(o, o) - 1, disc = B * B - 4 * A * Cc;
      if (disc < 0) continue;
      const t = (-B + Math.sqrt(disc)) / (2 * A);
      const hit = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
      let n = [0, 0, 0];
      for (let i = 0; i < 3; i++) n = v3.add(n, v3.scale(F[i], hit[i] / s[i]));
      put(x, y, c[2] + t, v3.dot(v3.norm(n), SUN), p, k);
    }
}

// parts (the second row: what a look adds)
const PART = { pelvis: 1, waist: 2, chest: 3, neck: 4, head: 5, face: 6, upperN: 7, elbowN: 8, foreN: 9, handN: 10, upperF: 11, elbowF: 12, foreF: 13, handF: 14,
  thighN: 15, kneeN: 16, shinN: 17, footN: 18, thighF: 19, kneeF: 20, shinF: 21, footF: 22, weapon: 23, offWeapon: 24,
  hair: 25, beard: 26, ears: 27, horns: 28, tusks: 29, snout: 30, tail: 31, crest: 32, amulet: 33, ring: 34, nose: 35, eyes: 36, skirt: 37, crown: 38 };
const FAR = new Set([PART.upperF, PART.elbowF, PART.foreF, PART.handF, PART.thighF, PART.kneeF, PART.shinF, PART.footF]);

function drawFigure(S, L) {
  const m = S.m, g = m.g, ga = m.ga, hs = m.hs;
  egg(pt(S.pelvis, [0, -0.2, 0]), S.pelvis.F, [2.9 * g, 2.6, 4.2 * g], PART.pelvis);
  capsule(S.pelvis.at, S.chest.at, 3 * g, 3.3 * g, PART.waist, 1);
  egg(pt(S.chest, [0.2, 0.9, 0]), S.chest.F, [3.4 * g, 4.2 * m.torso, 5.5 * g], PART.chest);
  capsule(S.neck.at, pt(S.neck, [0, 1.6 * hs, 0]), 1.25 * ga, 1.15 * ga, PART.neck, 1);
  egg(S.head.at, S.head.F, [3 * hs, 3.3 * hs, 2.8 * hs], PART.head);
  egg(pt(S.head, [1.15 * hs, -0.55 * hs, 0.35 * hs]), S.head.F, [2.4 * hs, 2.6 * hs, 2.45 * hs], PART.face);
  const arm = (A, sh, up, el, fo, ha) => {
    ball(sh, 2.5 * ga, up);
    capsule(sh, A.mid, 2.1 * ga, 1.6 * ga, up);
    ball(A.mid, 1.45 * ga, el, 1);
    capsule(A.mid, A.end, 1.6 * ga, 1.2 * ga, fo, 0, 0.15);
    ball(A.end, 1.9 * ga, ha);
  };
  arm(S.armN, S.sN, PART.upperN, PART.elbowN, PART.foreN, PART.handN);
  arm(S.armF, S.sF, PART.upperF, PART.elbowF, PART.foreF, PART.handF);
  const leg = (Lg, hip, th, kn, sh, ft, foot) => {
    capsule(hip, Lg.mid, 3.2 * g, 2.2 * g, th);
    ball(Lg.mid, 1.9 * g, kn, 1);
    capsule(Lg.mid, Lg.end, 2.15 * g, 1.4 * g, sh, 0, 0.4);
    capsule(pt(foot, [-1.5, -0.6, 0]), pt(foot, [4.6, -1.1, 0]), 1.7 * ga, 1.25 * ga, ft);
  };
  leg(S.legN, S.hN, PART.thighN, PART.kneeN, PART.shinN, PART.footN, S.footN);
  leg(S.legF, S.hF, PART.thighF, PART.kneeF, PART.shinF, PART.footF, S.footF);
  drawFeatures(S, L);
}

// race features, helm shapes, a robe and trinkets
function drawFeatures(S, L) {
  const h = S.head, k = S.m.hs, g = S.m.g, f = L.features || {}, both = (fn) => { fn(1); fn(-1); };
  if (f.hair === 'long') capsule(pt(h, [-1.6 * k, 0, 0]), pt(h, [-2.2 * k, -5.5 * k, 0]), 2.2 * k, 1.3 * k, PART.hair);
  if (f.hair === 'curly') egg(pt(h, [-1.2 * k, 1.1 * k, 0]), h.F, [2.8 * k, 2.7 * k, 2.6 * k], PART.hair);
  if (f.hair === 'mohawk') capsule(pt(h, [1.6 * k, 3 * k, 0]), pt(h, [-2.6 * k, 2.2 * k, 0]), 1.1 * k, 0.9 * k, PART.hair);
  if (f.beard) egg(pt(h, [1.5 * k, -2.5 * k, 0]), h.F, [2 * k, f.beard === 'long' ? 3.2 * k : 2 * k, 2.3 * k], PART.beard);
  if (f.ears) both((s) => capsule(pt(h, [-0.5 * k, 0.2 * k, s * 2.5 * k]), pt(h, [-2.6 * k, 2.4 * k, s * 3 * k]), 0.75 * k, 0.3 * k, PART.ears));
  if (f.goblinEars) both((s) => capsule(pt(h, [-0.2 * k, 0.6 * k, s * 2.6 * k]), pt(h, [-1.4 * k, 1.4 * k, s * 5.4 * k]), 0.9 * k, 0.3 * k, PART.ears));
  if (f.nose) ball(pt(h, [3.2 * k, -0.3 * k, 0.3]), 1.05 * k, PART.nose);
  if (f.tusks) both((s) => ball(pt(h, [2.7 * k, -1.7 * k, s * 1.05 * k]), 0.6, PART.tusks));
  if (f.snout) {
    egg(pt(h, [2.5 * k, -0.9 * k, 0]), h.F, [2.4 * k, 1.5 * k, 1.8 * k], PART.snout);
    both((s) => capsule(pt(h, [-1 * k, 2.2 * k, s * 1.4 * k]), pt(h, [-3.4 * k, 3 * k, s * 1.8 * k]), 0.8 * k, 0.4 * k, PART.horns));
  }
  if (f.horns) both((s) => {
    const a = pt(h, [0.6 * k, 2.4 * k, s * 1.5 * k]), b = pt(h, [-0.6 * k, 4.6 * k, s * 2.1 * k]), c = pt(h, [-2.6 * k, 4.6 * k, s * 2.3 * k]);
    capsule(a, b, 0.9 * k, 0.65 * k, PART.horns); capsule(b, c, 0.65 * k, 0.25 * k, PART.horns);
  });
  if (f.tail) {
    const p = S.pelvis, thick = f.tail === 'thick', a = pt(p, [-2.4 * g, -0.6, 0]), b = pt(p, [-6.5, -5.5, -0.5]), c = pt(p, [-9.5, -10, -1]);
    capsule(a, b, thick ? 1.7 : 0.7, thick ? 1.2 : 0.55, PART.tail);
    capsule(b, c, thick ? 1.2 : 0.55, thick ? 0.5 : 0.45, PART.tail);
    if (!thick) ball(c, 0.9, PART.tail);
  }
  if (f.skull) both((s) => ball(pt(h, [1.4 * k, 0.1 * k, s * 1.05 * k]), 0.75 * k, PART.eyes, 1));
  const hm = L.helm;
  if (hm === 'horned') both((s) => capsule(pt(h, [0, 2.2 * k, s * 2.2 * k]), pt(h, [0.4 * k, 4.6 * k, s * 3.6 * k]), 0.8 * k, 0.3 * k, PART.crest));
  if (hm === 'greathelm' || hm === 'helm') capsule(pt(h, [1.8 * k, 3.4 * k, 0]), pt(h, [-2.4 * k, 3.1 * k, 0]), 0.55 * k, 0.45 * k, PART.crest);
  if (hm === 'hood') egg(pt(h, [-0.6 * k, 0.5 * k, 0]), h.F, [3.1 * k, 3.5 * k, 3.15 * k], PART.hair);
  if (L.crown) both((s) => { for (const x of [1.4, -0.2, -1.8]) ball(pt(h, [x * k, 3.6 * k, s * 1.4 * k]), 0.55 * k, PART.crown); });
  if (L.robe) {
    const knee = v3.add(v3.scale(v3.add(S.legN.mid, S.legF.mid), 0.5), [0, -5.5, 0]);
    capsule(S.pelvis.at, knee, 3.6 * g, 4.6 * g, PART.skirt);
  }
  if (L.amulet) { pen.glow = L.amulet.glow; ball(pt(S.chest, [3.6 * g, 1.9, 0]), 0.95, PART.amulet); pen.glow = 0; }
  if (L.ring) { pen.glow = L.ring.glow; const e = S.armN.end; ball([e[0] + 0.4, e[1] + 0.6, e[2] + 1.6 * S.m.ga], 0.6, PART.ring); pen.glow = 0; }
}

// ---- what they hold: a pen that draws along the handle from the fist (i along it, k across it, lift toward us)
function gripPen(hand, axis, side, p) {
  const up = v3.cross(axis, side);
  const T = (i, k, c, lift = 0) => {
    const x = Math.round(hand[0] + axis[0] * i + side[0] * k + up[0] * lift), y = Math.round(hand[1] + axis[1] * i + side[1] * k + up[1] * lift);
    if (pen.weaponFloor && y < 0) return;
    put(x, y, hand[2] + axis[2] * i + side[2] * k + up[2] * lift + 0.05, 0, p, 2, c);
  };
  return T;
}
const STEEL0 = { hi: '#ffffff', a: '#e8edf6', b: '#a4afc6', d: '#68748f', gold: '#ffd84a', goldD: '#b8862a', grip: '#7a3a2a', gripD: '#4a2018', wood: '#8a5a32', woodD: '#5a3820' };
const steel = (o) => Object.fromEntries(Object.entries({ ...STEEL0, ...o }).map(([k, v]) => [k, hexToInt(v)]));
// steel by rarity: plain, green-touched, blue, violet, gold
const STEELS = [steel({}), steel({ a: '#e2f2e6', b: '#9cbca6', d: '#5c7a68' }), steel({ a: '#e0ecff', b: '#8fb0e8', d: '#4f6aa8', goldD: '#3a5aa8' }),
  steel({ hi: '#fff4ff', a: '#f0dcff', b: '#b98ae8', d: '#6e44a8', gold: '#e8a0ff' }),
  steel({ hi: '#fffbe0', a: '#ffe9a8', b: '#f2b84a', d: '#a8701e', gold: '#fff2a0', goldD: '#ffd84a' })];
let ST = STEELS[0];
const STRING = hexToInt('#e8e0cc'), FLETCH = hexToInt('#c8302a');
const handle = (T, from, to, a, d, r = 0.8) => { for (let i = from; i <= to; i += 0.4) for (let k = -r; k <= r + 0.01; k += 0.4) T(i, k, k > 0.1 ? d : a); };
const crossguard = (T, at, w) => { for (let k = -w; k <= w; k += 0.4) { T(at, k, Math.abs(k) > w - 0.8 ? ST.goldD : ST.gold); T(at + 0.4, k, ST.goldD); } };
function blade(T, from, length, w, curve = 0) {
  for (let i = from; i <= from + length + 0.01; i += 0.4) {
    const r = i - from, wd = r > length - 5 ? Math.max(0, ((length - r) / 5) * w) : w, bend = curve * (r / length) ** 2;
    for (let k = -wd; k <= wd + 0.01; k += 0.4) T(i, k + bend, k < -w * 0.4 ? ST.hi : k > w * 0.4 ? ST.d : ST.a);
  }
}
function bow(T, half) {
  for (let i = -half; i <= half + 0.01; i += 0.4) {
    const u = i / half, k = -(1 - u * u) * half * 0.34, grip = Math.abs(i) < 2;
    T(i, k, grip ? ST.grip : ST.wood); T(i, k - 0.4, grip ? ST.gripD : ST.woodD); if (Math.abs(u) < 0.6) T(i, k - 0.8, grip ? ST.gripD : ST.woodD);
    T(i, 0.6, STRING);
  }
}
function crossbow(T, len, w) {
  handle(T, -len, len * 0.7, ST.wood, ST.woodD, 1.1);
  const at = len * 0.45, back = at - w * 0.75;
  for (let k = -w; k <= w + 0.01; k += 0.4) { const u = k / w; T(at + u * u * 1.2, k, ST.a); T(at + u * u * 1.2 + 0.4, k, ST.d); }
  for (let k = -w; k <= w + 0.01; k += 0.2) T(back + ((at - back) * Math.abs(k)) / w, k, STRING);
  for (let i = back; i <= at + 3; i += 0.4) T(i, 0, ST.d, 1.2);
  for (let i = -3; i <= -1; i += 0.4) T(i, 1.6, ST.d);
}
const axeHead = (T, i0, i1, reach) => {
  for (let i = i0; i <= i1; i += 0.4) {
    const u = (i - i0) / (i1 - i0), w = reach * (0.45 + 0.55 * Math.sin(u * Math.PI));
    for (let k = 0.8; k <= w; k += 0.4) T(i, -k, k > w - 1.2 ? ST.hi : k > w * 0.5 ? ST.a : ST.b);
  }
};
// the 5e weapons; two: where the second hand holds a two-handed grip (along the handle from the first)
const WEAPONS = {
  longsword: { two: -4.4, draw(T, q) { handle(T, q.two ? -6 : -2.6, 2.2, ST.grip, ST.gripD); crossguard(T, 2.6, 4.2); blade(T, 3.2, 23, 2); } },
  shortsword: { draw(T) { handle(T, -2.4, 2, ST.grip, ST.gripD); crossguard(T, 2.4, 3.2); blade(T, 3, 15, 1.8); } },
  scimitar: { draw(T) { handle(T, -2.4, 2, ST.grip, ST.gripD); crossguard(T, 2.4, 3); blade(T, 3, 17, 1.9, 3.5); } },
  rapier: { draw(T) { handle(T, -2.4, 2, ST.grip, ST.gripD); for (let k = -2.8; k <= 2.8; k += 0.4) { T(2.4, k, ST.gold); T(1.6, k * 0.8, ST.goldD); } blade(T, 3, 24, 0.8); } },
  dagger: { draw(T) { handle(T, -2.4, 1.8, ST.grip, ST.gripD); for (let k = -2.6; k <= 2.6; k += 0.4) T(2.2, k, ST.goldD); blade(T, 2.6, 10, 1.3); } },
  greatsword: { two: -4.8, draw(T) { handle(T, -7.2, 2.2, ST.grip, ST.gripD); crossguard(T, 2.6, 6.4); blade(T, 3.2, 31, 3); for (let i = 4; i <= 28; i += 0.4) T(i, 0, ST.b); } },
  handaxe: { draw(T) { handle(T, -3, 10, ST.wood, ST.woodD, 0.7); axeHead(T, 6.5, 11, 4.2); } },
  battleaxe: { two: -6, draw(T) { handle(T, -6, 18, ST.wood, ST.woodD, 0.75); axeHead(T, 12, 19, 6.5); for (let k = 0.4; k <= 2.4; k += 0.4) T(16, k, ST.d); } },
  greataxe: { two: -9, draw(T) { handle(T, -12, 28, ST.wood, ST.woodD, 0.8); axeHead(T, 19, 29, 8.5); for (let i = 21; i <= 27; i += 0.4) for (let k = 0.8; k <= 4.5 - Math.abs(i - 24) * 0.7; k += 0.4) T(i, k, ST.b); } },
  mace: { draw(T) {
    handle(T, -2.6, 11, ST.grip, ST.gripD, 0.7);
    for (let i = 10; i <= 16; i += 0.4) for (let k = -2.6; k <= 2.6; k += 0.4) { const r = Math.hypot(i - 13, k); if (r < 2.9) T(i, k, r > 2.1 ? ST.d : k < -0.6 ? ST.hi : ST.b); }
    for (const k of [-3.2, 3.2]) for (let i = 11.5; i <= 14.5; i += 0.4) T(i, k, ST.a);
  } },
  warhammer: { two: -5, draw(T) { handle(T, -4, 14, ST.wood, ST.woodD, 0.7); for (let i = 13; i <= 17.5; i += 0.4) for (let k = -5; k <= 3; k += 0.4) T(i, k, k < -3.8 ? ST.a : i < 13.6 ? ST.hi : i > 17 ? ST.d : ST.b); } },
  maul: { two: -7, draw(T) {
    for (const lift of [-0.8, 0, 0.8]) for (let i = -10; i <= 18; i += 0.4) for (let k = -0.8; k <= 0.81; k += 0.4) T(i, k, k > 0.1 ? ST.woodD : ST.wood, lift);
    for (let i = 18; i <= 27; i += 0.4) for (let k = -7; k <= 7; k += 0.4) { const c = Math.abs(k) > 5.6 ? (k < 0 ? ST.a : ST.d) : i < 19.6 ? ST.hi : i > 25.6 ? ST.d : ST.b; T(i, k, c, 3.5); T(i, k, c, -3.5); }
  } },
  greatclub: { two: -6, draw(T) {
    for (let i = -8; i <= 26; i += 0.4) {
      const u = (i + 8) / 34, r = 0.8 + u * u * 3.4 + (Math.sin(i * 1.3) > 0.7 ? 0.5 : 0);
      for (let k = -r; k <= r + 0.01; k += 0.4) T(i, k, k < -r * 0.5 ? ST.wood : k > r * 0.5 ? ST.woodD : u > 0.5 && ((i * 2.5 + k) | 0) % 7 === 0 ? ST.woodD : ST.wood);
    }
    for (const [i, k] of [[17, -2], [21, 1.6], [24, -1.4]]) T(i, k, ST.hi);
  } },
  quarterstaff: { two: -8, draw(T) { handle(T, -16, 24, ST.wood, ST.woodD, 0.75); for (const e of [-16, 24]) for (let i = e - 1.2; i <= e + 1.2; i += 0.4) for (let k = -1; k <= 1; k += 0.4) T(i, k, ST.gold); } },
  spear: { two: -12, draw(T) { handle(T, -18, 36, ST.wood, ST.woodD, 0.5); blade(T, 36, 11, 2); for (let k = -2.4; k <= 2.4; k += 0.4) T(36, k, ST.goldD); } },
  shortbow: { draw(T) { bow(T, 13); } },
  longbow: { draw(T) { bow(T, 18); } },
  handxbow: { draw(T) { crossbow(T, 7, 6); } },
  lightxbow: { draw(T) { crossbow(T, 11, 8); } },
  heavyxbow: { draw(T) { crossbow(T, 14, 10); } },
  sling: { draw(T) {
    for (const s0 of [-1.6, 1.6]) for (let i = -12; i <= 4; i += 0.4) T(i, (s0 * (i + 12)) / 16, STRING);
    for (let i = 3; i <= 8; i += 0.4) for (let k = -2.6; k <= 2.6; k += 0.4) if (Math.hypot((i - 5.5) / 2.6, k / 2.6) <= 1) T(i, k, k > 0.8 ? ST.woodD : ST.grip);
  } },
  dart: { draw(T) {
    for (let i = -7; i <= 6; i += 0.4) T(i, 0, ST.d);
    blade(T, 6, 4, 0.9);
    for (let i = -8; i <= -4; i += 0.4) for (const k of [-1.2, -0.8, 0.8, 1.2]) T(i, k * (1 - (i + 8) / 8), FLETCH);
  } },
  javelin: { draw(T) { handle(T, -14, 22, ST.wood, ST.woodD, 0.45); blade(T, 22, 7, 1.4); } },
  claws: { draw(T) { for (const q0 of [-2.4, 0, 2.4]) for (let i = 2; i <= 8; i += 0.4) { const u = (i - 2) / 6; T(i, q0 + u * u * 1.8, u > 0.55 ? ST.hi : ST.a); } } },
  // gathering tools (the hero works a node with these on a gathering trip; scene.js)
  pickaxe: { two: -5, draw(T) {
    handle(T, -7, 12, ST.wood, ST.woodD, 0.6);
    for (let k = -7; k <= 7; k += 0.4) { const i = 12.5 - k * k * 0.07, tip = Math.abs(k) > 5.6; T(i, k, tip ? ST.hi : ST.b); T(i + 0.8, k * 0.95, tip ? ST.a : ST.d); }
  } },
  woodaxe: { two: -5, draw(T) { handle(T, -7, 14, ST.wood, ST.woodD, 0.6); axeHead(T, 9.5, 14.5, 5.5); } },
  sickle: { draw(T) {
    handle(T, -2.6, 3, ST.grip, ST.gripD, 0.7);
    for (let a = 0; a <= 2.7; a += 0.08) { const i = 3 + 5.5 * Math.sin(a), k = -(5.5 - 5.5 * Math.cos(a)); T(i, k, ST.a); T(i - 0.4 * Math.sin(a), k + 0.6, ST.d); }
  } },
  skinknife: { draw(T) { handle(T, -2.4, 1.6, ST.grip, ST.gripD); blade(T, 2, 6, 1.4, 1.2); } },
  rod: { draw(T) { handle(T, -5, 30, ST.wood, ST.woodD, 0.4); for (let k = 0.8; k <= 2; k += 0.4) T(-1.5, k, ST.d); } },
  // a shield on the far arm: an upright oval facing us, held at the fist (axis up, side across)
  shield: { across: true, draw(T, q) {
    const wood = q.shieldWood, em = q.emblem;
    const W1 = hexToInt('#a8703e'), W2 = hexToInt('#8a5a32'), W3 = hexToInt('#6a4426');
    for (let i = -7.2; i <= 7.2; i += 0.4) for (let k = -4.8; k <= 4.8; k += 0.4) {
      const r = Math.hypot(i / 7.2, k / 4.8); if (r > 1) continue;
      const body = wood ? (k < -1.5 ? W1 : k > 2 ? W3 : W2) : k < -1.5 ? ST.a : k > 2 ? ST.d : ST.b;
      const c = r > 0.8 ? (k < -1 ? ST.a : k > 1.5 ? ST.d : ST.b) : r < 0.24 ? (r < 0.12 ? ST.hi : ST.gold) : Math.abs(k) < 0.9 || Math.abs(i + 1.5) < 0.9 ? em : body;
      T(i, k, c, -2.2);
    }
  } },
};
export const WEAPON_NAMES = Object.keys(WEAPONS);

// ---- finishing: light bands, materials, lines, outline
// a material: a ramp and a pattern ('chain' | 'scale' | 'studs' | 'splint' | 'fur' | 'slit' | '')
const mat = (base, pat = '') => ({ ramp: rampOf(base), pat });
const STUD = hexToInt('#d8b060');
// light to a step: 4 highlight (thin), 3 lit, 2 base, 1 shade, 0 deep shade
const stepOf = (lit) => (lit > 0.93 ? 4 : lit > 0.78 ? 3 : lit > 0.4 ? 2 : lit > 0.06 ? 1 : 0);
function shadeOf(i, p, s, L) {
  const m = L.parts[p] || L.parts.default, x = wx[i], y = wy[i];
  let t = s;
  switch (m.pat) {
    case 'chain': if (((x + y) & 1) === 0) t -= 1; break;
    case 'scale': if (y % 3 === 0 || ((x + (Math.floor(y / 3) & 1) * 2) % 4 === 0 && y % 3 === 1)) t -= 1; break;
    case 'splint': if (y % 2 === 0) t -= 1; break;
    case 'fur': if ((x * 7 + y * 3) % 5 === 0) t -= 1; else if ((x * 3 + y * 5) % 7 === 0) t += 1; break;
    case 'studs': if (x % 3 === 0 && y % 3 === 0) return STUD; break;
    case 'slit': if (Math.abs(y - L.slitY) < 0.6) return INK; break;
    default: break;
  }
  return m.ramp[clamp(t, 0, 4)];
}
function finish(S, L) {
  // 1. a step per pixel; far limbs one darker, joints one darker
  const step = new Map();
  for (const i of used) if (kind[i] !== 2) step.set(i, clamp(stepOf(light[i]) - (FAR.has(part[i]) ? 1 : 0) - (kind[i] === 1 ? 1 : 0), 0, 4));
  // 2. tidy: a lone pixel whose step no neighbour of its part shares takes the commonest neighbouring step
  const tidy = [];
  for (const [i, s] of step) {
    const count = [0, 0, 0, 0, 0];
    let alone = true, any = false;
    for (const j of [i - 1, i + 1, i - BW, i + BW]) {
      if (part[j] !== part[i] || !step.has(j)) continue;
      any = true; const u = step.get(j); count[u]++; if (u === s) alone = false;
    }
    if (alone && any) tidy.push([i, count.indexOf(Math.max(...count))]);
  }
  for (const [i, s] of tidy) step.set(i, s);
  // 3. the highlight step only where it touches lit pixels of its part (no stray white specks)
  for (const [i, s] of step) if (s === 4 && ![i - 1, i + 1, i - BW, i + BW].some((j) => part[j] === part[i] && step.get(j) >= 3)) step.set(i, 3);
  L.slitY = Math.round(pt(S.head, [0, 0.1 * S.m.hs, 0])[1]);
  for (const [i, s] of step) col[i] = shadeOf(i, part[i], s, L);
  // 4. the eye: one dark pixel on the face, if the face shows
  if (!L.noEyes) {
    const e = pt(S.head, [2.2 * S.m.hs, 0.1 * S.m.hs, 0.9 * S.m.hs]), i = (CY - Math.round(e[1])) * BW + (CX + Math.round(e[0]));
    if (part[i] === PART.face || part[i] === PART.snout) col[i] = L.eyeColor || INK;
  }
  // 5. lines: where a part lies in front of another, the farther pixel takes that part's darkest step
  //    (ink where the gap is deep or a weapon is involved); one material meeting itself (a mail coat over arm and
  //    chest) gets no line unless it is well in front
  const lines = new Map();
  const matOf = (p) => L.parts[p] || L.parts.default;
  for (const i of used) for (const j of [i + 1, i + BW]) {
    if (part[j] === 0 || part[j] === part[i]) continue;
    const far = depth[i] < depth[j] ? i : j, gap = Math.abs(depth[i] - depth[j]), flat = kind[i] === 2 || kind[j] === 2;
    if (kind[far] === 2 && gap < 1) continue;
    if (flat || gap > 2.2) lines.set(far, INK);
    else if (matOf(part[i]) !== matOf(part[j]) && !lines.has(far)) lines.set(far, kind[far] === 2 ? INK : matOf(part[far]).ramp[0]);
  }
  for (const [i, c] of lines) col[i] = c;
  // 6. outline, selective: ink on the shadow side and below; on the lit upper left, the edge pixel's own darkest step
  const ring = new Map();
  for (const i of used) for (const j of [i - 1, i + 1, i - BW, i + BW]) {
    if (part[j] !== 0 || ring.has(j)) continue;
    const litSide = (j === i - 1 || j === i - BW) && kind[i] !== 2 && step.get(i) >= 3;
    ring.set(j, litSide ? (matOf(part[i]).ramp[0]) : INK);
  }
  for (const [j, c] of ring) if (c === INK) continue; else for (const i of [j + 1, j + BW]) if (part[i] && kind[i] === 2) ring.set(j, INK);
  // 7. out, feet at (0, 0), y down
  const n = used.length + ring.size;
  const out = { n, xs: new Int16Array(n), ys: new Int16Array(n), color: new Uint32Array(n), glow: new Uint8Array(n), x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, hand: null, head: null, chest: null };
  let k = 0;
  const emit = (i, c, gl) => {
    const x = (i % BW) - CX, y = ((i / BW) | 0) - CY;
    out.xs[k] = x; out.ys[k] = y; out.color[k] = c; out.glow[k] = gl; k++;
    out.x0 = Math.min(out.x0, x); out.x1 = Math.max(out.x1, x); out.y0 = Math.min(out.y0, y); out.y1 = Math.max(out.y1, y);
  };
  for (const i of used) emit(i, col[i], glow[i]);
  for (const [j, c] of ring) emit(j, c, 0);
  const scr = (v) => [Math.round(v[0]), -Math.round(v[1])];
  out.hand = scr(S.armN.end); out.head = scr(S.head.at); out.chest = scr(S.chest.at);
  let best = -1;
  for (const i of used) if (part[i] === PART.weapon) {
    const x = (i % BW) - CX, y = ((i / BW) | 0) - CY, d = (x - out.hand[0]) ** 2 + (y - out.hand[1]) ** 2;
    if (d > best) { best = d; out.tip = [x, y]; }
  }
  for (const i of used) { part[i] = 0; glow[i] = 0; }
  used.length = 0;
  return out;
}

function render(pose, L) {
  const m = measure(L.body);
  const S = skeleton(fitPose(pose, L.body), m), q = S.q, whole = (q.yaw ?? 0) + (q.face === -1 ? Math.PI : 0);
  if (whole) turnWhole(S, whole);
  const inAir = (q.y ?? 0) < -0.5;
  pen.floor = !inAir; pen.weaponFloor = !inAir;
  drawFigure(S, L);
  pen.floor = false;
  if (S.W) { ST = STEELS[L.weaponRarity || 0]; pen.glow = L.weaponGlow || 0; S.W.draw(gripPen(S.armN.end, S.axis, S.across, PART.weapon), q); pen.glow = 0; }
  if (S.OW) {
    ST = STEELS[L.shieldRarity || 0];
    const sb = q.sb ?? Math.PI, isShield = q.offWeapon === 'shield';
    let ax = isShield ? [0, 1, 0] : [Math.cos(sb), -Math.sin(sb), 0], sd = isShield ? [1, 0, 0] : [-Math.sin(sb), -Math.cos(sb), 0];
    if (whole) { const F = yaw(whole); ax = apply(F, ax); sd = apply(F, sd); }
    S.OW.draw(gripPen(S.armF.end, ax, sd, PART.offWeapon), { ...q, emblem: L.emblem, shieldWood: L.shieldWood });
  }
  pen.weaponFloor = false;
  return finish(S, L);
}

const CACHE = new Map();
const poseKey = (p) => {
  let s = (p.y ?? 0) < -0.5 ? 'air,' : '';
  for (const k of Object.keys(p).sort()) {
    const v = p[k];
    if (v === undefined || k === 'x' || k === 'y') continue;
    const fine = k === 'sa' || k === 'sb' || k === 'wl' || k === 'yaw' || k === 'turn';
    s += k + (typeof v === 'number' ? Math.round(fine ? v * 20 : v) : v) + ',';
  }
  return s;
};
/** The pixels of a pose in a look: { n, xs, ys, color, glow, x0.., hand, head, chest, tip }, feet at (0, 0), y down. */
export function posed(pose, L) {
  const key = L.key + '|' + poseKey(pose);
  let r = CACHE.get(key);
  if (!r) { if (CACHE.size > 4000) CACHE.clear(); CACHE.set(key, (r = render(pose, L))); }
  return r;
}

// ---- looks: race, class and gear to a material per part (the game's own look data)
const RARITY_GLOW = ['', '', '', '#c065ff', '#ffa62b'];
const RACE_LOOK = {
  human: { skin: '#e8b48a', hair: '#5a3a22', feat: { hair: 'short' } },
  dwarf: { skin: '#e0a882', hair: '#a0522d', feat: { hair: 'short', beard: 'long' } },
  elf: { skin: '#f2d2b0', hair: '#e8d68a', feat: { hair: 'long', ears: true } },
  halfling: { skin: '#e8b890', hair: '#6b3e1e', feat: { hair: 'curly' } },
  gnome: { skin: '#f0c0a0', hair: '#e8e8f0', feat: { hair: 'curly', nose: true, beard: 'short' } },
  halforc: { skin: '#8aa070', hair: '#262626', feat: { hair: 'mohawk', tusks: true } },
  tiefling: { skin: '#c0504a', hair: '#2a1a3a', feat: { hair: 'long', horns: true, tail: 'thin' }, eye: '#ffd84a', horn: '#3a2a2a' },
  dragonborn: { skin: '#c8302a', hair: null, feat: { snout: true, tail: 'thick' }, eye: '#ffd84a', horn: '#e8dcc0' },
};
const CLASS_CLOTH = { fighter: '#3a5fa8', rogue: '#3a4a3a', wizard: '#5b3aa0', barbarian: '#7a4a2a' };
const ARMOR_LOOK = {
  padded: { kind: 'cloth', color: '#b8a888', pat: '' }, leather: { kind: 'leather', color: '#7a4a2a', pat: '' }, studded: { kind: 'leather', color: '#6a3e22', pat: 'studs' },
  hide: { kind: 'leather', color: '#8a7050', pat: 'fur' }, chainshirt: { kind: 'chain', color: '#9aa4b8', pat: 'chain' }, scale: { kind: 'scale', color: '#9aa0a8', pat: 'scale' },
  breastplate: { kind: 'plate', color: '#b8c2d4', pat: '', chestOnly: true }, halfplate: { kind: 'plate', color: '#b8c2d4', pat: '', half: true },
  ringmail: { kind: 'chain', color: '#8a8a90', pat: 'scale', heavy: true }, chainmail: { kind: 'chain', color: '#a4adc0', pat: 'chain', heavy: true },
  splint: { kind: 'plate', color: '#a8b0bc', pat: 'splint', heavy: true }, plate: { kind: 'plate', color: '#c8d2e2', pat: '', heavy: true, full: true },
};
const TINT = [null, '#5fd35f', '#4f9dff', '#c065ff', '#ffa62b'];
const tinted = (base, rarity, k = 0.22) => (!rarity || !TINT[rarity] ? base : toHex(blend(hexToInt(base), hexToInt(TINT[rarity]), rarity >= 4 ? 0.45 : k)));

/**
 * spec: { race, sub, cls, skin?, hair?, gear: { weapon: {base, rarity}, offhand, armor, helm, boots, ring, amulet } }
 * or a monster preset: { monster: 'goblin'|'hobgoblin'|'bugbear'|'skeleton'|'zombie'|'ghoul'|'ogre'|'boneking'|'bullywug', tint }
 */
export function buildLook(spec) {
  if (spec.monster) return monsterLook(spec);
  const race = spec.race || 'human', rl = RACE_LOOK[race];
  let skin = spec.skin || rl.skin;
  if (race === 'dragonborn' && spec.scale) skin = spec.scale;
  const hair = spec.hair || rl.hair || skin, g = spec.gear || {}, cloth = CLASS_CLOTH[spec.cls] || '#5a5a6a';
  const P = {}, set = (parts, m) => { for (const p of parts) P[p] = m; };
  const SK = mat(skin), HR = mat(hair), CL = mat(cloth);
  // a tunic over trousers, skin at the hands and face
  set([PART.face, PART.neck, PART.handN, PART.handF, PART.ears, PART.nose], SK);
  set([PART.head, PART.hair, PART.beard], HR);
  set([PART.chest, PART.waist, PART.upperN, PART.upperF, PART.elbowN, PART.elbowF, PART.foreN, PART.foreF, PART.skirt], CL);
  set([PART.pelvis], mat('#5a3a20'));
  set([PART.thighN, PART.thighF, PART.kneeN, PART.kneeF, PART.shinN, PART.shinF], mat(spec.cls === 'wizard' ? cloth : '#4a3a30'));
  set([PART.footN, PART.footF], mat('#3a2a20'));
  set([PART.tail, PART.snout], SK);
  set([PART.horns], mat(rl.horn || '#3a2a2a'));
  set([PART.tusks], mat('#f0ead8'));
  let robe = false;
  if (spec.cls === 'barbarian' && !g.armor) {
    set([PART.chest, PART.waist, PART.upperN, PART.upperF, PART.elbowN, PART.elbowF, PART.foreN, PART.foreF], SK);
    set([PART.pelvis], mat('#8a6a4a', 'fur'));
  }
  if (spec.cls === 'wizard' && !g.armor) robe = true;
  if (race === 'dragonborn') set([PART.head, PART.hair, PART.face], SK);
  const A = g.armor && ARMOR_LOOK[g.armor.base];
  if (A) {
    const r = g.armor.rarity || 0, AM = mat(tinted(A.color, r), A.pat);
    set([PART.chest, PART.waist], AM);
    if (!A.chestOnly) set([PART.upperN, PART.upperF], AM);
    if (A.heavy || A.half) set([PART.pelvis, PART.thighN, PART.thighF], AM);
    if (A.heavy) set([PART.elbowN, PART.elbowF, PART.foreN, PART.foreF, PART.kneeN, PART.kneeF], AM);
    if (A.full) set([PART.shinN, PART.shinF, PART.handN, PART.handF], AM);
    if (A.kind === 'leather' || A.kind === 'cloth') set([PART.pelvis], mat(tinted('#4a2e18', r)));
  }
  const hm = g.helm && g.helm.base;
  if (hm) {
    const r = g.helm.rarity || 0, metal = mat(tinted('#b8c2d4', r));
    if (hm === 'hood') set([PART.head, PART.hair], mat(tinted('#3a3048', r)));
    else if (hm === 'cap') set([PART.head], mat(tinted('#7a4a2a', r)));
    else if (hm === 'helm' || hm === 'horned') { set([PART.head], metal); set([PART.crest], hm === 'horned' ? mat('#e8dcc0') : mat(tinted('#c8302a', r))); }
    else if (hm === 'greathelm') { set([PART.head, PART.hair, PART.beard], metal); set([PART.face], mat(tinted('#b8c2d4', r), 'slit')); set([PART.crest], mat(tinted('#c8302a', r))); }
    else if (hm === 'circlet') set([PART.crown], mat(tinted('#ffd84a', r)));
  }
  if (g.boots) {
    const r = g.boots.rarity || 0;
    set([PART.footN, PART.footF], mat(tinted(A && A.full ? '#a8b2c4' : '#5a3a22', r)));
    if (!(A && A.full)) set([PART.shinN, PART.shinF], mat(tinted('#6a4428', r)));
  }
  P.default = P[PART.chest];
  P[PART.amulet] = mat(g.amulet ? RARITY_GLOW[g.amulet.rarity] || '#ffd84a' : '#ffd84a');
  P[PART.ring] = mat(g.ring ? TINT[g.ring.rarity] || '#ffd84a' : '#ffd84a');
  P[PART.crown] = P[PART.crown] || mat('#ffd84a');
  P[PART.eyes] = mat('#ff3b3b');
  const feat = { ...rl.feat };
  if (hm === 'greathelm' || hm === 'hood' || hm === 'helm' || hm === 'horned' || hm === 'cap') feat.hair = hm === 'hood' ? null : feat.hair === 'long' ? 'long' : null;
  if (hm === 'greathelm') { feat.ears = false; feat.nose = false; feat.tusks = false; if (feat.beard) feat.beard = null; }
  if (hm && feat.horns && hm !== 'circlet') feat.horns = hm === 'hood' ? feat.horns : false;
  const wr = g.weapon ? g.weapon.rarity || 0 : 0;
  const look = {
    body: BODIES[race] || BODIES.human, parts: P, features: feat, helm: hm, robe, crown: hm === 'circlet',
    amulet: g.amulet ? { glow: g.amulet.rarity >= 3 ? g.amulet.rarity : 0 } : null,
    ring: g.ring ? { glow: g.ring.rarity >= 3 ? g.ring.rarity : 0 } : null,
    weaponRarity: wr, weaponGlow: wr >= 3 ? wr : 0,
    shieldRarity: g.offhand ? g.offhand.rarity || 0 : 0, shieldWood: g.offhand ? (g.offhand.rarity || 0) < 2 : false,
    emblem: hexToInt(g.offhand ? TINT[g.offhand.rarity] || '#c8302a' : '#c8302a'),
    eyeColor: rl.eye ? hexToInt(rl.eye) : null, noEyes: hm === 'greathelm',
  };
  look.key = 'h2:' + JSON.stringify([race, spec.sub, spec.cls, skin, hair, g.weapon && [g.weapon.base, wr], g.offhand && g.offhand.rarity, g.armor && [g.armor.base, g.armor.rarity], g.helm && [g.helm.base, g.helm.rarity], g.boots && g.boots.rarity, g.ring && g.ring.rarity, g.amulet && g.amulet.rarity]);
  return look;
}
// the light each glow level gives off
export const GLOW_COLORS = { 3: hexToInt('#a050ff'), 4: hexToInt('#ffa020') };

function monsterLook(spec) {
  const P = {}, set = (parts, m) => { for (const p of parts) P[p] = m; }, all = Object.values(PART);
  const kind = spec.monster, tint = spec.tint || 0;
  let feat = {}, helm = null, crown = false, robe = false, eye = null, noEyes = false;
  if (kind === 'goblin') {
    const skin = ['#7fae4a', '#a0703a', '#6a8a9a', '#a03a3a'][tint % 4];
    set(all, mat(skin)); set([PART.chest, PART.waist, PART.pelvis, PART.thighN, PART.thighF], mat('#6a4428'));
    feat = { goblinEars: true, nose: true }; eye = '#ffe14a';
  } else if (kind === 'bullywug') {
    set(all, mat('#5a7a3e')); set([PART.waist, PART.pelvis, PART.thighN, PART.thighF], mat('#7a6a3a'));
    eye = '#ffcf3a';
  } else if (kind === 'skeleton' || kind === 'boneking') {
    set(all, mat(['#e8e4d8', '#f0d8b0', '#d8d8e8', '#d0d0e8'][tint % 4])); feat = { skull: true }; noEyes = true;
    P[PART.eyes] = mat(kind === 'boneking' ? '#b040ff' : tint === 3 ? '#4af0ff' : '#ff3b3b');
    if (kind === 'boneking') {
      robe = true; crown = true;
      set([PART.chest, PART.waist, PART.pelvis, PART.skirt, PART.upperN, PART.upperF], mat(['#5a2a7a', '#5a2a7a', '#5a2a7a', '#1a5a3a'][tint % 4]));
      set([PART.crown], mat('#ffd84a'));
    }
  } else if (kind === 'hobgoblin') {
    const skin = ['#c8603a', '#b8502a', '#a06a6a', '#c04a3a'][tint % 4];
    set(all, mat(skin)); set([PART.chest, PART.waist, PART.upperN, PART.upperF], mat('#8a8a94', 'chain'));
    set([PART.pelvis, PART.thighN, PART.thighF], mat('#5a3a2a')); helm = 'helm'; set([PART.crest], mat('#c8302a'));
    feat = { goblinEars: true, nose: true }; eye = '#ffd23a';
  } else if (kind === 'bugbear') {
    const fur = ['#8a6a3a', '#6a4a2a', '#7a7a6a', '#7a3a2a'][tint % 4];
    set(all, mat(fur, 'fur')); set([PART.chest, PART.waist, PART.pelvis], mat('#4a3a2a', 'studs'));
    feat = { goblinEars: true, nose: true, hair: 'long', beard: 'long' }; eye = '#ffe14a';
  } else if (kind === 'zombie') {
    set(all, mat(['#8a9a6a', '#9a8a6a', '#7a8a9a', '#9a6a6a'][tint % 4])); set([PART.chest, PART.waist, PART.pelvis, PART.thighN, PART.thighF], mat('#5a5040', 'slit'));
    feat = { hair: 'long' }; set([PART.hair], mat('#3a3428')); eye = '#e0e0a0';
  } else if (kind === 'ghoul') {
    set(all, mat(['#9aa0a8', '#a89a8a', '#8a9ab0', '#a08a9a'][tint % 4])); set([PART.pelvis], mat('#3a3030', 'slit')); feat = { ears: true }; eye = '#ff4a4a';
  } else if (kind === 'ogre') {
    set(all, mat(['#8aa05a', '#a06a4a', '#6a7a9a', '#a04040'][tint % 4])); set([PART.pelvis, PART.thighN, PART.thighF], mat('#6b4226', 'fur')); set([PART.waist], mat('#4a2d18'));
    feat = { tusks: true, hair: 'mohawk' }; set([PART.tusks], mat('#f0ead8')); set([PART.hair], mat('#2a2a2a')); eye = '#ffd23a';
  }
  P.default = P[PART.chest];
  return { body: BODIES[kind], parts: P, features: feat, helm, robe, crown, amulet: null, ring: null, weaponRarity: 0, weaponGlow: kind === 'boneking' ? 3 : 0,
    shieldRarity: 0, emblem: hexToInt('#c8302a'), eyeColor: eye ? hexToInt(eye) : null, noEyes, key: 'h2m:' + kind + ':' + tint };
}

// ---- into the scene's frame
/** Draw posed pixels r into frame f ({w, h, color, light}) with the feet at (x, y). flip mirrors it (faces left).
 *  opts: flash {color, amount}, alpha, rotate (radians), glowT (seconds, for glowing gear). */
export function drawPosed(f, r, x, y, flip, opts = {}) {
  const W = f.w, H = f.h, out = f.color, lt = f.light, a = opts.alpha ?? 1, flash = opts.flash, rot = opts.rotate || 0;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < r.n; i++) {
    let px = flip ? -r.xs[i] : r.xs[i], py = r.ys[i];
    if (rot) { const rx = px * cr - py * sr, ry = px * sr + py * cr; px = Math.round(rx); py = Math.round(ry); }
    const X = Math.round(x + px), Y = Math.round(y + py);
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    if (a < 0.5 && (X + Y) & 1) continue;   // fading out: every other pixel
    let c = r.color[i];
    if (flash) c = blend(c, flash.color, flash.amount);
    out[Y * W + X] = c;
    const gc = r.glow[i] && GLOW_COLORS[r.glow[i]];
    if (gc && opts.glowT !== undefined) {
      const k = (0.35 + 0.25 * Math.sin(opts.glowT * 5 + i * 0.3)) * 0.5;
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = (Y + dy) * W + (X + dx);
        if (j < 0 || j >= W * H) continue;
        const l = lt[j];
        lt[j] = pack(Math.min(255, R_(l) + R_(gc) * k), Math.min(255, G_(l) + G_(gc) * k), Math.min(255, B_(l) + B_(gc) * k));
      }
    }
  }
}

/** The figure as an effect target (mask and anchor points), so effects that wrap a character wrap this one. */
export function actorOf(r, flip = false) {
  const key = flip ? '_actorF' : '_actor';
  if (r[key]) return r[key];
  const x0 = flip ? -r.x1 : r.x0, w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1, data = new Uint8Array(w * h), pixels = new Uint32Array(w * h);
  for (let i = 0; i < r.n; i++) { const x = (flip ? -r.xs[i] : r.xs[i]) - x0, y = r.ys[i] - r.y0; data[y * w + x] = 1; pixels[y * w + x] = r.color[i]; }
  const fl = (p) => [flip ? -p[0] : p[0], p[1]];
  return (r[key] = { mask: { w, h, data }, pixels, x: x0, y: r.y0, w, h, k: 2, head: [fl(r.head)[0], r.y0], chest: fl(r.chest) });
}

/** An item picture of a weapon or shield, as an image URL (for the gear screens). size: the picture's side in px. */
const ICONS = new Map();
export function weaponIcon(base, rarity = 0, size = 24) {
  const key = base + ':' + rarity + ':' + size;
  if (ICONS.has(key)) return ICONS.get(key);
  const W = WEAPONS[base] || WEAPONS.longsword, isShield = base === 'shield';
  ST = STEELS[rarity] || STEELS[0];
  const a = isShield ? Math.PI / 2 : Math.PI / 4;
  pen.weaponFloor = false; pen.glow = 0;
  W.draw(gripPen([0, 0, 0], isShield ? [0, 1, 0] : [Math.cos(a), Math.sin(a), 0], isShield ? [1, 0, 0] : [-Math.sin(a), Math.cos(a), 0], PART.weapon),
    { two: true, emblem: hexToInt(TINT[rarity] || '#c8302a'), shieldWood: rarity < 2 });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const i of used) { const x = i % BW, y = (i / BW) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 3, h = y1 - y0 + 3, px = new Uint32Array(w * h);
  for (const i of used) px[(((i / BW) | 0) - y0 + 1) * w + (i % BW) - x0 + 1] = col[i];
  const filled = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x] && px[y * w + x] !== INK;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!px[y * w + x] && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) px[y * w + x] = INK;
  for (const i of used) part[i] = 0;
  used.length = 0;
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const g = c.getContext('2d'), im = g.createImageData(w, h);
  new Uint32Array(im.data.buffer).set(px);
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; tmp.getContext('2d').putImageData(im, 0, 0);
  const s = Math.min(Math.max(1, Math.floor(size / Math.max(w, h))), size / Math.max(w, h));
  g.imageSmoothingEnabled = false;
  g.drawImage(tmp, Math.round((size - w * s) / 2), Math.round((size - h * s) / 2), Math.round(w * s), Math.round(h * s));
  const url = c.toDataURL();
  ICONS.set(key, url);
  return url;
}
