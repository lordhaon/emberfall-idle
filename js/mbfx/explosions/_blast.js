// A ground blast in house style B, shared by the small and big explosions. Origin: the ground under its centre.
// Beats: a white flash, a ball of chunky puffs that cools white > yellow > orange > red > ember > smoke and
// rises, a flat shock ring on the ground, sparks thrown out on arcs, stones (big one), and hard light bands.
import { rng } from '../core.js';

// Emberfall fire ramp, hottest first: white-hot, yellow, orange, red, ember, smoke
const FIRE = ['#fff4c8', '#ffd24a', '#ff8a2a', '#d8432c', '#7a2a3a', '#4a3e52'];
const GLOW = ['#2a0e04', '#4a1c08', '#6a2c0c'];

// a scene palette (8-9 steps, dark to light) -> our six, hottest first
const heatOf = (p) => (p ? [p[6], p[5], p[4], p[3], p[2], p[1]] : FIRE);
const glowOf = (p) => (p ? [p[1], p[2], p[3]] : GLOW);

/** s: { k: size, puffs, sparks, stones, frames, column: extra upward push (mushroom), rings } */
export function blast(pen, st, o, s) {
  const H = heatOf(o.palette), L = glowOf(o.palette), k = s.k;
  const f = Math.round(st.t * 11);              // whole frames since the blast
  if (f >= s.frames) return;

  // light: big and bright on the flash, stepping down and in as it burns out
  const lb = [[16, 11, 7], [15, 10, 6], [13, 8, 5], [11, 6, 0], [8, 0, 0], [5, 0, 0]][Math.min(5, f)];
  const radii = lb.filter((r) => r > 0).map((r) => r * k);
  if (radii.length && f < 4) pen.glow(0, -5 * k, radii, L.slice(0, radii.length).map((c, i) => L[i]));

  // shock ring flat on the ground, racing out and breaking up
  for (let i = 0; i < (s.rings || 1); i++) {
    const g = f - 1 - i * 2;
    if (g >= 0 && g < 4) pen.ring(0, -1, (8 + g * 6) * k, g < 2 ? H[1] : H[3], 0.22, g >= 2 ? 1 : 0);
  }

  // the flash: one frame of white-hot core
  if (f === 0) { pen.disc(0, -5 * k, 6 * k, H[1]).disc(0, -5 * k, 4.5 * k, H[0]); }

  // the fireball: puffs born in the first two frames, flung up and out, cooling and rising
  const r = rng(o.seed), puffs = [];
  for (let i = 0; i < s.puffs; i++) {
    const a = r.range(-Math.PI * 0.92, -Math.PI * 0.08), d = r.range(1, 5) * k, v = r.range(1.6, 3.4) * k;
    const born = r.chance(0.6) ? 0 : 1, r0 = r.range(2.2, 3.8) * k, hot = r.range(0, 1.2), rise = r.range(0.8, 1.6) * k + (s.column || 0) * k * (Math.abs(Math.cos(a)) < 0.4 ? 1 : 0.3);
    const age = f - born;
    if (age < 0) continue;
    const step = Math.floor(age * 0.75 + hot);   // heat step: 0 white ... 5 smoke, then gone
    if (step > 5 || (step === 5 && age > s.frames - 3)) continue;
    const out = d + v * Math.min(age, 3) + 0.4 * v * Math.max(0, age - 3);
    const x = Math.cos(a) * out * 0.85, y = -5 * k + Math.sin(a) * out - rise * age;
    const rr = step < 4 ? r0 * (1 + 0.12 * age) : r0 * Math.max(0.35, 1.1 - 0.12 * (age - 4));
    puffs.push([step, x, y, rr]);
  }
  puffs.sort((p, q) => q[0] - p[0]);              // coolest behind, hottest on top
  for (const [step, x, y, rr] of puffs) pen.disc(x, y, rr, H[step]);

  // sparks: single pixels on arcs, white then yellow then orange, gone by frame 7
  const e = rng(o.seed + 31);
  for (let i = 0; i < s.sparks; i++) {
    const a = e.range(-Math.PI * 0.92, -Math.PI * 0.08), v = e.range(6, 10) * k, life = e.range(3, 6);
    if (f < 1 || f > life) continue;
    const t = f, x = Math.cos(a) * v * t, y = -4 * k + Math.sin(a) * v * t + 1.2 * k * t * t;
    if (y > 0) continue;
    pen.px(x, y, t < 2 ? H[0] : t < 4 ? H[1] : H[2]);
    if (t < 3) pen.px(x - Math.cos(a), y - Math.sin(a), H[1]);   // a short streak while it is fast
  }

  // stones: 2x2 chunks of ground thrown up, falling back (big blast only)
  const g = rng(o.seed + 77);
  for (let i = 0; i < (s.stones || 0); i++) {
    const a = g.range(-Math.PI * 0.8, -Math.PI * 0.2), v = g.range(2.5, 4.5) * k;
    const x = Math.cos(a) * v * f, y = -2 + Math.sin(a) * v * f + 0.6 * k * f * f;
    if (f < 1 || y > -1) continue;
    pen.disc(x, y, 1, o.stone || '#4a3f69').px(x - 1, y - 1, '#6a5a8a');
  }
}
