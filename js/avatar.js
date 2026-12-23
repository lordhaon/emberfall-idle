// Emberfall Idle — the hero (and humanoid monsters), drawn by pixelfx's 3D skeleton.
// This is a fork of pixelfx/core/rig.js (MIT, Copyright (c) 2026 Patch; see pixelfx/NOTICE.md) with:
//   - bodies: each race has its own proportions (leg length, torso, girth, head size), and poses are scaled to fit;
//   - looks: every body part gets a material (skin, hair, cloth, leather, chain, scale, plate, fur...) from the
//     race, the class and the gear worn, so armor, helm, boots, ring, amulet, shield and weapon all show;
//   - race features (beard, ears, horns, tusks, snout, tail), and the 5e weapon set plus shields.
// A pose is the same data pixelfx uses (hands, feet, lean, crouch, weapon angle...), so its acts drive this body too.

import { hex, mix, rgb, red, green, blue } from '../pixelfx/core/color.js';

const DEG = Math.PI / 180;
const C = (h) => hex(h) >>> 0;
const shade = (c, k) => rgb(Math.min(255, red(c) * k), Math.min(255, green(c) * k), Math.min(255, blue(c) * k)) >>> 0;
const rampOf = (base) => { const c = C(base); return [shade(c, 1.3), c, shade(c, 0.74), shade(c, 0.52)]; };
const INK = C('#0e0c14');

// ---- vectors and turns
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => mul(a, 1 / (len(a) || 1e-6));
const rotY = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const rotZ = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const mm = (A, B) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; };
const mv = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---- bodies
const BASE = {
  pelvis: 19.7, spine1: 2.8, spine2: 4.6, shoulderUp: 2.5, shoulderOut: 5.9, neckUp: 4.0, headUp: 3.1,
  hipDown: 1.1, hipOut: 2.8, thigh: 8.6, shin: 8.3, upper: 7.6, fore: 7.4, turn: 36 * DEG,
};
// leg, torso, arm: lengths; girth: how thick; head: head size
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
let M = { ...BASE }, BODY = BODIES.human, G = 1, GA = 1, HS = 1;
function setBody(b) {
  BODY = b; G = b.girth; GA = Math.sqrt(b.girth); HS = b.head;
  M = {
    pelvis: BASE.pelvis * b.leg, spine1: BASE.spine1 * b.torso, spine2: BASE.spine2 * b.torso, shoulderUp: BASE.shoulderUp * b.torso,
    shoulderOut: BASE.shoulderOut * b.girth, neckUp: BASE.neckUp * b.torso, headUp: BASE.headUp * b.head, hipDown: BASE.hipDown * b.leg,
    hipOut: BASE.hipOut * b.girth, thigh: BASE.thigh * b.leg, shin: BASE.shin * b.leg, upper: BASE.upper * b.arm, fore: BASE.fore * b.arm, turn: BASE.turn,
  };
}
const shoulderH = (b) => BASE.pelvis * b.leg + (BASE.spine1 + BASE.spine2 + BASE.shoulderUp) * b.torso;
const HUMAN_SH = shoulderH(BODIES.human);
/** A pose made for a human, scaled to this body: hands by shoulder height and arm length, feet by leg length. */
export function fitPose(pose, b) {
  const ku = shoulderH(b) / HUMAN_SH, ka = b.arm, kl = b.leg, out = { ...pose };
  for (const k of ['fy', 'by']) if (typeof out[k] === 'number') out[k] *= ku;
  for (const k of ['fx', 'bx']) if (typeof out[k] === 'number') out[k] *= (ka + ku) / 2;
  for (const k of ['ffx', 'ffy', 'fbx', 'fby', 'crouch', 'x', 'y']) if (typeof out[k] === 'number') out[k] *= kl;
  return out;
}

export const STAND = { lean: 0, crouch: 0, yaw: 0, fx: -3, fy: -15, bx: 5, by: -15, ffx: -2, ffy: -4, fbx: 3, fby: -4 };

function ik(a, target, L1, L2, pole) {
  let to = sub(target, a), d = len(to);
  const reach = L1 + L2 - 0.02;
  if (d > reach) { to = mul(to, reach / d); d = reach; }
  const u = unit(to), along = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
  let v = sub(pole, mul(u, dot(pole, u)));
  v = len(v) < 1e-4 ? unit(cross(u, [0, 0, 1])) : unit(v);
  return { joint: add(a, add(mul(u, along), mul(v, h))), end: add(a, to), u, v };
}
const frame = (t, R) => ({ t, R });
function boneFrame(a, b, pole) {
  const x = unit(sub(b, a));
  let y = sub(pole, mul(x, dot(pole, x)));
  y = len(y) < 1e-4 ? unit(cross(x, [0, 0, 1])) : unit(y);
  const z = cross(x, y);
  return frame(a, [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]);
}

