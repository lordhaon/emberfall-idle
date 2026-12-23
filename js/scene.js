// Emberfall Idle — the battle scene, drawn with pixelfx (being replaced by our own mbfx, effect by effect): the zone behind, the hero (race, gear, animated on
// pixelfx's skeleton), the monster (pixelfx critters, rigged humanoids, or our own pixelfx-style beasts) and every
// hit, spell and number as a pixelfx effect. game.js drives it through window.EFX.
import { createFrame, clearFrame, createFx, composite, poseAt, hex, mix } from '../pixelfx/core/index.js';
import { buildLook, posed, drawPosed, actorOf, weaponIcon, BODIES } from './hero.js';
import * as MON from './monsters.js';
// critters
// swings: we borrow their pose tracks
import * as swSlash from '../pixelfx/fx/melee/sword-slash.js';
import * as swCleave from '../pixelfx/fx/melee/heavy-cleave.js';
import * as swSmash from '../pixelfx/fx/melee/hammer-smash.js';
import * as swThrust from '../pixelfx/fx/melee/thrust.js';
import * as swSweep from '../pixelfx/fx/melee/spear-sweep.js';
// effects
// our own engine (mbfx), replacing pixelfx effects one by one
import { createFx as mbCreateFx } from './mbfx/core.js';
import * as fireball from './mbfx/fire/fireball.js';
import * as smallBoom from './mbfx/explosions/small.js';
import * as bigBoom from './mbfx/explosions/big.js';
import * as hitSpark from './mbfx/impacts/hit-spark.js';
import * as critHit from './mbfx/impacts/crit-hit.js';
import * as bluntHit from './mbfx/impacts/blunt-hit.js';
import * as hitFlash from './mbfx/impacts/hit-flash.js';
import * as dmgNum from './mbfx/ui/damage-number.js';
import * as critNum from './mbfx/ui/crit-number.js';
import { createSprite } from './mbfx/sprite.js';
import { CRITTERS as SPRITES } from './critters.js';
import { NODES } from './gather-art.js';
import * as swingTrail from './mbfx/melee/swing-trail.js';
import * as groundSlam from './mbfx/monster/ground-slam.js';
import * as sporeBurst from './mbfx/monster/spore-burst.js';
import * as acidSplash from './mbfx/monster/acid-splash.js';
import * as lifeSteal from './mbfx/monster/life-steal.js';
import * as shieldBlock from './mbfx/impacts/shield-block.js';
import * as levelUp from './mbfx/ui/level-up.js';
import * as cursed from './mbfx/status/cursed.js';
import * as rage from './mbfx/status/rage.js';
import * as stunned from './mbfx/status/stunned.js';
import * as poisoned from './mbfx/status/poisoned.js';
import * as poof from './mbfx/death/poof.js';
import * as soulRise from './mbfx/death/soul-rise.js';
import * as coinDrop from './mbfx/death/coin-drop.js';
import * as fireBreath from './mbfx/spells/fire-breath.js';
import * as flamePillar from './mbfx/spells/flame-pillar.js';
import * as frostBreath from './mbfx/spells/frost-breath.js';
import * as iceLance from './mbfx/spells/ice-lance.js';
import * as iceShatter from './mbfx/spells/ice-shatter.js';
import * as magicMissile from './mbfx/spells/magic-missile.js';
import * as heal from './mbfx/spells/heal.js';
import * as zapHit from './mbfx/spells/zap-hit.js';
import * as sparkArc from './mbfx/spells/spark-arc.js';
import * as campfire from '../pixelfx/fx/fire/campfire.js';
// weather, one or two per zone
import * as wFireflies from '../pixelfx/fx/weather/fireflies.js';
import * as wLeaves from '../pixelfx/fx/weather/falling-leaves.js';
import * as wFog from '../pixelfx/fx/weather/fog.js';
import * as wRain from '../pixelfx/fx/weather/rain.js';
import * as wSnow from '../pixelfx/fx/weather/snow.js';
import * as wAurora from '../pixelfx/fx/weather/aurora.js';
import * as wStars from '../pixelfx/fx/weather/shooting-stars.js';
const WEATHER = { fireflies: wFireflies, leaves: wLeaves, fog: wFog, rain: wRain, snow: wSnow, aurora: wAurora, stars: wStars };

export const LW = 256, LH = 144, GROUND = 126;
const HERO_X = 84, MON_X = 186;

// ---------- palettes for effects ----------
const PAL = {
  white: ['#1a1420', '#3a3040', '#6a6070', '#a8a0b0', '#d8d0e0', '#f0ecf4', '#ffffff', '#ffffff'],
  gold: ['#2a1405', '#5c3008', '#9a5a0e', '#d48e18', '#f5b92c', '#ffde5e', '#fff4bc', '#ffffff'],
  green: ['#06180a', '#0e3a16', '#1a6a2a', '#2a9a3a', '#4ad05a', '#8af08a', '#d0ffd0', '#ffffff'],
  grey: ['#141218', '#2a2630', '#4a4450', '#6a6470', '#8a8490', '#aaa4b0', '#cac4d0', '#e8e4ec'],
  frost: ['#151a3d', '#212f6b', '#2c58aa', '#3a8bd8', '#62c8f4', '#a6ecff', '#dcfbff', '#ffffff'],
  acid: ['#0e1a06', '#24400c', '#3e6a14', '#5a9a1e', '#82c82a', '#b4ec4a', '#e0ff9a', '#ffffff', '#ffffff'],
  poison: ['#140a1e', '#2a1240', '#4a1e6a', '#6a2a8a', '#8a4ab0', '#b07ad0', '#d8b0f0', '#ffffff', '#ffffff'],
  lightning: ['#0a1030', '#1a2a6a', '#2a50b0', '#4a8af0', '#7ab8ff', '#b0dcff', '#e8f4ff', '#ffffff', '#ffffff'],
  necrotic: ['#0a0a10', '#1a1030', '#30185a', '#4a2a8a', '#6a4ab8', '#9a7ae0', '#d0c0ff', '#ffffff'],
};
const BREATH_PAL = { fire: null, acid: PAL.acid, poison: PAL.poison, lightning: PAL.lightning };

// ---------- the zone behind ----------
let zone = { sky: ['#1d1530', '#3d1f3f', '#7a3040', '#c4583a'], far: '#2e1a34', near: '#3f2238', ground: '#3a2418', top: '#6b4426' }, zoneSeed = 0;
const ridge = (x, seed, amp, base) => base - amp * (0.5 + 0.3 * Math.sin(x * 0.045 + seed) + 0.2 * Math.sin(x * 0.11 + seed * 2.3) + 0.12 * Math.sin(x * 0.27 + seed * 5.1));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let BG = new Uint32Array(LW * LH), ZC = null;
function zoneColors() {
  const c = (h) => hex(h) >>> 0;
  ZC = { sky: zone.sky.map(c), far: c(zone.far), near: c(zone.near), ground: c(zone.ground), top: c(zone.top), dark: mix(c(zone.ground), 0xff000000, 0.35) >>> 0, stone: mix(c(zone.top), c(zone.ground), 0.5) >>> 0 };
}
function paintBackground(scroll) {
  if (!ZC) zoneColors();
  const sky = ZC.sky, n = sky.length;
  for (let y = 0; y < GROUND; y++) {
    const t = y / (GROUND * 0.95);
    for (let x = 0; x < LW; x++) {
      const step = Math.min(n - 1, Math.floor(t * n + BAYER[((y & 3) << 2) | (x & 3)] / 16 - 0.5));
      BG[y * LW + x] = sky[Math.max(0, step)];
    }
  }
  for (let x = 0; x < LW; x++) {
    const hf = Math.round(ridge(x + scroll * 0.2, 1.7 + zoneSeed, 34, 104)), hn = Math.round(ridge(x + scroll * 0.5, 4.2 + zoneSeed, 20, 118));
    for (let y = Math.max(0, hf); y < GROUND; y++) BG[y * LW + x] = y >= hn ? ZC.near : ZC.far;
  }
  const off = Math.floor(scroll) % 16;
  for (let y = GROUND; y < LH; y++) {
    const gy = y - GROUND;
    for (let x = 0; x < LW; x++) {
      let c = gy < 2 ? ZC.top : ZC.ground;
      const xx = x + off;
      if (gy > 3 && ((gy === 6 && xx % 16 < 6) || (gy === 11 && (xx + 7) % 16 < 5) || (gy === 15 && (xx + 3) % 16 < 7))) c = ZC.dark;
      if (gy === 2 && (xx * 7) % 11 === 0) c = ZC.stone;
      BG[y * LW + x] = c;
    }
  }
}
let weather = [], embersOn = true;
const embers = Array.from({ length: 26 }, () => ({ x: Math.random() * LW, y: Math.random() * LH, s: 6 + Math.random() * 12 }));

