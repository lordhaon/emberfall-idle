// Emberfall Idle — monsters pixelfx has no critter for, drawn the way its critters are (a shaded grid, a 1 px
// outline picked per side), as effect modules: { meta, draw(p, t, o) } so createFx runs them like any other.
// Uses pixelfx's critter kit (pixelfx/fx/critters/_lib.js, MIT, see pixelfx/NOTICE.md).
import { hex, mix, clamp, wrap, TAU } from '../pixelfx/core/index.js';
import { Grid } from '../pixelfx/fx/critters/_lib.js';

const INK = hex('#0b0a10');
// a ramp of n shades from a light-to-dark list, picked by how much a surface faces the light (up and to the left)
function lit(ramp, nx, ny, bias = 0) {
  const z = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const l = -0.45 * nx - 0.62 * ny + 0.64 * z + bias;
  const i = l > 0.78 ? 0 : l > 0.45 ? 1 : l > 0.12 ? 2 : 3;
  return ramp[Math.min(ramp.length - 1, i)];
}
const ramp = (list) => list.map((c) => hex(c));
const outlineFn = (g, dark) => (x, y, nx, ny) => (ny < 0 || nx < 0 ? INK : dark);

// ---------------- the mushroom: a cap on a stout stem, with a face; it breathes, sways, puffs spores ----------------
const CAPS = [
  { cap: ['#ff8a6a', '#d8402e', '#9a2420', '#5e1418'], spot: '#fff2dc', stem: ['#f6e8cc', '#d8c29a', '#a08a68', '#6a5840'], spore: '#e8d0a0' },
  { cap: ['#c08aff', '#8a4ad8', '#5a2a9a', '#341660'], spot: '#f0dcff', stem: ['#e8dcd0', '#c0aea0', '#8a7a70', '#5a4c48'], spore: '#c8a0ff' },
  { cap: ['#9ad0a0', '#5a9a6a', '#36664a', '#1e3e2e'], spot: '#e0ffe0', stem: ['#d8d8c8', '#acac9c', '#7a7a6e', '#4c4c44'], spore: '#a0f0b0' },
  { cap: ['#ffd06a', '#f08a1e', '#b04a12', '#6a2410'], spot: '#fff6c0', stem: ['#f6e0c0', '#d0b490', '#9a7c60', '#604c38'], spore: '#ffc060' },
];
export const mushroom = {
  meta: { name: 'Mushroom', size: [80, 64], origin: [40, 60], duration: 2.4, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-24, -44, 48, 48), P = CAPS[o.tint % 4];
    const capR = ramp(P.cap), stemR = ramp(P.stem), spot = hex(P.spot), spore = hex(P.spore);
    return {
      draw(p, t) {
        const D = 2.4, u = wrap(t, D) / D, breath = Math.sin(u * TAU), sway = Math.sin(u * TAU + 1.2) * 1.2;
        const squash = o.squash || 0;
        g.clear();
        // stem: a barrel, wider at the foot
        const sh = 13 - squash * 3 + breath * 0.5, sw = 7 + squash * 1.5;
        g.shade(-sw - 2, -sh - 1, sw + 2, 0, (x, y) => {
          const v = -y / sh, w = sw * (1 - v * 0.25) + (v < 0.2 ? (0.2 - v) * 6 : 0);
          const nx = x / w;
          if (Math.abs(nx) > 1 || v > 1.05 || v < 0) return 0;
          return lit(stemR, nx * 0.9, -0.1);
        });
        // feet
        g.ellipse(-5, -1, 3.2, 1.8, stemR[2]); g.ellipse(5, -1, 3.2, 1.8, stemR[2]);
        // the face on the stem
        const blink = wrap(t, 3.1) < 0.12;
        const ey = -sh * 0.55;
        for (const ex of [-2.5, 2.5]) { if (blink) g.line(ex - 1, ey, ex + 1, ey, INK); else { g.set(ex, ey, INK); g.set(ex, ey + 1, INK); } }
        if (o.angry) { g.line(-4, ey - 2, -1, ey - 1, INK); g.line(4, ey - 2, 1, ey - 1, INK); }
        g.line(-1.5, ey + 3.5, 1.5, ey + 3.5, stemR[3]);
        // cap: a dome over the stem, with a lip and spots
        const cx = sway, cy = -sh - 4 + breath * 0.6, rx = 16 + squash * 2 + breath * 0.4, ry = 11 - squash * 2;
        g.shade(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + 4, (x, y) => {
          const nx = (x - cx) / rx, ny = (y - cy) / ry;
          if (ny > 0.3) return Math.abs(nx) < 1 - (ny - 0.3) * 1.2 && ny < 0.45 ? capR[3] : 0;
          if (nx * nx + ny * ny > 1) return 0;
          const sx = Math.round(x - cx), sy = Math.round(y - cy);
          const isSpot = ((sx + 40) % 9 < 3 && (sy + 40) % 7 < 2 && ny < 0.1) || (Math.hypot(sx + 6, sy + 6) < 2.2) || (Math.hypot(sx - 5, sy + 4) < 2.6) || (Math.hypot(sx + 1, sy + 9) < 1.6);
          return isSpot ? (ny < -0.4 ? spot : mix(spot, capR[2], 0.35)) : lit(capR, nx, ny);
        });
        g.outline(outlineFn(g, mix(INK, capR[3], 0.4)));
        g.draw(p);
        // drifting spores
        for (let i = 0; i < 5; i++) {
          const k = wrap(t * 0.5 + i * 0.37, 1), sx = Math.sin(i * 7.1 + t) * 10 + (i - 2) * 5, sy = -sh - 10 - k * 26;
          if (k < 0.9) p.dot(Math.round(sx), Math.round(sy), spore, 1 - k);
        }
      },
    };
  },
};