function solve(pose) {
  const q = { ...STAND, ...pose }, lean = q.lean, W = q.weapon && WEAPONS[q.weapon], OW = q.offWeapon && WEAPONS[q.offWeapon];
  const sa = q.sa ?? 0, wl = q.wl ?? 1, axisZ = Math.sqrt(Math.max(0, 1 - wl * wl)) * (q.wz ?? 1);
  const axis = [Math.cos(sa) * wl, -Math.sin(sa) * wl, axisZ], side = [-Math.sin(sa), -Math.cos(sa), 0];
  const two = !!(q.two && W), nearZ = q.fz ?? (two ? 3 : 4.5);
  const fwd = (q.fx - STAND.fx) / 24, farFwd = two ? 0 : (q.bx - STAND.bx) / 22;
  let turn = M.turn + (fwd >= 0 ? -44 * DEG * Math.min(1, fwd) : 28 * DEG * Math.min(1, -fwd * 1.8));
  turn += (farFwd > 0 ? 34 * DEG * Math.min(1, farFwd) : 0) + (q.twist ?? 0) * 4 * DEG;
  if (q.turn !== undefined) turn = q.turn;
  const hipTurn = M.turn + (turn - M.turn) * 0.45, tilt = Math.atan2(lean, 13);
  const Rp = mm(rotZ(-tilt * 0.25), rotY(-hipTurn)), Rc = mm(rotZ(-tilt), rotY(-turn));
  const ankleN = [q.ffx, -q.ffy - 1.8, q.fzz ?? 2.4 * G], ankleF = [q.fbx, -q.fby - 1.8, q.bzz ?? -2.4 * G];
  let pelvis = [lean * 0.2, M.pelvis - q.crouch, 0];
  const hipAt = (s) => add(pelvis, mv(Rp, [0, -M.hipDown, s * M.hipOut]));
  const maxLeg = (M.thigh + M.shin) * 0.995;
  for (const [s, a] of [[1, ankleN], [-1, ankleF]]) {
    const h = hipAt(s), dx = h[0] - a[0], dz = h[2] - a[2], flat = dx * dx + dz * dz;
    if (flat < maxLeg * maxLeg) {
      const top = a[1] + Math.sqrt(maxLeg * maxLeg - flat);
      if (h[1] > top) pelvis = [pelvis[0], pelvis[1] - (h[1] - top), pelvis[2]];
    }
  }
  const waist = add(pelvis, [Math.sin(tilt * 0.45) * M.spine1, Math.cos(tilt * 0.45) * M.spine1, 0]);
  const chest = add(waist, [Math.sin(tilt) * M.spine2, Math.cos(tilt) * M.spine2, 0]);
  const neck = add(chest, mv(Rc, [0, M.neckUp, 0]));
  const headTurn = M.turn * 0.9 + (turn - M.turn) * 0.35, nod = tilt * 0.35 + (q.hy ?? 0) * 7 * DEG, roll = (q.hx ?? 0) * 7 * DEG;
  const Rh = mm(rotZ(-nod - roll), rotY(-headTurn));
  const head = add(neck, mv(Rh, [0.15, M.headUp, 0]));
  const pick = (s, target) => {
    const base = add(chest, mv(Rc, [0, M.shoulderUp, s * M.shoulderOut])), to = sub(target, base), d = len(to);
    return add(base, mul(unit(to), Math.min(1.8, Math.max(0, d - 11) * 0.35)));
  };
  const nearT = [q.fx, -q.fy, nearZ];
  const farT = two ? [q.fx + axis[0] * W.two, -q.fy + axis[1] * W.two, nearZ + axis[2] * W.two] : [q.bx, -q.by, q.bz ?? (q.armsFront ? 5.5 : -4.5)];
  const sN = pick(1, nearT), sF = pick(-1, farT);
  const pole = (s, T, shoulder, hold) => {
    const up = clamp01((T[1] - shoulder[1] + 2) / 10);
    const base = [-0.55 + up * 1.1, -1 + up * 0.9, s * (0.45 + up * 0.5)];
    if (!hold) return base;
    const u = unit(sub(T, shoulder));
    let best = base, score = Infinity;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, x = unit(cross(u, [0.3, 1, 0.2])), y = cross(u, x), v = add(mul(x, Math.cos(a)), mul(y, Math.sin(a)));
      const A = ik(shoulder, T, M.upper, M.fore, v), f = unit(sub(A.end, A.joint));
      const cost = Math.abs(dot(f, hold)) * 0.7 + (1 - dot(unit(base), v)) * 0.55;
      if (cost < score) { score = cost; best = v; }
    }
    return best;
  };
  const holdN = W ? (W.across ? side : axis) : null, holdF = two ? (W.across ? side : axis) : OW ? [Math.cos(q.sb ?? Math.PI), -Math.sin(q.sb ?? Math.PI), 0] : null;
  const armN = ik(sN, nearT, M.upper, M.fore, pole(1, nearT, sN, holdN)), armF = ik(sF, farT, M.upper, M.fore, pole(-1, farT, sF, holdF));
  const kneePole = (s) => mv(Rp, [1, 0, s * 0.35]);
  const hipN = hipAt(1), hipF = hipAt(-1);
  const legN = ik(hipN, ankleN, M.thigh, M.shin, kneePole(1)), legF = ik(hipF, ankleF, M.thigh, M.shin, kneePole(-1));
  const footDir = (s) => { const t = hipTurn * 0.6 + s * 8 * DEG; return [Math.cos(t), 0, Math.sin(t)]; };
  const B = {
    pelvis: frame(pelvis, Rp), waist: frame(waist, mm(rotZ(-tilt * 0.6), rotY(-(turn + hipTurn) / 2))), chest: frame(chest, Rc), head: frame(head, Rh), neck: frame(neck, Rh),
    upperN: boneFrame(sN, armN.joint, armN.v), foreN: boneFrame(armN.joint, armN.end, armN.v), upperF: boneFrame(sF, armF.joint, armF.v), foreF: boneFrame(armF.joint, armF.end, armF.v),
    thighN: boneFrame(hipN, legN.joint, legN.v), shinN: boneFrame(legN.joint, legN.end, legN.v), thighF: boneFrame(hipF, legF.joint, legF.v), shinF: boneFrame(legF.joint, legF.end, legF.v),
  };
  B.footN = frame(legN.end, mm(rotY(-Math.atan2(footDir(1)[2], footDir(1)[0])), rotZ(q.toeF ? -55 * DEG : 0)));
  B.footF = frame(legF.end, mm(rotY(-Math.atan2(footDir(-1)[2], footDir(-1)[0])), rotZ(q.toeB ? -55 * DEG : 0)));
  return { B, W, OW, q, axis, side, armN, armF, legN, legF, sN, sF, hipN, hipF, turn };
}

// ---- drawing through one depth buffer
const BW = 300, BH = 260, OX = 150, OY = 200;
const Zb = new Float32Array(BW * BH), Tone = new Float32Array(BW * BH), Part = new Int8Array(BW * BH), Mat = new Int8Array(BW * BH), LX = new Float32Array(BW * BH), LY = new Float32Array(BW * BH), Col = new Uint32Array(BW * BH), Glow = new Uint8Array(BW * BH);
const touched = [];
const LIGHT = unit([-0.55, 0.72, 0.5]);
let clipBody = false, clipWeapon = false, curDim = 0, curGlow = 0;
function plot(i, z, tone, part, mat, wx, wy, color) {
  if (i < 0 || i >= BW * BH) return;
  if (Part[i] === 0) touched.push(i);
  else if (z <= Zb[i]) return;
  Zb[i] = z; Tone[i] = tone; Part[i] = part; Mat[i] = mat; LX[i] = wx; LY[i] = wy; Col[i] = color; Glow[i] = curGlow;
}
function sphere(c, r, part, mat) {
  const x0 = Math.floor(c[0] - r), x1 = Math.ceil(c[0] + r), y0 = Math.floor(c[1] - r), y1 = Math.ceil(c[1] + r);
  for (let wy = y0; wy <= y1; wy++)
    for (let wx = x0; wx <= x1; wx++) {
      const dx = wx - c[0], dy = wy - c[1], d2 = dx * dx + dy * dy;
      if (d2 > r * r || (clipBody && wy < 1.5)) continue;
      const dz = Math.sqrt(r * r - d2), n = [dx / r, dy / r, dz / r];
      plot((OY - wy) * BW + (OX + wx), c[2] + dz, dot(n, LIGHT), part, mat, wx, wy, 0);
    }
}
function sweep(a, b, ra, rb, part, mat, bulge = 0) {
  const n = Math.max(2, Math.ceil(len(sub(b, a)) / 0.4));
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    sphere(add(a, mul(sub(b, a), u)), ra + (rb - ra) * u + bulge * Math.sin(u * Math.PI), part, mat);
  }
}
function ellipsoid(c, R, r, part, mat) {
  const big = Math.max(r[0], r[1], r[2]), x0 = Math.floor(c[0] - big), x1 = Math.ceil(c[0] + big), y0 = Math.floor(c[1] - big), y1 = Math.ceil(c[1] + big);
  const D = [1 / (r[0] * r[0]), 1 / (r[1] * r[1]), 1 / (r[2] * r[2])];
  const A = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[i * 3 + j] = R[i * 3] * D[0] * R[j * 3] + R[i * 3 + 1] * D[1] * R[j * 3 + 1] + R[i * 3 + 2] * D[2] * R[j * 3 + 2];
  for (let wy = y0; wy <= y1; wy++)
    for (let wx = x0; wx <= x1; wx++) {
      if (clipBody && wy < 1.5) continue;
      const dx = wx - c[0], dy = wy - c[1];
      const qa = A[8], qb = 2 * (A[2] * dx + A[5] * dy), qc = A[0] * dx * dx + 2 * A[1] * dx * dy + A[4] * dy * dy - 1, disc = qb * qb - 4 * qa * qc;
      if (disc < 0) continue;
      const dz = (-qb + Math.sqrt(disc)) / (2 * qa);
      const n = unit([A[0] * dx + A[1] * dy + A[2] * dz, A[3] * dx + A[4] * dy + A[5] * dz, A[6] * dx + A[7] * dy + A[8] * dz]);
      plot((OY - wy) * BW + (OX + wx), c[2] + dz, dot(n, LIGHT), part, mat, wx, wy, 0);
    }
}
// parts; the second group are the extras a look adds
const PART = { pelvis: 1, waist: 2, chest: 3, neck: 4, head: 5, face: 6, upperN: 7, elbowN: 8, foreN: 9, handN: 10, upperF: 11, elbowF: 12, foreF: 13, handF: 14, thighN: 15, kneeN: 16, shinN: 17, footN: 18, thighF: 19, kneeF: 20, shinF: 21, footF: 22, weapon: 23, offWeapon: 24,
  hair: 25, beard: 26, ears: 27, horns: 28, tusks: 29, snout: 30, tail: 31, crest: 32, amulet: 33, ring: 34, nose: 35, eyes: 36, skirt: 37, crown: 38 };
const at = (f, v) => add(f.t, mv(f.R, v));