// ---------- the hero ----------
const H = { spec: null, look: null, x: HERO_X, act: null, hurt: 0, down: false, walk: false, walkT: 0, t: 0, alpha: 1, last: null, flip: false };
// how the hero holds and swings each weapon
const SWINGS = {
  slash: { mod: swSlash, w: 'one' }, cleave: { mod: swCleave, w: 'two' }, smash: { mod: swSmash, w: 'two' },
  thrust: { mod: swThrust, w: 'one' }, sweep: { mod: swSweep, w: 'pole' },
};
const SWING_OF = {
  dagger: 'thrust', rapier: 'thrust', shortsword: 'thrust', scimitar: 'slash', longsword: 'slash', handaxe: 'slash', mace: 'slash',
  battleaxe: 'slash', warhammer: 'slash', greatsword: 'cleave', greataxe: 'cleave', maul: 'smash', greatclub: 'smash', spear: 'sweep', quarterstaff: 'sweep',
};
const TWO = { greatsword: 1, greataxe: 1, maul: 1, greatclub: 1, quarterstaff: 1, spear: 1 };
const READY = { crouch: 3, fx: 11, fy: -21, bx: 9, by: -21, ffx: 7, fbx: -7 };
function holdOf(who) {
  const w = who.weapon, shield = who.shield;
  const versatile2 = !shield && !who.off && (w === 'longsword' || w === 'battleaxe' || w === 'warhammer');
  let kind = SWING_OF[w] || 'thrust';
  if (versatile2) kind = w === 'warhammer' ? 'smash' : 'cleave';
  return { kind, two: !!TWO[w] || versatile2 };
}
// the pose at rest, breathing
function restPose(who, t) {
  const h = holdOf(who), b = Math.sin(t * 2.4);
  let p;
  if (!who.weapon) p = { ...READY, fx: 8, fy: -18 };
  else if (h.kind === 'sweep') p = { ...READY, weapon: who.weapon, sa: -1.42, fx: 11, fy: -21, bx: 7, by: -16 };
  else if (h.two) p = { ...READY, weapon: who.weapon, two: true, sa: h.kind === 'smash' ? 0.62 : -1, fx: 11, fy: -21 };
  else p = { ...READY, weapon: who.weapon, fx: 11, fy: -16, sa: 0.38 };
  p.crouch = (p.crouch || 0) + Math.round(b * 0.6 + 0.4);
  return p;
}
function walkPose(who, t) {
  const p = restPose(who, 0), ph = Math.floor(t * 10) % 8, s = Math.sin((ph / 8) * Math.PI * 2), c = Math.cos((ph / 8) * Math.PI * 2);
  return { ...p, crouch: 2 + Math.abs(c) * 1.5, ffx: 6 * s, fbx: -6 * s, ffy: -Math.max(0, c) * 3, fby: -Math.max(0, -c) * 3, lean: 2 };
}
const OFF_SB = 5.2;   // the off-hand blade raised, so it shows past the body
function withShield(who, p) {
  if (who.off && !p.two) return { ...p, offWeapon: who.off, bx: Math.max(5, Math.min(10, p.fx - 3)), by: -16, sb: OFF_SB };   // a second weapon in the far hand
  if (!who.shield || p.two) return p;
  return { ...p, offWeapon: 'shield', armsFront: true, bx: Math.max(5, Math.min(10, p.fx - 3)), by: -20, bz: 5 };
}
// a swing: its pose track, mapped from the effect's own weapon to ours; hit at the track's first hit
function swingFor(who) {
  const h = holdOf(who), S = SWINGS[h.kind], act = S.mod.act;
  const track = act.poses.map(([t, p, how]) => {
    const q = { ...p };
    if (who.weapon) { q.weapon = who.weapon; q.two = h.two || p.two; } else { delete q.weapon; delete q.two; }
    if (q.offWeapon === 'dagger') delete q.offWeapon;
    delete q.ghost;
    return [t, q, how];
  });
  const hitT = act.hits[0].t, hk = Math.max(0, track.findIndex(([t]) => t >= hitT - 1e-6));
  return { track, hitT, trailFrom: track[Math.max(0, hk - 2)][0], ts: track[0][0], te: Math.min(track[track.length - 1][0], hitT + 0.45), reach: act.target.x };
}
const CAST = [
  [0, { ...READY }], [0.16, { ...READY, crouch: 4, lean: -2, fx: 4, fy: -34, bx: 3, by: -30, armsFront: true }],
  [0.3, { ...READY, x: 3, crouch: 4, lean: 5, fx: 19, fy: -26, bx: -6, by: -24, ffx: 11, fbx: -9, toeB: true }, 'snap'],
  [0.62, { ...READY, x: 1, crouch: 3, lean: 2, fx: 16, fy: -24 }], [0.9, { ...READY }],
];
function castTrack(who) {
  return CAST.map(([t, p, how]) => [t, who.weapon ? { ...p, weapon: who.weapon, sa: p.fx > 15 ? -0.25 : -1.5 } : p, how]);
}

// ---------- the monster ----------
const HUMANOID = {
  goblin: { look: 'goblin', weapon: 'scimitar' }, bullywug: { look: 'bullywug', weapon: 'spear' }, skeleton: { look: 'skeleton', weapon: 'shortsword' },
  ogre: { look: 'ogre', weapon: 'greatclub' }, boneking: { look: 'boneking', weapon: 'greatsword' },
  hobgoblin: { look: 'hobgoblin', weapon: 'longsword', shield: true }, bugbear: { look: 'bugbear', weapon: 'mace' },
  zombie: { look: 'zombie', weapon: null }, ghoul: { look: 'ghoul', weapon: 'claws' },
};
const BEASTS = {
  mushroom: MON.mushroom, myconid: MON.mushroom, violet: MON.mushroomInk, gasspore: MON.mushroomBrute,
  wyrm: MON.wyrm, wyvern: MON.drake, behir: MON.serpent,
};
const WYRMS = { wyrm: 1, wyvern: 1, behir: 1 };
Object.assign(BEASTS, { gelcube: MON.gelCube, stirge: MON.stirge, batswarm: MON.batSwarm, magmamephit: MON.mephit, icemephit: MON.mephit, claw: MON.crawlingClaw, mimic: MON.mimic });
const FIXED_TINT = { magmamephit: 0, icemephit: 1 };
// versions drawn by a pixelfx critter in other colors
// our own hand-made critters (js/critters.js): the sprite to use for a monster kind and tint
const SLIME_KEYS = ['slime', 'slime_red', 'slime_purple', 'slime_crimson'];
const SKULL_KEYS = ['skull', 'skull_green', 'skull_purple'];   // a flameskull's fire colour, picked at random each fight
function spriteKey(k, tint) {
  if (k === 'slime') return SLIME_KEYS[tint] || 'slime';
  if (k === 'ochre') return 'slime_ochre';
  return SPRITES[k] ? k : null;
}
// our critters' second attacks: played for their special, or now and then instead of a plain attack (looks only)
const SPECIAL_ANIM = { snake: 'spit', skull: 'spit', wisp: 'zap', frog: 'swallow', banshee: 'wail' };
const ALT_ANIM = { bat: 'screech', ghost: 'wail', specter: 'wail', eyeball: 'lash', gazer: 'lash' };
const STILL_ANIM = { spit: 1, zap: 1, wail: 1, screech: 1 };   // these stay put (no lunge)
function spriteAnim(name) { return M.sprite && M.fx && M.fx.has(name) ? name : null; }
// critters that end their death on the floor (the poof goes there), not where they hovered
const FALLS = { bat: 1, skull: 1 };
const FLY_HIGH = { bat: 1, stirge: 1, batswarm: 1 }, FLY_LOW = { wisp: 1, magmamephit: 1, icemephit: 1 };
const UNDEAD = { skeleton: 1, boneking: 1, ghost: 1, skull: 1, zombie: 1, ghoul: 1, specter: 1, banshee: 1, claw: 1 };  // big beasts, drawn facing right so flipped
const M = { m: null, kind: null, fx: null, look: null, who: null, x: MON_X, y: 0, act: null, hurt: 0, fade: 0, dead: false, lunge: 0, flying: false, t: 0, enter: 0, last: null };
function setMonster(m) {
  if (M.fx) M.fx.stop();
  M.m = m; M.kind = m ? m.type || m.kind : null; M.fx = null; M.sprite = false; M.look = null; M.who = null; M.act = null; M.hurt = 0; M.fade = 0; M.dead = false; M.lunge = 0; M.t = 0; M.enter = 0;
  if (!m) return;
  const tint = m.tint || 0, k = M.kind;
  M.flying = !!(FLY_HIGH[k] || FLY_LOW[k]);
  M.y = FLY_HIGH[k] ? -30 : FLY_LOW[k] ? -6 : 0;
  if (HUMANOID[k]) {
    const h = HUMANOID[k];
    M.look = buildLook({ monster: h.look, tint });
    M.who = { weapon: h.weapon, shield: !!h.shield };
  } else if (spriteKey(k, tint)) {
    const key = k === 'skull' ? SKULL_KEYS[Math.floor(Math.random() * SKULL_KEYS.length)] : spriteKey(k, tint);
    M.fx = createSprite(SPRITES, SPRITES[key] ? key : spriteKey(k, tint), { x: 0, y: 0 }); M.sprite = true;
  } else if (BEASTS[k]) {
    M.fx = createFx(BEASTS[k], { x: 0, y: 0, tint: FIXED_TINT[k] ?? tint, flip: !!WYRMS[k] || k === 'batswarm', seed: 1 + tint });
  }
}
// where on the monster things land: its middle, its top
function monCenter() {
  const big = M.m && M.m.boss;
  const hgt = M.look ? (big ? 34 : 18) : WYRMS[M.kind] ? 40 : big ? 24 : 12;
  return [M.x + monOffset(), GROUND + M.y - hgt];
}
function monTop() {
  const c = monCenter(); return [c[0], c[1] - (M.m && M.m.boss ? 30 : 16)];
}
function monOffset() { return -Math.sin(Math.min(1, M.lunge) * Math.PI) * 14 + (M.hurt > 0 ? 3 : 0); }