// ---------------- the wyrm: a winged serpent dragon, coiled, breathing, wings beating ----------------
const SCALES = [
  { body: ['#ff9a5a', '#d4502a', '#8e2a1a', '#521410'], belly: ['#ffe0a0', '#e8b060', '#b07a3a'], wing: ['#a8302a', '#6a1a1a'], horn: '#f0e0c0', eye: '#ffe14a' },
  { body: ['#7a7a8a', '#4a4a5c', '#2e2e3c', '#18181f'], belly: ['#ff9a4a', '#d0602a', '#8a3a1a'], wing: ['#3a3040', '#221a28'], horn: '#c8b8a0', eye: '#ff7a2a' },
  { body: ['#9adcff', '#4a9ad8', '#2a5a9a', '#163262'], belly: ['#e8f8ff', '#b0d8f0', '#7aa8c8'], wing: ['#3a6ab0', '#1e3a6a'], horn: '#ffffff', eye: '#a0ffff' },
  { body: ['#c0e070', '#70a83a', '#3e6a22', '#203a14'], belly: ['#f0f0b0', '#c8c870', '#909040'], wing: ['#4a7a2a', '#2a4a1a'], horn: '#f0e8c8', eye: '#ffe14a' },
];
export const wyrm = {
  meta: { name: 'Wyrm', size: [140, 110], origin: [70, 100], duration: 2.0, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-70, -96, 140, 100), P = SCALES[o.tint % 4];
    const bodyR = ramp(P.body), bellyR = ramp(P.belly), wingR = ramp(P.wing), horn = hex(P.horn), eye = hex(P.eye);
    return {
      draw(p, t) {
        const D = 2.0, u = wrap(t, D) / D, ph = u * TAU;
        const open = o.jaw ?? (0.5 + 0.5 * Math.sin(ph * 0.5)) * 0.25, rear = o.rear || 0;
        g.clear();
        // wings behind: two membranes from the shoulders, beating
        const flap = Math.sin(ph) * 0.5;
        const sx0 = -4, sy0 = -44 - rear * 6;
        for (const [side, dk] of [[-1, 1], [1, 0]]) {
          const tipX = sx0 + side * 10 - 26, tipY = sy0 - 34 + flap * 20 * (side < 0 ? 1 : 0.8);
          const midX = sx0 - 34, midY = sy0 - 6 + flap * 10;
          const pts = [[sx0, sy0], [tipX, tipY], [tipX - 6, tipY + 10], [midX, midY], [midX + 6, midY + 8], [sx0 - 14, sy0 + 10]];
          g.poly(pts, (x, y) => (((x - y * 0.6) | 0) % 9 === 0 ? wingR[1] : dk ? wingR[1] : wingR[0]));
          g.line(sx0, sy0, tipX, tipY, bodyR[3]); g.line(tipX, tipY, midX, midY, bodyR[3]);
        }
        // the body: a tube from the tail tip, round the coil, up the neck
        const sway = Math.sin(ph) * 2, breathe = Math.sin(ph * 0.5) * 1;
        const spine = [
          [52, -6], [40, -2 + sway * 0.3], [24, -4], [8, -10], [-6, -12], [-16, -22], [-12, -36 - rear * 4], [-2, -48 - rear * 8 + breathe], [12, -56 - rear * 10 + breathe], [24, -58 - rear * 10 + sway],
        ];
        const radius = (k) => (k < 0.15 ? 2 + k * 40 : k < 0.55 ? 8 + (k - 0.15) * 10 : 12 - (k - 0.55) * 12);
        g.tube(spine, radius, bodyR[1], 1);
        // light the body by where its edge is: lit where the top-left is open, shaded where the bottom-right is
        const solid = g.c.slice(), W = g.w, H = g.h;
        const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : solid[y * W + x]);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (solid[y * W + x] !== bodyR[1]) continue;
          const tl = !at(x - 2, y - 2) || !at(x - 1, y - 3), br = !at(x + 2, y + 2) || !at(x + 1, y + 3), deep = !at(x + 1, y + 1);
          g.c[y * W + x] = deep ? bodyR[3] : br ? bodyR[2] : tl ? bodyR[0] : ((x + y) % 4 === 0 && (y >> 1) % 2 ? bodyR[2] : bodyR[1]);
        }
        // belly plates along the inside of the coil, spines along the outside
        for (let k = 0.3; k < 0.95; k += 0.035) {
          const pos = along(spine, k), n = normal(spine, k), r = radius(k);
          for (let d = 0.35; d <= 0.8; d += 0.15) g.set(pos[0] + n[0] * r * d, pos[1] + n[1] * r * d, bellyR[((k * 28) | 0) % 2 ? 0 : 1]);
        }
        for (let k = 0.2; k < 0.92; k += 0.065) {
          const pos = along(spine, k), n = normal(spine, k), r = radius(k);
          g.tube([[pos[0] - n[0] * (r - 1), pos[1] - n[1] * (r - 1)], [pos[0] - n[0] * (r + 3.5), pos[1] - n[1] * (r + 3.5) - 1]], (q) => 1.2 - q, horn);
        }
        // the head: a wedge with a lower jaw that opens
        const hx = 24, hy = -58 - rear * 10 + sway;
        g.ellipse(hx + 3, hy, 11, 8, (nx, ny) => lit(bodyR, nx, ny));
        g.poly([[hx + 6, hy - 6], [hx + 27, hy - 2], [hx + 27, hy + 2], [hx + 6, hy + 2]], (x, y) => (y < hy - 3 ? bodyR[0] : bodyR[1]));
        const jaw = open * 12;
        g.poly([[hx + 3, hy + 2], [hx + 25, hy + 3 + jaw], [hx + 24, hy + 6 + jaw], [hx + 2, hy + 7]], bodyR[2]);
        if (jaw > 2) { g.poly([[hx + 8, hy + 2.5], [hx + 26, hy + 2.5], [hx + 24, hy + 3 + jaw * 0.9]], hex('#3a0a0a')); for (let i = 0; i < 5; i++) g.set(hx + 10 + i * 3, hy + 3, hex('#ffffff')); }
        g.line(hx + 6, hy + 2, hx + 26, hy + 2, bodyR[3]);
        // horns, brow and eye
        g.tube([[hx - 1, hy - 5], [hx - 8, hy - 12], [hx - 17, hy - 13]], (k) => 2.4 - k * 2, horn);
        g.tube([[hx + 3, hy - 7], [hx - 1, hy - 15]], (k) => 1.6 - k * 1.2, horn);
        g.line(hx + 8, hy - 5, hx + 14, hy - 3, bodyR[3]);
        g.set(hx + 11, hy - 3, eye); g.set(hx + 12, hy - 3, eye); g.set(hx + 12, hy - 2, eye);
        g.set(hx + 25, hy - 2, INK);
        // a foreleg, inked off from the body behind it
        const leg = [[-2, -28 - rear * 4], [6, -16], [8, -2]];
        g.tube(leg, (k) => 4.6 - k * 1.6, INK);
        g.tube(leg, (k) => 3.6 - k * 1.6, (k, d) => (d > 0.6 ? bodyR[2] : bodyR[1]));
        for (const cx of [5, 8, 11]) g.line(cx, -1, cx + 2, 0, horn);
        g.outline(outlineFn(g, mix(INK, bodyR[3], 0.5)));
        g.draw(p);
        // smoke from the nostrils
        const k = wrap(t * 0.8, 1);
        if (!o.jaw) p.dot(Math.round(hx + 22 + k * 6), Math.round(hy - 3 - k * 10), hex('#6a6470'), 1 - k);
      },
    };
  },
};
// a point on a polyline at fraction k, and the outward normal (pointing to the polyline's right / down side)
function along(pts, k) {
  const n = pts.length - 1, f = clamp(k, 0, 0.9999) * n, i = Math.floor(f), u = f - i;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
}
function normal(pts, k) {
  const a = along(pts, k - 0.02), b = along(pts, k + 0.02), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  return [-dy / L, dx / L];
}