function drawBody(S, L) {
  const { B, armN, armF, legN, legF, sN, sF, hipN, hipF } = S;
  ellipsoid(at(B.pelvis, [0, -0.2, 0]), B.pelvis.R, [2.9 * G, 2.6, 4.2 * G], PART.pelvis, 0);
  sweep(B.pelvis.t, B.chest.t, 3 * G, 3.3 * G, PART.waist, 1);
  ellipsoid(at(B.chest, [0.2, 0.9, 0]), B.chest.R, [3.4 * G, 4.2 * BODY.torso, 5.5 * G], PART.chest, 0);
  sweep(B.neck.t, add(B.neck.t, mv(B.head.R, [0, 1.6 * HS, 0])), 1.25 * GA, 1.15 * GA, PART.neck, 1);
  ellipsoid(B.head.t, B.head.R, [3 * HS, 3.3 * HS, 2.8 * HS], PART.head, 0);
  ellipsoid(at(B.head, [1.15 * HS, -0.55 * HS, 0.35 * HS]), B.head.R, [2.4 * HS, 2.6 * HS, 2.45 * HS], PART.face, 0);
  const arm = (far, A, sh, up, el, fo, ha) => {
    curDim = far ? 1 : 0;
    sphere(sh, 2.5 * GA, up, 0);
    sweep(sh, A.joint, 2.1 * GA, 1.6 * GA, up, 0);
    sphere(A.joint, 1.45 * GA, el, 1);
    sweep(A.joint, A.end, 1.6 * GA, 1.2 * GA, fo, 0, 0.15);
    sphere(A.end, 1.9 * GA, ha, 0);
    curDim = 0;
  };
  arm(false, armN, sN, PART.upperN, PART.elbowN, PART.foreN, PART.handN);
  arm(true, armF, sF, PART.upperF, PART.elbowF, PART.foreF, PART.handF);
  const leg = (Lg, hip, th, kn, sh, fo, ft) => {
    sweep(hip, Lg.joint, 3.2 * G, 2.2 * G, th, 0);
    sphere(Lg.joint, 1.9 * G, kn, 1);
    sweep(Lg.joint, Lg.end, 2.15 * G, 1.4 * G, sh, 0, 0.4);
    const R = B[ft].R, a = B[ft].t;
    sweep(add(a, mv(R, [-1.5, -0.6, 0])), add(a, mv(R, [4.6, -1.1, 0])), 1.7 * GA, 1.25 * GA, fo, 0);
  };
  leg(legN, hipN, PART.thighN, PART.kneeN, PART.shinN, PART.footN, 'footN');
  leg(legF, hipF, PART.thighF, PART.kneeF, PART.shinF, PART.footF, 'footF');
  drawExtras(S, L);
}

// ---- race features, helm shapes, robes and trinkets
function drawExtras(S, L) {
  const { B } = S, h = B.head, k = HS, f = L.features || {};
  const side = (fn) => { fn(1); fn(-1); };
  // the head itself is the hair; these add to it behind and above the face
  if (f.hair === 'long') sweep(at(h, [-1.6 * k, 0, 0]), at(h, [-2.2 * k, -5.5 * k, 0]), 2.2 * k, 1.3 * k, PART.hair, 0);
  if (f.hair === 'curly') ellipsoid(at(h, [-1.2 * k, 1.1 * k, 0]), h.R, [2.8 * k, 2.7 * k, 2.6 * k], PART.hair, 0);
  if (f.hair === 'mohawk') sweep(at(h, [1.6 * k, 3 * k, 0]), at(h, [-2.6 * k, 2.2 * k, 0]), 1.1 * k, 0.9 * k, PART.hair, 0);
  if (f.beard) ellipsoid(at(h, [1.5 * k, -2.5 * k, 0]), h.R, [2 * k, f.beard === 'long' ? 3.2 * k : 2 * k, 2.3 * k], PART.beard, 0);
  if (f.ears) side((s) => sweep(at(h, [-0.5 * k, 0.2 * k, s * 2.5 * k]), at(h, [-2.6 * k, 2.4 * k, s * 3 * k]), 0.75 * k, 0.3 * k, PART.ears, 0));
  if (f.nose) sphere(at(h, [3.2 * k, -0.3 * k, 0.3]), 1.05 * k, PART.nose, 0);
  if (f.tusks) side((s) => sphere(at(h, [2.7 * k, -1.7 * k, s * 1.05 * k]), 0.6, PART.tusks, 0));
  if (f.snout) { ellipsoid(at(h, [2.5 * k, -0.9 * k, 0]), h.R, [2.4 * k, 1.5 * k, 1.8 * k], PART.snout, 0); side((s) => sweep(at(h, [-1 * k, 2.2 * k, s * 1.4 * k]), at(h, [-3.4 * k, 3 * k, s * 1.8 * k]), 0.8 * k, 0.4 * k, PART.horns, 0)); }
  if (f.horns) side((s) => { const a = at(h, [0.6 * k, 2.4 * k, s * 1.5 * k]), b = at(h, [-0.6 * k, 4.6 * k, s * 2.1 * k]), c = at(h, [-2.6 * k, 4.6 * k, s * 2.3 * k]); sweep(a, b, 0.9 * k, 0.65 * k, PART.horns, 0); sweep(b, c, 0.65 * k, 0.25 * k, PART.horns, 0); });
  if (f.tail) {
    const p = B.pelvis, a = at(p, [-2.4 * G, -0.6, 0]), b = at(p, [-6.5, -5.5, -0.5]), c = at(p, [-9.5, -10, -1]);
    sweep(a, b, f.tail === 'thick' ? 1.7 : 0.7, f.tail === 'thick' ? 1.2 : 0.55, PART.tail, 0);
    sweep(b, c, f.tail === 'thick' ? 1.2 : 0.55, f.tail === 'thick' ? 0.5 : 0.45, PART.tail, 0);
    if (f.tail === 'thin') sphere(c, 0.9, PART.tail, 0);
  }
  if (f.skull) { side((s) => sphere(at(h, [1.4 * k, 0.1 * k, s * 1.05 * k]), 0.75 * k, PART.eyes, 1)); }
  if (f.goblinEars) side((s) => sweep(at(h, [-0.2 * k, 0.6 * k, s * 2.6 * k]), at(h, [-1.4 * k, 1.4 * k, s * 5.4 * k]), 0.9 * k, 0.3 * k, PART.ears, 0));
  // helm shapes beyond the head itself
  const hm = L.helm;
  if (hm === 'horned') side((s) => { const a = at(h, [0, 2.2 * k, s * 2.2 * k]), b = at(h, [0.4 * k, 4.6 * k, s * 3.6 * k]); sweep(a, b, 0.8 * k, 0.3 * k, PART.crest, 0); });
  if (hm === 'greathelm' || hm === 'helm') sweep(at(h, [1.8 * k, 3.4 * k, 0]), at(h, [-2.4 * k, 3.1 * k, 0]), 0.55 * k, 0.45 * k, PART.crest, 0);
  if (hm === 'hood') ellipsoid(at(h, [-0.6 * k, 0.5 * k, 0]), h.R, [3.1 * k, 3.5 * k, 3.15 * k], PART.hair, 0);
  if (L.crown) side((s) => { for (const x of [1.4, -0.2, -1.8]) sphere(at(h, [x * k, 3.6 * k, s * 1.4 * k]), 0.55 * k, PART.crown, 0); });
  // a robe: a skirt from the waist down
  if (L.robe) {
    const p = B.pelvis, top = at(p, [0, 0, 0]);
    const knee = add(mul(add(S.legN.joint, S.legF.joint), 0.5), [0, -1.5, 0]);
    sweep(top, add(knee, [0, -4, 0]), 3.6 * G, 4.6 * G, PART.skirt, 0);
  }
  if (L.amulet) { curGlow = L.amulet.glow; sphere(at(B.chest, [3.6 * G, 1.9, 0]), 0.95, PART.amulet, 0); curGlow = 0; }
  if (L.ring) { curGlow = L.ring.glow; const e = S.armN.end; sphere([e[0] + 0.4, e[1] + 0.6, e[2] + 1.6 * GA], 0.6, PART.ring, 0); curGlow = 0; }
}