// ---------- live effects ----------
const live = [];
// our effects (mbfx modules) run on our engine, the rest still on pixelfx; both draw into the same frame
const makeFx = (mod, o) => (mod.mbfx ? mbCreateFx(mod, o) : createFx(mod, o));
function spawn(mod, o, extra = {}) {
  const f = makeFx(mod, o);
  live.push({ f, ...extra, age: 0 });
  return f;
}
// a bolt flying from a to b, then onArrive; mod is drawn heading right, flipped to go left
function bolt(mod, a, b, speed, o, onArrive) {
  const dir = b[0] >= a[0] ? 1 : -1;
  const f = makeFx(mod, { ...o, x: a[0], y: a[1], flip: dir < 0 });
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]), T = dist / speed;
  live.push({ f, age: 0, move(e) {
    const u = Math.min(1, e.age / T);
    f.options.x = a[0] + (b[0] - a[0]) * u; f.options.y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * (o.arc || 0);
    if (u >= 1 && !e.arrived) { e.arrived = true; f.stop(); if (onArrive) onArrive(); }
  } });
  return f;
}
function number(text, at, kind) {
  // ours: centred on x, bottom on y
  if (kind === 'crit') return spawn(critNum, { x: at[0], y: at[1] + 6, text: String(text), label: 'CRIT' });
  const pal = kind === 'heal' ? PAL.green : kind === 'miss' ? PAL.grey : kind === 'out' ? PAL.gold : kind === 'frost' ? PAL.frost : null;
  const o = { x: at[0], y: at[1] + 4, text: String(text) };
  if (pal) o.palette = pal;
  return spawn(dmgNum, o);
}
// impact on the monster, by what hit it
function impactOnMonster(info) {
  const c = monCenter(), x = c[0], y = GROUND + M.y;
  const h = Math.max(8, GROUND - c[1]);
  if (info.crit) spawn(critHit, { x: x - 30, y, height: h, flip: false });
  else if (info.dmgType === 'bludgeoning') spawn(bluntHit, { x, y, height: h });
  else spawn(hitSpark, { x: x - 22, y, height: h });
  shake(info.crit ? 3 : 1.4, info.crit ? 0.3 : 0.15);
  M.hurt = 0.22;
  if (M.m && M.m.boss) stop(info.crit ? 0.12 : 0.06);
}
function impactOnHero() {
  spawn(hitFlash, { x: H.x, y: GROUND, side: -1, actor: heroActor() });
  H.hurt = 0.25;
  shake(1.6, 0.18);
}
let shakeAmp = 0, shakeT = 0, hitStop = 0;
const shake = (a, t) => { shakeAmp = Math.max(shakeAmp, a); shakeT = Math.max(shakeT, t); };
const stop = (t) => { hitStop = Math.max(hitStop, t); };

// ---------- the hero's actions ----------
// info: { fx, hit, crit, dmg, dmgType, darts, label, shielded }; onHit runs when it lands (or misses)
function heroStrike(info, onHit) {
  const done = () => {
    if (info.hit) {
      impactOnMonster(info);
      number(info.crit ? info.dmg + '!' : info.dmg, monTop(), info.crit ? 'crit' : 'out');
      if (info.note === 'immune') number('IMMUNE', [monTop()[0], monTop()[1] - 8], 'miss');
    } else number('MISS', monTop(), 'miss');
    if (onHit) onHit();
  };
  const hand = () => { const r = H.last; return r ? [H.x + r.hand[0], GROUND + r.hand[1]] : [H.x + 14, GROUND - 22]; };
  const kind = info.fx || 'melee';
  if (kind === 'melee') {
    const sw = swingFor(H.who);
    const dash = Math.max(0, (M.x + monOffset()) - H.x - sw.reach - (M.m && M.m.boss ? 10 : 0));
    H.act = { kind: 'swing', sw, t: 0, dash, dur: 0.18 + (sw.te - sw.ts) * 0.75 + 0.2, onHit: done, fired: false };
    return;
  }
  // a ranged weapon: an arrow, bolt or bullet (or a thrown weapon, with a higher arc) flies to the monster
  if (kind === 'arrow' || kind === 'throw') {
    H.act = { kind: 'cast', track: castTrack(H.who), t: 0, dur: 0.6, fireAt: 0.22, fired: false, fire: () => {
      const a = hand(), b = monCenter();
      bolt(iceLance, a, b, kind === 'throw' ? 260 : 400, { length: kind === 'throw' ? 9 : 16, arrow: true, palette: PAL.grey, arc: kind === 'throw' ? 10 : 3 }, done);
    } };
    return;
  }
  // spells: cast, then the bolt
  H.act = { kind: 'cast', track: castTrack(H.who), t: 0, dur: 0.9, fireAt: 0.3, fired: false, fire: () => {
    const a = hand(), b = monCenter();
    if (kind === 'firebolt' || kind === 'ray') bolt(fireball, a, b, kind === 'ray' ? 320 : 220, { radius: kind === 'ray' ? 3 : 4, light: 0.9 }, () => { if (info.hit) spawn(smallBoom, { x: b[0], y: GROUND + M.y, light: 0.8 }); done(); });
    else if (kind === 'frost') bolt(iceLance, a, b, 260, { length: 22, light: 0.8 }, () => { if (info.hit) spawn(iceShatter, { x: b[0], y: GROUND + M.y }); done(); });
    else if (kind === 'missiles') {
      const n = info.darts || 3;
      for (let i = 0; i < n; i++) setTimeout(() => spawn(magicMissile, { x: a[0], y: GROUND, height: GROUND - a[1] - 2 * i, reach: b[0] - a[0], seed: 6 + i, light: 0.9 }), i * 110);
      later(1.15, done);
    } else if (kind === 'fireball') bolt(fireball, a, b, 200, { radius: 6, light: 1, arc: 14 }, () => { spawn(bigBoom, { x: b[0], y: GROUND + M.y, light: 1 }); shake(3.5, 0.4); done(); });
    else if (kind === 'breath') {
      const mod = info.dmgType === 'cold' ? frostBreath : fireBreath, pal = BREATH_PAL[info.dmgType];
      const head = H.last ? [H.x + H.last.head[0] + 3, GROUND + H.last.head[1] + 1] : a;
      spawn(mod, { x: head[0], y: head[1], light: 0.9, ...(pal ? { palette: pal } : {}) }, { until: 0.7 });
      later(0.55, done);
    } else if (kind === 'rebuke') { spawn(flamePillar, { x: b[0], y: GROUND + M.y, light: 1 }, { until: 0.9 }); later(0.35, done); }
    else later(0.2, done);
  } };
}
const timers = [];
const later = (t, fn) => timers.push({ t, fn });

