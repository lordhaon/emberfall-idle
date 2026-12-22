// Big explosion: the Fireball spell, and a gas spore going up (fire, cold or acid). About 0.9 s. House style B.
import { blast } from './_blast.js';
export const mbfx = true;
export const meta = {
  name: 'Big explosion', size: [110, 90], origin: [55, 84], duration: 10 / 11, loop: false,
  options: { palette: null, stone: '#4a3f69', seed: 11 },
};
export function draw(pen, st, o) { blast(pen, st, o, { k: 1.7, puffs: 22, sparks: 14, stones: 5, column: 1.2, rings: 2, frames: 10 }); }