// ---- what they hold: drawn along the handle from the fist
function along(H, axis, side, part) {
  const n = cross(axis, side);
  const T = (i, k, c, lift = 0) => {
    const x = H[0] + axis[0] * i + side[0] * k + n[0] * lift, y = H[1] + axis[1] * i + side[1] * k + n[1] * lift, z = H[2] + axis[2] * i + side[2] * k + n[2] * lift;
    const wx = Math.round(x), wy = Math.round(y);
    if (clipWeapon && wy < 0) return;
    plot((OY - wy) * BW + (OX + wx), z + 0.05, 2, part, 2, wx, wy, c);
  };
  T.at = (i, k) => [H[0] + axis[0] * i + side[0] * k, H[1] + axis[1] * i + side[1] * k, H[2] + axis[2] * i + side[2] * k];
  return T;
}
const P0 = { hi: '#ffffff', a: '#e8edf6', b: '#a4afc6', d: '#68748f', gold: '#ffd84a', goldD: '#b8862a', grip: '#7a3a2a', gripD: '#4a2018', wood: '#8a5a32', woodD: '#5a3820', dark: '#3a3448', darkD: '#262033' };
const toPal = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, C(v)]));
// steel by rarity: plain, green-touched, blue, violet, gold
const STEELS = [
  toPal(P0),
  toPal({ ...P0, a: '#e2f2e6', b: '#9cbca6', d: '#5c7a68' }),
  toPal({ ...P0, a: '#e0ecff', b: '#8fb0e8', d: '#4f6aa8', goldD: '#3a5aa8' }),
  toPal({ ...P0, hi: '#fff4ff', a: '#f0dcff', b: '#b98ae8', d: '#6e44a8', gold: '#e8a0ff' }),
  toPal({ ...P0, hi: '#fffbe0', a: '#ffe9a8', b: '#f2b84a', d: '#a8701e', gold: '#fff2a0', goldD: '#ffd84a' }),
];
let ST = STEELS[0];
function blade(T, from, length, w, curve = 0) {
  for (let i = from; i <= from + length + 0.01; i += 0.4) {
    const r = i - from, wd = r > length - 5 ? Math.max(0, ((length - r) / 5) * w) : w, off = curve * (r / length) * (r / length);
    for (let k = -wd; k <= wd + 0.01; k += 0.4) T(i, k + off, k < -w * 0.4 ? ST.hi : k > w * 0.4 ? ST.d : ST.a);
  }
}
const BOW_STRING = C('#e8e0cc'), FLETCH = C('#c8302a');
// a bow: a curved wooden stave with a leather grip, strung (len: half its length)
function bow(T, len) {
  for (let i = -len; i <= len + 0.01; i += 0.4) {
    const u = i / len, k = -(1 - u * u) * len * 0.34;
    const grip = Math.abs(i) < 2;
    T(i, k, grip ? ST.grip : ST.wood); T(i, k - 0.4, grip ? ST.gripD : ST.woodD); if (Math.abs(u) < 0.6) T(i, k - 0.8, grip ? ST.gripD : ST.woodD);
    T(i, 0.6, BOW_STRING);
  }
}
// a crossbow: a wooden stock with a steel bow across its front (len: stock length, w: half the bow's span)
function xbow(T, len, w) {
  haft(T, -len, len * 0.7, ST.wood, ST.woodD, 1.1);
  const at = len * 0.45, back = at - w * 0.75;
  // the steel bow across the front, nearly straight, and the string drawn back to the nut in a V
  for (let k = -w; k <= w + 0.01; k += 0.4) { const u = k / w; T(at + u * u * 1.2, k, ST.a); T(at + u * u * 1.2 + 0.4, k, ST.d); }
  for (let k = -w; k <= w + 0.01; k += 0.2) T(back + (at - back) * Math.abs(k) / w, k, BOW_STRING);
  for (let i = back; i <= at + 3; i += 0.4) T(i, 0, ST.d, 1.2);   // a bolt in the groove
  for (let i = -3; i <= -1; i += 0.4) T(i, 1.6, ST.d);           // the trigger
}
const haft = (T, from, to, a, d, r = 0.8) => { for (let i = from; i <= to; i += 0.4) for (let k = -r; k <= r + 0.01; k += 0.4) T(i, k, k > 0.1 ? d : a); };
const guard = (T, at, w) => { for (let k = -w; k <= w; k += 0.4) (T(at, k, Math.abs(k) > w - 0.8 ? ST.goldD : ST.gold), T(at + 0.4, k, ST.goldD)); };
// an axe head: a fan from the haft at i, blade edge out to k = -reach (toward the edge side)
const axeHead = (T, i0, i1, reach) => {
  for (let i = i0; i <= i1; i += 0.4) {
    const u = (i - i0) / (i1 - i0), w = reach * (0.45 + 0.55 * Math.sin(u * Math.PI));
    for (let k = 0.8; k <= w; k += 0.4) T(i, -k, k > w - 1.2 ? ST.hi : k > w * 0.5 ? ST.a : ST.b);
  }
};
const WEAPONS = {
  longsword: { two: -4.4, draw(T, q) { const end = q.two ? -6 : -2.6; haft(T, end, 2.2, ST.grip, ST.gripD); guard(T, 2.6, 4.2); blade(T, 3.2, 23, 2); } },
  shortsword: { draw(T) { haft(T, -2.4, 2, ST.grip, ST.gripD); guard(T, 2.4, 3.2); blade(T, 3, 15, 1.8); } },
  scimitar: { draw(T) { haft(T, -2.4, 2, ST.grip, ST.gripD); guard(T, 2.4, 3); blade(T, 3, 17, 1.9, 3.5); } },
  rapier: { draw(T) { haft(T, -2.4, 2, ST.grip, ST.gripD); for (let k = -2.8; k <= 2.8; k += 0.4) (T(2.4, k, ST.gold), T(1.6, k * 0.8, ST.goldD)); blade(T, 3, 24, 0.8); } },
  dagger: { draw(T) { haft(T, -2.4, 1.8, ST.grip, ST.gripD); for (let k = -2.6; k <= 2.6; k += 0.4) T(2.2, k, ST.goldD); blade(T, 2.6, 10, 1.3); } },
  greatsword: { two: -4.8, draw(T) { haft(T, -7.2, 2.2, ST.grip, ST.gripD); guard(T, 2.6, 6.4); blade(T, 3.2, 31, 3); for (let i = 4; i <= 28; i += 0.4) T(i, 0, ST.b); } },
  handaxe: { draw(T) { haft(T, -3, 10, ST.wood, ST.woodD, 0.7); axeHead(T, 6.5, 11, 4.2); } },
  battleaxe: { two: -6, draw(T) { haft(T, -6, 18, ST.wood, ST.woodD, 0.75); axeHead(T, 12, 19, 6.5); for (let k = 0.4; k <= 2.4; k += 0.4) T(16, k, ST.d); } },
  greataxe: { two: -9, draw(T) { haft(T, -12, 28, ST.wood, ST.woodD, 0.8); axeHead(T, 19, 29, 8.5); for (let i = 21; i <= 27; i += 0.4) for (let k = 0.8; k <= 4.5 - Math.abs(i - 24) * 0.7; k += 0.4) T(i, k, ST.b); } },
  mace: { draw(T) { haft(T, -2.6, 11, ST.grip, ST.gripD, 0.7); for (let i = 10; i <= 16; i += 0.4) for (let k = -2.6; k <= 2.6; k += 0.4) { const r = Math.hypot(i - 13, k); if (r < 2.9) T(i, k, r > 2.1 ? ST.d : k < -0.6 ? ST.hi : ST.b); } for (const k of [-3.2, 3.2]) for (let i = 11.5; i <= 14.5; i += 0.4) T(i, k, ST.a); } },
  warhammer: { two: -5, draw(T) { haft(T, -4, 14, ST.wood, ST.woodD, 0.7); for (let i = 13; i <= 17.5; i += 0.4) for (let k = -5; k <= 3; k += 0.4) T(i, k, k < -3.8 ? ST.a : i < 13.6 ? ST.hi : i > 17 ? ST.d : ST.b); } },
  maul: { two: -7, draw(T) {
    for (const lift of [-0.8, 0, 0.8]) for (let i = -10; i <= 18; i += 0.4) for (let k = -0.8; k <= 0.81; k += 0.4) T(i, k, k > 0.1 ? ST.woodD : ST.wood, lift);
    for (let i = 18; i <= 27; i += 0.4) for (let k = -7; k <= 7; k += 0.4) { const face = Math.abs(k) > 5.6 ? (k < 0 ? ST.a : ST.d) : i < 19.6 ? ST.hi : i > 25.6 ? ST.d : ST.b; T(i, k, face, 3.5); T(i, k, face, -3.5); }
  } },
  // a greatclub: a knobbly log swelling toward the end, with a couple of iron studs (an ogre's weapon in the 5e book)
  greatclub: { two: -6, draw(T) {
    for (let i = -8; i <= 26; i += 0.4) {
      const u = (i + 8) / 34, r = 0.8 + u * u * 3.4 + (Math.sin(i * 1.3) > 0.7 ? 0.5 : 0);
      for (let k = -r; k <= r + 0.01; k += 0.4) T(i, k, k < -r * 0.5 ? ST.wood : k > r * 0.5 ? ST.woodD : u > 0.5 && ((i * 2.5 + k) | 0) % 7 === 0 ? ST.woodD : ST.wood);
    }
    for (const [i, k] of [[17, -2], [21, 1.6], [24, -1.4]]) T(i, k, ST.hi);
  } },
  quarterstaff: { two: -8, draw(T) { haft(T, -16, 24, ST.wood, ST.woodD, 0.75); for (const e of [-16, 24]) for (let i = e - 1.2; i <= e + 1.2; i += 0.4) for (let k = -1; k <= 1; k += 0.4) T(i, k, ST.gold); } },
  spear: { two: -12, draw(T) { haft(T, -18, 36, ST.wood, ST.woodD, 0.5); blade(T, 36, 11, 2); for (let k = -2.4; k <= 2.4; k += 0.4) T(36, k, ST.goldD); } },
  // ranged weapons (item pictures only: the hero is drawn with the main-hand weapon)
  shortbow: { draw(T) { bow(T, 13); } },
  longbow: { draw(T) { bow(T, 18); } },
  handxbow: { draw(T) { xbow(T, 7, 6); } },
  lightxbow: { draw(T) { xbow(T, 11, 8); } },
  heavyxbow: { draw(T) { xbow(T, 14, 10); } },
  sling: { draw(T) {
    for (const s0 of [-1.6, 1.6]) for (let i = -12; i <= 4; i += 0.4) T(i, s0 * (i + 12) / 16, BOW_STRING);
    for (let i = 3; i <= 8; i += 0.4) for (let k = -2.6; k <= 2.6; k += 0.4) if (Math.hypot((i - 5.5) / 2.6, k / 2.6) <= 1) T(i, k, k > 0.8 ? ST.woodD : ST.grip);
  } },
  dart: { draw(T) {
    for (let i = -7; i <= 6; i += 0.4) T(i, 0, ST.d);
    blade(T, 6, 4, 0.9);
    for (let i = -8; i <= -4; i += 0.4) for (const k of [-1.2, -0.8, 0.8, 1.2]) T(i, k * (1 - (i + 8) / 8), FLETCH);
  } },
  javelin: { draw(T) { haft(T, -14, 22, ST.wood, ST.woodD, 0.45); blade(T, 22, 7, 1.4); } },
  claws: { draw(T) { for (const q0 of [-2.4, 0, 2.4]) for (let i = 2; i <= 8; i += 0.4) { const u = (i - 2) / 6, k = q0 + u * u * 1.8; T(i, k, u > 0.55 ? ST.hi : ST.a); } } },
  // a shield on the far arm: an upright oval facing the viewer, held at the fist (axis is up, side is across)
  shield: { across: true, draw(T, q) {
    const S2 = ST, wood = q.shieldWood, em = q.emblem;
    for (let i = -7.2; i <= 7.2; i += 0.4) for (let k = -4.8; k <= 4.8; k += 0.4) {
      const r = Math.hypot(i / 7.2, k / 4.8); if (r > 1) continue;
      const rim = r > 0.8, boss = r < 0.24;
      const body = wood ? (k < -1.5 ? C('#a8703e') : k > 2 ? C('#6a4426') : C('#8a5a32')) : (k < -1.5 ? S2.a : k > 2 ? S2.d : S2.b);
      const c = rim ? (k < -1 ? S2.a : k > 1.5 ? S2.d : S2.b) : boss ? (r < 0.12 ? S2.hi : S2.gold) : (Math.abs(k) < 0.9 || Math.abs(i + 1.5) < 0.9) ? em : body;
      T(i, k, c, -2.2);
    }
  } },
};
export const WEAPON_NAMES = Object.keys(WEAPONS);