// the monster's actions. info: { special, hit, crit, dmg, dmgType, label, shielded }
function monStrike(info, onHit) {
  const done = () => {
    if (info.shielded) { spawn(shieldBlock, { x: H.x, y: GROUND, height: heroH() }); number('BLOCK', heroTop(), 'miss'); }
    else if (info.kind === 'stun') number(info.stun ? 'STUN' : 'SAVE', heroTop(), 'miss');
    else if (info.hit || info.special) {
      if (info.dmg > 0) { impactOnHero(); number(info.crit ? info.dmg + '!' : info.dmg, heroTop(), info.crit ? 'crit' : 'in'); }
      else number('0', heroTop(), 'miss');
    } else number('MISS', heroTop(), 'miss');
    if (onHit) onHit();
  };
  if (info.special) return monSpecial(info, done);
  if (M.look) {
    const sw = swingFor(M.who);
    const dash = Math.max(0, M.x - H.x - sw.reach - 6);
    M.act = { kind: 'swing', sw, t: 0, dash, dur: 0.18 + (sw.te - sw.ts) * 0.75 + 0.2, onHit: done, fired: false };
  } else {
    const alt = Math.random() < 1 / 3 && spriteAnim(ALT_ANIM[M.kind]);
    if (alt) {
      const [pre, all] = M.fx.timing(alt);
      M.act = { kind: 'lunge', anim: alt, still: !!STILL_ANIM[alt], t: 0, dur: all, hitAt: pre, onHit: done, fired: false };
    } else M.act = { kind: 'lunge', t: 0, dur: 0.5, hitAt: 0.22, onHit: done, fired: false };
  }
}
function monSpecial(info, done) {
  const c = monCenter(), hx = H.x + 4, k = M.kind;
  const hy = GROUND - 18;
  // a critter with its own special animation: play it, and let the effect go off on its strike frame
  const sa = info.kind !== 'hold' && !info.late && spriteAnim(SPECIAL_ANIM[k]);
  if (sa && k !== 'frog') {
    const [pre, all] = M.fx.timing(sa);
    M.act = { kind: 'lunge', anim: sa, still: !!STILL_ANIM[sa], t: 0, dur: all, hitAt: pre, onHit: () => monSpecial({ ...info, late: true }, done), fired: false };
    return;
  }
  if (!info.late) M.act = { kind: 'lunge', t: 0, dur: 0.6, hitAt: 9, onHit: null, fired: true };
  if (info.kind === 'hold') {
    // held: the squeeze, the acid, the drinking, at the start of a turn
    if (k === 'stirge') spawn(lifeSteal, drainTo(H.x));
    else if (k === 'gelcube' || k === 'frog' || k === 'mimic') spawn(acidSplash, { x: H.x + 2, y: GROUND });
    else spawn(bluntHit, { x: H.x + 4, y: GROUND, height: 24 });
    later(0.25, done);
  } else if (info.kind === 'engulf' || info.kind === 'swallow' || info.kind === 'drain') {
    M.act = { kind: 'lunge', t: 0, dur: 0.6, hitAt: 0.25, onHit: () => {
      if (info.hit) {
        window.EFX.label(info.kind === 'engulf' ? 'ENGULFED' : info.kind === 'swallow' ? 'SWALLOWED' : 'LATCHED ON', 'hero', '#ff8a5a');
        if (info.kind === 'drain') spawn(lifeSteal, drainTo(H.x));
        else spawn(acidSplash, { x: H.x + 2, y: GROUND });
      }
      done();
    }, fired: false };
    if (sa) { const [pre, all] = M.fx.timing(sa); Object.assign(M.act, { anim: sa, dur: all, hitAt: pre }); }
  } else if ((k === 'magmamephit' || k === 'icemephit') && info.kind !== 'burst') {
    spawn(k === 'icemephit' ? frostBreath : fireBreath, { x: c[0] - 8, y: c[1] - 4, flip: true, light: 0.9, angle: 0.15 }, { until: 0.7 });
    later(0.5, done);
  } else if (info.kind === 'wail') {
    spawn(cursed, { x: H.x, y: GROUND, height: heroH() }, { until: 1.2 }); shake(3, 0.5);
    later(0.5, done);
  } else if (k === 'gazer') {
    const pal = info.ray === 'frost' ? ['#06101e', '#0e2440', '#1a4a7a', '#3a7ab8', '#6ab0e8', '#a8dcff', '#e8f8ff', '#ffffff'] : info.ray === 'fear' ? PAL.necrotic : ['#140a1e', '#2a1440', '#4a2a7a', '#7a4ab8', '#a87ae0', '#d0b0ff', '#f0e8ff', '#ffffff'];
    spawn(magicMissile, { x: c[0] - 6, y: GROUND, height: GROUND - c[1], reach: -(c[0] - 6 - hx), flip: true, palette: pal, light: 1 });
    later(0.9, () => { if (info.stun) spawn(stunned, { x: H.x, y: GROUND, height: heroH() }, { until: 1.6 }); done(); });
  } else if (k === 'wyrm') {
    const mouth = [M.x - 40, GROUND - 58];
    M.fx.options.jaw = 1;
    spawn(info.dmgType === 'cold' ? frostBreath : fireBreath, { x: mouth[0], y: mouth[1], flip: true, light: 1, angle: -0.35 }, { until: 0.9 });
    later(0.6, done); later(1.1, () => { if (M.fx) delete M.fx.options.jaw; });
  } else if (k === 'ogre') {
    later(0.25, () => { spawn(groundSlam, { x: M.x - 30, y: GROUND, reach: 70 }); shake(4, 0.5); });
    later(0.55, done);
  } else if (k === 'mushroom' || k === 'myconid') {
    // Pacifying Spores: a cloud of spores; on a failed save the hero reels, stunned
    spawn(sporeBurst, { x: c[0] - 20, y: GROUND });
    later(0.7, () => { if (info.stun) spawn(stunned, { x: H.x, y: GROUND, height: heroH() }, { until: 1.8 }); done(); });
  } else if (info.kind === 'burst') {
    // the gas spore's Death Burst: it goes up in a cloud of poison
    if (info.dmgType === 'fire') spawn(bigBoom, { x: c[0], y: GROUND + M.y, light: 1 });
    else if (info.dmgType === 'cold') { spawn(iceShatter, { x: c[0], y: GROUND + M.y }); spawn(bigBoom, { x: c[0], y: GROUND + M.y, palette: ['#06101e', '#0e2440', '#1a4a7a', '#3a7ab8', '#6ab0e8', '#a8dcff', '#e8f8ff', '#ffffff', '#ffffff'], light: 0.8 }); }
    else { spawn(sporeBurst, { x: c[0] - 10, y: GROUND }); spawn(bigBoom, { x: c[0], y: GROUND, palette: PAL.acid, light: 0.8 }); }
    shake(3, 0.35);
    later(0.45, done);
  } else if (k === 'wyvern') {
    // Stinger: it whips its tail in; on a hit, poison
    M.act = { kind: 'lunge', t: 0, dur: 0.55, hitAt: 0.25, onHit: () => {
      if (info.hit) { spawn(acidSplash, { x: hx, y: GROUND }); spawn(poisoned, { x: H.x, y: GROUND, height: heroH() }, { until: 1.4 }); }
      done();
    }, fired: false };
  } else if (k === 'behir' || k === 'constrictor' || k === 'mimic') {
    // Constrict: it lunges and wraps; each turn after, the squeeze
    M.act = { kind: 'lunge', t: 0, dur: 0.6, hitAt: 0.25, onHit: () => {
      if (info.hit) { spawn(bluntHit, { x: H.x + 4, y: GROUND, height: 24 }); shake(2, 0.25); if (info.kind === 'grapple') window.EFX.label('HELD', 'hero', '#ff8a5a'); }
      done();
    }, fired: false };
  } else if (k === 'snake') bolt(fireball, [c[0] - 10, GROUND - 8], [hx, hy], 200, { radius: 3, palette: PAL.acid, light: 0.5 }, () => { spawn(acidSplash, { x: hx, y: GROUND }); done(); });
  else if (k === 'wisp') { spawn(sparkArc, { x: hx, y: GROUND, light: 1 }, { until: 0.5 }); spawn(zapHit, { x: hx, y: GROUND - 16, light: 1 }); later(0.3, done); }
  else if (k === 'skull') bolt(fireball, [c[0] - 8, c[1]], [hx, hy], 220, { radius: 4, light: 0.9 }, () => { spawn(smallBoom, { x: hx, y: GROUND, light: 0.8 }); done(); });
  else if (k === 'eyeball' || k === 'boneking') {
    const pal = k === 'boneking' ? PAL.necrotic : ['#1a0408', '#3a0810', '#6a0e1c', '#a8182c', '#e03040', '#ff7a7a', '#ffd0d0', '#ffffff'];
    spawn(magicMissile, { x: c[0] - 6, y: GROUND, height: GROUND - c[1], reach: -(c[0] - 6 - hx), flip: true, palette: pal, light: 1 });
    if (k === 'boneking') spawn(lifeSteal, drainTo(hx));
    later(1.0, done);
  } else later(0.3, done);
}

