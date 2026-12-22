// Shared bits for spells, house style B.
import { rng, dim } from '../core.js';
export { rng };

// palettes: the scene's 8-9 step ramps, dark to light; spells index them hottest/brightest first
export const FROST = ['#151a3d', '#212f6b', '#2c58aa', '#3a8bd8', '#62c8f4', '#a6ecff', '#dcfbff', '#ffffff'];
export const ARCANE = ['#140a26', '#2b1252', '#481c88', '#6b2cc0', '#9a48ec', '#c684ff', '#ecc8ff', '#ffffff'];
export const VOLT = ['#0a1030', '#1a2a6a', '#2a50b0', '#4a8af0', '#7ab8ff', '#b0dcff', '#e8f4ff', '#ffffff'];
export const HOLY = ['#3d2027', '#7d3f35', '#c97a4a', '#f2b46a', '#ffd994', '#fff0cf', '#fffaf2', '#ffffff'];
export const FIRE = ['#4a3e52', '#7a2a3a', '#d8432c', '#ff8a2a', '#ffd24a', '#fff4c8', '#fff4c8', '#ffffff'];
/** hottest first: [white, ..., darkest] (7 steps) from a dark-to-light ramp */
export const hot = (p) => [p[p.length - 1], p[6] || p[p.length - 2], p[5], p[4], p[3], p[2], p[1]];
/** rotate (x, y) by angle a */
export const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/** whole animation frames: since start, and since stop() (null while running) */
export const frames = (st) => ({ f: Math.round(st.abs * 11), stopF: st.stopped === null ? Infinity : Math.round(st.stopped * 11) });
/** glow bands for a spell: its mid colours dimmed to faint light (outer, inner), like the fireball's */
export const glowCols = (H) => [dim(H[4], 0.16), dim(H[3], 0.26)];