// ---- looks: a material per body part
// material: { ramp: [lit..dark], pat: 'chain'|'scale'|'studs'|'plate'|'fur'|'splint'|'slit'|'band'|'' }
const mat = (base, pat = '') => ({ ramp: rampOf(base), pat });
function colorFor(i, part, tone, L) {
  const m = L.parts[part] || L.parts.default;
  let t = tone;
  const x = Math.round(LX[i]), y = Math.round(LY[i]);
  let c = m.ramp[Math.min(3, t)];
  switch (m.pat) {
    case 'chain': if (((x + y) & 1) === 0) c = m.ramp[Math.min(3, t + 1)]; break;
    case 'scale': if ((y % 3 === 0) || ((x + (Math.floor(y / 3) & 1) * 2) % 4 === 0 && y % 3 === 1)) c = m.ramp[Math.min(3, t + 1)]; break;
    case 'studs': if (x % 3 === 0 && y % 3 === 0) c = C('#d8b060'); break;
    case 'splint': if (y % 2 === 0) c = m.ramp[Math.min(3, t + 1)]; break;
    case 'fur': if (((x * 7 + y * 3) % 5) === 0) c = m.ramp[Math.min(3, t + 1)]; else if (((x * 3 + y * 5) % 7) === 0) c = m.ramp[Math.max(0, t - 1)]; break;
    case 'slit': if (Math.abs(y - L.slitY) < 0.6) c = INK; break;
    default: break;
  }
  return c;
}

