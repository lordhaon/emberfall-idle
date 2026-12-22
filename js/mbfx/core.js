// mbfx: the Midnight Bitworks effects engine. Our own code, in the house style (Banded Glow):
// hard pixels only, glow as hard bands, chunky puffs, no outlines on effects, about 11 frames a second.
//
// It draws into the battle scene's frames ({ w, h, ox, oy, color, light }: two Uint32Arrays of packed
// 0xAABBGGRR pixels; `light` is added on top), so our effects and the old ones can run side by side while
// we replace them one by one.
//
// An effect module: { meta: { name, size, origin, duration, loop, fps, options }, draw(pen, t, o), drawBack? }
// A live effect (createFx): { meta, options, t, update(dt), draw(frame, layer), stop(), done() }.
// The scene moves an effect by changing fx.options.x / .y. stop() ends it: nothing new is born, and what is
// already flying finishes cooling for `meta.tail` seconds (no see-through fading).

export const FPS = 11;

// ---------- colour ----------
/** '#rrggbb' -> packed 0xffBBGGRR (numbers pass through). */
export function col(h) {
  if (typeof h === 'number') return h >>> 0;
  let s = h.replace('#', '');
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  const v = parseInt(s.slice(0, 6), 16);
  return ((0xff << 24) | ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255)) >>> 0;
}
/** A colour t of the way from a to b (packed). */
export function blend(a, b, t) {
  a = col(a); b = col(b);
  const ch = (s) => Math.round(((a >>> s) & 255) + (((b >>> s) & 255) - ((a >>> s) & 255)) * t);
  return ((0xff << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0;
}
/** Scale a colour's brightness (for light bands). */
export function dim(c, k) {
  c = col(c);
  const ch = (s) => Math.min(255, Math.round(((c >>> s) & 255) * k));
  return ((0xff << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0;
}

// ---------- seeded random: effects look the same every time ----------
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return { next, range: (a, b) => a + (b - a) * next(), pick: (arr) => arr[Math.floor(next() * arr.length)], chance: (p) => next() < p };
}

// clean pixel circles by diameter, the same shapes as the art toolkit (mbart.py)
const CIRCLES = {
  1: ['x'], 2: ['xx', 'xx'], 3: ['.x.', 'xxx', '.x.'], 4: ['.xx.', 'xxxx', 'xxxx', '.xx.'],
  5: ['.xxx.', 'xxxxx', 'xxxxx', 'xxxxx', '.xxx.'], 6: ['.xxxx.', 'xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx', '.xxxx.'],
  7: ['..xxx..', '.xxxxx.', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..'],
};
function circle(d) {
  if (!CIRCLES[d]) {
    const h = d / 2, rows = [];
    for (let y = 0; y < d; y++) { let r = ''; for (let x = 0; x < d; x++) r += (x + 0.5 - h) ** 2 + (y + 0.5 - h) ** 2 <= h * h - 0.15 * h ? 'x' : '.'; rows.push(r); }
    CIRCLES[d] = rows;
  }
  return CIRCLES[d];
}

// ---------- the pen: draws one effect into a frame, in the effect's own coordinates ----------
// (0, 0) is the effect's origin, x points the way it faces (flip mirrors it), y down.
export class Pen {
  constructor(frame) { this.f = frame; this.x = 0; this.y = 0; this.flip = false; this.lightK = 1; }
  place(x, y, flip) { this.x = Math.round(x); this.y = Math.round(y); this.flip = flip; return this; }
  _i(x, y) {
    const fx = this.x + (this.flip ? -x : x) - this.f.ox, fy = this.y + y - this.f.oy;
    if (fx < 0 || fy < 0 || fx >= this.f.w || fy >= this.f.h) return -1;
    return fy * this.f.w + fx;
  }
  /** One solid pixel. */
  px(x, y, c) { const i = this._i(Math.round(x), Math.round(y)); if (i >= 0) this.f.color[i] = col(c); return this; }
  /** One pixel of light (added to what's behind; hard, not blurred). */
  lit(x, y, c) {
    const i = this._i(Math.round(x), Math.round(y)); if (i < 0) return this;
    const a = this.f.light[i], b = dim(c, this.lightK);
    const ch = (s) => Math.min(255, ((a >>> s) & 255) + ((b >>> s) & 255));
    this.f.light[i] = ((0xff << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0;
    return this;
  }
  _shape(cx, cy, r, fn) {
    const d = Math.max(1, Math.round(2 * r)), m = circle(d), x0 = Math.round(cx - (d - 1) / 2), y0 = Math.round(cy - (d - 1) / 2);
    for (let j = 0; j < d; j++) for (let i = 0; i < d; i++) if (m[j][i] === 'x') fn(x0 + i, y0 + j);
    return this;
  }
  /** A filled pixel circle of radius r (small radii are hand-picked round shapes). */
  disc(cx, cy, r, c) { const k = col(c); return this._shape(cx, cy, r, (x, y) => this.px(x, y, k)); }
  /** The house glow: hard bands of light, outside in, e.g. glow(0, 0, [11, 8], ['#2a0e04', '#4a1a08']).
   *  Bands are light (added), so they brighten any background instead of covering it. */
  glow(cx, cy, radii, colours) {
    // each pixel gets the light of the innermost band that covers it, once: hard steps, no stacking
    const band = new Map();
    radii.forEach((r, k) => this._shape(cx, cy, r, (x, y) => band.set(x + ',' + y, k)));
    for (const [key, k] of band) { const [x, y] = key.split(',').map(Number); this.lit(x, y, colours[k]); }
    return this;
  }
  /** A 1px ring (squash < 1 flattens it; dotted = n leaves a gap every n pixels). */
  ring(cx, cy, r, c, squash = 1, dotted = 0) {
    const k = col(c), steps = Math.max(12, Math.ceil(2 * Math.PI * r * 2)), seen = new Set();
    for (let i = 0; i < steps; i++) {
      const a = (2 * Math.PI * i) / steps, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * squash), key = x + ',' + y;
      if (seen.has(key)) continue;
      seen.add(key);
      if (dotted && seen.size % (dotted + 1) === 0) continue;
      this.px(x, y, k);
    }
    return this;
  }
  /** A 1px line, one pixel per step. */
  line(x0, y0, x1, y1, c) {
    const k = col(c);
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x1 > x0 ? 1 : -1, sy = y1 > y0 ? 1 : -1;
    let err = dx - dy;
    for (;;) {
      this.px(x0, y0, k);
      if (x0 === x1 && y0 === y1) return this;
      const e = 2 * err;
      if (e > -dy) { err -= dy; x0 += sx; }
      if (e < dx) { err += dx; y0 += sy; }
    }
  }
}

const pens = new WeakMap();
const penFor = (frame) => { let p = pens.get(frame); if (!p) pens.set(frame, (p = new Pen(frame))); return p; };

/** A live effect from a module, with the caller's options over the module's defaults. */
export function createFx(mod, o = {}) {
  const meta = mod.meta || {};
  const opts = { ...(meta.options || {}), ...o };
  const D = meta.duration || 1, TAIL = meta.tail ?? 0.3, fps = meta.fps || FPS;
  let t = 0, stopAt = Infinity;
  return {
    meta, options: opts,
    get t() { return t; },
    update(dt) { t += dt; },
    draw(frame, layer) {
      const pen = penFor(frame).place(opts.x || 0, opts.y || 0, !!opts.flip);
      pen.lightK = opts.light ?? 1;
      // time moves in whole animation frames: the house pace, not smooth video
      const tq = Math.floor(t * fps) / fps;
      const st = { t: meta.loop ? tq % D : Math.min(tq, D), abs: tq, stopped: stopAt !== Infinity ? Math.floor(stopAt * fps) / fps : null };
      if (layer !== 'front' && mod.drawBack) mod.drawBack(pen, st, opts);
      if (layer !== 'back') mod.draw(pen, st, opts);
    },
    stop() { if (stopAt === Infinity) stopAt = t; },
    done() { return t - stopAt >= TAIL || (!meta.loop && t >= D); },
  };
}
