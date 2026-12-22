// Fireball, house style B (Banded Glow). Drawn heading right with its head at the origin; the scene flips it.
// A white-hot head in a ring of yellow and orange, a tail of chunky puffs cooling yellow > orange > red >
// ember > smoke as they fall behind, a few sparks, and two hard bands of warm light round the head.
// Prototype: emberfall-idle/pixel-art/fx-fireball/build.py
import { rng } from '../core.js';

// Emberfall fire ramp (palettes/emberfall.json "fire"): smoke, ember, red, orange, yellow, white-hot
const FIRE = ['#4a3e52', '#7a2a3a', '#d8432c', '#ff8a2a', '#ffd24a', '#fff4c8'];

export const mbfx = true;   // runs on our engine

export const meta = {
  name: 'Fireball',
  size: [72, 32],
  origin: [56, 16],
  duration: 8 / 11,   // an 8-frame loop at 11 fps
  loop: true,
  tail: 0.35,         // after stop(): the head is gone, the tail finishes cooling
  options: {
    radius: 4,        // head radius in pixels (the game uses 3, 4 and 6)
    palette: null,    // a 9-step ramp, dark to light (the scene's PAL.*), to recolour it (acid, frost...)
    glow: ['#2a0e04', '#4a1c08'],   // light bands, outside in
    seed: 5,
  },
};

// a 9-step scene palette -> our six steps
const ramp = (p) => (p ? [p[1], p[2], p[3], p[4], p[5], p[6]] : FIRE);

export function draw(pen, st, o) {
  const [SMOKE, EMBER, RED, ORANGE, YELLOW, WHITE] = ramp(o.palette);
  const heat = [YELLOW, ORANGE, RED, EMBER, SMOKE];
  const R = o.radius, k = R / 4, N = 8, f = Math.round(st.t * 11) % N;
  const live = st.stopped === null;            // after stop() only the tail remains
  const since = live ? 0 : Math.round((st.abs - st.stopped) * 11);

  // the tail: puffs spawned by phase so the loop has no seam; each cools and shrinks as it falls behind
  const r = rng(o.seed), life = 7;
  const puffs = [];
  for (let i = 0; i < 13; i++) {
    const born = r.range(0, N), vy = r.range(-0.5, 0.35), r0 = r.range(2.2, 3.6), jy = r.range(-2, 2);
    const age = (((f - born) % N) + N) % N + since;
    if (age < life) puffs.push([-4 * k - age * 4.2 * k, jy * 0.6 * k + vy * age * 2, (r0 * (1 - (age / life) * 0.55) + 0.8) * k, age / life]);
  }
  const G = o.palette ? [o.palette[1], o.palette[2]] : o.glow;
  if (live && G) pen.glow(0, 0, [11 * k, 8 * k], G);
  puffs.sort((a, b) => b[3] - a[3]);
  for (const [x, y, rr, u] of puffs) pen.disc(x, y, rr, heat[Math.min(4, Math.floor(u * 5))]);

  if (live) {
    // the head: orange rim, yellow body, white-hot heart pushed to the front; it pulses a pixel
    const rr = R + (f % 2 ? 0.5 : 0);
    pen.disc(0, 0, rr + 1, ORANGE).disc(0.5, 0, rr - 0.5, YELLOW).disc(1, -0.5, Math.max(1, rr - 2.2), WHITE);
  }
  // sparks: single pixels thrown back, flickering white and yellow
  const e = rng(o.seed + 4);
  for (let i = 0; i < 6; i++) {
    const born = e.range(0, N), vy = e.range(-1.2, 1.2), age = (((f - born) % N) + N) % N + since;
    if (age <= 5) pen.px(-6 * k - age * 5.5 * k, vy * age * 1.6, age % 2 ? YELLOW : WHITE);
  }
}