function finish(S, L) {
  const dim = (part) => (part >= PART.upperF && part <= PART.handF) || (part >= PART.thighF && part <= PART.footF) ? 1 : 0;
  const toneOf = (v, part) => Math.min(3, (v > 0.8 ? 0 : v > 0.42 ? 1 : v > 0.08 ? 2 : 3) + dim(part));
  const tones = new Map();
  for (const i of touched) tones.set(i, toneOf(Tone[i], Part[i]));
  for (const i of touched) {
    if (Mat[i] === 2) continue;
    const t = tones.get(i), votes = [0, 0, 0, 0];
    let same = false;
    for (const d of [-1, 1, -BW, BW]) {
      const j = i + d;
      if (Part[j] !== Part[i] || !tones.has(j)) continue;
      const u = tones.get(j); votes[u]++; if (u === t) same = true;
    }
    if (!same && votes.some((v) => v > 0)) tones.set(i, votes.indexOf(Math.max(...votes)));
  }
  // the visor slit sits at eye height on the face
  L.slitY = Math.round(at(S.B.head, [0, 0.1 * HS, 0])[1]);
  for (const i of touched) {
    if (Mat[i] === 2) continue;
    Col[i] = colorFor(i, Part[i], tones.get(i) + (Mat[i] === 1 ? 1 : 0), L);
  }
  // eyes: two dark pixels on the face, if it is showing
  if (!L.noEyes) {
    const e = at(S.B.head, [2.2 * HS, 0.1 * HS, 0.9 * HS]), i = (OY - Math.round(e[1])) * BW + (OX + Math.round(e[0]));
    if (Part[i] === PART.face || Part[i] === PART.snout) Col[i] = L.eyeColor || INK;
  }
  const SEAM = shade(L.parts.default.ramp[2], 0.7);
  const marks = new Map();
  for (const i of touched) {
    for (const d of [1, BW]) {
      const j = i + d;
      if (Part[j] === 0 || Part[j] === Part[i]) continue;
      const far = Zb[i] < Zb[j] ? i : j, dz = Math.abs(Zb[i] - Zb[j]), steel = Mat[i] === 2 || Mat[j] === 2;
      if (Mat[far] === 2 && dz < 1) continue;
      // parts of the same material (e.g. a mail coat over arm and chest) meet without a line unless one is in front
      const same = (L.parts[Part[i]] || L.parts.default) === (L.parts[Part[j]] || L.parts.default);
      if (steel || dz > 2.2) marks.set(far, INK);
      else if (!same && !marks.has(far)) marks.set(far, SEAM);
    }
  }
  for (const [i, c] of marks) Col[i] = c;
  const list = touched.slice(), ring = new Map();
  for (const i of list) for (const d of [-1, 1, -BW, BW]) { const j = i + d; if (Part[j] === 0 && !ring.has(j)) ring.set(j, i); }
  const n = list.length + ring.size, out = { n, xs: new Int16Array(n), ys: new Int16Array(n), color: new Uint32Array(n), glow: new Uint8Array(n), x0: 0, y0: 0, x1: 0, y1: 0, hand: null, head: null };
  let k = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const push = (i, c, g) => {
    const x = (i % BW) - OX, y = ((i / BW) | 0) - OY;
    out.xs[k] = x; out.ys[k] = y; out.color[k] = c; out.glow[k] = g;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    k++;
  };
  for (const i of list) push(i, Col[i], Glow[i]);
  for (const [j] of ring) push(j, INK, 0);
  Object.assign(out, { x0, y0, x1, y1 });
  // where effects attach: the weapon hand, the head, the chest (screen coords, feet at 0,0)
  const hN = S.armN.end; out.hand = [Math.round(hN[0]), -Math.round(hN[1])];
  const hd = S.B.head.t; out.head = [Math.round(hd[0]), -Math.round(hd[1])];
  const ch = S.B.chest.t; out.chest = [Math.round(ch[0]), -Math.round(ch[1])];
  // the weapon's tip: its pixel farthest from the hand (for swing trails)
  let far = -1;
  for (const i of list) if (Part[i] === PART.weapon) {
    const x = (i % BW) - OX, y = ((i / BW) | 0) - OY, d = (x - out.hand[0]) ** 2 + (y - out.hand[1]) ** 2;
    if (d > far) { far = d; out.tip = [x, y]; }
  }
  for (const i of list) { Part[i] = 0; Glow[i] = 0; }
  touched.length = 0;
  return out;
}

const turnAll = (S, a) => {
  const R = rotY(-a), P = (v) => mv(R, v);
  for (const f of Object.values(S.B)) { f.t = P(f.t); f.R = mm(R, f.R); }
  for (const A of [S.armN, S.armF, S.legN, S.legF]) { A.joint = P(A.joint); A.end = P(A.end); }
  S.sN = P(S.sN); S.sF = P(S.sF); S.hipN = P(S.hipN); S.hipF = P(S.hipF);
  S.axis = P(S.axis); S.side = P(S.side);
};
function render(pose, L) {
  setBody(L.body);
  const S = solve(fitPose(pose, L.body)), q = S.q, whole = (q.yaw ?? 0) + (q.face === -1 ? Math.PI : 0);
  if (whole) turnAll(S, whole);
  const air = (q.y ?? 0) < -0.5;
  clipBody = !air; clipWeapon = !air;
  drawBody(S, L);
  clipBody = false;
  if (S.W) { ST = STEELS[L.weaponRarity || 0]; curGlow = L.weaponGlow || 0; S.W.draw(along(S.armN.end, S.axis, S.side, PART.weapon), q, S.armF.end); curGlow = 0; }
  if (S.OW) {
    ST = STEELS[L.shieldRarity || 0];
    const sb = q.sb ?? Math.PI, isShield = q.offWeapon === 'shield';
    let ax = isShield ? [0, 1, 0] : [Math.cos(sb), -Math.sin(sb), 0], sd = isShield ? [1, 0, 0] : [-Math.sin(sb), -Math.cos(sb), 0];
    if (whole) { const R = rotY(-whole); ax = mv(R, ax); sd = mv(R, sd); }
    S.OW.draw(along(S.armF.end, ax, sd, PART.offWeapon), { ...q, emblem: L.emblem, shieldWood: L.shieldWood }, S.armF.end);
  }
  clipWeapon = false;
  setBody(BODIES.human);
  return finish(S, L);
}

const CACHE = new Map();
const keyOf = (p) => {
  let s = (p.y ?? 0) < -0.5 ? 'air,' : '';
  for (const k of Object.keys(p).sort()) {
    const v = p[k];
    if (v === undefined || k === 'x' || k === 'y') continue;
    s += k + (typeof v === 'number' ? (k === 'sa' || k === 'sb' || k === 'wl' || k === 'yaw' || k === 'turn' ? Math.round(v * 20) : Math.round(v)) : v) + ',';
  }
  return s;
};
/** The pixels of a pose in a look: { n, xs, ys, color, glow, x0.., hand, head, chest }, feet at (0, 0), y down. */
export function posed(pose, L) {
  const key = L.key + '|' + keyOf(pose);
  let r = CACHE.get(key);
  if (!r) {
    if (CACHE.size > 4000) CACHE.clear();
    CACHE.set(key, (r = render(pose, L)));
  }
  return r;
}