// ================= alternative looks, for the player to choose from =================
// rim light: a filled cell of `mid` becomes light where the top-left is open, shade where the bottom-right is
function rimLight(g, mid, R) {
  const solid = g.c.slice(), W = g.w, H = g.h;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : solid[y * W + x]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (solid[y * W + x] !== mid) continue;
    const tl = !at(x - 2, y - 2) || !at(x - 1, y - 3), br = !at(x + 2, y + 2) || !at(x + 1, y + 3), deep = !at(x + 1, y + 1);
    g.c[y * W + x] = deep ? R[3] : br ? R[2] : tl ? R[0] : R[1];
  }
}

// mushroom B: a tall inkcap on root legs, glowing under the bell, no face
export const mushroomInk = {
  meta: { name: 'Inkcap', size: [80, 70], origin: [40, 66], duration: 2.0, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-24, -56, 48, 60), P = CAPS[o.tint % 4];
    const capR = ramp(P.cap), stemR = ramp(P.stem), glow = hex(P.spot), spore = hex(P.spore);
    return {
      draw(p, t) {
        const u = wrap(t, 2.0) / 2.0, step = Math.sin(u * TAU), sway = Math.sin(u * TAU + 0.8) * 1.5;
        g.clear();
        // root legs, stepping
        for (const [s, ph] of [[-1, 0], [1, Math.PI]]) {
          const lift = Math.max(0, Math.sin(u * TAU + ph)) * 2;
          g.tube([[s * 2, -14], [s * 5, -7 - lift], [s * 8 + step * s, -1 - lift * 0.5], [s * 11, 0]], (k) => 2.4 - k * 1.6, (k, d) => (d > 0.6 ? stemR[2] : stemR[1]));
        }
        // stem
        g.tube([[0, -14], [sway * 0.3, -26]], (k) => 3.6 - k * 0.6, (k, d) => (d > 0.65 ? stemR[2] : stemR[0]));
        // the bell: tall, ragged at the rim, gills underneath
        const cx = sway, top = -52, rim = -24;
        g.shade(cx - 13, top, cx + 13, rim + 3, (x, y) => {
          const v = (y - top) / (rim - top), w = 4 + 9 * Math.sin(Math.min(1, v) * Math.PI * 0.62);
          const ragged = v > 0.92 ? ((Math.floor(x) & 3) === 0 ? 0 : 1) : 1;
          if (Math.abs(x - cx) > w || v > 1.08 || !ragged) return 0;
          return lit(capR, (x - cx) / w, v * 1.6 - 1.1);
        });
        for (let k = -9; k <= 9; k += 3) g.line(cx + k * 0.7, rim - 4, cx + k, rim + 1, capR[3]);
        g.outline(outlineFn(g, mix(INK, capR[3], 0.4)));
        g.draw(p);
        // the glow under the bell, and drips of ink
        p.glow(Math.round(cx), rim + 2, 10, glow, 0.35 + 0.15 * Math.sin(t * 4));
        for (let i = 0; i < 3; i++) { const k = wrap(t * 0.7 + i * 0.33, 1); p.dot(Math.round(cx - 6 + i * 6), Math.round(rim + 2 + k * 20), capR[3], 1 - k); }
        for (let i = 0; i < 4; i++) { const k = wrap(t * 0.4 + i * 0.27, 1); if (k < 0.9) p.dot(Math.round(cx + Math.sin(i * 5 + t) * 12), Math.round(top - k * 14), spore, 1 - k); }
      },
    };
  },
};

