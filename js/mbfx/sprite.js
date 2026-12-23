// Sprite player: draws our hand-made frame animations (js/critters.js) the way the scene draws effects:
// { options: {x, y, flip}, update(dt), draw(frame), stop(), done() }, plus the monster's state:
//   pose('idle')            loops on its own clock
//   pose('attack', u, hitU) u: how far through the lunge (0..1); the strike frame lands at hitU
//                           (any other drawn attack too, by its name: 'spit', 'wail', 'lash', ...)
//   has(name), timing(name) whether it has that animation; [seconds to its strike frame, total seconds]
//   pose('hurt')            the flinch frame
//   die()                   plays the death frames once, then done() (the scene then poofs it)
import { Pen, col } from './core.js';

const DECODED = new Map();   // per sprite key: decoded frames, [[dx, dy, colour], ...]
function decode(rows, pal, ox, oy) {
  const out = [];
  rows.split('|').forEach((row, y) => {
    let x = 0;
    for (const m of row.matchAll(/(\d*)(\D)/g)) {
      const n = m[1] ? +m[1] : 1, ch = m[2];
      if (ch !== '.') for (let i = 0; i < n; i++) out.push([x + i - ox, y - oy, col(pal[ch])]);
      x += n;
    }
  });
  return out;
}
function framesOf(all, key) {
  if (DECODED.has(key)) return DECODED.get(key);
  const d = all[key], base = d.like ? all[d.like] : d, anims = {};
  for (const [name, A] of Object.entries(base.anims)) {
    anims[name] = { ms: A.ms, hit: A.hit, glow: A.glow, frames: A.frames.map((f) => decode(f, d.pal, base.ox, base.oy)) };
  }
  DECODED.set(key, anims);
  return anims;
}
const sum = (a, i0, i1) => a.slice(i0, i1).reduce((s, v) => s + v, 0);

export function createSprite(all, key, o = {}) {
  const A = framesOf(all, key);
  let t = 0, anim = 'idle', u = 0, hitU = 0.5, dying = -1, stopped = false;
  const pens = new WeakMap();
  const pick = () => {
    if (dying >= 0) {
      const D = A.death, el = (t - dying) * 1000;
      let acc = 0;
      for (let i = 0; i < D.ms.length; i++) { acc += D.ms[i]; if (el < acc) return [D, i]; }
      return [D, D.ms.length - 1];
    }
    if (anim === 'hurt') return [A.hurt, 0];
    if (anim !== 'idle' && A[anim]) {
      const K = A[anim], h = K.hit ?? K.ms.length - 1, pre = sum(K.ms, 0, h), post = sum(K.ms, h);
      const ms = u < hitU ? (u / hitU) * pre : pre + ((u - hitU) / (1 - hitU)) * post;
      let acc = 0;
      for (let i = 0; i < K.ms.length; i++) { acc += K.ms[i]; if (ms < acc) return [K, i]; }
      return [K, K.ms.length - 1];
    }
    const I = A.idle, total = sum(I.ms, 0), el = (t * 1000) % total;
    let acc = 0;
    for (let i = 0; i < I.ms.length; i++) { acc += I.ms[i]; if (el < acc) return [I, i]; }
    return [I, 0];
  };
  return {
    options: o, meta: { name: key },
    get deathLength() { return sum(A.death.ms, 0) / 1000; },
    update(dt) { t += dt; },
    has(name) { return !!A[name]; },
    timing(name) { const K = A[name], h = K.hit ?? K.ms.length - 1; return [sum(K.ms, 0, h) / 1000, sum(K.ms, 0) / 1000]; },
    pose(name, progress = 0, hit = 0.5) { anim = name; u = Math.max(0, Math.min(0.999, progress)); hitU = Math.max(0.1, Math.min(0.9, hit)); },
    die() { if (dying < 0) dying = t; },
    draw(frame) {
      let pen = pens.get(frame); if (!pen) pens.set(frame, (pen = new Pen(frame)));
      pen.place(o.x || 0, o.y || 0, !!o.flip); pen.lightK = o.light ?? 1;
      const [K, i] = pick(), g = K.glow && K.glow[i];
      if (g) pen.glow(g[0], g[1], g[2], g[3]);
      for (const [x, y, c] of K.frames[i]) pen.px(x, y, c);
    },
    stop() { stopped = true; },
    done() { return stopped || (dying >= 0 && t - dying > this.deathLength + 0.2); },
  };
}