// ---------- building a look from race, class and gear ----------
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
  // which parts are covered, and in what
  padded: { kind: 'cloth', color: '#b8a888', pat: '' }, leather: { kind: 'leather', color: '#7a4a2a', pat: '' }, studded: { kind: 'leather', color: '#6a3e22', pat: 'studs' },
  hide: { kind: 'leather', color: '#8a7050', pat: 'fur' }, chainshirt: { kind: 'chain', color: '#9aa4b8', pat: 'chain' }, scale: { kind: 'scale', color: '#9aa0a8', pat: 'scale' },
  breastplate: { kind: 'plate', color: '#b8c2d4', pat: '', chestOnly: true }, halfplate: { kind: 'plate', color: '#b8c2d4', pat: '', half: true },
  ringmail: { kind: 'chain', color: '#8a8a90', pat: 'scale', heavy: true }, chainmail: { kind: 'chain', color: '#a4adc0', pat: 'chain', heavy: true },
  splint: { kind: 'plate', color: '#a8b0bc', pat: 'splint', heavy: true }, plate: { kind: 'plate', color: '#c8d2e2', pat: '', heavy: true, full: true },
};
const TINT = [null, '#5fd35f', '#4f9dff', '#c065ff', '#ffa62b'];
const tinted = (base, rarity, k = 0.22) => { if (!rarity || !TINT[rarity]) return base; const c = mix(C(base), C(TINT[rarity]), rarity >= 4 ? 0.45 : k) >>> 0; return '#' + [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join(''); };

/**
 * spec: { race, sub, cls, skin?, hair?, gear: { weapon: {base, rarity}, offhand, armor, helm, boots, ring, amulet } }
 * or a monster preset: { monster: 'goblin'|'hobgoblin'|'bugbear'|'skeleton'|'zombie'|'ghoul'|'ogre'|'boneking', tint }
 */
export function buildLook(spec) {
  if (spec.monster) return monsterLook(spec);
  const race = spec.race || 'human';
  const rl = RACE_LOOK[race];
  let skin = spec.skin || rl.skin;
  if (race === 'dragonborn' && spec.scale) skin = spec.scale;
  const hair = spec.hair || rl.hair || skin;
  const g = spec.gear || {};
  const cloth = CLASS_CLOTH[spec.cls] || '#5a5a6a';
  const P = {};
  const SK = mat(skin), HR = mat(hair), CL = mat(cloth), PANTS = mat(spec.cls === 'wizard' ? cloth : '#4a3a30'), BELT = mat('#5a3a20');
  // start: a tunic over trousers, skin at the hands and face
  const set = (parts, m) => { for (const p of parts) P[p] = m; };
  set([PART.face, PART.neck, PART.handN, PART.handF, PART.ears, PART.nose], SK);
  set([PART.head, PART.hair, PART.beard], HR);
  set([PART.chest, PART.waist, PART.upperN, PART.upperF, PART.elbowN, PART.elbowF, PART.foreN, PART.foreF], CL);
  set([PART.pelvis], BELT);
  set([PART.thighN, PART.thighF, PART.kneeN, PART.kneeF, PART.shinN, PART.shinF], PANTS);
  set([PART.footN, PART.footF], mat('#3a2a20'));
  set([PART.skirt], CL);
  set([PART.tail, PART.snout], SK);
  set([PART.horns], mat(rl.horn || '#3a2a2a'));
  set([PART.tusks], mat('#f0ead8'));
  let robe = false;
  if (spec.cls === 'barbarian' && !g.armor) {
    set([PART.chest, PART.waist, PART.upperN, PART.upperF, PART.elbowN, PART.elbowF, PART.foreN, PART.foreF], SK);
    set([PART.pelvis], mat('#8a6a4a', 'fur'));
  }
  if (spec.cls === 'wizard' && !g.armor) robe = true;
  if (race === 'dragonborn') { set([PART.head, PART.hair, PART.face], SK); }
  // armor
  const A = g.armor && ARMOR_LOOK[g.armor.base];
  if (A) {
    const r = g.armor.rarity || 0;
    const AM = mat(tinted(A.color, r), A.pat);
    set([PART.chest, PART.waist], AM);
    if (!A.chestOnly) set([PART.upperN, PART.upperF], AM);
    if (A.heavy || A.half) set([PART.pelvis, PART.thighN, PART.thighF], AM);
    if (A.heavy) set([PART.elbowN, PART.elbowF, PART.foreN, PART.foreF, PART.kneeN, PART.kneeF], AM);
    if (A.full) set([PART.shinN, PART.shinF, PART.handN, PART.handF], AM);
    if (A.kind === 'leather' || A.kind === 'cloth') set([PART.pelvis], mat(tinted('#4a2e18', r)));
  }
  // helm
  const hm = g.helm && g.helm.base;
  if (hm) {
    const r = g.helm.rarity || 0;
    const metal = mat(tinted('#b8c2d4', r));
    if (hm === 'hood') set([PART.head, PART.hair], mat(tinted('#3a3048', r)));
    else if (hm === 'cap') set([PART.head], mat(tinted('#7a4a2a', r)));
    else if (hm === 'helm' || hm === 'horned') { set([PART.head], metal); set([PART.crest], hm === 'horned' ? mat('#e8dcc0') : mat(tinted('#c8302a', r))); }
    else if (hm === 'greathelm') { set([PART.head, PART.hair, PART.beard], metal); set([PART.face], { ...mat(tinted('#b8c2d4', r)), pat: 'slit' }); set([PART.crest], mat(tinted('#c8302a', r))); }
    else if (hm === 'circlet') set([PART.crown], mat(tinted('#ffd84a', r)));
  }
  // boots
  if (g.boots) { const r = g.boots.rarity || 0; const BM = mat(tinted(A && A.full ? '#a8b2c4' : '#5a3a22', r)); set([PART.footN, PART.footF], BM); if (!(A && A.full)) set([PART.shinN, PART.shinF], mat(tinted('#6a4428', r))); }
  P.default = P[PART.chest];
  P[PART.amulet] = mat(g.amulet ? (RARITY_GLOW[g.amulet.rarity] || '#ffd84a') : '#ffd84a');
  P[PART.ring] = mat(g.ring ? (TINT[g.ring.rarity] || '#ffd84a') : '#ffd84a');
  P[PART.crown] = P[PART.crown] || mat('#ffd84a');
  P[PART.eyes] = mat('#ff3b3b');
  const feat = { ...rl.feat };
  if (hm === 'greathelm' || hm === 'hood' || hm === 'helm' || hm === 'horned' || hm === 'cap') { if (feat.hair !== 'mohawk' || hm !== 'circlet') feat.hair = hm === 'hood' ? null : feat.hair === 'long' ? 'long' : null; }
  if (hm === 'greathelm') { feat.ears = false; feat.nose = false; feat.tusks = false; if (feat.beard) feat.beard = null; }
  if (hm && feat.horns && hm !== 'circlet') feat.horns = hm === 'hood' ? feat.horns : false;
  const wr = g.weapon ? g.weapon.rarity || 0 : 0;
  const look = {
    body: BODIES[race] || BODIES.human, parts: P, features: feat, helm: hm, robe, crown: hm === 'circlet',
    amulet: g.amulet ? { glow: g.amulet.rarity >= 3 ? g.amulet.rarity : 0 } : null,
    ring: g.ring ? { glow: g.ring.rarity >= 3 ? g.ring.rarity : 0 } : null,
    weaponRarity: wr, weaponGlow: wr >= 3 ? wr : 0,
    shieldRarity: g.offhand ? g.offhand.rarity || 0 : 0, shieldWood: g.offhand ? (g.offhand.rarity || 0) < 2 : false,
    emblem: C(g.offhand ? (TINT[g.offhand.rarity] || '#c8302a') : '#c8302a'),
    eyeColor: rl.eye ? C(rl.eye) : null, noEyes: hm === 'greathelm',
  };
  look.key = JSON.stringify([race, spec.sub, spec.cls, skin, hair, g.weapon && [g.weapon.base, wr], g.offhand && g.offhand.rarity, g.armor && [g.armor.base, g.armor.rarity], g.helm && [g.helm.base, g.helm.rarity], g.boots && g.boots.rarity, g.ring && g.ring.rarity, g.amulet && g.amulet.rarity]);
  return look;
}
// the light each glow level gives off
export const GLOW_COLORS = { 3: C('#a050ff'), 4: C('#ffa020') };

function monsterLook(spec) {
  const P = {}; const set = (parts, m) => { for (const p of parts) P[p] = m; };
  const all = Object.values(PART);
  const kind = spec.monster, tint = spec.tint || 0;
  let feat = {}, body = BODIES[kind], helm = null, crown = false, robe = false, eye = null, noEyes = false;
  if (kind === 'goblin') {
    const skin = ['#7fae4a', '#a0703a', '#6a8a9a', '#a03a3a'][tint % 4];
    set(all, mat(skin)); set([PART.chest, PART.waist, PART.pelvis, PART.thighN, PART.thighF], mat('#6a4428'));
    set([PART.upperN, PART.upperF], mat(skin)); feat = { goblinEars: true, nose: true }; set([PART.ears, PART.nose], mat(skin)); eye = '#ffe14a';
  } else if (kind === 'bullywug') {
    // frog-folk of the fen: mottled green skin, a reed kilt, big gold eyes, no ears
    const skin = '#5a7a3e';
    set(all, mat(skin)); set([PART.waist, PART.pelvis, PART.thighN, PART.thighF], mat('#7a6a3a'));
    feat = { nose: false }; eye = '#ffcf3a';
  } else if (kind === 'skeleton' || kind === 'boneking') {
    const bone = ['#e8e4d8', '#f0d8b0', '#d8d8e8', '#d0d0e8'][tint % 4];
    set(all, mat(bone)); feat = { skull: true }; noEyes = true;
    P[PART.eyes] = mat(kind === 'boneking' ? '#b040ff' : tint === 3 ? '#4af0ff' : '#ff3b3b');
    if (kind === 'boneking') { robe = true; crown = true; set([PART.chest, PART.waist, PART.pelvis, PART.skirt, PART.upperN, PART.upperF], mat(['#5a2a7a', '#5a2a7a', '#5a2a7a', '#1a5a3a'][tint % 4])); set([PART.crown], mat('#ffd84a')); }
  } else if (kind === 'hobgoblin') {
    // a soldier of goblin-kin: red-orange skin, chain shirt, helm with a crest
    const skin = ['#c8603a', '#b8502a', '#a06a6a', '#c04a3a'][tint % 4];
    set(all, mat(skin)); set([PART.chest, PART.waist, PART.upperN, PART.upperF], mat('#8a8a94', 'chain'));
    set([PART.pelvis, PART.thighN, PART.thighF], mat('#5a3a2a')); helm = 'helm'; set([PART.crest], mat('#c8302a'));
    feat = { goblinEars: true, nose: true }; set([PART.ears, PART.nose], mat(skin)); eye = '#ffd23a';
  } else if (kind === 'bugbear') {
    // big, furry goblin-kin
    const fur = ['#8a6a3a', '#6a4a2a', '#7a7a6a', '#7a3a2a'][tint % 4];
    set(all, mat(fur, 'fur')); set([PART.chest, PART.waist, PART.pelvis], mat('#4a3a2a', 'studs'));
    feat = { goblinEars: true, nose: true, hair: 'long', beard: 'long' }; set([PART.ears, PART.nose, PART.hair, PART.beard], mat(fur, 'fur')); eye = '#ffe14a';
  } else if (kind === 'zombie') {
    const skin = ['#8a9a6a', '#9a8a6a', '#7a8a9a', '#9a6a6a'][tint % 4];
    set(all, mat(skin)); set([PART.chest, PART.waist, PART.pelvis, PART.thighN, PART.thighF], mat('#5a5040', 'slit'));
    feat = { hair: 'long' }; set([PART.hair], mat('#3a3428')); eye = '#e0e0a0';
  } else if (kind === 'ghoul') {
    const skin = ['#9aa0a8', '#a89a8a', '#8a9ab0', '#a08a9a'][tint % 4];
    set(all, mat(skin)); set([PART.pelvis], mat('#3a3030', 'slit')); feat = { ears: true }; set([PART.ears], mat(skin)); eye = '#ff4a4a';
  } else if (kind === 'ogre') {
    const skin = ['#8aa05a', '#a06a4a', '#6a7a9a', '#a04040'][tint % 4];
    set(all, mat(skin)); set([PART.pelvis, PART.thighN, PART.thighF], mat('#6b4226', 'fur')); set([PART.waist], mat('#4a2d18'));
    feat = { tusks: true, hair: 'mohawk' }; set([PART.tusks], mat('#f0ead8')); set([PART.hair], mat('#2a2a2a')); eye = '#ffd23a';
  }
  P.default = P[PART.chest];
  const L = { body, parts: P, features: feat, helm, robe, crown, amulet: null, ring: null, weaponRarity: 0, weaponGlow: kind === 'boneking' ? 3 : 0, shieldRarity: 0, emblem: C('#c8302a'), eyeColor: eye ? C(eye) : null, noEyes };
  L.key = 'm:' + kind + ':' + tint;
  return L;
}

// ---------- drawing a posed look into a pixelfx frame ----------
/** Blit pixels into frame f with the feet at (x, y). flip mirrors (faces left). k: optional flash {color, amount}, alpha. */
export function drawPosed(f, r, x, y, flip, opts = {}) {
  const W = f.w, H = f.h, Cc = f.color, Lt = f.light, a = opts.alpha ?? 1, flash = opts.flash, rot = opts.rotate || 0;
  const cosr = Math.cos(rot), sinr = Math.sin(rot);
  for (let i = 0; i < r.n; i++) {
    let px = flip ? -r.xs[i] : r.xs[i], py = r.ys[i];
    if (rot) { const rx = px * cosr - py * sinr, ry = px * sinr + py * cosr; px = Math.round(rx); py = Math.round(ry); }
    const X = Math.round(x + px), Y = Math.round(y + py);
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    let c = r.color[i];
    if (flash) c = mix(c, flash.color, flash.amount) >>> 0;
    if (a < 1) { const k = Math.round(a * 255); c = ((c & 0xffffff) | (k << 24)) >>> 0; if (a < 0.5 && ((X + Y) & 1)) continue; c = (c | 0xff000000) >>> 0; }
    Cc[Y * W + X] = c;
    if (r.glow[i] && GLOW_COLORS[r.glow[i]] && opts.glowT !== undefined) {
      const gc = GLOW_COLORS[r.glow[i]], pulse = 0.35 + 0.25 * Math.sin(opts.glowT * 5 + i * 0.3);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = (Y + dy) * W + (X + dx);
        if (j < 0 || j >= W * H) continue;
        const l = Lt[j];
        const nr = Math.min(255, (l & 255) + (gc & 255) * pulse * 0.5), ng = Math.min(255, ((l >>> 8) & 255) + ((gc >>> 8) & 255) * pulse * 0.5), nb = Math.min(255, ((l >>> 16) & 255) + ((gc >>> 16) & 255) * pulse * 0.5);
        Lt[j] = (0xff000000 | (nb << 16) | (ng << 8) | nr) >>> 0;
      }
    }
  }
}