// mushroom C: a squat toadstool brute, a wide flat cap, a toothy mouth under it, stubby arms
export const mushroomBrute = {
  meta: { name: 'Toadstool brute', size: [90, 64], origin: [45, 60], duration: 1.8, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-30, -44, 60, 48), P = CAPS[o.tint % 4];
    const capR = ramp(P.cap), stemR = ramp(P.stem), spot = hex(P.spot);
    return {
      draw(p, t) {
        const u = wrap(t, 1.8) / 1.8, b = Math.sin(u * TAU), chomp = Math.max(0, Math.sin(u * TAU * 2)) * 2;
        g.clear();
        // body: a thick barrel
        g.ellipse(0, -11 + b * 0.4, 11, 11, stemR[1]);
        rimLight(g, stemR[1], stemR);
        // arms
        for (const s of [-1, 1]) g.tube([[s * 9, -14], [s * 14, -9 + b * s], [s * 15, -5 + b * s]], (k) => 2.6 - k, (k, d) => (d > 0.6 ? stemR[2] : stemR[1]));
        // feet
        g.ellipse(-6, -1, 4, 2, stemR[2]); g.ellipse(6, -1, 4, 2, stemR[2]);
        // the mouth, with teeth
        const my = -9 + b * 0.4;
        g.ellipse(0, my, 7, 2 + chomp, hex('#2a0a10'));
        for (let x = -6; x <= 6; x += 2) { g.set(x, my - 1 - chomp * 0.5, hex('#fff6e0')); g.set(x + 1, my + 1 + chomp * 0.5, hex('#fff6e0')); }
        // angry eyes under the cap
        for (const ex of [-4, 4]) { g.set(ex, -16 + b * 0.4, hex('#ffe14a')); g.line(ex - 2 * Math.sign(ex), -18 + b * 0.4, ex + Math.sign(ex), -17 + b * 0.4, INK); }
        // the cap: wide and flat, with big spots
        const cy = -22 + b * 0.6;
        g.shade(-26, cy - 9, 26, cy + 3, (x, y) => {
          const nx = x / 25, ny = (y - cy) / 8;
          if (ny > 0.3 || nx * nx + ny * ny > 1) return ny > 0.3 && ny < 0.42 && Math.abs(nx) < 0.92 ? capR[3] : 0;
          const isSpot = Math.hypot(x + 12, y - cy + 3) < 3 || Math.hypot(x - 4, y - cy + 5) < 3.2 || Math.hypot(x - 17, y - cy + 1) < 2.2 || Math.hypot(x + 2, y - cy + 1) < 1.5;
          return isSpot ? spot : lit(capR, nx, ny);
        });
        g.outline(outlineFn(g, mix(INK, capR[3], 0.4)));
        g.draw(p);
      },
    };
  },
};