function heroTop() { const r = H.last; return r ? [H.x + 2, GROUND + r.y0 - 2] : [H.x, GROUND - 44]; }
// life drained from the hero at x to the monster: where its orbs fly
function drainTo(x) { const c = monCenter(); return { x, y: GROUND, height: heroH(), reach: c[0] - x, to: GROUND - c[1] }; }
// the hero's height above the floor, for effects that wrap the body
function heroH() { return Math.max(20, GROUND - heroTop()[1] - 2); }
function heroActor() { return H.last ? actorOf(H.last) : undefined; }

// ---------- updates ----------
function sampleSwing(a, dt, who) {
  a.t += dt;
  const { sw } = a, inT = 0.18, outT = 0.2, mid = a.dur - inT - outT;
  let off, tt;
  if (a.t < inT) { off = a.dash * easeOut(a.t / inT); tt = sw.ts; }
  else if (a.t < inT + mid) { off = a.dash; tt = sw.ts + (sw.te - sw.ts) * ((a.t - inT) / mid); }
  else { off = a.dash * (1 - easeIn((a.t - inT - mid) / outT)); tt = sw.te; }
  if (!a.fired && tt >= sw.hitT) { a.fired = true; if (a.onHit) a.onHit(); }
  a.tt = tt;
  const p = poseAt(sw.track, tt);
  return { p, off, done: a.t >= a.dur };
}
const easeOut = (u) => 1 - (1 - Math.min(1, u)) ** 2, easeIn = (u) => Math.min(1, u) ** 2;

// swing trails: one per swinger, fed the weapon tip each frame of a swing
const trails = { hero: null, mon: null };
// only the strike leaves a trail: the moment before the hit and just after, not the wind-up or the recovery
const striking = (a) => !!(a && a.kind === 'swing' && a.tt !== undefined && a.tt >= a.sw.trailFrom && a.tt < a.sw.hitT + 0.06);
function feedTrail(key, swinging, r, x, y, flip, t) {
  if (swinging && r && r.tip) {
    if (!trails[key]) trails[key] = makeFx(swingTrail, { x: 0, y: 0, pts: [] });
    const s = flip ? -1 : 1, o = trails[key].options;
    o.pts.push({ tip: [x + s * r.tip[0], y + r.tip[1]], hand: [x + s * r.hand[0], y + r.hand[1]], t });
    if (o.pts.length > 12) o.pts.shift();
  }
  const f = trails[key];
  if (!f) return;
  f.options.now = t;
  if (!swinging && (!f.options.pts.length || t - f.options.pts[f.options.pts.length - 1].t > 0.3)) { trails[key] = null; return; }
  f.draw(frame);
}
let phase = 'walk', scroll = 0, campFx = null, rageFx = null, phaseText = '';
const frame = createFrame(LW, LH);
let heroSpecKey = '';

function update(dt) {
  if (hitStop > 0) { hitStop -= dt; dt *= 0.15; }
  H.t += dt; M.t += dt;
  for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const fn = timers[i].fn; timers.splice(i, 1); fn(); } }
  if (phase === 'walk' && !G.node) scroll += dt * 34;   // the road stops while the hero works a node
  if (H.hurt > 0) H.hurt -= dt;
  if (M.hurt > 0) M.hurt -= dt;
  if (M.fade > 0) M.fade += dt * 1.6;
  if (M.m && M.enter < 1) M.enter = Math.min(1, M.enter + dt);
  if (M.fx) { M.fx.update(dt); M.fx.options.x = M.x + monOffset() + (1 - M.enter) * 90; M.fx.options.y = GROUND + M.y; }
  if (M.sprite && M.fx) {   // our critters: their own attack, hurt and idle frames
    const a = M.act;
    if (a && a.kind === 'lunge') M.fx.pose(a.anim || 'attack', a.t / a.dur, a.hitAt / a.dur);
    else if (M.hurt > 0) M.fx.pose('hurt');
    else M.fx.pose('idle');
  }
  for (let i = live.length - 1; i >= 0; i--) {
    const e = live[i]; e.age += dt; e.f.update(dt);
    if (e.move) e.move(e);
    if (e.until !== undefined && e.age >= e.until) e.f.stop();
    if (e.f.done() || e.age > 8) live.splice(i, 1);
  }
  if (campFx) campFx.update(dt);
  if (rageFx) { rageFx.update(dt); rageFx.options.x = H.x; }
  for (const e of embers) {
    e.y -= e.s * dt; e.x += Math.sin((e.y + e.s) * 0.1) * 0.2 - (phase === 'walk' ? dt * 20 : 0);
    if (e.y < -2 || e.x < -2) { e.y = LH; e.x = Math.random() * LW; }
  }
}

function heroPose(dt) {
  const who = H.who;
  if (H.down) return { p: { crouch: 0, fx: -2, fy: -14, bx: 3, by: -14 }, off: 0, rot: -Math.PI / 2 };
  if (H.act) {
    const a = H.act;
    if (a.kind === 'swing') { const s = sampleSwing(a, dt, who); if (s.done) H.act = null; return { p: s.p, off: s.off }; }
    if (a.kind === 'cast') {
      a.t += dt;
      if (!a.fired && a.t >= a.fireAt) { a.fired = true; a.fire(); }
      if (a.t >= a.dur) H.act = null;
      return { p: poseAt(a.track, Math.min(a.t, 0.9)), off: 0 };
    }
    if (a.kind === 'drink') {
      a.t += dt; if (a.t >= a.dur) H.act = null;
      const up = Math.sin(Math.min(1, a.t / a.dur) * Math.PI);
      return { p: { ...restPose(who, H.t), bx: 6 + up * 2, by: -24 - up * 8, armsFront: true, hy: -up }, off: 0 };
    }
  }
  if (G.node) return { p: workPose(G.node.kind, G.node.tool, G.node.t), off: 0 };
  if (phase === 'walk') return { p: walkPose(who, H.t), off: 0 };
  if (H.hurt > 0) return { p: { ...restPose(who, H.t), lean: -3, crouch: 4, hx: 1 }, off: -3 };
  return { p: restPose(who, H.t), off: 0 };
}
function monPose(dt) {
  const who = M.who;
  if (M.act && M.act.kind === 'swing') { const s = sampleSwing(M.act, dt, who); if (s.done) M.act = null; return { p: s.p, off: -s.off }; }
  if (M.m && M.enter < 1) return { p: walkPose(who, M.t), off: (1 - M.enter) * 90 };
  if (M.hurt > 0) return { p: { ...restPose(who, M.t), lean: -3, crouch: 4 }, off: 3 };
  return { p: restPose(who, M.t + 1.3), off: 0 };
}
function stepLunge(dt) {
  const a = M.act; if (!a || a.kind !== 'lunge') return;
  a.t += dt;
  M.lunge = a.still ? 0 : Math.min(1, a.t / a.dur);
  if (!a.fired && a.t >= a.hitAt) { a.fired = true; if (a.onHit) a.onHit(); }
  if (a.t >= a.dur) { M.act = null; M.lunge = 0; }
}