/** A pixelfx actor (mask and anchor points) for a posed figure, so effects that wrap a character (heal, level up,
 *  shield, rage) wrap this one. flip mirrors it, as drawn facing left. */
export function actorOf(r, flip = false) {
  const key = flip ? '_actorF' : '_actor';
  if (r[key]) return r[key];
  const x0 = flip ? -r.x1 : r.x0, w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1, data = new Uint8Array(w * h), pixels = new Uint32Array(w * h);
  for (let i = 0; i < r.n; i++) { const x = (flip ? -r.xs[i] : r.xs[i]) - x0, y = r.ys[i] - r.y0; data[y * w + x] = 1; pixels[y * w + x] = r.color[i]; }
  const fx = (p) => [flip ? -p[0] : p[0], p[1]];
  return (r[key] = { mask: { w, h, data }, pixels, x: x0, y: r.y0, w, h, k: 2, head: [fx(r.head)[0], r.y0], chest: fx(r.chest) });
}

/** An item picture of a weapon or shield, as a canvas (for the gear screens). size: the canvas's side in px. */
const ICONS = new Map();
export function weaponIcon(base, rarity = 0, size = 24) {
  const key = base + ':' + rarity + ':' + size;
  if (ICONS.has(key)) return ICONS.get(key);
  const W = WEAPONS[base] || WEAPONS.longsword, shield = base === 'shield';
  ST = STEELS[rarity] || STEELS[0];
  const a = shield ? Math.PI / 2 : Math.PI / 4, axis = [Math.cos(a), Math.sin(a), 0], side = [-Math.sin(a), Math.cos(a), 0];
  clipWeapon = false;
  curGlow = 0;
  const T = along([0, 0, 0], shield ? [0, 1, 0] : axis, shield ? [1, 0, 0] : side, PART.weapon);
  W.draw(T, { two: true, emblem: C(TINT[rarity] || '#c8302a'), shieldWood: rarity < 2 }, [0, 0, 0]);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const i of touched) { const x = (i % BW), y = (i / BW) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 3, h = y1 - y0 + 3, px = new Uint32Array(w * h);
  for (const i of touched) px[((i / BW | 0) - y0 + 1) * w + (i % BW) - x0 + 1] = Col[i];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (px[y * w + x]) continue;
    if ((x > 0 && px[y * w + x - 1] && px[y * w + x - 1] !== INK) || (x < w - 1 && px[y * w + x + 1] && px[y * w + x + 1] !== INK) || (y > 0 && px[(y - 1) * w + x] && px[(y - 1) * w + x] !== INK) || (y < h - 1 && px[(y + 1) * w + x] && px[(y + 1) * w + x] !== INK)) px[y * w + x] = INK;
  }
  for (const i of touched) Part[i] = 0;
  touched.length = 0;
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const g = c.getContext('2d'), im = g.createImageData(w, h);
  new Uint32Array(im.data.buffer).set(px);
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; tmp.getContext('2d').putImageData(im, 0, 0);
  const k = Math.max(1, Math.floor(size / Math.max(w, h))) || 1, s = Math.min(k, size / Math.max(w, h));
  g.imageSmoothingEnabled = false;
  g.drawImage(tmp, Math.round((size - w * s) / 2), Math.round((size - h * s) / 2), Math.round(w * s), Math.round(h * s));
  const url = c.toDataURL();
  ICONS.set(key, url);
  return url;
}