// wyrm B: a four-legged drake standing, long neck, wings half open, tail curling behind
export const drake = {
  meta: { name: 'Drake', size: [150, 110], origin: [75, 100], duration: 2.0, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-75, -100, 150, 104), P = SCALES[o.tint % 4];
    const bodyR = ramp(P.body), bellyR = ramp(P.belly), wingR = ramp(P.wing), horn = hex(P.horn), eye = hex(P.eye);
    return {
      draw(p, t) {
        const ph = (wrap(t, 2) / 2) * TAU, br = Math.sin(ph) * 1.2, flap = Math.sin(ph) * 0.5, open = o.jaw ?? 0.15;
        g.clear();
        // far wing
        const sx = -6, sy = -42 + br;
        g.poly([[sx, sy], [sx - 18, sy - 34 + flap * 14], [sx - 40, sy - 26 + flap * 10], [sx - 30, sy - 8], [sx - 14, sy + 2]], wingR[1]);
        // far legs
        for (const lx of [-20, 12]) g.tube([[lx, -26], [lx - 2, -12], [lx + 1, -1]], (k) => 4 - k * 1.5, bodyR[2]);
        // tail
        g.tube([[-24, -32 + br], [-42, -26], [-56, -14], [-66, -16], [-72, -24]], (k) => 7 - k * 6.2, bodyR[1]);
        // body and neck
        g.ellipse(-2, -34 + br, 28, 14, bodyR[1]);
        g.tube([[18, -38 + br], [28, -52 + br], [32, -66 + br * 1.5]], (k) => 8 - k * 3, bodyR[1]);
        rimLight(g, bodyR[1], bodyR);
        // belly
        for (let x = -22; x <= 22; x += 2) g.line(x, -24 + br + Math.abs(x) * 0.06, x, -22 + br, bellyR[(x >> 1) & 1]);
        // near legs, inked off the body
        for (const lx of [-14, 18]) {
          const leg = [[lx, -28 + br], [lx - 3, -12], [lx + 1, -1]];
          g.tube(leg, (k) => 5.6 - k * 1.5, INK);
          g.tube(leg, (k) => 4.6 - k * 1.5, (k, d) => (d > 0.6 ? bodyR[2] : bodyR[1]));
          for (const c of [0, 3, 6]) g.line(lx + c - 1, -1, lx + c + 1, 0, horn);
        }
        // spines along the back and neck
        for (let x = -24; x <= 14; x += 6) g.tube([[x, -46 + br + Math.abs(x) * 0.05], [x - 1, -51 + br]], (k) => 1.3 - k, horn);
        // head
        const hx = 32, hy = -70 + br * 1.5;
        g.ellipse(hx, hy, 8, 6, (nx, ny) => lit(bodyR, nx, ny));
        g.poly([[hx + 3, hy - 4], [hx + 20, hy - 1], [hx + 20, hy + 2], [hx + 3, hy + 2]], (x, y) => (y < hy - 1 ? bodyR[0] : bodyR[1]));
        g.poly([[hx + 2, hy + 2], [hx + 18, hy + 3 + open * 10], [hx + 17, hy + 5 + open * 10], [hx, hy + 6]], bodyR[2]);
        g.tube([[hx - 3, hy - 4], [hx - 10, hy - 10], [hx - 16, hy - 10]], (k) => 1.8 - k * 1.4, horn);
        g.set(hx + 6, hy - 2, eye); g.set(hx + 7, hy - 2, eye);
        // near wing on top
        g.poly([[sx + 4, sy + 2], [sx - 6, sy - 40 + flap * 16], [sx - 30, sy - 32 + flap * 12], [sx - 22, sy - 10], [sx - 8, sy + 4]], (x, y) => (((x - y * 0.5) | 0) % 8 === 0 ? wingR[1] : wingR[0]));
        g.line(sx + 4, sy + 2, sx - 6, sy - 40 + flap * 16, bodyR[3]);
        g.outline(outlineFn(g, mix(INK, bodyR[3], 0.5)));
        g.draw(p);
      },
    };
  },
};

