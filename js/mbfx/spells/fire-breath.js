// Fire breath: a roaring cone of fire streaming right from the mouth, white at the lips, cooling to red and
// smoke at its edge, sparks thrown ahead. Recoloured for acid, poison and lightning breath. House style B.
import { breath } from './_breath.js';
import { FIRE } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Fire breath', size: [110, 60], origin: [6, 25], duration: 8 / 11, loop: true, tail: 0.5, options: { palette: null, angle: 0, spread: 0.32, seed: 4 } };
export function draw(pen, st, o) { breath(pen, st, o, { palette: FIRE, life: 7, perFrame: 3, v: 11, cool: 0.95, r0: 2, grow: 0.8, sink: -0.15 }); }
