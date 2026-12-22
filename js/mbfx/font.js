// The Midnight Bitworks pixel font: 5 pixels tall, chunky, drawn by hand for mbfx. Digits, A-Z, + - ! and space.
// Text is lit from the top (a light top row, the base colour, a darker bottom row) and wears a 1px outline in a
// dark shade of its own colour, the house own-colour outline, so it reads over any sky.

const G = {
  '0': ['.xx.', 'x..x', 'x..x', 'x..x', '.xx.'], '1': ['.x.', 'xx.', '.x.', '.x.', 'xxx'],
  '2': ['xxx.', '...x', '.xx.', 'x...', 'xxxx'], '3': ['xxx.', '...x', '.xx.', '...x', 'xxx.'],
  '4': ['x..x', 'x..x', 'xxxx', '...x', '...x'], '5': ['xxxx', 'x...', 'xxx.', '...x', 'xxx.'],
  '6': ['.xx.', 'x...', 'xxx.', 'x..x', '.xx.'], '7': ['xxxx', '...x', '..x.', '.x..', '.x..'],
  '8': ['.xx.', 'x..x', '.xx.', 'x..x', '.xx.'], '9': ['.xx.', 'x..x', '.xxx', '...x', '.xx.'],
  '+': ['...', '.x.', 'xxx', '.x.', '...'], '-': ['...', '...', 'xxx', '...', '...'], '!': ['x', 'x', 'x', '.', 'x'],
  ' ': ['..', '..', '..', '..', '..'],
  A: ['.xx.', 'x..x', 'xxxx', 'x..x', 'x..x'], B: ['xxx.', 'x..x', 'xxx.', 'x..x', 'xxx.'],
  C: ['.xxx', 'x...', 'x...', 'x...', '.xxx'], D: ['xxx.', 'x..x', 'x..x', 'x..x', 'xxx.'],
  E: ['xxxx', 'x...', 'xxx.', 'x...', 'xxxx'], F: ['xxxx', 'x...', 'xxx.', 'x...', 'x...'],
  G: ['.xxx', 'x...', 'x.xx', 'x..x', '.xxx'], H: ['x..x', 'x..x', 'xxxx', 'x..x', 'x..x'],
  I: ['xxx', '.x.', '.x.', '.x.', 'xxx'], J: ['..xx', '...x', '...x', 'x..x', '.xx.'],
  K: ['x..x', 'x.x.', 'xx..', 'x.x.', 'x..x'], L: ['x...', 'x...', 'x...', 'x...', 'xxxx'],
  M: ['x...x', 'xx.xx', 'x.x.x', 'x...x', 'x...x'], N: ['x..x', 'xx.x', 'x.xx', 'x..x', 'x..x'],
  O: ['.xx.', 'x..x', 'x..x', 'x..x', '.xx.'], P: ['xxx.', 'x..x', 'xxx.', 'x...', 'x...'],
  Q: ['.xx.', 'x..x', 'x..x', 'x.x.', '.x.x'], R: ['xxx.', 'x..x', 'xxx.', 'x.x.', 'x..x'],
  S: ['.xxx', 'x...', '.xx.', '...x', 'xxx.'], T: ['xxx', '.x.', '.x.', '.x.', '.x.'],
  U: ['x..x', 'x..x', 'x..x', 'x..x', '.xx.'], V: ['x...x', 'x...x', '.x.x.', '.x.x.', '..x..'],
  W: ['x...x', 'x...x', 'x.x.x', 'xx.xx', 'x...x'], X: ['x..x', 'x..x', '.xx.', 'x..x', 'x..x'],
  Y: ['x.x', 'x.x', '.x.', '.x.', '.x.'], Z: ['xxxx', '..x.', '.x..', 'x...', 'xxxx'],
};
export const FONT_H = 5;

/** Width of a string in font pixels (times scale), with 1px between letters. */
export function textWidth(str, scale = 1) {
  let w = 0;
  for (const ch of String(str).toUpperCase()) w += ((G[ch] || G[' '])[0].length + 1);
  return Math.max(0, w - 1) * scale;
}

/** The text's pixels as a set of "x,y" (font pixels times scale), top-left at 0,0. */
function pixels(str, scale) {
  const out = new Map();
  let x0 = 0;
  for (const ch of String(str).toUpperCase()) {
    const g = G[ch] || G[' '];
    g.forEach((row, y) => { for (let i = 0; i < row.length; i++) if (row[i] === 'x') for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) out.set((x0 + i) * scale + a + ',' + (y * scale + b), y); });
    x0 += g[0].length + 1;
  }
  return out;
}

/** Draw text centred on x with its bottom row at y. cols: { top, base, bottom, edge }.
 *  dither: drop every other pixel (the house way to break text up as it leaves; nothing is see-through). */
export function drawText(pen, str, x, y, cols, scale = 1, dither = false) {
  const px = pixels(str, scale), w = textWidth(str, scale), h = FONT_H * scale, x0 = Math.round(x - w / 2), y0 = Math.round(y - h + 1);
  const edge = new Set();
  for (const key of px.keys()) {
    const [a, b] = key.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (a + dx) + ',' + (b + dy); if (!px.has(k)) edge.add(k); }
  }
  for (const k of edge) { const [a, b] = k.split(',').map(Number); if (!dither || (a + b) % 2) pen.px(x0 + a, y0 + b, cols.edge); }
  for (const [k, row] of px) {
    const [a, b] = k.split(',').map(Number);
    if (dither && (a + b) % 2) continue;
    pen.px(x0 + a, y0 + b, row === 0 ? cols.top : row === FONT_H - 1 ? cols.bottom : cols.base);
  }
}