// ---------- gathering (DESIGN-CRAFTING.md step 7): the hero stops at a node and works it; a find floats up ----------
const GATHER = {   // per kind: the node, the tool in hand, where the node's left edge sits from the hero
  mining: { node: 'ore', tool: 'pickaxe', dx: 12 }, wood: { node: 'tree', tool: 'woodaxe', dx: 4 },
  skinning: { node: 'deer', tool: 'skinknife', dx: 12 }, herbs: { node: 'herbs', tool: 'sickle', dx: 12 },
  fishing: { node: 'pool', tool: 'rod', dx: 18 },
};
const G = { node: null };   // { kind, art, x, t, dur, find: { key, n }, popped }
const hexInt = (h) => { const v = parseInt(h.slice(1), 16); return (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >>> 16)) >>> 0; };
const NODE_PX = new Map();
function nodePixels(kind, z) {   // the node's pixels as [x, y, colour], bottom row on the ground
  const key = kind + z;
  if (NODE_PX.has(key)) return NODE_PX.get(key);
  const a = NODES[kind][Math.max(0, Math.min(3, z))], out = [];
  a.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.' && a.pal[row[x]]) out.push([x, y - a.h + 1, hexInt(a.pal[row[x]])]); });
  const r = { w: a.w, h: a.h, px: out }; NODE_PX.set(key, r); return r;
}
const ICON_PX = new Map();
function iconPixels(name) {   // a 12x12 icon from js/sprites.js (window.EFS) as [x, y, colour]
  if (ICON_PX.has(name)) return ICON_PX.get(name);
  const S = window.EFS; let out = null;
  if (S && S.DEFS[name]) {
    const c = S.get(name), d = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer);
    out = []; for (let i = 0; i < d.length; i++) if (d[i] >>> 24) out.push([i % c.width, (i / c.width) | 0, d[i]]);
  }
  ICON_PX.set(name, out); return out;
}
// put pixels into the frame at (x, y) (y: the bottom row), faded by alpha with an ordered dither
function blit(px, x, y, alpha = 1) {
  for (const [dx, dy, c] of px) {
    const X = Math.round(x + dx), Y = Math.round(y + dy);
    if (X < 0 || Y < 0 || X >= LW || Y >= LH) continue;
    if (alpha < 1 && BAYER[(Y & 3) * 4 + (X & 3)] / 16 >= alpha) continue;
    frame.color[Y * LW + X] = c;
  }
}
function line(x0, y0, x1, y1, c) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) { const X = Math.round(x0 + ((x1 - x0) * i) / n), Y = Math.round(y0 + ((y1 - y0) * i) / n); if (X >= 0 && Y >= 0 && X < LW && Y < LH) frame.color[Y * LW + X] = c; }
}
const lerpPose = (a, b, k) => { const o = { ...a }; for (const key in b) o[key] = typeof b[key] === 'number' && typeof a[key] === 'number' ? a[key] + (b[key] - a[key]) * k : b[key]; return o; };
// how the hero works each node (t: seconds into the work)
function workPose(kind, tool, t) {
  if (kind === 'mining' || kind === 'wood') {   // raise slowly, strike fast, a beat on the hit
    const u = (t % 0.8) / 0.8, k = u < 0.55 ? 1 - u / 0.55 : u < 0.72 ? (u - 0.55) / 0.17 : 1;
    const up = { ...READY, weapon: tool, two: true, fx: 1, fy: -33, sa: -2.1, lean: -2, crouch: 2 };
    const down = { ...READY, weapon: tool, two: true, fx: 15, fy: kind === 'wood' ? -18 : -12, sa: kind === 'wood' ? 0.1 : 0.75, lean: 4, crouch: 5 };
    return lerpPose(up, down, u < 0.55 ? 1 - k : k);
  }
  if (kind === 'herbs') return { ...READY, weapon: tool, crouch: 9, lean: 4, fx: 13 + Math.sin(t * 7) * 3, fy: -8, sa: 0.4 + Math.sin(t * 7) * 0.4, bx: 11, by: -10, armsFront: true };
  if (kind === 'skinning') return { ...READY, weapon: tool, crouch: 10, lean: 5, fx: 15 + Math.sin(t * 9) * 2, fy: -8, sa: 0.9, bx: 13, by: -9, armsFront: true, ffx: 8, fbx: -4 };
  return { ...READY, weapon: tool, fx: 8, fy: -20, sa: -0.75 + Math.sin(t * 2.5) * 0.06, bx: 5, by: -18, armsFront: true };   // fishing
}
function stepGather(dt) {
  const g = G.node; if (!g) return;
  g.t += dt;
  if (g.find && !g.popped && g.t >= g.dur * 0.5) {
    g.popped = true;
    const px = iconPixels('m_' + g.find.key), top = heroTop()[1];   // above the hero's head, clear of the node
    if (px) g.pop = { px, x: H.x - 4, y: top - 2, t: 0 };
    number('+' + g.find.n, [H.x + 14, top - 6], 'heal');
  }
  if (g.pop) g.pop.t += dt;
  if (g.t >= g.dur) G.node = null;
}
function drawGather() {
  const g = G.node; if (!g) return;
  const a = g.t < 0.25 ? g.t / 0.25 : g.t > g.dur - 0.35 ? (g.dur - g.t) / 0.35 : 1;
  blit(g.art.px, g.x, GROUND, a);
}
function drawGatherFront() {
  const g = G.node; if (!g) return;
  if (g.kind === 'fishing' && H.last && H.last.tip) {   // the line from the rod's tip to a bobber on the pool
    const tx = H.x + H.last.tip[0], ty = GROUND + H.last.tip[1], bx = g.x + 24, by = GROUND - 4 + Math.round(Math.sin(g.t * 6) * 0.6);
    line(tx, ty, bx, by, 0xffccdce8); frame.color[by * LW + bx] = 0xff3a3ad8; frame.color[(by - 1) * LW + bx] = 0xfff4f4f4;
  }
  if (g.pop) { const k = Math.min(1, g.pop.t / 1.1); blit(g.pop.px, g.pop.x, g.pop.y - k * 16 + 12, 1 - Math.max(0, k - 0.6) / 0.4); }
}

function render(dt) {
  update(dt);
  stepLunge(dt);
  stepGather(dt);
  paintBackground(scroll);
  clearFrame(frame);
  // embers: little lights
  if (embersOn) for (const e of embers) { const i = Math.floor(e.y) * LW + Math.floor(e.x); if (i >= 0 && i < LW * LH) frame.light[i] = e.s > 13 ? 0xff6bcfff : 0xff3d8aff; }
  for (const w of weather) { w.update(dt); w.draw(frame, 'back'); }
  for (const e of live) e.f.draw(frame, 'back');
  if (campFx) campFx.draw(frame);
  drawGather();
  // the monster
  if (M.m && M.fade < 1) {
    const alpha = M.fade > 0 ? 1 - M.fade : 1, blink = M.hurt > 0 && Math.floor(M.hurt * 30) % 2 === 0;
    if (M.look) {
      const { p, off } = monPose(dt);
      const r = posed(withShield(M.who, p), M.look);
      M.last = r;
      const big = M.m.boss;
      feedTrail('mon', striking(M.act), r, M.x + off - (p.x || 0), GROUND + (p.y || 0), true, M.t);
      drawPosed(frame, r, M.x + off - (p.x || 0), GROUND + (p.y || 0), true, { alpha, flash: blink ? { color: 0xffffffff, amount: 0.7 } : null, glowT: M.t });
      void big;
    } else if (M.fx) {
      if (alpha < 1 && !M.fx._stopped) { M.fx.stop(); M.fx._stopped = true; }
      if (M.sprite || !blink) M.fx.draw(frame);
    }
  }
  // the party behind the hero: a companion, then escorts
  for (const a of ALLIES) {
    a.t += dt; if (a.hurt > 0) a.hurt -= dt;
    let off = 0, p;
    if (a.act) {
      a.act.t += dt; const k = Math.min(1, a.act.t / a.act.dur);
      off = Math.sin(k * Math.PI) * a.act.reach;
      if (!a.act.fired && a.act.t >= a.act.hitAt) { a.act.fired = true; a.act.onHit(); }
      if (a.act.t >= a.act.dur) a.act = null;
    }
    if (a.down) p = { crouch: 0, fx: -2, fy: -14, bx: 3, by: -14 };
    else if (phase === 'walk' && !G.node) p = walkPose(a.who, a.t + 0.4);
    else p = restPose(a.who, a.t + 0.7);
    const r = posed(withShield(a.who, p), a.look); a.last = r;
    const blink = a.hurt > 0 && Math.floor(a.hurt * 30) % 2 === 0;
    drawPosed(frame, r, a.x + off + (p.x || 0), GROUND + (p.y || 0), false, { alpha: a.down ? 0.6 : 0.95, flash: blink ? { color: 0xff5050ff, amount: 0.5 } : null, glowT: a.t, rotate: a.down ? -Math.PI / 2 : 0 });
  }
  // the hero
  if (H.look) {
    const { p, off, rot } = heroPose(dt);
    const r = posed(G.node && !H.act && !H.down ? p : withShield(H.who, p), H.look);   // working a node: the tool, no shield
    H.last = r;
    feedTrail('hero', striking(H.act), r, H.x + off + (p.x || 0), GROUND + (p.y || 0), false, H.t);
    const blink = H.hurt > 0 && Math.floor(H.hurt * 30) % 2 === 0;
    drawPosed(frame, r, H.x + off + (p.x || 0), GROUND + (p.y || 0) - (rot ? 1 : 0), false, { alpha: H.down ? 0.7 : 1, flash: blink ? { color: 0xff5050ff, amount: 0.5 } : null, glowT: H.t, rotate: rot || 0 });
  }
  drawGatherFront();
  if (rageFx) rageFx.draw(frame);
  for (const w of weather) w.draw(frame, 'front');
  for (const e of live) e.f.draw(frame, 'front');
}