// wyrm C: a wingless serpent rearing up out of its coils, with a frilled hood
export const serpent = {
  meta: { name: 'Serpent', size: [130, 110], origin: [65, 100], duration: 2.4, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-65, -104, 130, 108), P = SCALES[o.tint % 4];
    const bodyR = ramp(P.body), bellyR = ramp(P.belly), wingR = ramp(P.wing), horn = hex(P.horn), eye = hex(P.eye);
    return {
      draw(p, t) {
        const ph = (wrap(t, 2.4) / 2.4) * TAU, sw = Math.sin(ph) * 3, open = o.jaw ?? 0.1;
        g.clear();
        // coils on the ground
        g.tube([[-48, -4], [-30, -10], [-10, -6], [10, -10], [24, -6], [14, -2], [-8, -2], [-30, -3], [-50, -2]], 6.5, bodyR[1]);
        // the rising neck
        const neck = [[10, -10], [16, -26], [12 + sw * 0.4, -44], [6 + sw, -62], [10 + sw, -76]];
        g.tube(neck, (k) => 8 - k * 2.5, bodyR[1]);
        rimLight(g, bodyR[1], bodyR);
        // belly scales up the front of the neck
        for (let k = 0.15; k < 0.95; k += 0.05) { const a = along(neck, k), n = normal(neck, k); g.set(a[0] + n[0] * -4, a[1] + n[1] * -4, bellyR[((k * 30) | 0) & 1]); }
        // the hood: a frill fanned behind the head
        const hx = 10 + sw, hy = -78;
        g.shade(hx - 16, hy - 14, hx + 6, hy + 14, (x, y) => {
          const nx = (x - hx + 5) / 12, ny = (y - hy) / 13;
          if (nx * nx + ny * ny > 1 || x > hx + 2) return 0;
          return ((Math.atan2(ny, nx) * 4) | 0) & 1 ? wingR[0] : wingR[1];
        });
        // head
        g.ellipse(hx + 3, hy, 7, 5.5, (nx, ny) => lit(bodyR, nx, ny));
        g.poly([[hx + 5, hy - 3], [hx + 18, hy], [hx + 18, hy + 2], [hx + 5, hy + 2]], bodyR[1]);
        g.poly([[hx + 4, hy + 2], [hx + 16, hy + 3 + open * 9], [hx + 15, hy + 5 + open * 9], [hx + 2, hy + 5]], bodyR[2]);
        g.set(hx + 7, hy - 2, eye); g.set(hx + 8, hy - 2, eye);
        g.tube([[hx + 1, hy - 4], [hx - 3, hy - 10]], (k) => 1.4 - k, horn);
        // a forked tongue now and then
        if (wrap(t, 1.2) < 0.3) { g.line(hx + 18, hy + 1, hx + 23, hy + 1, hex('#e0304a')); g.set(hx + 24, hy, hex('#e0304a')); g.set(hx + 24, hy + 2, hex('#e0304a')); }
        g.outline(outlineFn(g, mix(INK, bodyR[3], 0.5)));
        g.draw(p);
      },
    };
  },
};

// ================= versions of the other monsters (for review) =================
import * as batMod from '../pixelfx/fx/critters/bat.js';

// a swarm of bats: three of pixelfx's bats, out of step, weaving round each other
export const batSwarm = {
  meta: { name: 'Swarm of bats', size: [130, 90], origin: [65, 60], duration: 2, loop: true, options: { seed: 1 } },
  draw(p, t, o) {
    const opts = { ...batMod.meta.options, ...(o.palette ? { palette: o.palette } : {}) };
    for (let i = 0; i < 3; i++) {
      const a = t * 1.7 + i * 2.1, dx = Math.cos(a) * 16 + (i - 1) * 10, dy = Math.sin(a * 1.3) * 8 - i * 6;
      const q = { ...opts, seed: 1 + i };
      const P = offsetPainter(p, Math.round(dx), Math.round(dy));
      batMod.draw(P, t + i * 0.37, q);
    }
  },
};
// a painter seen through an offset: every x, y moved by (dx, dy)
function offsetPainter(p, dx, dy) {
  return new Proxy(p, {
    get(target, k) {
      const v = target[k];
      if (typeof v !== 'function') return v;
      if (k === 'dot' || k === 'blend' || k === 'light' || k === 'glow' || k === 'put') return (x, y, ...r) => v.call(target, x + dx, y + dy, ...r);
      return v.bind(target);
    },
  });
}

// a gelatinous cube: a see-through cube, quivering, with bones and a lost sword inside
export const gelCube = {
  meta: { name: 'Gelatinous cube', size: [70, 64], origin: [35, 60], duration: 1.6, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-26, -48, 52, 52);
    const tints = [['#9ae8c8', '#5ab89a', '#2e7a66'], ['#e8c87a', '#b8904a', '#7a5a2a'], ['#a8c8ff', '#6a8ad8', '#3a4a9a'], ['#ff9aa8', '#d85a6a', '#8a2a3a']];
    const T = tints[o.tint % 4].map(hex), bone = hex('#efe6cc'), steel = hex('#b8c0cc');
    return {
      draw(p, t) {
        const u = wrap(t, 1.6) / 1.6, wob = Math.sin(u * TAU) * 1.2;
        g.clear();
        const w = 21 + wob, h = 40 - wob, top = -h, d = 7;
        // back face and sides (darker), front face (light); all see-through
        g.poly([[-w + d, top - d], [w + d, top - d], [w + d, -d], [w, 0], [w, top], [-w, top]], T[2], 0.45);
        g.poly([[-w, top], [w, top], [w, 0], [-w, 0]], T[1], 0.38);
        // what it has swallowed
        g.line(-8, -10, 4, -20, bone); g.ellipse(6, -22, 3, 2.6, bone); g.set(5, -22, INK); g.set(7, -22, INK);
        g.line(-14, -30, -2, -26, steel); g.line(-15, -31, -15, -28, hex('#8a6a3a'));
        g.ellipse(10, -8, 2, 1.4, hex('#ffd23a'));
        // edges
        g.line(-w, top, w, top, T[0]); g.line(-w, top, -w, 0, T[0]); g.line(w, top, w + d, top - d, T[0]); g.line(-w, top, -w + d, top - d, T[0]); g.line(-w + d, top - d, w + d, top - d, T[0]);
        g.line(w, top, w, 0, T[2]); g.line(w + d, top - d, w + d, -d, T[2]);
        g.draw(p);
        // a glint
        p.dot(-w + 3, top + 3, hex('#ffffff'), 0.8); p.dot(-w + 4, top + 3, hex('#ffffff'), 0.5);
      },
    };
  },
};

