// Emberfall Idle — gathering trips (DESIGN-CRAFTING.md step 4). From a town the hero goes out on a trip of 10, 25 or 50
// steps to gather one kind of thing (mining, wood cutting, skinning, herbs, fishing) with its gathering tool. Each step
// rolls like the road, but a monster is less likely (12% against 35%). A find is a dice check: d20 + the skill's ability
// (the game has no skill proficiencies) + the tool's quality, against the zone's crafting DC. Party members and hirelings
// come along, fight, and make their own checks. Finds go straight into the bag as materials.
// window.EFGather(api) returns the helpers game.js uses.
(function (root) {
  'use strict';
  // the user's picks 2026-12-22: skills per kind; the gathering tool each needs
  const KINDS = {
    mining: { name: 'Mining', icon: '⛏', skill: 'Athletics', ab: 'str', tool: 'pickaxe', mat: 'metal' },
    wood: { name: 'Wood cutting', icon: '🪓', skill: 'Athletics', ab: 'str', tool: 'woodaxe', mat: 'wood' },
    skinning: { name: 'Skinning', icon: '🔪', skill: 'Survival', ab: 'wis', tool: 'knife', mat: 'leather' },
    herbs: { name: 'Herbs', icon: '🌿', skill: 'Nature', ab: 'int', tool: 'sickle', mat: 'herb' },
    fishing: { name: 'Fishing', icon: '🎣', skill: 'Survival', ab: 'wis', tool: 'rod', mat: 'fish' },
  };
  // the gathering tool's pixel icon for page headers (js/sprites.js); the emoji stay in log lines and as a fallback
  const TOOL_IMG = { pickaxe: 't_pick', woodaxe: 't_axe', knife: 't_knife', sickle: 't_sickle', rod: 't_rod' };
  const kindImg = (K) => window.EFS && window.EFS.DEFS[TOOL_IMG[K.tool]] ? '<img class="mi" src="' + window.EFS.url(TOOL_IMG[K.tool], 2) + '" alt="">' : K.icon;
  const LENGTHS = [10, 25, 50];
  // tuning (listed in DESIGN-CRAFTING.md): per step, the odds of a monster and of a find; a find of another kind; the
  // side finds of mining (gems) and herbs (flax); Rare Essence on longer trips
  const MONSTER = 0.12, FIND = 0.60, OFF_KIND = 0.10, SIDE = 0.15;
  const ESSENCE = { 10: 0, 25: 0.02, 50: 0.04 };

  root.EFGather = function (api) {
    const { R } = api;
    const S = () => api.S();
    const esc = api.esc, fmt = api.fmt;
    const sfx = (n) => api.sfx && api.sfx(n);
    const T = () => S().trip;
    const active = () => !!(S() && S().trip);
    const toolQ = (kind) => { const g = S().tools && S().tools.gear; return g && g[KINDS[kind].tool] != null ? g[KINDS[kind].tool] : null; };
    const canGo = () => S().travel.at != null && !S().trip && !S().rest && !S().travel.hold;

    function start(kind, len) {
      if (!canGo() || toolQ(kind) == null || LENGTHS.indexOf(len) < 0) return;
      S().trip = { kind, len, step: 0, z: S().travel.at, haul: {}, finds: 0, fails: 0, fights: 0 };
      api.say('You head out from ' + api.town().name + ' on a ' + len + '-step ' + KINDS[kind].name.toLowerCase() + ' trip.', 'h');
      api.toast(KINDS[kind].icon + ' Out gathering: ' + KINDS[kind].name + ', ' + len + ' steps'); sfx('step');
      api.started();
    }
    function finish(early, sim) {
      const t = T(); if (!t) return;
      S().trip = null;
      const got = haulText(t.haul);
      api.say('Back in ' + api.town().name + (early ? ' early' : '') + ' from ' + KINDS[t.kind].name.toLowerCase() + ': ' + (got || 'nothing this time') + (t.lost ? ' (your bag was full: ' + t.lost + ' left behind)' : '') + '.', 'g', 'loot');
      if (!sim) { api.toast(KINDS[t.kind].icon + ' Back in town' + (got ? ': ' + got : '')); sfx('town'); }
      api.save();
    }
    const haulText = (h) => Object.keys(h).map((k) => h[k] + ' × ' + api.matName(k)).join(', ');
    function addHaul(t, key, n) {
      if (api.bagFull()) { t.lost = (t.lost || 0) + n; return 0; }
      const m = S().mats; m[key] = (m[key] || 0) + n; t.haul[key] = (t.haul[key] || 0) + n; return n;
    }
    // one gatherer's check for a find; tq: the tool's quality (only the hero carries the tool)
    function check(st, kind, tq) {
      const r = R.d20(0, !!(st.traits && st.traits.lucky)).natural;
      return r + ((st.mods || {})[KINDS[kind].ab] || 0) + (tq != null ? R.TOOL_QUALITY[tq].bonus : 0);
    }
    // a find: the hero and each party member roll; a success gives 1-2, beating the DC by 5 gives 3
    // t: the trip, or for a spot found on the road a one-off { kind, z, len: 0, haul, finds, fails, road: true }
    function find(sim, t, kindNow) {
      const z = t.z;
      const kind = kindNow || (Math.random() < OFF_KIND ? pickOther(t.kind) : t.kind), K = KINDS[kind];
      const dc = R.craftDC(1, z), key = K.mat + z;
      const who = [{ name: 'You', st: api.stats(), tq: kind === t.kind ? toolQ(kind) : null }]
        .concat(api.allies().filter((a) => !a.noAct && a.s && a.s.mods).map((a) => ({ name: a.name, st: a.s, tq: null })));
      let n = 0, side = 0, ess = 0;
      for (const w of who) {
        const total = check(w.st, kind, w.tq);
        if (total < dc) { t.fails++; continue; }
        n += total >= dc + 5 ? 3 : 1 + Math.floor(Math.random() * 2);
        if (Math.random() < SIDE && (kind === 'mining' || kind === 'herbs')) side++;
        if (Math.random() < (ESSENCE[t.len] || 0)) ess++;
      }
      const got = [];
      let shown = null;   // what floats up in the scene
      if (n) { const a = addHaul(t, key, n); if (a) { got.push(a + ' × ' + api.matName(key)); shown = { key, n: a }; } }
      if (side) { const sk = (kind === 'mining' ? 'gem' : 'flax') + z, a = addHaul(t, sk, side); if (a) { got.push(a + ' × ' + api.matName(sk)); shown = shown || { key: sk, n: a }; } }
      if (ess) { const a = addHaul(t, 'essence', ess); if (a) got.push('Rare Essence'); }
      if (got.length) t.finds++;
      if (!sim) {
        if (root.EFX && root.EFX.gatherNode) root.EFX.gatherNode(kind, z, shown);   // the hero works the node in the scene
        if (n && api.bagFull() && !got.length) api.say(K.icon + ' You find ' + api.matName(key) + ' but your bag is full.', 'r');
        else if (t.road) api.say(K.icon + ' ' + ROAD_SPOT[kind] + ' by the road (' + K.skill + ', DC ' + dc + '): ' + (got.length ? got.join(', ') : 'nothing worth taking') + '.', got.length ? 'g' : '');
        else api.say(K.icon + ' ' + (kind !== t.kind ? 'By chance, ' + K.name.toLowerCase() + ': ' : K.name + ' (' + K.skill + ', DC ' + dc + '): ') + (got.length ? got.join(', ') : 'nothing worth taking') + '.', got.length ? 'g' : '');
      }
    }
    // step 5: a gathering spot on the road (a world.js step kind). Any of the five kinds; it needs its tool
    const ROAD_SPOT = { mining: 'An outcrop of ore', wood: 'A fallen tree', skinning: 'Fresh game tracks', herbs: 'A patch of herbs', fishing: 'A quiet pool' };
    function roadFind(z, sim) {
      const kinds = Object.keys(KINDS), kind = kinds[Math.floor(Math.random() * kinds.length)], K = KINDS[kind];
      if (toolQ(kind) == null) { if (!sim) api.say(K.icon + ' ' + ROAD_SPOT[kind] + ' by the road, but you have no ' + R.GATHER_TOOLS[K.tool].name.toLowerCase() + '.'); return null; }
      const t = { kind, z, len: 0, haul: {}, finds: 0, fails: 0, road: true };
      find(sim, t, kind);
      if (t.lost && !sim) api.toast('Bag full: a find left by the road');
      return null;
    }
    const pickOther = (k) => { const o = Object.keys(KINDS).filter((x) => x !== k); return o[Math.floor(Math.random() * o.length)]; };
    // one step of the trip: { fight: m } for a monster, { back: true } when the trip is over, else null
    function step(sim) {
      const t = T(); if (!t) return null;
      t.step++; api.addTime(1440 / 25);
      if (t.step > t.len) { finish(false, sim); return { back: true }; }
      const r = Math.random();
      if (r < MONSTER) { t.fights++; const m = api.makeMonster(api.randomType(t.z), t.z, api.zoneStage(t.z)); if (!sim) api.say('Something stirs while you work: ' + m.name + '!', 'm'); return { fight: m }; }
      if (r < MONSTER + FIND) find(sim, t);
      return null;
    }

    // ---------- the trip in the Map tab ----------
    function townButton() {
      return '<button class="btn" data-gather>🌲 Go gathering<small>mine, chop, skin, forage or fish near town</small></button>';
    }
    function ask() {
      if (!canGo()) return;
      const btns = Object.keys(KINDS).map((k) => { const q = toolQ(k), K = KINDS[k];
        return { text: K.icon + ' ' + K.name + (q == null ? ' (needs a ' + R.GATHER_TOOLS[K.tool].name.toLowerCase() + ')' : ''), disabled: q == null, fn: () => setTimeout(() => askLen(k), 50) }; });
      btns.push({ text: 'Cancel' });
      api.modal('<h3>Go gathering</h3><p class="muted">Pick what to gather. Each needs its gathering tool, sold at a Smithy. Your party comes along and gathers too. Monsters are less likely than on the road.</p>', btns);
    }
    function askLen(kind) {
      const K = KINDS[kind], z = S().travel.at, st = api.stats(), b = ((st.mods || {})[K.ab] || 0) + R.TOOL_QUALITY[toolQ(kind)].bonus;
      api.modal('<h3>' + kindImg(K) + ' ' + K.name + '</h3><p>' + K.skill + ' (' + K.ab.toUpperCase() + ') check, d20 ' + (b >= 0 ? '+' : '') + b + ' against DC ' + R.craftDC(1, z) + '. Finds: ' + esc(api.matName(K.mat + z)) +
        (kind === 'mining' ? ', sometimes gems' : kind === 'herbs' ? ', sometimes flax' : '') + '.</p><p class="muted">25 steps are one game day. Longer trips can find Rare Essence.</p>',
        LENGTHS.map((n) => ({ text: n + ' steps', primary: n === 25, fn: () => start(kind, n) })).concat([{ text: 'Cancel' }]));
    }
    function panelHtml() {
      const t = T(), K = KINDS[t.kind];
      return '<div class="where"><b>' + kindImg(K) + ' ' + K.name + ' near ' + esc(api.town().name) + '</b><span class="muted">🕒 ' + esc(api.timeText()) + '<br>' + t.finds + ' finds · ' + t.fights + ' fights</span></div>' +
        '<div class="bar road"><i style="width:' + Math.min(100, t.step / t.len * 100) + '%"></i><span>step ' + Math.min(t.step, t.len) + ' / ' + t.len + '</span></div>' +
        '<div class="restbox">Haul: ' + esc(haulText(t.haul) || 'nothing yet') + (api.bagFull() ? ' · <b style="color:var(--bad)">bag full</b>' : '') + '</div>' +
        '<div class="mapbtns"><button class="btn" data-gatherback>Head back now<small>keep what you have found</small></button></div>';
    }
    function bind(p) {
      const g = p.querySelector('[data-gather]'); if (g) g.onclick = ask;
      const b = p.querySelector('[data-gatherback]'); if (b) b.onclick = () => {
        if (api.inFight()) { api.toast('Not in the middle of a fight'); return; }
        finish(true); api.started();
      };
    }
    return { roadFind, active, step, finish, townButton, panelHtml, bind, KINDS };
  };
})(window);