// ---------- the canvas ----------
let cv = null, ctx = null, low = null, lowCtx = null, img = null, K = 1, EXTRA = 0;   // EXTRA: sky rows added on top when the canvas is taller than 256:144
function init(canvas) {
  cv = canvas; ctx = cv.getContext('2d');
  low = document.createElement('canvas'); low.width = LW; low.height = LH; lowCtx = low.getContext('2d');
  img = lowCtx.createImageData(LW, LH);
  size();
  window.addEventListener('resize', size);
}
function size() {
  if (!cv) return;
  const w = cv.clientWidth * (window.devicePixelRatio || 1);
  K = Math.max(1, Math.floor(w / LW));
  // a taller box (the panel is hidden): keep the scene's scale and stretch the top sky row up to fill it
  const tall = cv.closest('.collapsed');
  EXTRA = tall ? Math.max(0, Math.floor(cv.clientHeight * LW / cv.clientWidth) - LH) : 0;
  cv.width = LW * K; cv.height = (LH + EXTRA) * K;
}
function draw(dt, hud) {
  render(dt);
  composite(frame, img.data, BG, 1);
  lowCtx.putImageData(img, 0, 0);
  let sx = 0, sy = 0;
  if (shakeT > 0) { shakeT -= dt; sx = Math.round((Math.random() * 2 - 1) * shakeAmp); sy = Math.round((Math.random() * 2 - 1) * shakeAmp * 0.6); if (shakeT <= 0) shakeAmp = 0; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (EXTRA) ctx.drawImage(low, 0, 0, LW, 1, sx * K, 0, LW * K, (EXTRA + sy + 1) * K);
  ctx.drawImage(low, sx * K, (sy + EXTRA) * K, LW * K, LH * K);
  ctx.setTransform(K, 0, 0, K, 0, EXTRA * K);
  if (hud) drawHud(hud, dt);
}

// ---------- overlay: bars, names, dice, words ----------
const overlays = [];
function hpBar(x, y, w, cur, max, color) {
  ctx.fillStyle = '#0a070c'; ctx.fillRect(x - 1, y - 1, w + 2, 5);
  ctx.fillStyle = '#4a4050'; ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.round(w * Math.max(0, cur) / max), 3);
}
function text(t, x, y, color, size, align) {
  ctx.font = 'bold ' + (size || 7) + 'px "Courier New", monospace';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000'; ctx.fillText(t, x + 0.6, y + 0.6);
  ctx.fillStyle = color; ctx.fillText(t, x, y);
}
function drawDie(x, y, n, crit, fail) {
  ctx.fillStyle = crit ? '#ffd23a' : fail ? '#7a2a2a' : '#e8e0d0';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; ctx.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 1; ctx.stroke();
  ctx.font = 'bold 8px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = crit ? '#5a2a00' : fail ? '#ffd0d0' : '#1a1020'; ctx.fillText(String(n), x, y + 0.5);
}
function drawHud(hd, dt) {
  hpBar(HERO_X - 16, 8, 32, hd.heroHp, hd.heroMax, '#ff5a4a');
  if (M.m && M.fade < 0.6 && M.enter >= 1 && phase !== 'camp' && phase !== 'down') {
    const big = M.m.boss, w = big ? 56 : 32;
    hpBar(MON_X - w / 2, 8, w, hd.monHp, hd.monMax, '#c7312a');
    text(hd.monName || '', MON_X, 17, big ? '#ffb347' : '#f1e6d8', 6);
  }
  if ((phase === 'camp' || phase === 'town') && phaseText) text(phaseText, LW / 2, 30, '#ffcf6b', 8);
  if (phase === 'down') text('Down…', HERO_X, 40, '#ff6a5a', 8);
  for (let i = overlays.length - 1; i >= 0; i--) {
    const o = overlays[i]; o.t += dt;
    if (o.t >= o.life) { overlays.splice(i, 1); continue; }
    const a = 1 - o.t / o.life;
    ctx.globalAlpha = Math.min(1, a * 3);
    if (o.kind === 'die') { const n = o.t < 0.3 ? 1 + Math.floor(Math.random() * 20) : o.n; drawDie(o.x, o.y, n, o.t >= 0.3 && o.crit, o.t >= 0.3 && o.fail); }
    else text(o.text, o.x, o.y - o.t * 10, o.color, o.size || 7);
    ctx.globalAlpha = 1;
  }
}

// ---------- the party ----------
const ALLIES = [];
const allyOf = (key) => ALLIES.find((a) => a.key === key);
const allyTop = (a) => (a.last ? [a.x + 2, GROUND + a.last.y0 - 2] : [a.x, GROUND - 40]);
function whoOf(spec) {
  const w = spec.gear && spec.gear.weapon ? spec.gear.weapon.base : null;
  return { weapon: spec.cls === 'wizard' && !w ? 'quarterstaff' : w, shield: !!(spec.gear && spec.gear.offhand) && !(w && TWO[w]), off: spec.gear && spec.gear.offWeapon && !(w && TWO[w]) ? spec.gear.offWeapon.base : null };
}
// list: [{ key, spec, down }] (a companion first, then escorts); behind the hero, one after another
function setAllies(list) {
  const keep = ALLIES.splice(0);
  // up to 4 fighters and 2 escorts: closer together when there are many, so all stay in view
  const n = (list || []).length, gap = n > 3 ? Math.max(9, Math.floor(54 / (n - 1))) : 20;
  (list || []).forEach((it, i) => {
    const old = keep.find((a) => a.key === it.key), key = JSON.stringify(it.spec);
    const a = old && old.specKey === key ? old : { key: it.key, specKey: key, look: buildLook(it.spec), who: whoOf(it.spec), t: Math.random() * 3, hurt: 0, act: null, last: null };
    a.key = it.key; a.x = HERO_X - 24 - i * gap; a.down = !!it.down;
    ALLIES.push(a);
  });
}
// an ally's attack: a step forward and the blow (a spell flies from its hand)
function allyStrike(key, info, onHit) {
  const a = allyOf(key);
  const land = () => {
    if (info.hit) { impactOnMonster(info); number(info.crit ? info.dmg + '!' : info.dmg, monTop(), info.crit ? 'crit' : 'out'); }
    else number('MISS', monTop(), 'miss');
    if (onHit) onHit();
  };
  if (!a) { land(); return; }
  if (info.fx === 'arrow' || info.fx === 'throw') {
    a.act = { t: 0, dur: 0.5, reach: 3, hitAt: 0.15, fired: false, onHit: () => { const h = [a.x + 10, GROUND - 22], b = monCenter(); bolt(iceLance, h, b, info.fx === 'throw' ? 260 : 400, { length: info.fx === 'throw' ? 9 : 16, arrow: true, palette: PAL.grey, arc: info.fx === 'throw' ? 10 : 3 }, land); } };
  } else if (info.fx && info.fx !== 'melee') {
    a.act = { t: 0, dur: 0.5, reach: 3, hitAt: 0.15, fired: false, onHit: () => { const h = [a.x + 10, GROUND - 22], b = monCenter(); bolt(fireball, h, b, 240, { radius: 3, light: 0.8 }, land); } };
  } else a.act = { t: 0, dur: 0.5, reach: Math.max(0, M.x - a.x - 40), hitAt: 0.25, fired: false, onHit: land };
}
// the monster hits an ally
function strikeAlly(key, info, onHit) {
  const a = allyOf(key);
  const land = () => {
    if (a) {
      if (info.hit || info.special) { if (info.dmg > 0) { a.hurt = 0.25; spawn(hitFlash, { x: a.x, y: GROUND, side: -1 }); shake(1.2, 0.15); number(info.dmg, allyTop(a), 'in'); } else number('0', allyTop(a), 'miss'); }
      else number('MISS', allyTop(a), 'miss');
    }
    if (onHit) onHit();
  };
  M.act = { kind: 'lunge', t: 0, dur: 0.5, hitAt: 0.22, onHit: land, fired: false };
}