// a stirge: a bat-winged bloodsucker with a long needle nose
export const stirge = {
  meta: { name: 'Stirge', size: [80, 70], origin: [40, 50], duration: 0.5, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-34, -40, 68, 56);
    const tints = [['#c87a6a', '#8a4a40', '#4a2420'], ['#d89a4a', '#9a6a2a', '#5a3a14'], ['#8a8aa8', '#5a5a7a', '#2e2e44'], ['#d85a5a', '#9a2a2a', '#4a1010']];
    const T = tints[o.tint % 4].map(hex), wing = hex('#3a2a34'), wingL = hex('#6a4a5a');
    return {
      draw(p, t) {
        const flap = Math.sin(wrap(t, 0.5) / 0.5 * TAU), bob = Math.sin(t * 3) * 2;
        g.clear();
        // wings
        for (const s of [-1, 1]) {
          const tip = [s * 26, -14 - flap * 12 + bob];
          g.poly([[s * 3, -12 + bob], tip, [s * 20, -6 + bob + flap * 3], [s * 10, -4 + bob]], (x, y) => ((x * 3 + y) | 0) % 5 === 0 ? wingL : wing);
        }
        // body: a hairy round thorax and a bloated belly
        g.ellipse(0, -10 + bob, 6, 5.5, (nx, ny) => lit([T[0], T[0], T[1], T[2]], nx, ny));
        g.ellipse(3, -4 + bob, 5, 4, (nx, ny) => lit([hex('#e05a6a'), hex('#b03040'), hex('#6a1020'), hex('#3a0810')], nx, ny));
        // legs dangling
        for (const lx of [-3, 0, 3]) g.line(lx, -6 + bob, lx - 1, 2 + bob, T[2]);
        // head and the needle nose (pointing at the hero: left; the module is drawn unflipped)
        g.ellipse(-6, -14 + bob, 3.5, 3, T[1]);
        g.line(-9, -14 + bob, -22, -11 + bob, hex('#e8d8c8'));
        g.set(-7, -15 + bob, hex('#ff3b30'));
        g.outline(outlineFn(g, mix(INK, T[2], 0.5)));
        g.draw(p);
      },
    };
  },
};

// a mephit: a small winged imp of one element (tint 0 magma, 1 ice, 2 dust, 3 steam)
export const mephit = {
  meta: { name: 'Mephit', size: [70, 70], origin: [35, 56], duration: 0.8, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-30, -50, 60, 56);
    const kinds = [
      { body: ['#ffd06a', '#f08a1e', '#a83a12', '#5a1a0a'], wing: '#3a1a10', fx: '#ff8a2a' },
      { body: ['#e8f8ff', '#a8d8f8', '#5a9ad0', '#2a4a8a'], wing: '#bfe6ff', fx: '#d8f4ff' },
      { body: ['#e0d0a8', '#b89a6a', '#7a6040', '#4a3a24'], wing: '#8a7458', fx: '#d8c8a0' },
      { body: ['#f0f0f0', '#c8c8d0', '#8a8a9a', '#4a4a5a'], wing: '#a8a8b8', fx: '#ffffff' },
    ];
    const K = kinds[o.tint % 4], B = ramp(K.body), wing = hex(K.wing), fxc = hex(K.fx);
    return {
      draw(p, t) {
        const flap = Math.sin(wrap(t, 0.8) / 0.8 * TAU), bob = Math.sin(t * 2.4) * 2 - 10;
        g.clear();
        for (const s of [-1, 1]) g.poly([[s * 3, -24 + bob], [s * 20, -34 + bob - flap * 8], [s * 16, -22 + bob], [s * 18, -14 + bob + flap * 2], [s * 5, -16 + bob]], wing);
        // body, limbs
        g.ellipse(0, -16 + bob, 6, 8, (nx, ny) => lit(B, nx, ny));
        for (const s of [-1, 1]) { g.tube([[s * 4, -18 + bob], [s * 9, -13 + bob], [s * 8, -8 + bob]], 1.4, B[2]); g.tube([[s * 3, -10 + bob], [s * 4, -2 + bob], [s * 6, 0 + bob]], 1.5, B[2]); }
        // head with horns and a grin
        g.ellipse(-1, -28 + bob, 5.5, 5, (nx, ny) => lit(B, nx, ny));
        for (const s of [-1, 1]) g.tube([[s * 3 - 1, -32 + bob], [s * 6 - 1, -37 + bob]], (k) => 1.2 - k, B[3]);
        g.set(-4, -29 + bob, hex('#fff6a0')); g.set(1, -29 + bob, hex('#fff6a0'));
        g.line(-4, -25 + bob, 1, -25 + bob, B[3]);
        g.outline(outlineFn(g, mix(INK, B[3], 0.5)));
        g.draw(p);
        // drifting motes of its element
        for (let i = 0; i < 6; i++) { const k = wrap(t * 0.8 + i / 6, 1); p.dot(Math.round(Math.sin(i * 2.3 + t) * 10), Math.round(bob - 10 - k * 24 + (o.tint === 1 ? k * 40 : 0)), fxc, 1 - k); }
      },
    };
  },
};

