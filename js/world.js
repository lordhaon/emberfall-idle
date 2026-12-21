// Emberfall Idle — travel and quests.
// You pick a road from a town; the hero walks it on their own, one step at a time, and every step rolls for what happens:
// nothing (a line of narration), a monster, an item, a chest (or a mimic), an NPC, something for a quest, a rare, a boss.
// Reaching the far town stops the hero there; you pick the next road. "Wander" rolls Survival to find a town you haven't reached.
// Towns hold the quest board (3 daily quests + 1 bonus) and an inn.
// game.js calls window.EFWorld(api) once.
(function (root) {
  'use strict';

  const STAGES_PER_ZONE = 5;
  const TOWN_LEVEL = [1, 5, 9, 13];           // hero level that opens each area (the user's pick)
  // what one step rolls (the user approved these odds); 'quest' only counts with a quest that can happen here, else quiet
  const ODDS = [['quiet', 32], ['event', 8], ['monster', 35], ['item', 6], ['chest', 5], ['npc', 5], ['quest', 6], ['party', 2], ['rare', 2.5], ['boss', 0.5]];   // party: companions, rescues, escorts
  const MIMIC_CHANCE = 0.12;                  // a chest that is a mimic (tuning value)
  const RARE_KINDS = ['wyvern', 'behir'];     // rares from Cinderwood on; in Ashen Meadows a rare is a tougher local monster
  const RARE_CR_UP = 2, RARE_REWARD = 2;
  const HINT_STEPS = 25, HINT_MULT = 3;       // gossip about a rare: rares 3x as likely for 25 steps
  const QUEST_ITEMS = {
    slime: 'Ooze Gel', bat: 'Bat Wing', mushroom: 'Fungus Cap', snake: 'Snake Fang', wisp: 'Ember Mote', ghost: 'Ectoplasm',
    skull: 'Charred Bone', eyeball: 'Eye Lens', goblin: 'Goblin Trinket', skeleton: 'Old Bone',
  };
  const COLLECT_CHANCE = 0.4;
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
    ['Ash drifts over the grass like grey snow.', 'A crow watches you from a burnt fence post.', 'The wind smells of smoke and wet earth.', 'You pass an empty farmhouse, its door swinging.', 'Wildflowers push up through the ash.', 'A far-off bell rings, then stops.'],
    ['Charred trees creak overhead.', 'Embers glow in a hollow log.', 'Somewhere, goblins are singing badly.', 'Smoke curls between the trunks.', 'A fox darts across the path, singed tail and all.', 'The leaves here are red even in spring.'],
    ['Bones crunch under your boots.', 'Candles burn in a niche no one tends.', 'Whispers echo down the hall, then fall silent.', 'Cold air seeps from a cracked tomb.', 'Names are carved on every wall, most worn away.', 'Something skitters in the dark ahead.'],
    ['The rock is warm under your hand.', 'Lava hisses in a crack beside the path.', 'The mountain rumbles, deep and slow.', 'Ash rains up instead of down here.', 'The air shimmers with heat.', 'A dwarf-made stair climbs into the smoke.'],
  ];
  const FIGHT_LINES = ['{m} bars the way!', '{m} leaps from cover!', 'You stumble onto {m}.', '{m} snarls and charges.', 'Something moves: {m}!'];
  const GOSSIP = ['An old woman says the ash fell heaviest the night the stones cracked.', 'A tinker swears the dead walked past his cart last week.', 'A guard grumbles about goblins stealing his boots.', 'A child asks if you have seen a dragon. You have not. Yet.'];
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
    const allowed = (z) => S().level >= TOWN_LEVEL[z];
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
        // older saves: you have reached every town your stage and level allow; you start in the furthest
        const reached = [0];
        const zMax = Math.floor(((s.maxStage || 1) - 1) / STAGES_PER_ZONE);
        for (let z = 1; z < 4; z++) if (z <= zMax && allowed(z)) reached.push(z);
        s.travel = { at: reached[reached.length - 1], from: null, to: null, step: 0, len: 0, towns: reached, log: [], hint: 0, offer: null, help: null, hold: null };
        say('You stand in the town of ' + ZONES[s.travel.at].name + '. Pick a road on the Map.', 'h');
      }
      places();
      daily();
    }
    const T = () => S().travel;
    // places found: towns, roads walked, landmarks (where events happened) and lairs (where rares and bosses waited)
    function places() {
      const s = S();
      if (!s.places) {
        s.places = { towns: {}, roads: {}, marks: {}, lairs: {} };
        for (const z of (s.travel ? s.travel.towns : [])) s.places.towns[z] = { first: null, visits: 0 };   // known before places were kept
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

    // ---------- roads ----------
    function roadLength(a, b) {
      const band = [[25, 80], [50, 100], [100, 150], [150, 200]][Math.abs(a - b)];
      return rint(band[0], band[1]);
    }
    // a town you have been to: you know the route, so the road takes half the steps (never under 25)
    const KNOWN_MIN = 25;
    const knows = (z) => T().towns.indexOf(z) >= 0;
    const known = (len) => Math.min(len, Math.max(KNOWN_MIN, Math.round(len / 2)));
    function setOut(to, len, line, wander) {
      const t = T();
      t.from = t.at; t.to = to; t.at = null; t.step = 0; t.len = len; t.offer = null; t.wander = !!wander;
      say(line, 'h');
      api.onRoad(); api.save();
    }
    function travelTo(z) {
      const t = T(); if (t.at == null || !allowed(z) || api.restInfo()) return;
      const k = knows(z), len = k ? known(roadLength(t.at, z)) : roadLength(t.at, z);
      setOut(z, len, 'You set out from ' + ZONES[t.at].name + ' for ' + ZONES[z].name + (k ? ', by a route you know (' + len + ' steps).' : '.'));
    }
    // no destination in mind: a Survival (WIS) check decides whether you find somewhere new
    const WANDER_DC = 12;
    function wander() {
      const t = T(); if (t.at == null || api.restInfo()) return;
      const st = stats(), bonus = st.mods.wis, r = R.d20(st.checkAdv || 0, st.traits.lucky), total = r.natural + bonus;
      const fresh = [0, 1, 2, 3].filter((z) => allowed(z) && t.towns.indexOf(z) < 0);
      const roll = 'Survival (WIS): d20 ' + r.natural + (bonus >= 0 ? ' +' : ' ') + bonus + ' = ' + total + ' vs DC ' + WANDER_DC + '.';
      let to, line;
      if (total >= WANDER_DC && fresh.length) { to = pick(fresh); line = roll + ' You find a trail no map shows. It leads somewhere new.'; }
      else if (total >= WANDER_DC) { to = pick(t.towns); line = roll + ' You know where your feet are taking you: ' + ZONES[to].name + ', by a route you know.'; }
      else { to = pick(t.towns); line = roll + ' You lose your bearings and wander.'; }
      const len = rint(25, 200);
      setOut(to, total >= WANDER_DC && knows(to) ? known(len) : len, line, true);   // lost: the full way round
    }

    // ---------- one step ----------
    // returns what game.js must do: { fight: m } | { hold: m, kind } | { arrived: true } | null.  sim: offline (no narration)
    function rollStep(sim) {
      const t = T(); if (t.at != null || t.hold) return null;
      t.step++;
      if (t.step >= t.len) return arrive(sim);
      const z = area();
      const rareUp = t.hint > 0 || boosted('rare');
      const lucky = boosted('luck');   // Lucky Road, from a rest-skip ad
      const bossUp = t.bossHint > 0;   // a tavern rumor: the area's boss walks the roads
      const odds = ODDS.map(([k, w]) => [k, (k === 'rare' && rareUp ? w * HINT_MULT : w) * (lucky && (k === 'chest' || k === 'item' || k === 'rare') ? 2 : 1) * (k === 'boss' && bossUp ? 4 : 1)]);
      if (t.bossHint > 0) t.bossHint--;
      if (t.hint > 0) t.hint--;
      let kind = root.EF && root.EF.forceStep; if (kind) root.EF.forceStep = null;
      if (!kind) { let r = Math.random() * odds.reduce((a, o) => a + o[1], 0); for (const [k, w] of odds) { if ((r -= w) < 0) { kind = k; break; } } }
      if (kind === 'quest') { const q = questHere(z); if (q) return questStep(q, z, sim); kind = 'quiet'; }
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
    function randomType(z) { let ty = pick(ZONES[z].enemies); if (api.VERSIONS[ty]) ty = pick(api.VERSIONS[ty]); return ty; }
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
      const t = T(), z = t.to, from = t.from, len = t.len, p = places();
      const tw = p.towns[z] || (p.towns[z] = { first: Date.now(), visits: 0 }); tw.visits++;
      if (from != null) {
        const key = Math.min(from, z) + '-' + Math.max(from, z);
        const rd = p.roads[key] || (p.roads[key] = { a: Math.min(from, z), b: Math.max(from, z), walked: 0, min: len, max: len });
        rd.walked++; rd.min = Math.min(rd.min, len); rd.max = Math.max(rd.max, len);
      }
      t.at = z; t.from = null; t.to = null; t.step = 0; t.len = 0; t.offer = null; t.wander = false;
      const isNew = t.towns.indexOf(z) < 0;
      if (isNew) t.towns.push(z);
      say('You reach ' + (isNew ? 'a new town: ' : 'the town of ') + ZONES[z].name + '.', 'h');
      api.onTown(z, isNew, sim);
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
      let kind = pick(['trade', 'help', 'gossip', 'heal']);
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
      const q = S().quests.log.filter((x) => !x.done && !x.claimed && (x.kind !== 'boss' || x.target === z));
      return q.length ? pick(q) : null;
    }
    function questStep(q, z, sim) {
      if (q.kind === 'hunt') { const m = api.makeMonster(q.target, z, zoneStage(z)); if (!sim) say('Tracks in the mud: the ' + api.BOOK_NAMES[q.target] + ' you are hunting. ' + m.name + '!', 'm'); return { fight: m }; }
      if (q.kind === 'collect') {
        if (Math.random() < 0.5) { q.have++; if (!sim) say('You find a ' + QUEST_ITEMS[q.target] + ' lying in the grass (' + Math.min(q.have, q.need) + '/' + q.need + ').', 'g', 'loot'); checkDone(q, sim); return null; }
        let ty = q.target; if (api.VERSIONS[ty]) ty = pick(api.VERSIONS[ty]);
        const m = api.makeMonster(ty, z, zoneStage(z)); if (!sim) say('You spot ' + m.name + ', just what your quest needs.', 'm'); return { fight: m };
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
    function daily() {
      const q = S().quests, d = today();
      if (q.day === d) return false;
      q.day = d;
      q.log = q.log.filter((x) => x.personal || x.guild || (x.done && !x.claimed));   // personal (tavern) quests stay until done
      q.board = makeBoard(d);
      return true;
    }
    function openZones() { const out = []; for (let z = 0; z < 4; z++) if (allowed(z)) out.push(z); return out; }
    function makeBoard(d) {
      const rnd = rngOf('board:' + d + ':' + (S().name || '')), zs = openZones();
      const p = (a) => a[Math.floor(rnd() * a.length)];
      const board = [];
      ['hunt', 'collect', 'hunt'].forEach((k) => board.push(makeQuest(k, p(zs), false, rnd, board.length, d)));
      board.push(makeQuest(rnd() < 0.5 ? 'boss' : 'hunt', zs[zs.length - 1], true, rnd, 3, d));
      return board;
    }
    function makeQuest(kind, z, bonus, rnd, n, d) {
      const zone = ZONES[z], id = d + ':' + n;
      const group = zone.enemies[Math.floor(rnd() * zone.enemies.length)];
      const ref = R.makeMonster(R.stageCrIndex(zoneTop(z)), {});
      let q;
      if (kind === 'hunt') {
        const vs = api.VERSIONS[group] || [group], v = vs[Math.floor(rnd() * vs.length)];
        const need = bonus ? 8 + Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 3);
        q = { kind, target: v, need, title: 'Hunt: ' + api.BOOK_NAMES[v], text: 'Slay ' + need + ' × ' + api.BOOK_NAMES[v] + ' (they roam ' + zone.name + ').', mult: need * 1.5 };
      } else if (kind === 'collect') {
        const need = 4 + Math.floor(rnd() * 3);
        q = { kind, target: group, need, title: 'Collect: ' + QUEST_ITEMS[group], text: 'Bring ' + need + ' × ' + QUEST_ITEMS[group] + '. Found on the road, or dropped by any ' + api.BOOK_NAMES[(api.VERSIONS[group] || [group])[0]] + '-kind (' + Math.round(COLLECT_CHANCE * 100) + '%).', mult: need * 2 };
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
    function claim(id) {
      const s = S(), q = s.quests.log.find((x) => x.id === id);
      if (!q || !q.done || q.claimed) return;
      q.claimed = true;
      const r = q.reward, parts = [];
      api.gainXp(r.xp); api.gainGold(r.gold); s.tokens += r.tokens;
      parts.push('+' + fmt(r.xp) + ' XP', '+' + fmt(r.gold) + ' gold', '+' + r.tokens + ' quest token' + (r.tokens > 1 ? 's' : ''));
      if (r.potions) { s.res.potions[r.potionKey] = (s.res.potions[r.potionKey] || 0) + r.potions; parts.push(r.potions + ' × ' + potionName(r.potionKey)); }
      if (r.gear) { const it = R.makeItem(R.lootRarity(r.cr, q.bonus), null, null, r.cr); const kept = api.addItem(it, true); parts.push(api.rarSpan(it) + (kept === 'sold' ? ' (bag full, sold)' : '')); }
      s.quests.log = s.quests.log.filter((x) => !x.claimed);
      if (q.personal && api.onQuestClaimed) api.onQuestClaimed(q);
      sfx('quest');
      api.modal('<h3>Quest complete</h3><p><b>' + esc(q.title) + '</b></p><p>' + parts.join('<br>') + '</p>', [{ text: 'OK', primary: true }]);
      api.dirty(); api.save();
    }
    function checkDone(q, sim) { if (q.have >= q.need && !q.done) { q.done = true; if (!sim) { api.toast('✔ Quest done: ' + esc(q.title) + ' (claim it in Quests)'); sfx('quest'); } } }
    // a monster died (idle fight, hand fight, offline)
    function onKill(m, sim) {
      const s = S(); if (!s || !s.quests) return;
      if ((m.boss || m.rare) && s.places && s.places.lairs[m.name]) s.places.lairs[m.name].beaten++;
      const group = groupOf(m.type), z = area();
      for (const q of s.quests.log) {
        if (q.done || q.claimed) continue;
        if (q.kind === 'hunt' && m.type === q.target) q.have++;
        else if (q.kind === 'collect' && group === q.target && Math.random() < COLLECT_CHANCE) { q.have++; if (!sim) api.toast('+1 ' + QUEST_ITEMS[q.target] + ' (' + Math.min(q.have, q.need) + '/' + q.need + ')'); }
        else if (q.kind === 'boss' && m.boss && q.target === z) q.have++;
        checkDone(q, sim);
      }
      const h = T().help;
      if (h) {
        h.have++;
        if (h.have >= h.need) { api.gainGold(h.gold); api.gainXp(h.xp); if (!sim) say('The road is clear. The farmer pays you ' + fmt(h.gold) + ' gold (+' + fmt(h.xp) + ' XP).', 'g', 'npc'); T().help = null; }
      }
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
      if (!o || o.sold || s.tokens < o.price || T().at == null) return;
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
      let h = '<div class="board"><h4>Token Shop · 🎟 ' + s.tokens + ' · new offers each day</h4>';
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
      const r = q.reward, rw = [fmt(r.xp) + ' XP', fmt(r.gold) + 'g', r.tokens + ' token' + (r.tokens > 1 ? 's' : '')];
      if (r.gear) rw.push(q.bonus ? 'rare+ gear' : 'gear'); if (r.potions) rw.push(r.potions + ' potion' + (r.potions > 1 ? 's' : ''));
      let act;
      if (board) act = q.accepted ? '<span class="muted">accepted</span>' : '<button class="btn small" data-accept="' + esc(q.id) + '">Accept</button>';
      else act = q.done ? '<button class="btn small primary" data-claim="' + esc(q.id) + '">Claim</button>' : '<span class="muted">' + Math.min(q.have, q.need) + ' / ' + q.need + '</span>';
      return '<div class="quest' + (q.bonus ? ' bonus' : '') + (q.done ? ' done' : '') + '"><div class="qt"><b>' + (q.bonus ? '★ ' : '') + esc(q.title) + '</b> <span class="muted">' + esc(ZONES[q.z].name) + '</span></div>' +
        '<div class="qd">' + esc(q.text) + '</div>' + (!board ? '<div class="bar qbar"><i style="width:' + Math.min(100, q.have / q.need * 100) + '%"></i></div>' : '') +
        '<div class="qr"><span class="muted">Reward: ' + rw.join(' · ') + '</span>' + act + '</div></div>';
    }
    const roadRange = (a, b) => (knows(b) ? ['25–40', '25–50', '50–75', '75–100'] : ['25–80', '50–100', '100–150', '150–200'])[Math.abs(a - b)] + ' steps' + (knows(b) ? ' · known route' : '');
    function panelMap() {
      const s = S(), t = T(), rest = api.restInfo();
      let h = '';
      if (t.at != null) {
        h += '<div class="where"><b>Town of ' + esc(ZONES[t.at].name) + '</b><span class="muted">monsters near here: stage ' + (t.at * STAGES_PER_ZONE + 1) + '–' + zoneTop(t.at) + ' strength</span></div>';
      } else {
        const dest = t.wander && t.towns.indexOf(t.to) < 0 ? '???' : esc(ZONES[t.to].name);
        h += '<div class="where"><b>' + esc(ZONES[t.from].name) + ' → ' + dest + '</b><span class="muted">now in ' + esc(ZONES[area()].name) + '</span></div>';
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
        btns.push('<button class="btn primary" data-hall>🏛 Guild Hall<small>contracts, hirelings, monster parts</small></button>');
        btns.push('<button class="btn primary" data-tavern>🍺 ' + esc(api.tavernName(t.at)) + '<small>the tavern: people, drinks, dice</small></button>');
        if (!rest) btns.push('<button class="btn" data-camp>Rest at the inn<small>long rest, ' + api.innMinutes() + ' min</small></button>');
        btns.push('<button class="btn" data-shop>Shop<small>potions and gear</small></button>');
      } else if (!rest && !t.hold) btns.push('<button class="btn" data-camp>Make camp<small>long rest, 16 min</small></button>');
      if (rest) btns.push('<button class="btn" data-breakcamp>' + (rest.kind === 'short' ? 'Stop resting' : t.at != null ? 'Leave the inn' : 'Break camp') + '<small>now, without the rest</small></button>');
      h += '<div class="mapbtns">' + btns.join('') + '</div>';
      if (t.at != null) {
        // saved towns: every town you have reached (known routes, half the steps); new towns: the rest
        h += '<h4>Saved towns</h4><div class="mapbtns">';
        for (const z of [0, 1, 2, 3].filter(knows)) {
          if (z === t.at) h += '<button class="btn" disabled>' + esc(ZONES[z].name) + '<small>📍 you are here</small></button>';
          else h += '<button class="btn" data-go="' + z + '"' + (rest || !allowed(z) ? ' disabled' : '') + '>' + esc(ZONES[z].name) + '<small>' + (allowed(z) ? roadRange(t.at, z) : 'level ' + TOWN_LEVEL[z]) + '</small></button>';
        }
        h += '</div>';
        const unfound = [0, 1, 2, 3].filter((z) => !knows(z)), fresh = unfound.some(allowed);
        h += '<h4>New towns</h4><div class="mapbtns">';
        for (const z of unfound) h += '<button class="btn' + (allowed(z) ? ' primary' : '') + '" data-go="' + z + '"' + (rest || !allowed(z) ? ' disabled' : '') + '>' + esc(ZONES[z].name) + '<small>' + (allowed(z) ? roadRange(t.at, z) + ' · first trip' : '🔒 level ' + TOWN_LEVEL[z]) + '</small></button>';
        h += '<button class="btn" data-wander' + (rest ? ' disabled' : '') + '>Wander<small>Survival DC ' + WANDER_DC + (fresh ? ', may find a new town' : ', 25–200 steps') + '</small></button></div>';
        if (!unfound.length) h += '<p class="muted">You have found every town.</p>';
        h += '<div class="board"><h4>Quest Board · ' + esc(s.quests.day) + '</h4>' + s.quests.board.map((q) => questCard(q, true)).join('') + '</div>';
        h += tokenShopHtml();
      }
      h += journalHtml();
      return h;
    }
    // ---------- the journal: every line, or one page of it, and the bestiary ----------
    const JPAGES = [['all', 'All'], ['road', 'Road'], ['fight', 'Fights'], ['loot', 'Loot'], ['npc', 'NPCs & rumors'], ['beasts', 'Bestiary']];
    let jpage = 'all';
    function journalHtml() {
      let h = '<h4>Journal</h4><div class="subtabs">' + JPAGES.map(([k, n]) => '<button data-jpage="' + k + '"' + (k === jpage ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>';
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
      const towns = Object.keys(p.towns).map(Number).sort().map((z) => row('🏘 ' + esc(ZONES[z].name) + ' <span class="muted">level ' + TOWN_LEVEL[z] + '+</span>', 'visits ' + p.towns[z].visits + ' · found ' + day(p.towns[z].first)));
      const roads = Object.values(p.roads).map((r) => row('🛤 ' + esc(ZONES[r.a].name) + (r.a === r.b ? ' (a loop)' : ' ↔ ' + esc(ZONES[r.b].name)), 'walked ' + r.walked + ' · ' + (r.min === r.max ? r.min : r.min + '–' + r.max) + ' steps'));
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
      p.querySelectorAll('details[data-sec]').forEach((d) => d.ontoggle = () => { placesOpen[d.dataset.sec] = d.open; });
      p.querySelectorAll('[data-jpage]').forEach((b) => b.onclick = () => { jpage = b.dataset.jpage; api.dirty(); });
      p.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => travelTo(+b.dataset.go));
      const w = p.querySelector('[data-wander]'); if (w) w.onclick = wander;
      const c = p.querySelector('[data-camp]'); if (c) c.onclick = () => api.camp();
      const bc = p.querySelector('[data-breakcamp]'); if (bc) bc.onclick = () => api.breakCamp();
      const tv = p.querySelector('[data-tavern]'); if (tv) tv.onclick = () => api.openTavern();
      const gh = p.querySelector('[data-hall]'); if (gh) gh.onclick = () => api.openHall();
      const sh = p.querySelector('[data-shop]'); if (sh) sh.onclick = () => api.gotoTab('shop');
      const ho = p.querySelector('[data-hold]'); if (ho) ho.onclick = () => api.askHold();
      const bo = p.querySelector('[data-buyoffer]'); if (bo) bo.onclick = buyOffer;
      const pa = p.querySelector('[data-pass]'); if (pa) pa.onclick = () => { T().offer = null; api.dirty(); };
      p.querySelectorAll('[data-accept]').forEach((b) => b.onclick = () => accept(b.dataset.accept));
      p.querySelectorAll('[data-tbuy]').forEach((b) => b.onclick = () => buyToken(+b.dataset.tbuy));
      const sk = p.querySelector('[data-skip]'); if (sk) sk.onclick = () => api.skipRest();
      const ad = p.querySelector('[data-adskip]'); if (ad) ad.onclick = () => api.adSkipRest();
    }
    function panelQuests() {
      const s = S(), q = s.quests;
      let h = '<div class="qhead"><b>Quest log</b><span>🎟 ' + s.tokens + ' quest token' + (s.tokens === 1 ? '' : 's') + '</span></div>';
      h += '<p class="muted">Take quests from the board in any town. The board refreshes each day; unfinished quests leave with it, finished ones wait for you to claim them. Spend tokens at the Token Shop in any town.</p>';
      h += q.log.length ? q.log.map((x) => questCard(x, false)).join('') : '<p class="muted">No quests taken yet.</p>';
      const open = q.board.filter((x) => !x.accepted);
      if (open.length) h += '<h4>On today\'s board (in town)</h4>' + open.map((x) => '<div class="quest dim"><b>' + (x.bonus ? '★ ' : '') + esc(x.title) + '</b> <span class="muted">· ' + esc(ZONES[x.z].name) + '</span></div>').join('');
      return h;
    }
    function bindQuests(p) { p.querySelectorAll('[data-claim]').forEach((b) => b.onclick = () => claim(b.dataset.claim)); }

    return { ensure, daily, onKill, rollStep, area, say, panelMap, bindMap, panelQuests, bindQuests, allowed, makeQuest, randomType, zoneStage, TOWN_LEVEL };
  };
})(window);
