// Small explosion: what a fire bolt or a skull's bolt hits with. About 0.7 s. House style B.
import { blast } from './_blast.js';
export const mbfx = true;
export const meta = {
  name: 'Small explosion', size: [64, 48], origin: [32, 44], duration: 8 / 11, loop: false,
  options: { palette: null, seed: 7 },
};
export function draw(pen, st, o) { blast(pen, st, o, { k: 1, puffs: 12, sparks: 8, frames: 8 }); }