// a crawling claw: a severed hand that scuttles on its fingers
export const crawlingClaw = {
  meta: { name: 'Crawling claw', size: [50, 30], origin: [25, 26], duration: 0.6, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-20, -22, 40, 26);
    const tints = [['#d8c0a0', '#a88a6a', '#6a5440'], ['#c8b090', '#8a6a4a', '#4a3424'], ['#c0c8d0', '#8a909a', '#4a5058'], ['#d0a0a0', '#9a6a6a', '#5a3a3a']];
    const T = tints[o.tint % 4].map(hex);
    return {
      draw(p, t) {
        const u = wrap(t, 0.6) / 0.6;
        g.clear();
        // fingers as legs, stepping in turn
        for (let i = 0; i < 4; i++) {
          const ph = u * TAU + i * 1.6, lift = Math.max(0, Math.sin(ph)) * 2.5, x0 = -8 + i * 4.5;
          g.tube([[x0, -9], [x0 - 3, -5 - lift], [x0 - 5 + Math.cos(ph) * 1.5, 0 - lift * 0.4]], (k) => 1.6 - k * 0.6, T[1]);
        }
        // the thumb, reaching forward
        g.tube([[-8, -10], [-14, -9], [-17, -6]], (k) => 1.8 - k * 0.6, T[1]);
        // the back of the hand
        g.ellipse(-1, -11, 10, 4.5, (nx, ny) => lit([T[0], T[0], T[1], T[2]], nx, ny));
        // the cut wrist
        g.ellipse(9, -11, 2.5, 3.5, hex('#8a2a2a')); g.set(9, -11, hex('#efe6cc'));
        g.outline(outlineFn(g, mix(INK, T[2], 0.5)));
        g.draw(p);
      },
    };
  },
};

// the Mimic: a wooden chest with a lid that is a mouth, teeth and a tongue
export const mimic = {
  meta: { name: 'Mimic', size: [56, 44], origin: [28, 40], duration: 1.2, loop: true, options: { tint: 0, seed: 1 } },
  create(o) {
    const g = new Grid(-24, -34, 48, 36);
    const W = ramp(['#3a2414', '#5a3820', '#7a4e2c', '#9a6a3c']), IRON = ramp(['#2a2a30', '#5a5a64', '#9a9aa8']);
    return {
      draw(p, t) {
        const u = wrap(t, 1.2) / 1.2, open = 3 + Math.max(0, Math.sin(u * TAU)) * 6;
        g.clear();
        // the box
        g.poly([[-18, -16], [18, -16], [18, 0], [-18, 0]], (x, y, nx, ny) => lit(W, nx, ny));
        for (let y = -14; y < 0; y += 5) g.line(-18, y, 18, y, W[0]);
        g.poly([[-18, -16], [-15, -16], [-15, 0], [-18, 0]], IRON[1]); g.poly([[15, -16], [18, -16], [18, 0], [15, 0]], IRON[1]);
        // the mouth: dark inside, a tongue
        g.poly([[-17, -16], [17, -16], [17, -16 - open], [-17, -16 - open]], hex('#2a0a0e'));
        g.tube([[-6, -16], [-14, -17 - open * 0.4], [-20, -14 + Math.sin(u * TAU * 2) * 2]], (k) => 2.2 - k * 0.8, hex('#c8505a'));
        // the lid
        const ly = -16 - open;
        g.poly([[-19, ly - 7], [19, ly - 7], [19, ly], [-19, ly]], (x, y, nx, ny) => lit(W, nx, ny, 0.2));
        g.poly([[-19, ly - 7], [-16, ly - 7], [-16, ly], [-19, ly]], IRON[1]); g.poly([[16, ly - 7], [19, ly - 7], [19, ly], [16, ly]], IRON[1]);
        g.poly([[-2, ly - 3], [2, ly - 3], [2, ly + 1], [-2, ly + 1]], hex('#d8b040'));
        // teeth on both jaws
        for (let x = -15; x <= 13; x += 4) { g.poly([[x, ly], [x + 3, ly], [x + 1.5, ly + 3]], hex('#efe6cc')); g.poly([[x + 1, -16], [x + 4, -16], [x + 2.5, -19]], hex('#efe6cc')); }
        // an eye on the lid
        g.ellipse(-8, ly - 4, 2.2, 1.6, hex('#ffe070')); g.set(-8, ly - 4, INK);
        g.outline(outlineFn(g, W[0]));
        g.draw(p);
      },
    };
  },
};
