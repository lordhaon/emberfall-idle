// Frost breath: a cone of icy wind blowing right, frost puffs billowing and sinking, wind streaks racing
// through. House style B.
import { breath } from './_breath.js';
import { FROST } from './_lib.js';
export const mbfx = true;
export const meta = { name: 'Frost breath', size: [110, 60], origin: [6, 25], duration: 8 / 11, loop: true, tail: 0.5, options: { palette: null, angle: 0, spread: 0.26, seed: 11 } };
export function draw(pen, st, o) { breath(pen, st, o, { palette: FROST, life: 7, perFrame: 3, v: 11.5, cool: 0.9, r0: 1.5, grow: 0.7, sink: 0.12, streaks: true }); }
