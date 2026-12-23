// Emberfall Idle — travel and quests.
// You pick a road from a town; the hero walks it on their own, one step at a time, and every step rolls for what happens:
// nothing (a line of narration), a monster, an item, a chest (or a mimic), an NPC, something for a quest, a rare, a boss.
// Reaching the far town stops the hero there; you pick the next road. "Wander" rolls Survival to find a town you haven't reached.
// Daily quests (3 + 1 bonus) are taken on automatically each day; towns hold an inn, shops and halls.
// game.js calls window.EFWorld(api) once.
(function (root) {
  'use strict';

  const STAGES_PER_ZONE = 5;
  const ZONE_LEVEL = [1, 5, 10, 15];          // hero level that opens each zone, with the campaign act before it (the user's pick)
  // the town web: one base town per zone (the same for everyone), random towns hang off the town where you heard of them
  const BASE_LINK = [90, 120, 150];           // steps from one zone's base town to the next (tuning values)
  const SIZES = [['hamlet', 50], ['village', 35], ['town', 15]];   // random towns (the user approved 50/35/15)
  const RUMOR_DC = { road: 15, listen: 13, friend: 11, trusted: 11, guild: 0, wander: 0, shared: 11 };   // shared: a town from a friend's hero (Online), rolled with advantage   // the route roll (Survival, WIS); trusted rolls with advantage
  const LOST_MULT = 1.6;                      // a failed route roll: the longest way round
  const MAP_PRICE = [150, 600, 2500, 8000];   // a guild map, by zone (tuning values)
  const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const NAME_A = ['Thorn', 'Kettle', 'Willow', 'Brack', 'Stone', 'Raven', 'Mill', 'Fern', 'Holly', 'Oak', 'Wolf', 'Salt', 'Grey', 'Briar', 'Copper', 'Elder', 'Marsh', 'Rime', 'Cinder', 'Black', 'Gold', 'Hearth', 'Barrow', 'Crow', 'Moss', 'Ember', 'Frost', 'Ash', 'Wren', 'Pike'];
  const NAME_B = ['by', ' Cross', 'wick', 'hollow', 'ford', 'stead', 'moor', 'dale', ' End', 'well', 'gate', 'bridge', 'mere', 'fall', 'holt', 'ton', 'combe', ' Rest'];
  // the in-game clock (the user's pick): 25 steps = 1 day, a long rest = 8 hours, a short rest = 1 hour (5e), asking around = 2 hours
  const DAY_MIN = 1440, STEP_MIN = DAY_MIN / 25, ASK_MIN = 120, DAWN = 6 * 60;
  const ASK_DC_DOWN = 3, FALSE_RUMOR_UP = 2, QHINT_STEPS = 40, QHINT_MULT = 3;   // tuning values
  const SIZE_HAS = { hamlet: 'an inn', village: 'an inn, a shop and a tavern', town: 'an inn, a shop, a tavern, a guild hall and a smithy', base: 'everything' };
  // what one step rolls (the user approved these odds); 'quest' only counts with a quest that can happen here, else quiet
  const ODDS = [['quiet', 28], ['gather', 4], ['event', 8],   // gather: a gathering spot (DESIGN-CRAFTING.md step 5; 4 taken from quiet, tuning)
    ['monster', 35], ['item', 6], ['chest', 5], ['npc', 5], ['quest', 6], ['party', 2], ['rare', 2.5], ['boss', 0.5]];   // party: companions, rescues, escorts
  const MIMIC_CHANCE = 0.12;                  // a chest that is a mimic (tuning value)
  const RARE_KINDS = ['wyvern', 'behir'];     // rares from Cinderwood on; in Ashen Meadows a rare is a tougher local monster
  const RARE_CR_UP = 2, RARE_REWARD = 2;
  const HINT_STEPS = 25, HINT_MULT = 3;       // gossip about a rare: rares 3x as likely for 25 steps
  const QUEST_ITEMS = {
    slime: 'Ooze Gel', bat: 'Bat Wing', mushroom: 'Fungus Cap', snake: 'Snake Fang', wisp: 'Wisp Mote', ghost: 'Ectoplasm',
    skull: 'Charred Bone', eyeball: 'Eye Lens', goblin: 'Goblin Trinket', skeleton: 'Old Bone', bullywug: 'Bullywug Charm',
  };
  const COLLECT_CHANCE = 0.4;
  // hand-in quests (DESIGN-CRAFTING.md step 6, tuning): the daily board's collect slot is one half the time;
  // what a gathering quest may ask for (material kind, where it comes from)
  const HANDIN_DAILY = 0.5;
  const GATHER_MATS = [['metal', 'mining, road outcrops or salvage'], ['wood', 'wood cutting, fallen trees or salvage'], ['leather', 'skinning, game tracks or salvage'], ['herb', 'gathering herbs'], ['fish', 'fishing']];
  // events: the hero tries a d20 check on the spot. save: a saving throw (adds proficiency if the class has it), else a plain check
  const EVENTS = [
    { name: 'Rope Bridge', ab: 'dex', save: true, text: 'A frayed rope bridge sways over a drop.', ok: 'You cross lightly and find a pouch on the far side.', fail: 'A plank snaps and you fall', win: 'gold', lose: 'hurt' },
    { name: 'Stuck Door', ab: 'str', text: 'An old door in a ruin, swollen shut.', ok: 'It bursts open. Something was stored inside.', fail: 'It will not move.', win: 'gear', lose: 'none' },
    { name: 'Old Shrine', ab: 'wis', text: 'A mossy shrine hums faintly.', ok: 'You pray, and your wounds close.', fail: 'Nothing answers.', win: 'heal', lose: 'none' },
    { name: 'Carved Runes', ab: 'int', text: 'Runes cover a standing stone.', ok: 'You puzzle them out and learn something.', fail: 'They flare in your mind. It hurts', win: 'xp', lose: 'hurt' },
    { name: 'Wandering Peddler', ab: 'cha', text: 'A peddler with a heavy pack eyes you.', ok: 'You talk your way into a free potion.', fail: 'No deals today.', win: 'potion', lose: 'none' },
    { name: 'Hidden Trap', ab: 'dex', save: true, text: 'Click. A pressure plate.', ok: 'You jump clear, and spot a cache the trap guarded.', fail: 'Darts strike you', win: 'gold', lose: 'hurt' },
  ];
  const ABN = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };
  const TOKENS = { normal: 1, bonus: 3 };
  // the token shop: 5 offers a day, each once; prices are tuning values (a full day of quests pays about 6 tokens)
  const BOOST_MS = 30 * 60 * 1000;
  const TOKEN_POOL = {
    gear: [{ rarity: 2, price: 6 }, { rarity: 3, price: 15 }],
    potion: [{ key: 'superior', n: 2, price: 2 }, { key: 'supreme', n: 1, price: 5 }],
    skip: [{ kind: 'short', price: 1, name: 'Short rest skip' }, { kind: 'long', price: 3, name: 'Long rest skip' }],
    bag: { price: 5, name: '+3 bag slots (for good)' },
    boost: [{ key: 'xp', price: 3, name: '+50% XP for 30 min' }, { key: 'gold', price: 3, name: '+50% gold for 30 min' }, { key: 'rare', price: 3, name: 'Rares 3× as likely for 30 min' }],
  };

  // ---------- narration: simple lines for now ----------
  const QUIET = [
    ['Fireflies drift over the hedgerows.', 'A crow watches you from a fence post.', 'The wind smells of cut hay and wet earth.', 'You pass an empty farmhouse, its door swinging.', 'A fine grey ash lies on the leaves, though nothing burns.', 'A far-off bell rings, then stops.'],
    ['Mist hangs low over black water.', 'Something big slides off a log and under the surface.', 'Reeds whisper though there is no wind.', 'Frogs croak, then all fall silent at once.', 'Your boots sink to the ankle with every step.', 'A pale light bobs far out on the marsh.'],
    ['Snow squeaks under your boots.', 'Your breath hangs in the air.', 'Green light ripples across the night sky.', 'A frozen hand reaches out of a drift. It does not move. Yet.', 'Wind howls between the peaks.', 'Icicles hang from a ruined watchtower.'],
    ['The black glass is warm under your hand.', 'Lava hisses in a crack beside the path.', 'A star streaks across the red sky.', 'The ground hums, deep and slow.', 'The air shimmers with heat.', 'A dwarf-made stair climbs into the smoke.'],
  ];
  const FIGHT_LINES = ['{m} bars the way!', '{m} leaps from cover!', 'You stumble onto {m}.', '{m} snarls and charges.', 'Something moves: {m}!'];
  const GOSSIP = ['An old woman says the ash fell heaviest the night the stones cracked.', 'A tinker swears the dead walked past his cart last week.', 'A guard grumbles about goblins stealing his boots.', 'A child asks if you have seen a dragon. You have not. Yet.', 'A fisher says the fen lights lead people in and never out.', 'A trapper swears the snow up north is falling upward.'];
  const HEARD = { road: 'A traveller on the road tells you', listen: 'Listening in, you hear', friend: 'Your friend tells you', trusted: 'Your friend draws you a map', guild: 'The guild sells you a map', wander: 'You find a trail' };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fill = (t, m) => t.replace('{m}', m);

  // seeded random: the same day always gives the same quest board
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngOf(seed) { let a = hash(String(seed)) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  root.EFWorld = function (api) {
    const { R, C } = api;
    const S = () => api.S(), stats = () => api.stats();
    const esc = api.esc, fmt = api.fmt, ZONES = api.ZONES;
    const zoneTop = (z) => z * STAGES_PER_ZONE + STAGES_PER_ZONE;
    const zoneStage = (z) => z * STAGES_PER_ZONE + 1 + Math.floor(Math.random() * STAGES_PER_ZONE);
    // a zone opens at its level once the campaign act before it is done; zones an old save had reached stay open
    const allowed = (z) => z === 0 || (web().legacy || []).indexOf(z) >= 0 || (S().level >= ZONE_LEVEL[z] && !!(api.actDone && api.actDone(z - 1)));
    const groupOf = (type) => { for (const g in api.VERSIONS) if (api.VERSIONS[g].indexOf(type) >= 0) return g; return type; };
    const boosted = (k) => !!(S().boosts && S().boosts[k] > Date.now());
    const potionKey = (z) => (z >= 2 ? 'greater' : 'healing');
    const potionName = (k) => { const n = R.POTIONS.find((p) => p.key === k).name; return n.indexOf('Potion') === 0 ? n : 'Potion of ' + n; };

    // ---------- save data ----------
    // travel: at = the town you are in (or null on a road); from, to, step, len: the road; log: the narration
    function ensure() {
      const s = S();
      s.quests = s.quests || { day: '', board: [], log: [] };
      s.tokens = s.tokens || 0;
      delete s.world;
      if (!s.travel) {
        // older saves: you have reached every town your stage allows; you start in the furthest
        const reached = [0];
        const zMax = Math.floor(((s.maxStage || 1) - 1) / STAGES_PER_ZONE);
        for (let z = 1; z < 4; z++) if (z <= zMax && s.level >= [1, 5, 9, 13][z]) reached.push(z);
        s.travel = { at: reached[reached.length - 1], from: null, to: null, step: 0, len: 0, towns: reached, log: [], hint: 0, offer: null, help: null, hold: null };
      }
      web();
      places();
      daily();
    }
    // ---------- the town web ----------
    // s.web.towns[id] = { id, name, z, size (hamlet, village, town, base), parent, dist (steps to the parent), dir, seen, src, fav }
    function web() {
      const s = S();
      if (s.web) return s.web;
      const t = s.travel, old = (t && t.towns) || [0], oldSave = !!(s.places && Object.keys(s.places.towns || {}).length);
      const w = s.web = { towns: {}, n: 0, legacy: old.filter((z) => z > 0), mapDay: '' };
      for (let z = 0; z < 4; z++) w.towns['b' + z] = { id: 'b' + z, name: ZONES[z].town, z, size: 'base', parent: z ? 'b' + (z - 1) : null, dist: z ? BASE_LINK[z - 1] : 0, seen: old.indexOf(z) >= 0, fav: false };
      // the old four towns become the four base towns
      if (t) {
        t.town = t.at != null ? 'b' + t.at : null;
        t.fromTown = t.from != null ? 'b' + t.from : null; t.toTown = t.to != null ? 'b' + t.to : null;
        if (t.at == null && t.wander && old.indexOf(t.to) < 0) w.towns['b' + t.to].seen = false;
        delete t.towns;
        if (s.places) {
          const pt = {}; for (const z in s.places.towns) pt['b' + z] = s.places.towns[z]; s.places.towns = pt;
          const pr = {}; for (const k in s.places.roads) { const r = s.places.roads[k]; const a = 'b' + r.a, b = 'b' + r.b; pr[a + '-' + b] = Object.assign({}, r, { a, b }); } s.places.roads = pr;
        }
      }
      if (t && t.town == null && t.toTown == null) t.town = 'b0';
      if (t && t.at == null && t.town == null && !t.toTown) { t.at = 0; t.town = 'b0'; }
      if (oldSave) say('The four lands have new names now, and towns you hear about join your map as you travel.', 'h');
      if (oldSave && s.quests) { s.quests.day = ''; s.tshop = null; }   // a new board, with the new names
      return w;
    }
    const W = () => web().towns;
    const here = () => { const t = T(); return W()[t.town || t.toTown || 'b0']; };
    const townById = (id) => W()[id];
    const sizeName = (d) => (d.size === 'base' ? 'base town' : d.size);
    const has = (d, what) => d.size === 'base' || d.size === 'town' || (d.size === 'village' && (what === 'tavern' || what === 'shop'));
    function newName() {
      const used = {}; for (const k in W()) used[W()[k].name] = 1;
      for (let i = 0; i < 40; i++) { const n = pick(NAME_A) + pick(NAME_B); if (!used[n]) return n; }
      return pick(NAME_A) + pick(NAME_B) + ' ' + (web().n + 1);
    }
    function rollSize() { let r = Math.random() * 100; for (const [k, w] of SIZES) { if ((r -= w) < 0) return k; } return 'hamlet'; }
    // you hear of a town: it hangs off the town you are in (or the one you left)
    function hear(src, quiet) {
      const t = T(), w = web(), pid = t.town || t.fromTown || 'b0', par = W()[pid];
      const id = 't' + (++w.n), d = { id, name: newName(), z: par.z, size: rollSize(), parent: pid, dist: 5 * rint(8, 30), dir: pick(DIRS), seen: false, src, fav: false, heard: Date.now() };
      w.towns[id] = d;
      if (src === 'guild') d.asked = true;   // a guild map tells you what is there
      if (!quiet) { say(HEARD[src] + ' of ' + d.name + ', ' + d.dist + ' steps to the ' + d.dir + ' of ' + par.name + (d.asked ? ' (a ' + d.size + ')' : '') + '.', 'n', 'npc'); api.toast('🗺 Heard of ' + esc(d.name)); }
      if (api.onHear) api.onHear(id);
      api.dirty();
      return d;
    }
    // a town as a friend's map gives it: name, land, size and walking distance from that land's base town
    function townCard(id) {
      const d = W()[id]; if (!d || d.size === 'base') return null;
      const r = route('b' + d.z, id);
      let dist = r ? r.dist : 0;
      if (!r) for (let k = d; k && k.parent; k = W()[k.parent]) { dist += k.dist; if (k.parent === 'b' + d.z) break; }
      return { name: d.name, z: d.z, size: d.size, dist: Math.max(5, Math.min(3000, Math.round(dist))) };
    }
    // a town from a friend's mail: on your map, off the base town of its land (skipped if you know a town of that name)
    function addShared(card, from) {
      const w = web();
      for (const k in w.towns) if (w.towns[k].name === card.name) return null;
      const id = 't' + (++w.n);
      const d = w.towns[id] = { id, name: card.name, z: card.z, size: card.size, parent: 'b' + card.z, dist: card.dist, dir: pick(DIRS), seen: false, src: 'shared', adv: true, from: from || '', asked: true, fav: false, heard: Date.now() };
      api.dirty();
      return d;
    }
    function buyMap() {
      const s = S(), w = web(), z = here().z, price = MAP_PRICE[z];
      if (T().at == null || w.mapDay === today() || s.gold < price) return;
      s.gold -= price; w.mapDay = today();
      hear('guild'); api.save();
    }
    const mapInfo = () => ({ price: MAP_PRICE[here().z], sold: web().mapDay === today() });
    // the walking distance between two towns over the web, through towns you know
    function route(from, to) {
      const T0 = W(), ok = (k) => k === to || k === from || T0[k].seen || (T0[k].size === 'base' && allowed(T0[k].z));
      const nb = {};
      for (const k in T0) { const d = T0[k]; if (!d.parent || !ok(k) || !ok(d.parent)) continue; (nb[k] = nb[k] || []).push([d.parent, d.dist]); (nb[d.parent] = nb[d.parent] || []).push([k, d.dist]); }
      const dist = { [from]: 0 }, prev = {}, done = {};
      for (;;) {
        let u = null; for (const k in dist) if (!done[k] && (u === null || dist[k] < dist[u])) u = k;
        if (u === null) return null;
        if (u === to) break;
        done[u] = 1;
        for (const [v, w] of nb[u] || []) if (dist[v] === undefined || dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
      }
      const path = [to]; while (path[0] !== from) path.unshift(prev[path[0]]);
      return { dist: dist[to], path };
    }
    const T = () => S().travel;
    // ---------- the clock ----------
    const clk = () => { const s = S(); if (s.clock == null) s.clock = DAWN; return s.clock; };
    function addTime(min) { S().clock = clk() + min; }
    function toMorning() { const c = clk(), d = Math.floor(c / DAY_MIN); S().clock = (c % DAY_MIN < DAWN ? d : d + 1) * DAY_MIN + DAWN; }
    const gameDay = () => Math.floor(clk() / DAY_MIN) + 1;
    function timeText() {
      const m = Math.floor(clk() % DAY_MIN), h = Math.floor(m / 60), part = h < 5 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night';
      return 'Day ' + gameDay() + ', ' + String(h).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') + ' (' + part + ')';
    }
    // places found: towns, roads walked, landmarks (where events happened) and lairs (where rares and bosses waited)
    function places() {
      const s = S();
      if (!s.places) {
        s.places = { towns: {}, roads: {}, marks: {}, lairs: {} };
        for (const k in W()) if (W()[k].seen) s.places.towns[k] = { first: null, visits: 0 };   // known before places were kept
      }
      return s.places;
    }
    const sfx = (n) => api.sfx && api.sfx(n);
    // cat: the journal page a line belongs on (road, fight, loot, npc); without one, monster lines go to fights
    let sayCat = null;
    const OLD_LOOT = /chest|lost purse|still corked|Half buried|You buy|Token shop|lying in the grass/, OLD_NPC = /cleric|farmer|merchant|pilgrim/;
    const catOf = (l) => l.k || (l.c === 'm' || l.c === 'r' || / defeated:/.test(l.t) ? 'fight' : l.c === 'n' || OLD_NPC.test(l.t) ? 'npc' : OLD_LOOT.test(l.t) ? 'loot' : 'road');   // old lines have no k
    function say(text, cls, cat) {
      const t = T(); if (!t) return;
      t.log.push({ t: text, c: cls || '', k: cat || sayCat || undefined }); if (t.log.length > 200) t.log.shift();
      api.dirty();
    }
    // the area you are in: the first half of a road is in the area you left, the second half in the one you go to
    function area() { const t = T(); if (t.at != null) return t.at; return t.step < t.len / 2 ? t.from : t.to; }

    // ---------- asking around: the better of CHA or INT, 2 game hours (none on the road) ----------
    // about a town you have heard of (better directions and what it has), the boss, rares, or where a quest's quarry is
    function askTopics() {
      const out = [], z = here().z;
      for (const d of Object.values(W())) if (!d.seen && !d.asked && d.src && allowed(d.z)) out.push({ key: 'town:' + d.id, label: 'Directions to ' + d.name });
      out.push({ key: 'boss', label: 'The beast that rules ' + ZONES[z].name });
      out.push({ key: 'rare', label: 'Rare beasts nearby' });
      for (const q of S().quests.log) if (!q.done && (q.kind === 'hunt' || q.kind === 'collect')) out.push({ key: 'quest:' + q.id, label: 'Where to find: ' + q.title.replace(/^📜 /, '') });
      return out;
    }
    // who: null (anyone in town), { name, friend, trusted } (a tavern regular), or 'road' (a traveller)
    function askAround(who, onDone) {
      if (T().at == null || api.restInfo()) return;
      const topics = askTopics();
      api.modal('<h3>Ask around' + (who && who.name ? ': ' + esc(who.name) : '') + '</h3><p class="muted">Takes 2 game hours (now ' + esc(timeText()) + '). The better of your CHA or INT, DC ' + (10 + 2 * here().z) + (who && who.friend ? ', with advantage (a friend)' : '') + '.</p>',
        topics.map((tp) => ({ text: tp.label, fn: () => { resolveAsk(tp.key, who, false); if (onDone) onDone(); } })).concat([{ text: 'Never mind' }]));
    }
    function resolveAsk(key, who, sim) {
      const s = S(), t = T(), st = stats(), z = area(), road = who === 'road';
      const ab = st.mods.cha >= st.mods.int ? 'cha' : 'int', mod = st.mods[ab], adv = who && who.friend ? 1 : (st.checkAdv || 0);
      const r = R.d20(adv, st.traits.lucky), total = r.natural + mod, dc = 10 + 2 * z, ok = r.natural === 20 || (r.natural !== 1 && total >= dc);
      const from = road ? 'A traveller' : who && who.name ? who.name : 'An old local';
      const roll = (ab === 'cha' ? 'CHA' : 'INT') + (adv > 0 ? ' with advantage' : '') + ': d20 ' + r.natural + (mod >= 0 ? ' +' : ' ') + mod + ' = ' + total + ' vs DC ' + dc + '.';
      if (!road) addTime(ASK_MIN);
      let line;
      if (key.indexOf('town:') === 0) {
        const d = W()[key.slice(5)]; if (!d) return;
        if (ok) {
          d.asked = true; d.dcMod = -ASK_DC_DOWN; if (who && who.friend) d.adv = true;
          line = from + ' knows ' + d.name + ': a ' + d.size + ' (' + SIZE_HAS[d.size] + ') in ' + ZONES[d.z].name + ', ' + d.dist + ' steps ' + d.dir + ' of ' + W()[d.parent].name + '. With these directions the route roll is easier (DC ' + Math.max(5, RUMOR_DC[d.src] - ASK_DC_DOWN) + (d.adv ? ', with advantage' : '') + ').';
        } else if (r.natural === 1) { d.dcMod = FALSE_RUMOR_UP; line = from + ' sends you the wrong way about ' + d.name + '. (A false rumor: its route roll is harder, DC ' + (RUMOR_DC[d.src] + FALSE_RUMOR_UP) + '.)'; }
        else line = 'Nobody seems to know much about ' + d.name + '.';
      } else if (key === 'boss') {
        if (ok) { t.bossHint = Math.max(t.bossHint || 0, 30); line = from + ' lowers their voice: ' + ZONES[z].bossName + ' has been seen on the roads near here. (Bosses more likely on your next road.)'; }
        else line = 'Nobody wants to talk about it.';
      } else if (key === 'rare') {
        if (ok) { t.hint = Math.max(t.hint || 0, 50); line = from + ' tells you where something rare was seen. (Rares more likely on your next road.)'; }
        else line = 'Nobody has seen anything unusual. Or so they say.';
      } else {
        const q = s.quests.log.find((x) => 'quest:' + x.id === key); if (!q) return;
        if (ok) { t.questHint = QHINT_STEPS; line = from + ' knows where to look for what ' + q.title.replace(/^📜 /, '') + ' needs. (Your quests come up more often for the next ' + QHINT_STEPS + ' steps.)'; }
        else line = 'Nobody can help you with ' + q.title.replace(/^📜 /, '') + '.';
      }
      if (!sim) { say(roll + ' ' + line, ok ? 'g' : 'n', 'npc'); sfx('dice'); if (!road) api.modal('<h3>Asking around</h3><p>' + esc(roll) + '</p><p>' + esc(line) + '</p><p class="muted">Now ' + esc(timeText()) + '.</p>', [{ text: 'OK', primary: true }]); }
      api.save(); api.dirty();
    }

    // ---------- roads ----------
    // a town you have been to: you know the route, so the road takes half the steps (never under 25)
    const KNOWN_MIN = 25;
    const known = (len) => Math.min(len, Math.max(KNOWN_MIN, Math.round(len / 2)));
    function setOut(toId, len, line, wander) {
      const t = T(), d = W()[toId];
      t.from = t.at; t.fromTown = t.town; t.to = d.z; t.toTown = toId; t.at = null; t.town = null; t.step = 0; t.len = len; t.offer = null; t.wander = !!wander;
      say(line, 'h');
      api.onRoad(); api.save();
    }
    // what a trip to a town would take: { len, roll } (roll: the rumor's route roll, for a town you have only heard of)
    function tripTo(id) {
      const t = T(), d = W()[id]; if (t.town == null || !d || id === t.town) return null;
      const r = route(t.town, id); if (!r) return null;
      const via = r.path.length > 2 ? W()[r.path[r.path.length - 2]].name : null;
      if (d.seen) return { len: known(r.dist), via, kind: 'known' };
      if (d.size === 'base' || !d.src || RUMOR_DC[d.src] === 0) return { len: r.dist, via, kind: 'first' };
      return { len: r.dist, lost: Math.round(r.dist * LOST_MULT), via, kind: 'rumor', dc: Math.max(5, RUMOR_DC[d.src] + (d.dcMod || 0)), adv: d.src === 'trusted' || !!d.adv };
    }
    function travelTo(id) {
      const t = T(), d = W()[id]; if (t.at == null || !d || !allowed(d.z) || api.restInfo()) return;
      const tr = tripTo(id); if (!tr) return;
      const from = here().name, via = tr.via ? ', by way of ' + tr.via : '';
      if (tr.kind === 'known') return setOut(id, tr.len, 'You set out from ' + from + ' for ' + d.name + ', by a route you know (' + tr.len + ' steps)' + via + '.');
      if (tr.kind === 'first') return setOut(id, tr.len, 'You set out from ' + from + ' for ' + d.name + ', a first trip (' + tr.len + ' steps)' + via + '.');
      // a town you have only heard of: Survival (WIS) to follow the directions
      const st = stats(), bonus = st.mods.wis, r = R.d20(tr.adv ? 1 : (st.checkAdv || 0), st.traits.lucky), total = r.natural + bonus, ok = total >= tr.dc;
      const roll = 'Survival (WIS)' + (tr.adv ? ' with advantage' : '') + ': d20 ' + r.natural + (bonus >= 0 ? ' +' : ' ') + bonus + ' = ' + total + ' vs DC ' + tr.dc + '.';
      setOut(id, ok ? tr.len : tr.lost, 'You set out from ' + from + ' for ' + d.name + '. ' + roll + (ok ? ' You follow the directions well (' + tr.len + ' steps).' : ' You lose the way and take the long road round (' + tr.lost + ' steps).'));
    }
    // no destination in mind: a Survival (WIS) check decides whether you find somewhere new
    const WANDER_DC = 12;
    function wander() {
      const t = T(); if (t.at == null || api.restInfo()) return;
      const st = stats(), bonus = st.mods.wis, r = R.d20(st.checkAdv || 0, st.traits.lucky), total = r.natural + bonus;
      const roll = 'Survival (WIS): d20 ' + r.natural + (bonus >= 0 ? ' +' : ' ') + bonus + ' = ' + total + ' vs DC ' + WANDER_DC + '.';
      if (total >= WANDER_DC) {
        const d = hear('wander', true);
        return setOut(d.id, d.dist, roll + ' You find a trail no map shows. It leads somewhere new.', true);
      }
      const z = here().z, back = Object.keys(W()).filter((k) => W()[k].seen && W()[k].z === z);
      setOut(pick(back), rint(25, 200), roll + ' You lose your bearings and wander.', true);
    }

    // ---------- one step ----------
    // returns what game.js must do: { fight: m } | { hold: m, kind } | { arrived: true } | null.  sim: offline (no narration)
    function rollStep(sim) {
      const t = T(); if (t.at != null || t.hold) return null;
      t.step++; addTime(STEP_MIN);
      if (t.step >= t.len) return arrive(sim);
      const z = area();
      const rareUp = t.hint > 0 || boosted('rare');
      const lucky = boosted('luck');   // Lucky Road, from a rest-skip ad
      const bossUp = t.bossHint > 0;   // a tavern rumor: the area's boss walks the roads
      const qUp = t.questHint > 0;   // asked around: you know where your quarry is
      const odds = ODDS.map(([k, w]) => [k, (k === 'rare' && rareUp ? w * HINT_MULT : w) * (lucky && (k === 'chest' || k === 'item' || k === 'rare') ? 2 : 1) * (k === 'boss' && bossUp ? 4 : 1) * (k === 'quest' && qUp ? QHINT_MULT : 1)]);
      if (t.questHint > 0) t.questHint--;
      if (t.bossHint > 0) t.bossHint--;
      if (t.hint > 0) t.hint--;
      let kind = root.EF && root.EF.forceStep; if (kind) root.EF.forceStep = null;
      if (!kind) { let r = Math.random() * odds.reduce((a, o) => a + o[1], 0); for (const [k, w] of odds) { if ((r -= w) < 0) { kind = k; break; } } }
      if (kind === 'quest') { const q = questHere(z); if (q) return questStep(q, z, sim); kind = 'quiet'; }
      if (kind === 'gather') { if (api.trip) return api.trip().roadFind(z, sim); kind = 'quiet'; }
      if (kind === 'quiet') { if (!sim) say(pick(QUIET[z])); return null; }
      if (kind === 'monster') { const m = api.makeMonster(randomType(z), z, zoneStage(z)); if (!sim) say(fill(pick(FIGHT_LINES), m.name), 'm'); return { fight: m }; }
      if (kind === 'party') return api.partyStep(z, sim);
      if (kind === 'event') return event(z, sim);
      if (kind === 'item') return findItem(z, sim);
      if (kind === 'chest') return chest(z, sim);
      if (kind === 'npc') { sayCat = 'npc'; try { return npc(z, sim); } finally { sayCat = null; } }
      if (kind === 'rare') { const m = makeRare(z); say('A rare creature crosses your path: ' + m.name + '!', 'r'); return holdFor(m, 'rare'); }
      if (kind === 'boss') { const m = api.makeBoss(z); say(m.name + ' blocks the road!', 'r'); return holdFor(m, 'boss'); }
      return null;
    }
    function randomType(z) { return pick(ZONES[z].enemies); }
    // a monster of a group that lives in zone z (the group's own type if none of its versions does)
    function spawnOf(group, z) { const vs = (api.VERSIONS[group] || [group]).filter((v) => ZONES[z].enemies.indexOf(v) >= 0); return vs.length ? pick(vs) : group; }
    function makeRare(z) {
      const m = api.makeMonster(z >= 1 ? pick(RARE_KINDS) : randomType(z), z, zoneTop(z), { crUp: RARE_CR_UP, reward: RARE_REWARD });
      m.rare = true; m.name = 'Rare ' + m.name;
      return m;
    }
    // a boss or rare waits for your choice: fight it yourself, let the hero fight, or avoid it
    function holdFor(m, kind) {
      if (api.noteBeast) api.noteBeast(m);
      const lr = places().lairs, l = lr[m.name] || (lr[m.name] = { z: area(), kind, met: 0, beaten: 0, first: Date.now() }); l.met++; T().hold = { m, kind }; api.save(); return { hold: m, kind }; }
    function arrive(sim) {
      const t = T(), id = t.toTown, d = W()[id], z = d.z, from = t.fromTown, len = t.len, p = places();
      const tw = p.towns[id] || (p.towns[id] = { first: Date.now(), visits: 0 }); tw.visits++;
      if (from != null) {
        const [a, b] = [from, id].sort(), key = a + '-' + b;
        const rd = p.roads[key] || (p.roads[key] = { a, b, walked: 0, min: len, max: len });
        rd.walked++; rd.min = Math.min(rd.min, len); rd.max = Math.max(rd.max, len);
      }
      t.at = z; t.town = id; t.from = null; t.to = null; t.fromTown = null; t.toTown = null; t.step = 0; t.len = 0; t.offer = null; t.wander = false;
      const isNew = !d.seen;
      d.seen = true;
      say('You reach ' + (isNew ? 'a new ' + sizeName(d) + ': ' : '') + d.name + (isNew ? ' (' + SIZE_HAS[d.size] + ').' : '.'), 'h');
      api.onTown(z, isNew, sim, id);
      return { arrived: true };
    }

    // ---------- events: DC 10 + 2 per area ----------
    function event(z, sim) {
      const s = S(), st = stats(), ev = pick(EVENTS), dc = 10 + z * 2, cr = R.stageCrIndex(zoneTop(z)), ref = R.makeMonster(cr, {});
      const mk = places().marks, mkey = ev.name + '|' + z;
      if (!mk[mkey]) mk[mkey] = { name: ev.name, z, found: 0, first: Date.now() };
      mk[mkey].found++;
      const bonus = ev.save ? R.heroSave(st, ev.ab) : st.mods[ev.ab];
      const r = R.d20(ev.save ? (st.exhausted3 ? -1 : 0) : (st.checkAdv || 0), st.traits.lucky), total = r.natural + bonus;
      let line = ev.name + ': ' + ev.text + ' ' + ABN[ev.ab] + (ev.save ? ' save' : ' check') + ': d20 ' + r.natural + (bonus >= 0 ? ' +' : ' ') + bonus + ' = ' + total + ' vs DC ' + dc + '. ';
      let cls = 'g';
      if (total >= dc) {
        line += ev.ok;
        if (ev.win === 'gold') { const g = Math.round(ref.gold * 3); api.gainGold(g); line += ' +' + fmt(g) + ' gold.'; }
        else if (ev.win === 'gear') { const it = api.dropItem(cr, false), kept = api.addItem(it, true); line += ' ' + it.name + (kept === 'sold' ? ' (sold)' : '') + '.'; if (sim && kept === 'kept') sim.items.push(it); }
        else if (ev.win === 'heal') { s.res.hp = C.maxHp(st, s.res); api.setHp(); line += ' HP full.'; }
        else if (ev.win === 'xp') { const xp = Math.round(ref.xp * 3); api.gainXp(xp); line += ' +' + fmt(xp) + ' XP.'; }
        else if (ev.win === 'potion') { const k = potionKey(z); s.res.potions[k] = (s.res.potions[k] || 0) + 1; line += ' +1 ' + potionName(k) + '.'; }
      } else {
        line += ev.fail; cls = 'm';
        if (ev.lose === 'hurt') {
          // never knocks you out: at worst it leaves you at 1 HP
          const n = R.roll(1 + z, 6).total; s.res.hp = Math.max(1, s.res.hp - n); api.setHp();
          line += ': ' + (1 + z) + 'd6 = ' + n + ' damage.';
        }
      }
      if (!sim) { say(line, cls); sfx('dice'); setTimeout(() => sfx(cls === 'g' ? 'coin' : ev.lose === 'hurt' ? 'hurt' : 'deny'), 350); }
      if (api.onEvent) api.onEvent(z, cls === 'g', sim);
      return null;
    }

    // ---------- loot on the ground ----------
    function findItem(z, sim) {
      const s = S(), cr = R.stageCrIndex(zoneTop(z)), ref = R.makeMonster(cr, {});
      const r = Math.random();
      if (!sim) sfx(r < 0.8 ? 'coin' : 'item');
      if (r < 0.5) { const g = Math.round(ref.gold * rint(1, 3)); api.gainGold(g); if (!sim) say('Something glints in the dirt: a lost purse, +' + fmt(g) + ' gold.', 'g', 'loot'); return null; }
      if (r < 0.65) { const k = pick(['rations', 'rations', 'rations', 'stew', 'sausage', 'boar', 'cake']), n = k === 'rations' ? rint(2, 5) : 1; api.addFood(k, n); if (!sim) say('You find ' + (n > 1 ? n + ' ' : 'a ') + api.foodName(k) + ' in an abandoned pack.', 'g', 'loot'); return null; }
      if (r < 0.8) { const k = potionKey(z); s.res.potions[k] = (s.res.potions[k] || 0) + 1; if (!sim) say('You find a ' + potionName(k) + ', still corked.', 'g', 'loot'); return null; }
      const it = api.dropItem(cr, false), kept = api.addItem(it, true);
      if (!sim) say('Half buried by the path: ' + it.name + (kept === 'sold' ? ' (sold: bag full or auto-sell)' : '') + '.', 'g', 'loot');
      else if (kept === 'kept') sim.items.push(it);
      return null;
    }
    // ---------- chests: pick the lock (DEX; rogues add proficiency for thieves' tools), else force it (STR). Or it bites. ----------
    function chest(z, sim) {
      const s = S(), st = stats(), dc = 10 + z * 2, cr = R.stageCrIndex(zoneTop(z));
      if (Math.random() < MIMIC_CHANCE) {
        const m = api.makeMonster('mimic', z, zoneTop(z));
        if (!sim) { say('A chest sits by the road. You reach for the lid, and it opens its mouth. Mimic!', 'm'); sfx('mimic'); }
        return { fight: m };
      }
      const lockBonus = st.mods.dex + (st.cls === 'rogue' ? st.prof : 0);
      const a = R.d20(0, st.traits.lucky), b = R.d20(0, st.traits.lucky);
      const pickOk = a.natural + lockBonus >= dc, forceOk = !pickOk && b.natural + st.mods.str >= dc;
      let line = 'A chest by the road. Pick the lock (DEX): d20 ' + a.natural + ' ' + (lockBonus >= 0 ? '+' : '') + lockBonus + ' vs DC ' + dc + (pickOk ? ', click!' : ', no luck.');
      if (!pickOk) line += ' Force it (STR): d20 ' + b.natural + ' ' + (st.mods.str >= 0 ? '+' : '') + st.mods.str + (forceOk ? ', it bursts open!' : ', it holds. You leave it.');
      if (pickOk || forceOk) {
        const ref = R.makeMonster(cr, {}), parts = [];
        const g = Math.round(ref.gold * rint(2, 4)); api.gainGold(g); parts.push('+' + fmt(g) + ' gold');
        if (Math.random() < 0.4) { const k = potionKey(z); s.res.potions[k] = (s.res.potions[k] || 0) + 1; parts.push(potionName(k)); }
        if (Math.random() < 0.35) { const it = api.dropItem(cr, false), kept = api.addItem(it, true); parts.push(it.name + (kept === 'sold' ? ' (sold)' : '')); if (sim && kept === 'kept') sim.items.push(it); }
        line += ' Inside: ' + parts.join(', ') + '.';
      }
      if (!sim) { say(line, 'g', 'loot'); sfx(pickOk || forceOk ? 'chest' : 'locked'); }
      return null;
    }
    // ---------- NPCs: a trader, someone who needs help, gossip, a healer ----------
    function npc(z, sim) {
      const s = S(), t = T(), st = stats();
      let kind = pick(['trade', 'help', 'gossip', 'heal', 'rumor']);
      if (kind === 'rumor') {
        // half the time a traveller knows the way to a town you have heard of
        const unk = Object.values(W()).filter((d) => !d.seen && !d.asked && d.src && allowed(d.z));
        if (unk.length && Math.random() < 0.5) { const d = pick(unk); if (!sim) say('A traveller stops to talk. You ask about ' + d.name + '.', 'n'); resolveAsk('town:' + d.id, 'road', sim); return null; }
        hear('road', !!sim); return null;
      }
      if (!sim) sfx('npc');
      if (kind === 'help' && t.help) kind = 'gossip';
      if (sim && kind === 'trade') kind = 'gossip';      // nobody to haggle with while you're away
      if (kind === 'trade') {
        const cr = R.stageCrIndex(zoneTop(z));
        if (Math.random() < 0.5) { const k = potionKey(z), p = R.POTIONS.find((x) => x.key === k); t.offer = { potion: k, price: p.price, name: p.name }; }
        else { const it = R.makeItem(R.lootRarity(cr, false), null, null, cr); t.offer = { item: it, price: R.SHOP_PRICE[it.rarity], name: it.name }; }
        say('A travelling merchant waves you over: "' + t.offer.name + ', only ' + fmt(t.offer.price) + ' gold." (See the Map tab.)', 'n');
        api.toast('🧳 A merchant offers ' + esc(t.offer.name));
        return null;
      }
      if (kind === 'help') {
        const ref = R.makeMonster(R.stageCrIndex(zoneTop(z)), {});
        t.help = { need: 3, have: 0, gold: ref.gold * 4, xp: ref.xp * 3 };
        if (!sim) say('A frightened farmer begs you: "Clear the road ahead. Kill the next 3 beasts you meet." (' + fmt(t.help.gold) + ' gold, ' + fmt(t.help.xp) + ' XP)', 'n');
        return null;
      }
      if (kind === 'heal') {
        const mx = C.maxHp(st, s.res);
        if (s.res.hp < mx) {
          const r = R.roll(2, 8).total + st.level; s.res.hp = Math.min(mx, s.res.hp + r); api.setHp();
          if (!sim) say('A wandering cleric lays hands on your wounds: 2d8 + ' + st.level + ' = +' + r + ' HP.', 'g');
        } else {
          const k = potionKey(z); s.res.potions[k] = (s.res.potions[k] || 0) + 1;
          if (!sim) say('A wandering cleric sees you are well and gives you a ' + potionName(k) + ' for later.', 'g');
        }
        return null;
      }
      // gossip: half the time a hint that a rare is near
      if (Math.random() < 0.5) {
        t.hint = HINT_STEPS;
        if (!sim) say('A pilgrim leans close: "Something big hunts near here. Watch yourself." (Rares more likely for a while.)', 'n');
      } else if (!sim) say(pick(GOSSIP), 'n');
      return null;
    }
    // ---------- something for one of your quests ----------
    function questHere(z) {
      const q = S().quests.log.filter((x) => !x.done && !x.claimed && x.kind !== 'gather' && x.kind !== 'craft' && (x.kind !== 'boss' || x.target === z) && (!x.story || x.z === z));
      return q.length ? pick(q) : null;
    }
    function questStep(q, z, sim) {
      if (q.story && api.storyStep) { const r = api.storyStep(q, z, sim); if (r !== undefined) return r; }
      if (q.kind === 'hunt') { const m = api.makeMonster(q.group ? spawnOf(q.target, z) : q.target, z, zoneStage(z)); if (!sim) say('Tracks in the mud: the ' + api.BOOK_NAMES[q.target] + ' you are hunting. ' + m.name + '!', 'm'); return { fight: m }; }
      if (q.kind === 'collect') {
        if (Math.random() < 0.5) { q.have++; if (!sim) say('You find a ' + QUEST_ITEMS[q.target] + ' lying in the grass (' + Math.min(q.have, q.need) + '/' + q.need + ').', 'g', 'loot'); checkDone(q, sim); return null; }
        const m = api.makeMonster(spawnOf(q.target, z), z, zoneStage(z)); if (!sim) say('You spot ' + m.name + ', just what your quest needs.', 'm'); return { fight: m };
      }
      const m = api.makeBoss(z); say('You find the lair you were sent for. ' + m.name + ' wakes!', 'r'); return holdFor(m, 'boss');
    }
    function buyOffer() {
      const s = S(), t = T(), o = t.offer; if (!o || s.gold < o.price) return;
      s.gold -= o.price;
      if (o.potion) s.res.potions[o.potion] = (s.res.potions[o.potion] || 0) + 1;
      else api.addItem(o.item);
      say('You buy the ' + o.name + '.', 'g', 'loot'); t.offer = null; api.save();
    }

    // ---------- quests ----------
    // the day's quests are taken on at once (the user's pick 2026-12-22: no board to visit)
    function daily() {
      const q = S().quests, d = today();
      if (q.day === d) { autoAccept(); return false; }
      q.day = d;
      q.log = q.log.filter((x) => x.personal || x.guild || x.story || x.smithy || x.toolLine || (x.done && !x.claimed));   // personal (tavern) quests stay until done
      q.board = makeBoard(d);
      autoAccept();
      return true;
    }
    function autoAccept() {
      const q = S().quests;
      for (const b of q.board) if (!b.accepted) { b.accepted = true; q.log.push(Object.assign({}, b)); }
    }
    function openZones() { const out = []; for (let z = 0; z < 4; z++) if (allowed(z)) out.push(z); return out; }
    function makeBoard(d) {
      const rnd = rngOf('board:' + d + ':' + (S().name || '')), zs = openZones();
      const p = (a) => a[Math.floor(rnd() * a.length)];
      const board = [];
      ['hunt', rnd() < HANDIN_DAILY ? 'handin' : 'collect', 'hunt'].forEach((k) => board.push(makeQuest(k, p(zs), false, rnd, board.length, d)));
      board.push(makeQuest(rnd() < 0.5 ? 'boss' : 'hunt', zs[zs.length - 1], true, rnd, 3, d));
      return board;
    }
    function makeQuest(kind, z, bonus, rnd, n, d) {
      const zone = ZONES[z], id = d + ':' + n;
      const ty = zone.enemies[Math.floor(rnd() * zone.enemies.length)];
      const groups = zone.enemies.map(groupOf).filter((g) => QUEST_ITEMS[g]), group = groups[Math.floor(rnd() * groups.length)];
      const ref = R.makeMonster(R.stageCrIndex(zoneTop(z)), {});
      let q;
      // a hand-in (DESIGN-CRAFTING.md step 6): a crafting quest a third of the time if you own a gear kit, else gathering
      if (kind === 'handin') { const tools = api.craftQ ? api.craftQ().gearTools() : []; kind = tools.length && rnd() < 1 / 3 ? 'craft' : 'gather'; }
      if (kind === 'gather') {
        const mat = GATHER_MATS[Math.floor(rnd() * GATHER_MATS.length)], target = mat[0] + z, need = 8 + Math.floor(rnd() * 8), nm = api.craftQ().matName(target);
        q = { kind, target, need, title: 'Gather: ' + nm, text: 'Bring ' + need + ' × ' + nm + ' (' + mat[1] + '). They are handed over.', mult: need * 0.8 };
      } else if (kind === 'craft') {
        const tools = api.craftQ().gearTools(), tool = tools.length ? tools[Math.floor(rnd() * tools.length)] : 'smith', min = z <= 1 ? 1 : 2;
        q = { kind, target: { tool, min }, need: 1, title: 'Craft: ' + R.RARITIES[min].name + '+ piece', text: 'Bring a piece you made with ' + R.TOOLS[tool].name + ', ' + R.RARITIES[min].name + ' or better. It is handed over.', mult: 14 };
      } else if (kind === 'hunt') {
        const v = ty;
        const need = bonus ? 8 + Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 3);
        q = { kind, target: v, need, title: 'Hunt: ' + api.BOOK_NAMES[v], text: 'Slay ' + need + ' × ' + api.BOOK_NAMES[v] + ' (they roam ' + zone.name + ').', mult: need * 1.5 };
      } else if (kind === 'collect') {
        const need = 4 + Math.floor(rnd() * 3);
        q = { kind, target: group, need, title: 'Collect: ' + QUEST_ITEMS[group], text: 'Bring ' + need + ' × ' + QUEST_ITEMS[group] + '. Found on the road, or dropped by any ' + api.BOOK_NAMES[spawnOf(group, z)] + '-kind (' + Math.round(COLLECT_CHANCE * 100) + '%).', mult: need * 2 };
      } else {
        q = { kind, target: z, need: 1, title: 'Defeat ' + zone.bossName, text: 'Find and beat the boss of ' + zone.name + ' on its roads.', mult: 8 };
      }
      if (bonus) q.mult *= 2;
      Object.assign(q, { id, z, bonus, have: 0, accepted: false, done: false, claimed: false });
      q.reward = { xp: Math.round(ref.xp * q.mult), gold: Math.round(ref.gold * q.mult), tokens: bonus ? TOKENS.bonus : TOKENS.normal,
        gear: bonus || n % 2 === 0, potions: bonus ? 1 : n % 2 === 0 ? 0 : 2, potionKey: potionKey(z), cr: R.stageCrIndex(zoneTop(z)) };
      return q;
    }
    function accept(id) {
      const q = S().quests, b = q.board.find((x) => x.id === id);
      if (!b || b.accepted) return;
      b.accepted = true; q.log.push(Object.assign({}, b));
      api.toast('Quest accepted: ' + esc(b.title)); api.save(); api.dirty();
    }
    // guild contracts are handed in at a guild hall (the user's pick 2026-12-22); after: run when the reward box closes
    const atHall = () => T().at != null && has(here(), 'hall');
    function claim(id, after) {
      const s = S(), q = s.quests.log.find((x) => x.id === id);
      if (q) syncHandin(q);   // a hand-in counts what you hold right now
      if (!q || !q.done || q.claimed || q.story) return;
      if (q.guild && !atHall()) return;
      if ((q.smithy || q.toolLine) && !(api.craftQ && api.craftQ().atSmithy())) return;
      if (q.kind === 'gather' || q.kind === 'craft') api.craftQ().questTake(q);
      q.claimed = true;
      const r = q.reward, parts = [];
      api.gainXp(r.xp); api.gainGold(r.gold); s.tokens += r.tokens;
      parts.push('+' + fmt(r.xp) + ' XP', '+' + fmt(r.gold) + ' gold', '+' + r.tokens + ' quest token' + (r.tokens > 1 ? 's' : ''));
      if (r.potions) { s.res.potions[r.potionKey] = (s.res.potions[r.potionKey] || 0) + r.potions; parts.push(r.potions + ' × ' + potionName(r.potionKey)); }
      if (r.gear) { const it = R.makeItem(R.lootRarity(r.cr, q.bonus), null, null, r.cr); const kept = api.addItem(it, true); parts.push(api.rarSpan(it) + (kept === 'sold' ? ' (bag full, sold)' : '')); }
      s.quests.log = s.quests.log.filter((x) => !x.claimed);
      if (api.onQuestClaimed) api.onQuestClaimed(q);
      sfx('quest');
      api.modal('<h3>Quest complete</h3><p><b>' + esc(q.title) + '</b></p><p>' + parts.join('<br>') + '</p>', [{ text: 'OK', primary: true, fn: after }]);
      api.dirty(); api.save();
    }
    // a hand-in quest counts what you hold now (materials, or a made piece in the bag)
    function syncHandin(q) {
      if ((q.kind !== 'gather' && q.kind !== 'craft') || q.claimed || !api.craftQ) return;
      q.have = api.craftQ().questHave(q);
      if (q.have < q.need) q.done = false; else checkDone(q, false);
    }
    function checkDone(q, sim) {
      if (q.have >= q.need && !q.done) {
        q.done = true;
        if (!sim && !q.side) { api.toast('✔ Quest done: ' + esc(q.title) + (q.story ? ' (go back to ' + esc(q.giver) + ')' : q.guild ? ' (hand it in at a guild hall)' : ' (claim it from 📜 Quests)')); sfx('quest'); }
      }
    }
    // a monster died (idle fight, hand fight, offline)
    function onKill(m, sim) {
      const s = S(); if (!s || !s.quests) return;
      if ((m.boss || m.rare) && s.places && s.places.lairs[m.name]) s.places.lairs[m.name].beaten++;
      const group = groupOf(m.type), z = area();
      for (const q of s.quests.log) {
        if (q.done || q.claimed) continue;
        if (q.kind === 'hunt' && (m.type === q.target || (q.group && group === q.target))) q.have++;
        else if (q.kind === 'collect' && group === q.target && Math.random() < COLLECT_CHANCE) { q.have++; if (!sim) api.toast('+1 ' + QUEST_ITEMS[q.target] + ' (' + Math.min(q.have, q.need) + '/' + q.need + ')'); }
        else if (q.kind === 'boss' && m.boss && !m.storyKey && q.target === z) q.have++;
        else if (q.kind === 'sboss' && m.storyKey === q.target) q.have++;
        checkDone(q, sim);
      }
      const h = T().help;
      if (h) {
        h.have++;
        if (h.have >= h.need) { api.gainGold(h.gold); api.gainXp(h.xp); if (!sim) say('The road is clear. The farmer pays you ' + fmt(h.gold) + ' gold (+' + fmt(h.xp) + ' XP).', 'g', 'npc'); T().help = null; }
      }
      if (api.storyKill) api.storyKill(m, sim);
      api.dirty();
    }

    // ---------- the token shop (in town): a daily rotation ----------
    function tokenShop() {
      const s = S(), d = today();
      if (s.tshop && s.tshop.day === d) return s.tshop;
      const rnd = rngOf('tokens:' + d + ':' + (s.name || '')), p = (a) => a[Math.floor(rnd() * a.length)];
      const zs = openZones(), cr = R.stageCrIndex(zoneTop(zs[zs.length - 1]));
      const offers = [];
      for (let i = 0; i < 2; i++) { const g = p(TOKEN_POOL.gear), slot = p(R.ITEM_KINDS); offers.push({ type: 'gear', price: g.price, item: R.makeItem(g.rarity, slot, null, cr) }); }
      const po = p(TOKEN_POOL.potion); offers.push({ type: 'potion', price: po.price, key: po.key, n: po.n });
      const sk = p(TOKEN_POOL.skip); offers.push({ type: 'skip', price: sk.price, kind: sk.kind, name: sk.name });
      const bo = p(TOKEN_POOL.boost); offers.push({ type: 'boost', price: bo.price, key: bo.key, name: bo.name });
      if (rnd() < 0.5) offers.push({ type: 'bag', price: TOKEN_POOL.bag.price, name: TOKEN_POOL.bag.name });   // a bigger bag, some days
      offers.forEach((o, i) => { o.id = i; o.sold = false; });
      s.tshop = { day: d, offers };
      return s.tshop;
    }
    function offerName(o) { return o.type === 'gear' ? o.item.name : o.type === 'potion' ? o.n + ' × ' + potionName(o.key) : o.name; }
    function buyToken(id) {
      const s = S(), o = tokenShop().offers[id];
      if (!o || o.sold || s.tokens < o.price) return;   // anywhere now: it lives in the Shop tab (the user's pick 2026-12-22)
      if (o.type === 'gear' && api.bagFull()) { api.toast('Your bag is full'); return; }
      s.tokens -= o.price; o.sold = true;
      if (o.type === 'gear') api.addItem(o.item, true);
      else if (o.type === 'potion') s.res.potions[o.key] = (s.res.potions[o.key] || 0) + o.n;
      else if (o.type === 'skip') { s.skips = s.skips || { short: 0, long: 0 }; s.skips[o.kind]++; }
      else if (o.type === 'bag') api.bagTokenUp();
      else if (o.type === 'boost') { s.boosts = s.boosts || {}; s.boosts[o.key] = Math.max(Date.now(), s.boosts[o.key] || 0) + BOOST_MS; }
      say('Token shop: you trade ' + o.price + ' token' + (o.price > 1 ? 's' : '') + ' for ' + offerName(o) + '.', 'g', 'loot');
      api.toast('🎟 ' + esc(offerName(o))); sfx('buy'); api.save();
    }
    function tokenShopHtml() {
      const s = S();
      let h = '<div class="board"><h4>Token Shop · 🎟 ' + s.tokens + ' · new offers each day</h4><p class="muted">Earn tokens from quests.</p>';
      for (const o of tokenShop().offers) {
        const label = o.type === 'gear' ? api.rarSpan(o.item) + ' <span class="muted">' + R.SLOT_NAMES[o.item.slot] + (R.canUse(s.cls, o.item) ? ', not for your class' : '') + '</span>' : esc(offerName(o));
        const sub = o.type === 'skip' ? 'kept until you use it in a rest' : o.type === 'boost' ? 'starts now' : '';
        h += '<div class="quest"><div class="qr"><span>' + label + (sub ? '<br><span class="muted">' + sub + '</span>' : '') + '</span>' +
          (o.sold ? '<span class="muted">sold</span>' : '<button class="btn small" data-tbuy="' + o.id + '"' + (s.tokens < o.price ? ' disabled' : '') + '>🎟 ' + o.price + '</button>') + '</div></div>';
      }
      return h + '</div>';
    }
    function boostText() {
      const s = S(), now = Date.now(), out = [];
      for (const [k, n] of [['xp', '+50% XP'], ['gold', '+50% gold'], ['rare', 'rares 3×'], ['luck', 'lucky road']]) if (s.boosts && s.boosts[k] > now) out.push(n + ' ' + Math.ceil((s.boosts[k] - now) / 60000) + 'm');
      return out.join(' · ');
    }

    // ---------- the Map tab ----------
    function questCard(q, board) {
      if (!board) syncHandin(q);
      const r = q.reward, rw = [fmt(r.xp) + ' XP', fmt(r.gold) + 'g', r.tokens + ' token' + (r.tokens > 1 ? 's' : '')];
      if (r.gear) rw.push(q.bonus ? 'rare+ gear' : 'gear'); if (r.potions) rw.push(r.potions + ' potion' + (r.potions > 1 ? 's' : ''));
      let act;
      if (board) act = q.accepted ? '<span class="muted">accepted</span>' : '<button class="btn small" data-accept="' + esc(q.id) + '">Accept</button>';
      else if (q.story) act = '<span class="muted">' + (q.done ? '📜 return to ' + esc(q.giver) : Math.min(q.have, q.need) + ' / ' + q.need) + '</span>';
      else if (q.guild && q.done && !atHall()) act = '<span class="muted">✔ hand in at a guild hall</span>';
      else if ((q.smithy || q.toolLine) && q.done && !api.craftQ().atSmithy()) act = '<span class="muted">✔ hand in at a Smithy</span>';
      else act = q.done ? '<button class="btn small primary" data-claim="' + esc(q.id) + '">' + (q.guild ? 'Hand in' : 'Claim') + '</button>' : '<span class="muted">' + Math.min(q.have, q.need) + ' / ' + q.need + '</span>';
      return '<div class="quest' + (q.bonus ? ' bonus' : '') + (q.done ? ' done' : '') + '"><div class="qt"><b>' + (q.bonus ? '★ ' : '') + esc(q.title) + '</b> <span class="muted">' + esc(ZONES[q.z].name) + '</span></div>' +
        '<div class="qd">' + esc(q.text) + '</div>' + (!board ? '<div class="bar qbar"><i style="width:' + Math.min(100, q.have / q.need * 100) + '%"></i></div>' : '') +
        '<div class="qr"><span class="muted">Reward: ' + rw.join(' · ') + '</span>' + act + '</div></div>';
    }
    // one town on the map: a travel button and a favourite star
    function townBtn(d, rest) {
      const t = T(), cur = d.id === t.town, open = allowed(d.z), tr = cur ? null : tripTo(d.id), par = d.parent && W()[d.parent];
      const via = tr && tr.via ? ' · via ' + esc(tr.via) : '';
      let sub;
      if (cur) sub = '📍 you are here';
      else if (!open) sub = 'its zone is closed';
      else if (!tr) sub = 'no known way there yet';
      else if (tr.kind === 'known') sub = tr.len + ' steps · known route' + via;
      else if (tr.kind === 'first') sub = tr.len + ' steps · first trip' + via;
      else sub = (par && !d.seen ? d.dir + ' of ' + esc(par.name) + ' · ' : '') + tr.len + ' steps, ' + tr.lost + ' if lost · Survival DC ' + tr.dc + (tr.adv ? ' with advantage' : '') + via;
      return '<div class="townrow"><button class="btn' + (!d.seen && open && tr ? ' primary' : '') + '" data-go="' + d.id + '"' + (cur || rest || !open || !tr ? ' disabled' : '') + '>' + esc(d.name) + ' <span class="muted">· ' + (d.seen || d.asked || d.size === 'base' ? sizeName(d) : 'ask around for details') + '</span><small>' + sub + '</small></button>' +
        (d.seen ? '<button class="btn small favbtn" data-fav="' + d.id + '" title="Favourite">' + (d.fav ? '★' : '☆') + '</button>' : '') + '</div>';
    }
    const byName = (a, b) => ((b.size === 'base') - (a.size === 'base')) || a.name.localeCompare(b.name);
    const zoneOpen = { };
    function townsHtml(rest) {
      const all = Object.values(W()), seen = all.filter((d) => d.seen), cz = here().z;
      let h = '';
      const favs = seen.filter((d) => d.fav).sort(byName);
      if (favs.length) h += '<h4>⭐ Favourites</h4><div class="towns">' + favs.map((d) => townBtn(d, rest)).join('') + '</div>';
      h += '<h4>Saved towns</h4>';
      for (let z = 0; z < 4; z++) {
        const list = seen.filter((d) => d.z === z).sort(byName); if (!list.length) continue;
        const open = zoneOpen[z] !== undefined ? zoneOpen[z] : z === cz;
        h += '<details class="places" data-zsec="' + z + '"' + (open ? ' open' : '') + '><summary>' + esc(ZONES[z].name) + ' (' + list.length + ')</summary><div class="towns">' + list.map((d) => townBtn(d, rest)).join('') + '</div></details>';
      }
      const heard = all.filter((d) => !d.seen && allowed(d.z)).sort((a, b) => (b.size === 'base') - (a.size === 'base') || (b.heard || 0) - (a.heard || 0));
      h += '<h4>Heard of</h4><div class="towns">' + heard.map((d) => townBtn(d, rest)).join('');
      h += '<div class="townrow"><button class="btn" data-wander' + (rest ? ' disabled' : '') + '>Wander<small>Survival DC ' + WANDER_DC + ': find a new town, or wander lost</small></button></div></div>';
      if (!heard.length) h += '<p class="muted">Hear of new towns from travellers on the road, by listening in at a tavern, from tavern friends, or from a guild map.</p>';
      const next = [1, 2, 3].find((z) => !allowed(z));
      if (next) h += '<p class="muted">🔒 Next zone: <b>' + esc(ZONES[next].name) + '</b>, opens at level ' + ZONE_LEVEL[next] + (api.actName ? ' once ' + esc(api.actName(next - 1)) + ' is done' : '') + (S().level >= ZONE_LEVEL[next] ? '' : ' (you are level ' + S().level + ')') + '.</p>';
      return h;
    }
    function panelMap() {
      const s = S(), t = T(), rest = api.restInfo();
      if (api.trip && api.trip().active()) return api.trip().panelHtml() + (rest ? '<div class="restbox">' + esc(rest.text) + '</div>' : '');   // out gathering
      let h = '';
      const hd = here();
      if (t.at != null) {
        h += '<div class="where"><b>' + esc(hd.name) + '</b><span class="muted">🕒 ' + esc(timeText()) + '<br>' + sizeName(hd) + ' in ' + esc(ZONES[t.at].name) + ' · monsters: stage ' + (t.at * STAGES_PER_ZONE + 1) + '–' + zoneTop(t.at) + ' strength</span></div>';
      } else {
        const dest = t.wander && !hd.seen ? '???' : esc(hd.name);
        h += '<div class="where"><b>' + esc(W()[t.fromTown] ? W()[t.fromTown].name : '?') + ' → ' + dest + '</b><span class="muted">🕒 ' + esc(timeText()) + '<br>now in ' + esc(ZONES[area()].name) + ' · about ' + Math.ceil((t.len - t.step) / 25 * 10) / 10 + ' days to go</span></div>';
        h += '<div class="bar road"><i style="width:' + (t.step / t.len * 100) + '%"></i><span>step ' + t.step + ' / ' + t.len + '</span></div>';
      }
      if (rest) {
        const sk = (s.skips && s.skips[rest.kind]) || 0;
        h += '<div class="restbox">' + esc(rest.text) + (sk ? ' <button class="btn small" data-skip>Skip it (' + sk + ' left)</button>' : '') +
          (api.adAvailable() ? ' <button class="btn small" data-adskip>▶ Watch an ad: skip + bonus</button>' : '') + '</div>';
      }
      const bt = boostText(); if (bt) h += '<div class="restbox">✨ Boosts: ' + esc(bt) + '</div>';
      if (t.hold) h += '<div class="quest bonus"><b>' + esc(t.hold.m.name) + '</b> waits for your choice. <button class="btn small primary" data-hold>Choose</button></div>';
      if (t.offer) h += '<div class="quest"><b>Merchant:</b> ' + esc(t.offer.name) + ' for ' + fmt(t.offer.price) + 'g<div class="qr"><span class="muted">until the next town</span><span><button class="btn small" data-pass>Pass</button> <button class="btn small primary" data-buyoffer' + (s.gold < t.offer.price ? ' disabled' : '') + '>Buy</button></span></div></div>';
      if (t.help) h += '<div class="quest"><b>Farmer\'s request:</b> kill the next ' + t.help.need + ' monsters (' + t.help.have + '/' + t.help.need + ')</div>';
      const btns = [];
      if (t.at != null) {
        const sb = api.storyButton ? api.storyButton() : ''; if (sb) btns.push(sb);
        if (has(hd, 'hall')) btns.push('<button class="btn primary" data-hall>🏛 Guild Hall<small>contracts, hirelings, maps, parts</small></button>');
        if (has(hd, 'tavern')) btns.push('<button class="btn primary" data-tavern>🍺 ' + esc(api.tavernName()) + '<small>the tavern: people, drinks, dice</small></button>');
        if (!rest) btns.push('<button class="btn" data-camp>Rest at the inn<small>long rest: 8 game hours, ' + api.innMinutes() + ' min</small></button>');
        if (!rest) btns.push('<button class="btn" data-wait>Wait until morning<small>sleep at the inn till dawn, ' + api.innMinutes() + ' min</small></button>');
        if (!rest) btns.push('<button class="btn" data-ask>❓ Ask around<small>2 game hours · CHA or INT</small></button>');
        if (!rest && !t.hold && api.trip) btns.push(api.trip().townButton());
        if (has(hd, 'shop')) btns.push('<button class="btn" data-shop>Shop<small>potions and gear</small></button>');
        if (has(hd, 'smithy')) btns.push('<button class="btn" data-smithy>' + (window.EFS ? '<img class="mi" src="' + window.EFS.url('s_smithy', 2) + '" alt="">' : '⚒') + ' Smithy<small>salvage gear into materials</small></button>');
      } else if (!rest && !t.hold) btns.push('<button class="btn" data-camp>Make camp<small>long rest, 16 min</small></button>');
      if (rest) btns.push('<button class="btn" data-breakcamp>' + (rest.kind === 'short' ? 'Stop resting' : t.at != null ? 'Leave the inn' : 'Break camp') + '<small>now: keep the HP regained so far' + (rest.kind === 'long' ? ', no spells or abilities back' : '') + '</small></button>');
      h += '<div class="mapbtns">' + btns.join('') + '</div>';
      if (t.at != null) {
        h += townsHtml(rest);
      }
      return h;
    }
    // the Map tab's two pages: the map (where you are, towns) and the journal
    let mapPage = 'map';
    function panelMapTabs() {
      const tabs = '<div class="subtabs">' + [['map', 'Map'], ['journal', 'Journal']].map(([k, n]) => '<button data-mpage="' + k + '"' + (k === mapPage ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>';
      return tabs + (mapPage === 'journal' ? journalHtml() : panelMap());
    }
    // ---------- the journal: every line, or one page of it, and the bestiary ----------
    const JPAGES = [['all', 'All'], ['road', 'Road'], ['fight', 'Fights'], ['loot', 'Loot'], ['npc', 'NPCs & rumors'], ['beasts', 'Bestiary']];
    let jpage = 'all';
    function journalHtml() {
      let h = '<div class="subtabs">' + JPAGES.map(([k, n]) => '<button data-jpage="' + k + '"' + (k === jpage ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>';
      if (jpage === 'beasts') return h + bestiaryHtml();
      if (jpage === 'road') h += placesHtml();
      const lines = T().log.filter((l) => jpage === 'all' || catOf(l) === jpage).slice(-40).reverse();
      if (!lines.length) return h + '<p class="muted">Nothing here yet.</p>';
      return h + '<div class="journal">' + lines.map((l) => '<div class="' + l.c + '">' + esc(l.t) + '</div>').join('') + '</div>';
    }
    // the Road page opens with the places found, each kind folded away until tapped
    const placesOpen = { Towns: true };
    function placesHtml() {
      const p = places(), day = (ms) => ms ? new Date(ms).toLocaleDateString() : 'before records';
      const sec = (title, rows) => '<details class="places" data-sec="' + title + '"' + (placesOpen[title] ? ' open' : '') + '><summary>' + title + ' (' + rows.length + ')</summary>' +
        (rows.length ? rows.join('') : '<p class="muted">None yet.</p>') + '</details>';
      const row = (a, b) => '<div class="row"><span>' + a + '</span><span class="muted">' + b + '</span></div>';
      const tn = (id) => (W()[id] ? esc(W()[id].name) : '?');
      const towns = Object.keys(p.towns).filter((id) => W()[id]).sort((a, b) => W()[a].z - W()[b].z || byName(W()[a], W()[b])).map((id) => row('🏘 ' + tn(id) + ' <span class="muted">' + sizeName(W()[id]) + ', ' + esc(ZONES[W()[id].z].name) + '</span>', 'visits ' + p.towns[id].visits + ' · found ' + day(p.towns[id].first)));
      const roads = Object.values(p.roads).map((r) => row('🛤 ' + tn(r.a) + (r.a === r.b ? ' (a loop)' : ' ↔ ' + tn(r.b)), 'walked ' + r.walked + ' · ' + (r.min === r.max ? r.min : r.min + '–' + r.max) + ' steps'));
      const marks = Object.values(p.marks).sort((a, b) => a.z - b.z).map((m) => row('📍 ' + esc(m.name) + ' <span class="muted">' + esc(ZONES[m.z].name) + '</span>', 'found ' + m.found + '×'));
      const lairs = Object.keys(p.lairs).map((n) => { const l = p.lairs[n]; return row((l.kind === 'boss' ? '💀 ' : '⭐ ') + esc(n) + ' <span class="muted">' + esc(ZONES[l.z].name) + '</span>', 'beaten ' + l.beaten + ' / met ' + l.met); });
      return '<div class="placebox">' + sec('Towns', towns) + sec('Roads', roads) + sec('Landmarks', marks) + sec('Lairs', lairs) + '</div><h4>Road log</h4>';
    }
    function bestiaryHtml() {
      const b = S().bestiary || {}, names = Object.keys(b).sort((x, y) => b[y].killed - b[x].killed || b[y].seen - b[x].seen);
      if (!names.length) return '<p class="muted">Monsters you meet on the road are written here.</p>';
      return '<p class="muted">' + names.length + (names.length === 1 ? ' kind' : ' kinds') + ' met</p>' + names.map((n) => '<div class="row"><span>' + esc(n) + ' <span class="muted">CR ' + esc(String(b[n].cr)) + '</span></span><span class="muted">met ' + b[n].seen + ' · <b style="color:var(--text)">killed ' + b[n].killed + '</b></span></div>').join('');
    }
    function bindMap(p) {
      p.querySelectorAll('[data-mpage]').forEach((b) => b.onclick = () => { mapPage = b.dataset.mpage; api.dirty(); });
      p.querySelectorAll('details[data-sec]').forEach((d) => d.ontoggle = () => { placesOpen[d.dataset.sec] = d.open; });
      p.querySelectorAll('[data-jpage]').forEach((b) => b.onclick = () => { jpage = b.dataset.jpage; api.dirty(); });
      p.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => travelTo(b.dataset.go));
      p.querySelectorAll('[data-fav]').forEach((b) => b.onclick = () => { const d = W()[b.dataset.fav]; d.fav = !d.fav; api.save(); api.dirty(); });
      p.querySelectorAll('details[data-zsec]').forEach((d) => d.ontoggle = () => { zoneOpen[d.dataset.zsec] = d.open; });
      const st = p.querySelector('[data-story]'); if (st) st.onclick = () => api.storyTalk();
      const w = p.querySelector('[data-wander]'); if (w) w.onclick = wander;
      const c = p.querySelector('[data-camp]'); if (c) c.onclick = () => api.camp();
      const wt = p.querySelector('[data-wait]'); if (wt) wt.onclick = () => api.camp(true);
      const ak = p.querySelector('[data-ask]'); if (ak) ak.onclick = () => askAround(null);
      const bc = p.querySelector('[data-breakcamp]'); if (bc) bc.onclick = () => api.breakCamp();
      const tv = p.querySelector('[data-tavern]'); if (tv) tv.onclick = () => api.openTavern();
      const gh = p.querySelector('[data-hall]'); if (gh) gh.onclick = () => api.openHall();
      const sh = p.querySelector('[data-shop]'); if (sh) sh.onclick = () => api.gotoTab('shop');
      const sm = p.querySelector('[data-smithy]'); if (sm) sm.onclick = () => api.openSmithy();
      if (api.trip) api.trip().bind(p);
      const ho = p.querySelector('[data-hold]'); if (ho) ho.onclick = () => api.askHold();
      const bo = p.querySelector('[data-buyoffer]'); if (bo) bo.onclick = buyOffer;
      const pa = p.querySelector('[data-pass]'); if (pa) pa.onclick = () => { T().offer = null; api.dirty(); };
      p.querySelectorAll('[data-accept]').forEach((b) => b.onclick = () => accept(b.dataset.accept));
      p.querySelectorAll('[data-tbuy]').forEach((b) => b.onclick = () => buyToken(+b.dataset.tbuy));
      const sk = p.querySelector('[data-skip]'); if (sk) sk.onclick = () => api.skipRest();
      const ad = p.querySelector('[data-adskip]'); if (ad) ad.onclick = () => api.adSkipRest();
    }
    // ---------- the quest window, from the 📜 badge on the scene (the user's design 2026-12-22) ----------
    // Story, Daily (town board), Guild (contracts: handed in at a hall), Misc (tavern friends' jobs, side story
    // hunts, the farmer's request, the travelling merchant). Daily and Misc claim from anywhere.
    const QTABS = [['story', 'Story'], ['daily', 'Daily'], ['guild', 'Guild'], ['misc', 'Misc']];
    const qTab = (q) => q.guild ? 'guild' : q.personal || q.side || q.smithy || q.toolLine ? 'misc' : q.story ? 'story' : 'daily';
    const readyIn = (tab) => S().quests.log.map((q) => (syncHandin(q), q)).filter((q) => q.done && !q.claimed && (!tab || qTab(q) === tab)).length;
    function questWindow(tab) {
      const s = S(), q = s.quests, t = T(), list = q.log.filter((x) => qTab(x) === tab);
      let h = '<div class="qhead"><b>📜 Quests</b><span>🎟 ' + s.tokens + ' token' + (s.tokens === 1 ? '' : 's') + '</span></div>';
      h += '<div class="subtabs">' + QTABS.map(([k, n]) => { const r = readyIn(k); return '<button data-qtab="' + k + '"' + (k === tab ? ' class="on"' : '') + '>' + n + (r ? ' ✔' + r : '') + '</button>'; }).join('') + '</div>';
      h += '<div class="qwin">';
      if (tab === 'story') {
        h += (api.storyHtml ? api.storyHtml() : '') + list.map((x) => questCard(x, false)).join('');
      } else if (tab === 'daily') {
        h += list.length ? list.map((x) => questCard(x, false)).join('') : '<p class="muted">All of today\'s quests are claimed.</p>';
        h += '<p class="muted">New daily quests come each day; unfinished ones leave with the day, finished ones wait for you to claim them.</p>';
      } else if (tab === 'guild') {
        h += list.length ? list.map((x) => questCard(x, false)).join('') : '<p class="muted">No guild contracts. Members take them at a guild hall.</p>';
        h += '<p class="muted">Finished contracts are handed in at any guild hall.</p>';
      } else {
        h += list.map((x) => questCard(x, false)).join('');
        if (t.help) h += '<div class="quest"><div class="qt"><b>Farmer\'s request</b></div><div class="qd">Kill the next ' + t.help.need + ' monsters you meet. Pays by itself when done.</div><div class="bar qbar"><i style="width:' + Math.min(100, t.help.have / t.help.need * 100) + '%"></i></div><div class="qr"><span class="muted">Reward: ' + fmt(t.help.xp) + ' XP · ' + fmt(t.help.gold) + 'g</span><span class="muted">' + t.help.have + ' / ' + t.help.need + '</span></div></div>';
        if (t.offer) h += '<div class="quest"><div class="qt"><b>Travelling merchant</b></div><div class="qd">' + esc(t.offer.name) + ' for ' + fmt(t.offer.price) + 'g, until the next town.</div><div class="qr"><span></span><span><button class="btn small" data-qpass>Pass</button> <button class="btn small primary" data-qbuy' + (s.gold < t.offer.price ? ' disabled' : '') + '>Buy</button></span></div></div>';
        if (!list.length && !t.help && !t.offer) h += '<p class="muted">Nothing here. Tavern friends\' jobs, side hunts, and requests and offers from people on the road show up here.</p>';
      }
      return h + '</div>';
    }
    // reopen(tab): draw the window again after something changes
    function bindQuestWindow(p, reopen, tab) {
      p.querySelectorAll('[data-qtab]').forEach((b) => b.onclick = () => reopen(b.dataset.qtab));
      p.querySelectorAll('[data-claim]').forEach((b) => b.onclick = () => claim(b.dataset.claim, () => reopen(tab)));
      const by = p.querySelector('[data-qbuy]'); if (by) by.onclick = () => { buyOffer(); api.dirty(); reopen(tab); };
      const ps = p.querySelector('[data-qpass]'); if (ps) ps.onclick = () => { T().offer = null; api.dirty(); reopen(tab); };
    }
    // finished guild contracts, for the hand-in list at a hall
    const guildDone = () => S().quests.log.filter((q) => q.guild && q.done && !q.claimed);

    return { townCard, addShared, ensure, daily, onKill, rollStep, area, say, panelMap: panelMapTabs, bindMap, tokenShopHtml, tokenShop, offerName, buyToken, allowed, makeQuest, randomType, zoneStage, ZONE_LEVEL,
      questWindow, bindQuestWindow, readyIn, claim, guildDone, questCard,
      here, townById, has, hear, addTime, toMorning, gameDay, timeText, askAround, buyMap, mapInfo, holdFor, spawnOf, event, groupOf, zoneTop, potionKey, checkDone, QUEST_ITEMS };
  };
})(window);