// ---------- the API game.js uses ----------
const EFX = {
  LW, LH, init, draw, size,
  setZone(z, i) {
    zone = z; zoneSeed = i || 0; zoneColors();
    // weather canvases are 320 x 180 with the origin 10 up from the bottom: sit the bottom on the scene's
    weather = (z.weather || []).filter((k) => WEATHER[k]).map((k) => createFx(WEATHER[k], { x: LW / 2, y: LH - 10, seed: 3 + zoneSeed }));
    embersOn = !z.weather || z.weather.indexOf('embers') >= 0;
  },
  setHero(spec) {
    const key = JSON.stringify(spec);
    if (key === heroSpecKey) return;
    heroSpecKey = key;
    H.spec = spec; H.look = buildLook(spec);
    const w = spec.gear && spec.gear.weapon ? spec.gear.weapon.base : null;
    H.who = { weapon: spec.cls === 'wizard' && !w ? 'quarterstaff' : w, shield: !!(spec.gear && spec.gear.offhand) && !(w && TWO[w]), off: spec.gear && spec.gear.offWeapon && !(w && TWO[w]) ? spec.gear.offWeapon.base : null };
  },
  setMonster, setAllies, allyStrike, strikeAlly,
  // a gathering find: the hero stops at the node (kind: mining, wood, skinning, herbs, fishing; z: the material tier)
  // and works it; find: { key, n } floats the material's icon up (key as in S.mats, e.g. 'metal0'), or null for nothing
  gatherNode(kind, z, find) {
    const K = GATHER[kind]; if (!K || (M.m && M.fade < 1)) return;   // a beaten monster that has faded out doesn't count
    G.node = { kind, tool: K.tool, art: nodePixels(K.node, z), x: H.x + K.dx, t: 0, dur: 2.6, find: find || null, popped: false, pop: null };
  },
  allyDown(key, down) { const a = allyOf(key); if (a) a.down = !!down; },
  allyHeal(key, amt) { const a = allyOf(key); if (a) number('+' + amt, allyTop(a), 'heal'); },
  // phases: walk (the road scrolls), fight, camp (campfire), town (standing still), down; text: a line shown in camp or town
  setPhase(p, text) {
    phase = p; phaseText = text === undefined ? (p === 'camp' ? 'Long rest' : '') : text;
    H.down = p === 'down';
    if (p === 'camp' && !campFx) campFx = createFx(campfire, { x: LW / 2 + 6, y: GROUND, light: 1 });
    if (p !== 'camp') campFx = null;
    if (p !== 'fight') EFX.rage(false);
  },
  phaseText(t) { phaseText = t; },
  heroStrike, monStrike,
  healNum(amt) { number('+' + amt, heroTop(), 'heal'); },   // a quiet +HP over the hero (resting)
  heal(amt, potion) {
    if (potion) H.act = { kind: 'drink', t: 0, dur: 0.5 };
    spawn(heal, { x: H.x, y: GROUND, height: heroH() });
    number('+' + amt, heroTop(), 'heal');
  },
  rage(on) {
    if (on && !rageFx) rageFx = makeFx(rage, { x: H.x, y: GROUND, height: heroH() });
    if (!on) rageFx = null;
  },
  status(kind) {
    if (kind === 'paralyzed') spawn(stunned, { x: H.x, y: GROUND, height: heroH() }, { until: 1.6 });
    else if (kind === 'free') spawn(hitSpark, { x: H.x - 16, y: GROUND, height: 20 });
  },
  monsterEvent(kind) {
    const c = monCenter();
    if (kind === 'split') { spawn(acidSplash, { x: c[0], y: GROUND }); M.hurt = 0.3; shake(1.5, 0.2); }
    else if (kind === 'revive') { spawn(poof, { x: c[0], y: GROUND + M.y, height: GROUND + M.y - c[1], size: Math.min(2, Math.max(1, (GROUND + M.y - c[1]) / 16)) }); M.enter = 0; }
    else if (kind === 'fortitude') { M.hurt = 0.4; shake(1, 0.2); }
  },
  shieldUp() { spawn(shieldBlock, { x: H.x, y: GROUND, height: heroH() }); },
  levelUp() { spawn(levelUp, { x: H.x, y: GROUND, height: heroH(), text: 'LEVEL UP!' }); },
  kill(gold) {
    const c = monCenter(), undead = !!UNDEAD[M.kind];
    if (M.sprite && M.fx) {
      // our critters play their death first, then go up in the poof (where they fell)
      const mm = M.m, k = M.kind, f = M.fx, wait = Math.min(0.6, f.deathLength * 0.8), low = FALLS[k];
      f.die();
      later(wait, () => {
        if (M.m === mm) M.fade = 0.001;
        const y = low ? GROUND : GROUND + M.y, h = low ? 6 : GROUND + M.y - c[1];
        spawn(undead ? soulRise : poof, { x: c[0], y, height: h, size: 1 });
      });
      if (gold) later(wait + 0.3, () => spawn(coinDrop, { x: c[0], y: GROUND, height: GROUND - c[1], coins: Math.min(9, 3 + Math.floor(Math.log2(gold + 1))) }));
      return;
    }
    M.fade = 0.001;
    spawn(undead ? soulRise : poof, { x: c[0], y: GROUND + M.y, height: GROUND + M.y - c[1], size: Math.min(2, Math.max(1, (GROUND + M.y - c[1]) / 16)) });
    if (gold) later(0.35, () => spawn(coinDrop, { x: c[0], y: GROUND, height: GROUND - c[1], coins: Math.min(9, 3 + Math.floor(Math.log2(gold + 1))) }));
  },
  label(t, who, color) {
    const x = who === 'hero' ? HERO_X : MON_X;
    overlays.push({ kind: 'text', text: t, x, y: 28, color: color || '#ffcf6b', t: 0, life: 1.2, size: 7 });
  },
  die(n, who, crit, fail) { overlays.push({ kind: 'die', x: who === 'hero' ? HERO_X : MON_X, y: 30, n, crit, fail, t: 0, life: 0.9 }); },
  busy() { return !!(H.act || M.act || timers.length); },
  get heroActing() { return !!H.act; },
  // a still picture of a hero for menus (creation screen): returns a canvas
  portrait(spec, scale, t) {
    const look = buildLook(spec), w = spec.gear && spec.gear.weapon ? spec.gear.weapon.base : null;
    const who = { weapon: spec.cls === 'wizard' && !w ? 'quarterstaff' : w, shield: !!(spec.gear && spec.gear.offhand) && !(w && TWO[w]), off: spec.gear && spec.gear.offWeapon && !(w && TWO[w]) ? spec.gear.offWeapon.base : null };
    const f = createFrame(64, 60);
    clearFrame(f);
    drawPosed(f, posed(withShield(who, restPose(who, t || 0)), look), 24, 56, false, { glowT: t || 0 });
    const c = document.createElement('canvas'); c.width = 64; c.height = 60;
    const im = c.getContext('2d').createImageData(64, 60); composite(f, im.data, null, 1); c.getContext('2d').putImageData(im, 0, 0);
    if (!scale || scale === 1) return c;
    const big = document.createElement('canvas'); big.width = 64 * scale; big.height = 60 * scale;
    const g = big.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, big.width, big.height);
    return big;
  },
  BODIES, weaponIcon,
};
window.EFX = EFX;
export default EFX;
