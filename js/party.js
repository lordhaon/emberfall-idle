// Emberfall Idle — the party: one NPC companion beside the hero, up to 3 friends' heroes borrowed through the
// Online tab (a party of 5), escorts who travel with you, and the Wayfarers' Guild with a hall in every town.
// A companion is a full 5e character of the hero's level: class, race, gear, a bag, HP, rests. They join on their own terms
// (the thrill, liking you, a cut, a wage, first pick of loot, or a goal); broken terms earn a strike, and each strike rolls
// how they take it (worse each time): grumble, refuse to fight, or leave. Three strikes and they go.
// Escorts don't fight and don't take the party slot; monsters may hit them; at 0 HP the escort fails.
// window.EFParty(api, Wd) returns the helpers game.js uses.
(function (root) {
  'use strict';
  const BAG_SLOTS = 40, STACK = 20, MAX_ESCORTS = 2, MAX_FRIENDS = 3;
  const NAMES = ['Aldric', 'Brenna', 'Cato', 'Dara', 'Emrys', 'Fira', 'Gideon', 'Hela', 'Ivar', 'Jessa', 'Korin', 'Liesl', 'Marek', 'Nadia', 'Osric', 'Petra', 'Quill', 'Rowan', 'Sabe', 'Tamsin', 'Ulric', 'Vesna', 'Wynn', 'Yara'];
  const ROLE_CLASS = { barkeep: ['fighter'], trader: ['rogue'], gossip: ['wizard'], gambler: ['rogue'], brawler: ['barbarian', 'fighter'] };
  const WAGE = [25, 100, 400, 1500];          // a day, by area (plus 15 a level)
  const ESCORT_PAY = [80, 300, 1200, 4500];   // by the town they go to
  const GUILD = 'The Wayfarers\' Guild';
  const RANKS = [[0, 'Copper'], [10, 'Iron'], [30, 'Silver'], [70, 'Gold'], [150, 'Mithril']];
  const PERKS = ['', 'Monster parts sell for 20% more', 'Hireling wages 25% lower', '+5% XP and gold', 'Contracts give double guild points'];
  const TERMS = {
    thrill: (c) => 'In it for the thrill: wants a rare or boss fight every day.',
    likes: (c) => 'Just likes you: stays while you are at least friends (relationship 25+).',
    cut: (c) => 'A cut: ' + c.terms.pct + '% of the gold you earn together.',
    wage: (c) => 'A wage: ' + c.terms.wage + ' gold a day, paid each morning.',
    loot: (c) => 'First pick of loot: gear that suits them goes to them first. Don\'t take back what they claimed.',
    goal: (c) => 'A goal: ' + c.terms.goal.text + ' (by day ' + c.terms.goal.days + '). Free until then.',
    friend: (c) => 'A friend\'s hero (' + c.terms.tag + '), borrowed: ' + c.terms.pct + '% of the gold you earn together goes to them, and they also get 5% of the battle XP (you keep all yours) and the towns you find. Their gear stays theirs.',
  };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const uid = () => Math.random().toString(36).slice(2, 9);

  root.EFParty = function (api, Wd) {
    const { R, C, ZONES } = api;
    const S = () => api.S();
    const esc = api.esc, fmt = api.fmt;
    const sfx = (n) => api.sfx && api.sfx(n);
    const say = (t, c) => Wd.say(t, c, 'npc');

    function ensure() {
      const s = S();
      if (!s.party) s.party = { comp: null, escorts: [], day: today(), thrillDay: '', asked: {}, met: {} };
      if (!s.party.friends) s.party.friends = [];
      if (!s.party.presets) s.party.presets = {};       // by friend tag: what you lent their hero last time
      // 0.1.15 kept a borrowed friend in the companion slot: move it to the friends' slots
      if (s.party.comp && s.party.comp.src === 'friend') { s.party.comp.terms.pct = 5; s.party.friends.push(s.party.comp); s.party.comp = null; }
      if (!s.guild) s.guild = { joined: false, pts: 0, board: null, parts: {} };
      return s.party;
    }
    const comp = () => ensure().comp;               // the NPC companion
    const friends = () => ensure().friends;         // friends' heroes, up to 3
    const members = () => { const p = ensure(); return (p.comp ? [p.comp] : []).concat(p.friends); };
    const memberById = (id) => members().find((c) => c.id === id) || null;
    const fkey = (c) => (c.src === 'friend' ? c.id : 'comp');   // the fight and scene key
    const area = () => { const s = S(); return s.travel.at != null ? s.travel.at : Wd.area ? Wd.area() : 0; };

    // ---------- a companion ----------
    function scoresFor(cls) {
      const order = R.CLASSES[cls].suggest, sc = {};
      order.forEach((a, i) => { sc[a] = R.STANDARD_ARRAY[i]; });
      return sc;
    }
    function make(o) {
      const s = S(), cls = o.cls || pick(Object.keys(R.CLASSES)), race = o.race || pick(Object.keys(R.RACES));
      const sub = R.firstSub(race);
      const c = { id: o.id || 'c:' + uid(), name: o.name || pick(NAMES), cls, race, sub, scores: scoresFor(cls), equip: {}, bag: [],
        res: { hp: 1, potions: { healing: 2 }, fightsSinceRest: 0 }, src: o.src, from: o.from || null, rel: o.rel != null ? o.rel : 30,
        terms: null, strikes: 0, refuse: false, owed: 0, joined: today(), kept: today() };
      const st = R.startGear(cls, race);
      for (const slot in st) c.equip[slot] = R.starterItem(slot, st[slot]);
      // some decent gear for where they come from
      const z = o.z != null ? o.z : area(), cr = R.stageCrIndex(z * 5 + 3);
      if (z > 0) for (const k of ['armor', 'weapon']) { const it = R.makeItem(Math.min(3, 1 + z), k, null, cr); if (!R.canUse(cls, it) && it.slot === k && (k !== 'weapon' || !R.wHas(R.WEAPONS[it.base], '2') || !c.equip.offhand)) c.equip[k] = it; }
      c.terms = rollTerms(o.src, z);
      C.longRest(c.res, statsOf(c));
      return c;
    }
    function rollTerms(src, z) {
      const kinds = { tavern: ['likes', 'likes', 'thrill', 'cut', 'loot', 'goal'], road: ['thrill', 'cut', 'loot', 'goal', 'wage'], guild: ['wage', 'wage', 'cut'], rescue: ['likes', 'goal', 'thrill'] }[src] || ['cut'];
      const k = pick(kinds), t = { kind: k };
      if (k === 'cut') t.pct = pick([10, 15, 20, 25]);
      if (k === 'wage') t.wage = Math.round((WAGE[z] + 15 * S().level) * (S().guild && guildRank() >= 2 && src === 'guild' ? 0.75 : 1));   // by area and level
      if (k === 'goal') t.goal = makeGoal(z);
      return t;
    }
    function makeGoal(z) {
      const s = S(), days = 3, by = new Date(Date.now() + days * 86400000);
      const label = by.getDate() + '/' + (by.getMonth() + 1);
      const opts = [
        { kind: 'boss', z, need: 1, have: 0, text: 'beat ' + ZONES[z].bossName },
        { kind: 'rare', need: 2, have: 0, text: 'beat 2 rare creatures' },
        { kind: 'kills', need: 40, have: 0, text: 'win 40 fights together' },
      ];
      const g = pick(opts); g.until = by.getTime(); g.days = label;
      return g;
    }
    // eq: other gear to try (the gear card's comparison); default what they wear
    const statsOf = (c, eq) => c.src === 'friend'
      ? R.heroStats({ cls: c.cls, race: c.race, sub: c.sub, level: friendLevel(c), scores: friendScores(c), equip: cappedEquip(eq || c.equip, friendLevel(c)) })
      : R.heroStats({ cls: c.cls, race: c.race, sub: c.sub, level: S().level, scores: c.scores, equip: eq || c.equip });
    // ---------- a friend's hero, held to the party (the user's picks 2026-12-22) ----------
    // it fights at the lower of its owner's level and yours (a hero borrowed before its level was sent: yours)
    const friendLevel = (c) => Math.max(1, Math.min(S().level, c.level || S().level));
    // its scores without the owner's ability score improvements from levels above the one it fights at
    // (improvements spent before the game kept a record of them can't be told apart, so they stay)
    function friendScores(c) {
      const sc = Object.assign({}, c.scores), L = friendLevel(c);
      for (const e of (c.asi && c.asi.log) || []) if (e.lv > L) for (const a in e.add) sc[a] = Math.max(3, sc[a] - e.add[a]);
      return sc;
    }
    // TUNING: the most enchantment points (+1 to hit, +1 AC, +1 STR...) one item of a friend's hero can bring, by the
    // level it fights at: the 5e tiers (1-4, 5-10, 11-16, 17-20). Gold and XP find don't count. Extra points are taken
    // off its biggest bonus first.
    const GEAR_POINTS = [[4, 1], [10, 2], [16, 3], [20, 4]];
    const gearPoints = (L) => (GEAR_POINTS.find(([top]) => L <= top) || GEAR_POINTS[GEAR_POINTS.length - 1])[1];
    function capItem(it, L) {
      if (!it || !it.props) return it;
      const max = gearPoints(L), props = Object.assign({}, it.props), power = () => Object.keys(props).filter((k) => k !== 'gold' && k !== 'xp');
      let n = power().reduce((t, k) => t + props[k], 0);
      if (n <= max) return it;
      const was = n;
      while (n > max) { const k = power().sort((a, b) => props[b] - props[a])[0]; props[k]--; if (!props[k]) delete props[k]; n--; }
      return Object.assign({}, it, { props, heldFrom: was, heldTo: max });
    }
    function cappedEquip(equip, L) { const out = {}; for (const pos in equip) out[pos] = capItem(equip[pos], L); return out; }
    // the owner's hero as it is now (fetched when a rest starts): it takes effect when the rest is over
    function applyUpdate(c) {
      const h = c.next; c.next = null;
      if (!h || !R.CLASSES[h.cls] || !R.RACES[h.race]) return false;   // (a new hero under the same tag counts too)
      const before = statsOf(c);
      const equip = {}, aside = {};
      for (const pos in h.equip) equip[pos] = Object.assign({}, h.equip[pos], { lent: true });   // ranged too; they bring no ammo, you give it (the user's pick 2026-12-22)
      // your temp gear stays on; the owner's new piece for that slot is set aside under it
      for (const pos in c.equip) if (c.equip[pos].temp) { if (equip[pos]) aside[pos] = equip[pos]; equip[pos] = c.equip[pos]; }
      c.aside = aside;
      Object.assign(c, { name: h.name || c.name, cls: h.cls, race: h.race, sub: h.sub, scores: Object.assign({}, h.scores), equip, level: h.level, asi: h.asi });
      const after = statsOf(c);
      if (c.res.hp > C.maxHp(after, c.res)) c.res.hp = C.maxHp(after, c.res);
      return before.maxHp !== after.maxHp || before.ac !== after.ac || before.toHit !== after.toHit || before.level !== after.level || JSON.stringify(before.scores) !== JSON.stringify(after.scores);
    }
    const termsText = (c) => TERMS[c.terms.kind](c);
    const label = (c) => c.name + ' the ' + R.raceLabel(c.race, c.sub) + ' ' + R.CLASSES[c.cls].name;

    // an NPC asks to join: a modal with their terms
    function offer(c, why) {
      if (comp()) return false;
      const s = statsOf(c);
      api.modal('<h3>' + esc(c.name) + ' wants to join you</h3><p class="muted">' + esc(why) + '</p><p><b>' + esc(R.raceLabel(c.race, c.sub) + ' ' + R.CLASSES[c.cls].name) + '</b>, level ' + S().level + ' · ' + s.maxHp + ' HP · AC ' + s.ac + '</p><p>Their terms: ' + esc(termsText(c)) + '</p><p class="muted">One companion at a time. They fight beside you with their own actions, and have their own gear and bag.</p>', [
        { text: 'Not now', fn: () => say(c.name + ' shrugs. "Your loss."') },
        { text: 'Welcome aboard', primary: true, fn: () => join(c) },
      ]);
      return true;
    }
    function join(c) {
      const p = ensure();
      if (p.comp) return;
      c.joined = today(); c.kept = today(); p.comp = c;
      say(c.name + ' joins your party. ' + termsText(c), 'g'); sfx('quest');
      api.partyChanged(); api.save();
    }
    // a friend's hero, borrowed through the Online tab: their build and gear at your level (statsOf uses your level)
    function joinFriend(hero, borrow, pct) {
      const p = ensure();
      const same = p.friends.find((f) => f.terms.tag === borrow.tag);
      if (same) sendHome(same, '', true);
      if (p.friends.length >= MAX_FRIENDS) return false;
      const equip = {};
      for (const pos in hero.equip) equip[pos] = Object.assign({}, hero.equip[pos], { lent: true });
      const c = { id: 'f:' + borrow.id, bid: borrow.id, name: hero.name, cls: hero.cls, race: hero.race, sub: hero.sub, scores: Object.assign({}, hero.scores), equip, bag: [],
        res: { hp: 1, potions: { healing: 2 }, ammo: {}, fightsSinceRest: 0 }, aside: {}, given: {}, src: 'friend', from: null, rel: 50,
        terms: { kind: 'friend', pct: pct || 5, tag: borrow.tag }, strikes: 0, refuse: false, owed: 0, purse: 0, joined: today(), kept: today(),
        level: hero.level, asi: hero.asi };
      if (!R.CLASSES[c.cls] || !R.RACES[c.race]) return false;
      C.longRest(c.res, statsOf(c));
      p.friends.push(c);
      const pre = p.presets[borrow.tag];
      say(c.name + ' (' + borrow.tag + ') joins your party.' + (pre ? ' What you lent them last time can be put back on from their Gear tab.' : ''), 'g'); sfx('quest');
      api.partyChanged(); api.save();
      return true;
    }
    // TUNING: a lent hero's owner also gets this share of the battle XP the party earns (a bonus: you keep all yours)
    const XP_SHARE_PCT = 5;
    function shareXp(xp) { for (const f of friends()) f.xpPurse = (f.xpPurse || 0) + xp * XP_SHARE_PCT / 100; }
    // a town found (heard of or first reached) while a friend's hero is with you goes on its owner's map
    function shareTown(id) {
      if (!friends().length || !api.townCard) return;
      const card = api.townCard(id); if (!card) return;
      for (const f of friends()) { f.towns = f.towns || []; if (f.towns.length < 50 && !f.towns.some((t) => t.name === card.name)) f.towns.push(card); }
    }
    // a friend's hero goes home (you sent them, or their owner called them)
    function sendHome(c, why, quiet, byServer) {
      const p = ensure(), i = p.friends.indexOf(c); if (i < 0) return;
      p.friends.splice(i, 1);
      returnLoan(c);
      if (api.onFriendGone) api.onFriendGone(c, !!byServer);
      if (!quiet) { say(c.name + ' (' + c.terms.tag + ') heads home' + (why ? ': ' + why : '') + '.', 'n'); api.toast('👋 ' + esc(c.name) + ' went home'); }
      api.partyChanged(); api.save();
    }
    // ---------- temp gear, potions and ammo you lend a friend's hero (the user's picks 2026-12-22) ----------
    // your gear goes on any slot; their own piece is set aside (in nobody's bag) and goes back on when yours comes off
    const STRIP = (it) => { const o = Object.assign({}, it); delete o.temp; return o; };
    function takeBack(c, pos) {
      const it = c.equip[pos]; if (!it || !it.temp) return null;
      delete c.equip[pos];
      if (c.aside && c.aside[pos]) { c.equip[pos] = c.aside[pos]; delete c.aside[pos]; }
      return STRIP(it);
    }
    // a potion you hand them is counted, so only those come back (not the two they bring)
    function lendPotion(c, k, n) { c.given = c.given || {}; c.given[k] = (c.given[k] || 0) + n; }
    // when they go home: your gear, ammo and the potions you gave come back to your bag (even past full),
    // and what they had is kept to put back on if they join again
    function returnLoan(c) {
      const s = S(), pre = { equip: {}, potions: {}, ammo: {} }, back = [];
      for (const pos of Object.keys(c.equip)) if (c.equip[pos].temp) {
        const it = takeBack(c, pos); it.uid = it.uid || Math.random().toString(36).slice(2, 10);
        pre.equip[pos] = it.uid; s.bag.push(it); back.push(it.name);
      }
      for (const k in c.given || {}) { const n = Math.min(c.given[k], (c.res.potions && c.res.potions[k]) || 0); if (n) { s.res.potions[k] = (s.res.potions[k] || 0) + n; c.res.potions[k] -= n; pre.potions[k] = n; back.push(n + ' potion' + (n > 1 ? 's' : '')); } }
      c.given = {};
      for (const k in c.res.ammo || {}) { const n = c.res.ammo[k]; if (n > 0) { s.res.ammo = s.res.ammo || {}; s.res.ammo[k] = (s.res.ammo[k] || 0) + n; pre.ammo[k] = n; back.push(n + ' ' + R.AMMO[k].name.toLowerCase()); } }
      c.res.ammo = {};
      const tag = c.terms && c.terms.tag;
      if (tag && (Object.keys(pre.equip).length || Object.keys(pre.potions).length || Object.keys(pre.ammo).length)) ensure().presets[tag] = pre;
      if (back.length) say(c.name + ' hands back what you lent them: ' + back.join(', ') + '.', 'n');
    }
    function leave(why, keepRel) {
      const p = ensure(), c = p.comp; if (!c) return;
      p.comp = null;
      if (!keepRel && c.from) api.tavernRel(c.from, -10);
      say(c.name + ' leaves the party' + (why ? ': ' + why : '') + '. They take their gear with them.', 'r');
      api.toast('👋 ' + esc(c.name) + ' left the party'); sfx('deny');
      api.partyChanged(); api.save();
    }

    // ---------- terms ----------
    // three strikes and they go; each strike is rolled, worse each time: grumble, refuse to fight, or leave
    function strike(why) {
      const c = comp(); if (!c) return;
      c.strikes++;
      if (c.strikes >= 3) { leave('three strikes (' + why + ')'); return; }
      const r = R.d(20), total = r - 4 * (c.strikes - 1);
      let what;
      if (total >= 11) { c.rel = Math.max(-20, c.rel - 3); what = 'grumbles about it (relationship −3)'; }
      else if (total >= 6) { c.refuse = true; what = 'refuses to fight until it is put right'; }
      else { leave(why + '; d20 ' + r + ' −' + 4 * (c.strikes - 1) + ' = ' + total); return; }
      say(c.name + ' is unhappy: ' + why + '. Strike ' + c.strikes + ' of 3. d20 ' + r + (c.strikes > 1 ? ' −' + 4 * (c.strikes - 1) : '') + ' = ' + total + ': ' + what + '.', 'r');
      api.toast('⚠ ' + esc(c.name) + ': strike ' + c.strikes); api.save();
    }
    function settleDay(c) {
      const s = S(), t = c.terms;
      if (t.kind === 'wage') {
        const due = t.wage + c.owed;
        if (s.gold >= due) { s.gold -= due; c.owed = 0; say('You pay ' + c.name + ' ' + fmt(due) + ' gold in wages.'); return true; }
        c.owed = due; return 'unpaid wages (' + fmt(due) + ' gold owed)';
      }
      if (t.kind === 'likes') return c.rel >= 25 ? true : 'they feel you don\'t value them';
      if (t.kind === 'thrill') return ensure().thrillDay === ensure().day ? true : 'a day with no rare or boss to fight';
      if (t.kind === 'goal') { if (t.goal.have >= t.goal.need) return true; return Date.now() > t.goal.until ? 'their goal is still not done' : true; }
      return true;
    }
    // once a day: are the terms kept? a kept day takes away a strike and ends a refusal
    function daily() {
      const p = ensure(), d = today();
      if (p.day === d) return false;
      p.day = d; p.asked = {};
      const c = p.comp; if (!c) return true;
      const ok = settleDay(c);
      if (ok === true) { if (c.strikes > 0) c.strikes--; c.refuse = false; c.rel = Math.min(100, c.rel + 1); }
      else strike(ok);
      if (p.comp && p.comp.terms.kind === 'goal' && p.comp.terms.goal.have >= p.comp.terms.goal.need) goalDone(p.comp);
      return true;
    }
    function goalDone(c) {
      c.rel = Math.min(100, c.rel + 10);
      const before = c.terms.goal.text;
      c.terms = rollTerms('rescue', area());
      say(c.name + '\'s goal is done (' + before + '). They are grateful (+10) and stay on new terms: ' + termsText(c), 'g');
      sfx('quest');
    }
    // the gold you earn: a companion on a cut takes theirs first
    function takeCut(n) {
      if (n <= 0) return n;
      let left = n;
      const c = comp();
      if (c && c.terms.kind === 'cut') { const cut = Math.floor(n * c.terms.pct / 100 * (guildRank() >= 4 ? 0.75 : 1)); c.purse = (c.purse || 0) + cut; left -= cut; }
      for (const f of friends()) { const cut = Math.floor(n * f.terms.pct / 100); f.purse = (f.purse || 0) + cut; left -= cut; }
      return left;
    }
    // a gear drop: one on 'first pick' takes it if it suits them better than what they wear
    function firstPick(it) {
      const c = comp(); if (!c || c.terms.kind !== 'loot' || R.canUse(c.cls, it)) return false;
      const pos = R.posFor(it)[0], now = statsOf(c), eq = Object.assign({}, c.equip); eq[pos] = it;
      const then = R.heroStats({ cls: c.cls, race: c.race, sub: c.sub, level: S().level, scores: c.scores, equip: eq });
      if (then.ac < now.ac || then.toHit < now.toHit || then.maxHp < now.maxHp) return false;
      if (then.ac === now.ac && then.toHit === now.toHit && then.maxHp === now.maxHp && R.avgDice(then.dice, then.dmgBonus) <= R.avgDice(now.dice, now.dmgBonus)) return false;
      if (c.equip[pos]) c.bag.push(c.equip[pos]);
      c.equip[pos] = it; it.claimed = true;
      say(c.name + ' claims ' + it.name + ' (first pick).');
      api.partyChanged();
      return true;
    }
    // a fight won: thrills, goals, relationship
    function onWin(m) {
      const p = ensure(), c = p.comp;
      onKillParts(m);
      if (!c) return;
      if (m.boss || m.rare) p.thrillDay = p.day;
      const g = c.terms.kind === 'goal' && c.terms.goal;
      if (g) {
        if ((g.kind === 'boss' && m.boss) || (g.kind === 'rare' && m.rare) || g.kind === 'kills') g.have++;
        if (g.have >= g.need) goalDone(c);
      }
      if (m.boss || m.rare) c.rel = Math.min(100, c.rel + 1);
    }

    // ---------- escorts ----------
    // an escort's destination: a town id (an old save's zone number means that zone's base town)
    const tid = (to) => (typeof to === 'number' ? 'b' + to : to);
    const tz = (to) => { const d = Wd.townById(tid(to)); return d ? d.z : 0; };
    const tname = (to) => { const d = Wd.townById(tid(to)); return d ? d.name : '?'; };
    function escortOffer(name, to, why, reward, guild) {
      const p = ensure();
      if (p.escorts.length >= MAX_ESCORTS || to == null) return false;
      const e = { id: 'e:' + uid(), name, to, reward: reward || ESCORT_PAY[tz(to)], guild: !!guild, hp: 0, maxHp: 0 };
      e.maxHp = 10 + S().level * 4; e.hp = e.maxHp;
      api.modal('<h3>Escort ' + esc(name) + '?</h3><p class="muted">' + esc(why) + '</p><p>Take them to <b>' + esc(tname(to)) + '</b> for ' + fmt(e.reward) + ' gold' + (guild ? ' and guild points' : '') + '.</p><p class="muted">Escorts walk with you but don\'t fight. Monsters may hit them (' + e.maxHp + ' HP); if they drop, the escort fails. They don\'t take your companion\'s place.</p>', [
        { text: 'No', fn: () => {} },
        { text: 'Take them', primary: true, fn: () => { p.escorts.push(e); say('You agree to escort ' + name + ' to ' + tname(to) + '.', 'g'); api.partyChanged(); api.save(); } },
      ]);
      return true;
    }
    function onTown(z, id) {
      const p = ensure(), done = p.escorts.filter((e) => tid(e.to) === id);
      for (const e of done) {
        api.gainGold(e.reward);
        if (e.guild) addPts(3);
        say('You bring ' + e.name + ' safely to ' + tname(id) + ': +' + fmt(e.reward) + ' gold' + (e.guild ? ', +3 guild points' : '') + '.', 'g');
        api.toast('✅ Escort done +' + fmt(e.reward) + 'g'); sfx('quest');
      }
      if (done.length) { p.escorts = p.escorts.filter((e) => done.indexOf(e) < 0); api.partyChanged(); }
    }
    // after a fight: fallen escorts give up; fallen companions need rest
    function afterFight(sim) {
      const p = ensure();
      const lost = p.escorts.filter((e) => e.hp <= 0);
      for (const e of lost) if (!sim) say(e.name + ' is too badly hurt to go on and turns back. The escort failed.', 'r');
      if (lost.length) { p.escorts = p.escorts.filter((e) => e.hp > 0); api.partyChanged(); }
      let fell = false;
      for (const c of members()) if (c.res.hp <= 0) { c.res.hp = 1; fell = true; }   // fallen: the party must rest
      return fell;
    }

    // ---------- fights ----------
    // who fights beside the hero (and who is there to be hit)
    function allies() {
      const p = ensure(), out = [], c = p.comp;
      if (c && !c.refuse && c.res.hp > 0) out.push({ key: 'comp', name: c.name, s: statsOf(c), res: c.res, weight: 1 });
      for (const f of p.friends) if (f.res.hp > 0) out.push({ key: f.id, name: f.name, s: statsOf(f), res: f.res, weight: 1 });
      for (const e of p.escorts) {
        if (e.hp <= 0) continue;
        const res = { get hp() { return e.hp; }, set hp(v) { e.hp = v; }, potions: {}, tempHp: 0 };
        out.push({ key: e.id, name: e.name, noAct: true, weight: 1, res,
          s: { ac: 10, maxHp: e.maxHp, mods: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, saves: [], prof: 2, level: 1, traits: { resist: [] }, cls: 'none', race: 'human' } });
      }
      return out;
    }
    // rests: the companion rests with you; escorts heal too
    function rest(kind) {
      const p = ensure();
      let upd = false;
      for (const f of p.friends) if (f.next && applyUpdate(f)) { upd = true; say(f.name + ' (' + f.terms.tag + ') is up to date with their owner\'s hero: level ' + friendLevel(f) + ', AC ' + statsOf(f).ac + '.', 'g'); }
      if (upd) api.partyChanged();
      for (const c of members()) { const st = statsOf(c); if (kind === 'long') C.longRest(c.res, st); else C.shortRest(c.res, st); if (c.res.hp < 1) c.res.hp = 1; }
      if (kind === 'long') for (const e of p.escorts) e.hp = e.maxHp;
      else for (const e of p.escorts) e.hp = Math.min(e.maxHp, e.hp + Math.ceil(e.maxHp / 2));
    }
    // what the scene draws behind the hero
    function sceneList() {
      const p = ensure(), out = [], c = p.comp;
      if (c) out.push({ key: 'comp', spec: lookOf(c), down: c.res.hp <= 0 });
      for (const f of p.friends) out.push({ key: f.id, spec: lookOf(f), down: f.res.hp <= 0 });
      for (const e of p.escorts) out.push({ key: e.id, spec: { race: 'human', sub: R.firstSub('human'), cls: 'rogue', gear: {} }, down: e.hp <= 0 });
      return out;
    }
    function lookOf(c) {
      const g = {};
      for (const sl of R.SLOTS) if (c.equip[sl]) g[sl] = { base: c.equip[sl].base, rarity: c.equip[sl].rarity };
      g.ring = g.ring1 || g.ring2;
      if (c.equip.offhand && c.equip.offhand.slot === 'weapon') { g.offWeapon = g.offhand; delete g.offhand; }
      const sub = c.race === 'dragonborn' && R.RACES.dragonborn.sub[c.sub];
      return { race: c.race, sub: c.sub, cls: c.cls, scale: sub ? sub.color : undefined, gear: g };
    }
    const bagUsed = (c) => c.bag.length + [c.res.potions, c.res.ammo].reduce((t, o) => t + Object.values(o || {}).reduce((a, n) => a + Math.ceil((n || 0) / STACK), 0), 0);

    // ---------- where companions and escorts come from ----------
    // tavern: a regular or visitor at Friend or better may ask after a good talk
    function tavernAsk(p, rel, z) {
      const pp = ensure();
      if (comp() || rel < 25 || pp.asked[p.id] || Math.random() > 0.35) return false;
      pp.asked[p.id] = 1;
      const known = pp.met[p.id];
      const c = known && known.cls ? make({ src: 'tavern', name: p.name, cls: known.cls, race: known.race, from: p.id, rel, z }) : make({ src: 'tavern', name: p.name, cls: pick(ROLE_CLASS[p.role] || ['fighter']), from: p.id, rel, z });
      pp.met[p.id] = { cls: c.cls, race: c.race };
      return offer(c, 'Over a drink, ' + p.name + ' asks to come along on your travels.');
    }
    // a road step: an adventurer, someone in trouble, or a traveller who wants company to the next town
    function roadStep(z, sim) {
      const s = S(), t = s.travel;
      if (sim) return null;
      const r = Math.random();
      if (r < 0.35 && !comp()) {
        const c = make({ src: 'road', z });
        say('A lone ' + R.CLASSES[c.cls].name.toLowerCase() + ' named ' + c.name + ' falls in step beside you.');
        offer(c, 'You meet ' + c.name + ' on the road. They are looking for company and a fight.');
        return null;
      }
      if (r < 0.7) {
        // someone under attack: win and they are grateful
        const m = api.makeMonster(Wd.randomType(z), z, Wd.zoneStage(z));
        m.rescue = { name: pick(NAMES), to: t.toTown || null };
        say('Shouts ahead! A ' + m.name + ' has a traveller cornered. You rush in.', 'm');
        return { fight: m };
      }
      if (t.toTown && ensure().escorts.length < MAX_ESCORTS) {
        const n = pick(NAMES);
        say('A traveller, ' + n + ', asks if they can walk with you to ' + tname(t.toTown) + '.');
        escortOffer(n, t.toTown, n + ' is afraid to travel the road alone.');
      }
      return null;
    }
    function rescued(m) {
      const r = m.rescue; if (!r) return;
      say('You save ' + r.name + '. They thank you over and over.', 'g');
      if (!comp() && Math.random() < 0.5) offer(make({ src: 'rescue', name: r.name, rel: 35 }), 'You saved their life; ' + r.name + ' wants to repay you by coming along.');
      else if (r.to != null) escortOffer(r.name, r.to, r.name + ' would feel safer walking the rest of the way with you.');
    }

    // ---------- the guild ----------
    function guildRank() { const g = S().guild; if (!g || !g.joined) return -1; let r = 0; RANKS.forEach(([n], i) => { if (g.pts >= n) r = i; }); return r; }
    function addPts(n) {
      const g = S().guild; if (!g.joined) return;
      const was = guildRank(); g.pts += n;
      const now = guildRank();
      if (now > was) { api.toast('🏛 Guild rank: ' + RANKS[now][1]); say('The guild raises you to ' + RANKS[now][1] + ' rank. Perk: ' + PERKS[now] + '.', 'g'); sfx('levelup'); }
    }
    const xpMult = () => (guildRank() >= 3 ? 1.05 : 1);
    // monster parts: taken from what you beat, sold only at a guild hall
    function onKillParts(m) {
      const g = S().guild;
      const n = m.boss ? 3 : m.rare ? 2 : Math.random() < 0.35 ? 1 : 0;
      if (!n) return;
      if (api.bagFull()) return;
      const key = m.name.replace(/^Rare /, ''), it = g.parts[key] || (g.parts[key] = { n: 0, v: 0 });
      it.n += n; it.v = Math.max(it.v, Math.max(1, Math.round(m.gold * 0.8)));
    }
    const partsStacks = () => Object.values(S().guild.parts).reduce((a, p) => a + Math.ceil(p.n / STACK), 0);
    function board() {
      const g = S().guild, d = today();
      if (g.board && g.board.day === d) return g.board;
      const z = area(), b = { day: d, contracts: [], hires: [] };
      const rnd = () => Math.random();
      for (let i = 0; i < 2; i++) {
        const q = Wd.makeQuest(i ? (rnd() < 0.5 ? 'handin' : 'collect') : 'hunt', z, false, rnd, 200 + i, 'g:' + d);   // half the collect contracts are hand-ins (tuning)
        q.id = 'g:' + d + ':' + i; q.guild = true; q.title = 'Guild: ' + q.title; q.reward.gold = Math.round(q.reward.gold * 1.5);
        b.contracts.push({ q, taken: false });
      }
      const dest = [0, 1, 2, 3].filter((x) => 'b' + x !== S().travel.town && Wd.allowed(x));
      if (dest.length) b.contracts.push({ escort: { name: pick(NAMES), to: pick(dest) }, taken: false });
      for (let i = 0; i < 2; i++) { let c = make({ src: 'guild', z }); while (b.hires.some((h) => h.c.name === c.name)) c = make({ src: 'guild', z }); b.hires.push({ c, fee: c.terms.wage || WAGE[z] + 15 * S().level, taken: false }); }
      g.board = b;
      return b;
    }
    function hallHtml() {
      const s = S(), g = s.guild, z = s.travel.at, rk = guildRank(), money = s.gold;
      let h = '<div class="qhead"><b>🏛 ' + GUILD + ' · ' + esc(api.town().name) + ' hall</b><button class="btn small" data-hleave>Back to town</button></div>';
      if (!g.joined) {
        return h + '<p>The one guild open to all who walk the roads. Members take contracts, hire hands, and sell monster parts.</p><button class="btn primary" data-gjoin>Join the guild<small>free</small></button>' + mapBlock() + partsBlock(false);
      }
      const next = RANKS[rk + 1];
      h += '<div class="restbox">Rank <b>' + RANKS[rk][1] + '</b> · ' + g.pts + ' points' + (next ? ' · ' + (next[0] - g.pts) + ' more for ' + next[1] : '') + '<br><span class="muted">' + (PERKS.slice(1, rk + 1).join(' · ') || 'No perks yet: Iron rank brings the first.') + '</span></div>';
      const b = board(), fin = Wd.guildDone();
      if (fin.length) h += '<h4>Hand in</h4>' + fin.map((q) => Wd.questCard(q, false)).join('');   // finished contracts are claimed here
      h += '<h4>Contracts</h4>';
      b.contracts.forEach((k, i) => {
        if (k.q) h += '<div class="row"><span>' + esc(k.q.title) + '<br><span class="muted">' + esc(k.q.text) + ' · ' + fmt(k.q.reward.gold) + 'g, +' + (rk >= 4 ? 4 : 2) + ' pts</span></span>' + (k.taken ? '<span class="muted">taken</span>' : '<button class="btn small" data-gtake="' + i + '">Take</button>') + '</div>';
        else h += '<div class="row"><span>Escort ' + esc(k.escort.name) + ' to ' + esc(tname(k.escort.to)) + '<br><span class="muted">' + fmt(ESCORT_PAY[tz(k.escort.to)]) + 'g, +3 pts</span></span>' + (k.taken ? '<span class="muted">taken</span>' : '<button class="btn small" data-gtake="' + i + '">Take</button>') + '</div>';
      });
      h += '<h4>Hands for hire</h4>' + (comp() ? '<p class="muted">You already have a companion (' + esc(comp().name) + ').</p>' : '');
      b.hires.forEach((k, i) => {
        const st = statsOf(k.c);
        h += '<div class="row"><span>' + esc(label(k.c)) + '<br><span class="muted">' + st.maxHp + ' HP · AC ' + st.ac + ' · ' + esc(termsText(k.c)) + ' Fee now: ' + fmt(k.fee) + 'g</span></span>' + (k.taken ? '<span class="muted">hired</span>' : '<button class="btn small" data-ghire="' + i + '"' + (comp() || money < k.fee ? ' disabled' : '') + '>Hire</button>') + '</div>';
      });
      if (bankView) return h.split('<h4>')[0] + '<button class="btn small" data-bkback>Back to the hall</button>' + api.bank().html();
      return h + '<button class="btn" data-bkopen>🏦 Guild bank<small>gold, gear, materials, potions, food, parts</small></button>' + mapBlock() + partsBlock(true);
    }
    let bankView = false;
    // a map to a town nobody has told you about: the route roll always succeeds (one a day)
    function mapBlock() {
      const mi = Wd.mapInfo();
      return '<h4>Maps</h4><div class="row"><span>A map to a town near ' + esc(api.town().name) + '<br><span class="muted">you will follow it without a roll · one a day</span></span>' +
        (mi.sold ? '<span class="muted">sold out today</span>' : '<button class="btn small" data-gmap' + (S().gold < mi.price ? ' disabled' : '') + '>' + fmt(mi.price) + 'g</button>') + '</div>';
    }
    function partsBlock(canSell) {
      const g = S().guild, keys = Object.keys(g.parts).filter((k) => g.parts[k].n > 0);
      const mult = guildRank() >= 1 ? 1.2 : 1;
      let h = '<h4>Monster parts</h4>';
      if (!keys.length) return h + '<p class="muted">None yet. Hides, fangs and stranger things come off what you beat.</p>';
      let total = 0;
      h += keys.map((k) => { const p = g.parts[k], v = Math.round(p.v * mult); total += v * p.n; return '<div class="row"><span>🦴 ' + esc(k) + ' parts ×' + p.n + '</span><span class="muted">' + fmt(v) + 'g each</span></div>'; }).join('');
      h += canSell ? '<button class="btn" data-gsell>Sell all parts<small>' + fmt(total) + ' gold</small></button>' : '<p class="muted">Members can sell these here.</p>';
      return h;
    }
    function bindHall(p) {
      const s = S(), g = s.guild;
      const lv = p.querySelector('[data-hleave]'); if (lv) lv.onclick = () => { bankView = false; api.closeHall(); };
      const bo = p.querySelector('[data-bkopen]'); if (bo) bo.onclick = () => { bankView = true; api.dirty(); };
      const bb = p.querySelector('[data-bkback]'); if (bb) bb.onclick = () => { bankView = false; api.dirty(); };
      if (bankView && g.joined) api.bank().bind(p);
      p.querySelectorAll('[data-claim]').forEach((b) => b.onclick = () => Wd.claim(b.dataset.claim, () => api.dirty()));
      const mp = p.querySelector('[data-gmap]'); if (mp) mp.onclick = () => { Wd.buyMap(); api.dirty(); };
      const j = p.querySelector('[data-gjoin]'); if (j) j.onclick = () => { g.joined = true; say('You sign the ledger of ' + GUILD + '. Copper rank.', 'g'); sfx('quest'); api.dirty(); api.save(); };
      p.querySelectorAll('[data-gtake]').forEach((btn) => btn.onclick = () => {
        const k = board().contracts[+btn.dataset.gtake]; if (!k || k.taken) return;
        if (k.q) { k.taken = true; k.q.accepted = true; s.quests.log.push(k.q); say('Guild contract taken: ' + k.q.text); sfx('quest'); api.dirty(); api.save(); }
        else if (escortOffer(k.escort.name, k.escort.to, 'A guild contract.', ESCORT_PAY[k.escort.to], true)) k.taken = true;
      });
      p.querySelectorAll('[data-ghire]').forEach((btn) => btn.onclick = () => {
        const k = board().hires[+btn.dataset.ghire]; if (!k || k.taken || comp() || s.gold < k.fee) return;
        s.gold -= k.fee; k.taken = true; if (k.c.terms.kind === 'wage') k.c.terms.paidFirst = true;
        join(k.c); api.dirty();
      });
      const sl = p.querySelector('[data-gsell]'); if (sl) sl.onclick = () => {
        const mult = guildRank() >= 1 ? 1.2 : 1; let total = 0, n = 0;
        for (const k in g.parts) { const pt = g.parts[k]; total += Math.round(pt.v * mult) * pt.n; n += pt.n; }
        g.parts = {}; api.gainGold(total); addPts(Math.floor(n / 10));
        say('You sell ' + n + ' monster parts to the guild for ' + fmt(total) + ' gold.', 'g'); sfx('coin'); api.dirty(); api.save();
      };
    }
    function onQuestClaimed(q) { if (q.guild) addPts(guildRank() >= 4 ? 4 : 2); }

    // ---------- the Party tab ----------
    function panelHtml() {
      const s = S(), p = ensure(), c = p.comp;
      let h = '<h3>Party</h3>';
      h += '<div class="quest"><div class="qr"><span><b>' + esc(s.name) + '</b> <span class="muted">you · level ' + s.level + '</span></span><span class="muted">❤ ' + s.res.hp + '</span></div></div>';
      const memberCard = (c, extra) => {
        const st = statsOf(c), mx = C.maxHp(st, c.res);
        return '<div class="quest' + (c.src === 'friend' ? '' : ' bonus') + '"><div class="qr"><span><b>' + esc(c.name) + '</b> <span class="muted">' + esc(R.raceLabel(c.race, c.sub) + ' ' + R.CLASSES[c.cls].name) + ' · level ' + s.level + '</span></span><span class="muted">AC ' + st.ac + '</span></div>' +
          '<div class="bar hpb' + (c.src === 'friend' ? ' ally' : '') + '"><i style="width:' + Math.round(c.res.hp / Math.max(1, mx) * 100) + '%"></i><span>❤ ' + c.res.hp + ' / ' + mx + '</span></div>' + extra + '</div>';
      };
      if (c) {
        const st = statsOf(c), mx = C.maxHp(st, c.res);
        h += '<div class="quest bonus"><div class="qr"><span><b>' + esc(c.name) + '</b> <span class="muted">' + esc(R.raceLabel(c.race, c.sub) + ' ' + R.CLASSES[c.cls].name) + ' · level ' + s.level + '</span></span><span class="muted">AC ' + st.ac + '</span></div>';
        h += '<div class="bar hpb ally"><i style="width:' + Math.round(c.res.hp / Math.max(1, mx) * 100) + '%"></i><span>❤ ' + c.res.hp + ' / ' + mx + '</span></div>';
        h += '<div class="qd">' + esc(termsText(c)) + (c.purse ? ' <span class="muted">(earned so far: ' + fmt(c.purse) + 'g)</span>' : '') + '</div>';
        if (c.src === 'friend') {
          h += '<div class="npcacts"><button class="btn small" data-pmanage>See their gear<small>switch the Hero tab to them</small></button><button class="btn small" data-pleave>Send home</button></div></div>';
        } else {
        h += '<div class="qd muted">Relationship ' + c.rel + ' · strikes ' + c.strikes + ' / 3' + (c.refuse ? ' · <b style="color:#ff9a7a">refusing to fight</b>' : '') + (c.owed ? ' · owed ' + fmt(c.owed) + 'g' : '') + '</div>';
        const giftCost = [60, 250, 1000, 4000][area()];
        h += '<div class="npcacts"><button class="btn small" data-pmanage>Manage gear & bag<small>switch the Hero tab to them</small></button>' +
          '<button class="btn small" data-pgift' + (s.gold < giftCost ? ' disabled' : '') + '>Gift<small>' + fmt(giftCost) + 'g · +5</small></button>' +
          (c.owed ? '<button class="btn small" data-ppay' + (s.gold < c.owed ? ' disabled' : '') + '>Pay what you owe<small>' + fmt(c.owed) + 'g</small></button>' : '') +
          '<button class="btn small" data-pleave>Part ways</button></div></div>';
        }
      } else {
        h += '<div class="quest"><b>No companion</b><div class="qd muted">One companion can join you. NPCs ask: tavern friends after a good talk, adventurers you meet on the road, people you rescue. Or hire one at a guild hall, or borrow a friend\'s hero from the Online tab.</div></div>';
      }
      h += '<h4>Friends\' heroes (' + p.friends.length + ' / ' + MAX_FRIENDS + ')</h4>';
      if (!p.friends.length) h += '<p class="muted">Borrow up to ' + MAX_FRIENDS + ' friends\' heroes from the Online tab (Friends). They fight at your level with their own gear; each owner gets 5% of the gold you earn together.</p>';
      h += p.friends.map((f) => memberCard(f, '<div class="qd">' + esc(termsText(f)) + (f.purse ? ' <span class="muted">(earned so far: ' + fmt(f.purse) + 'g)</span>' : '') + '</div>' +
        '<div class="npcacts"><button class="btn small" data-pmanage="' + esc(f.id) + '">See their gear</button><button class="btn small" data-phome="' + esc(f.id) + '">Send home</button></div>')).join('');
      if (p.escorts.length) {
        h += '<h4>Escorting (doesn\'t use the party slot)</h4>' + p.escorts.map((e) => '<div class="row"><span>🧳 ' + esc(e.name) + ' → ' + esc(tname(e.to)) + '<br><span class="muted">❤ ' + e.hp + ' / ' + e.maxHp + ' · ' + fmt(e.reward) + 'g on arrival</span></span><button class="btn small" data-pdrop="' + esc(e.id) + '">Leave them</button></div>').join('');
      }
      const g = s.guild, rk = guildRank();
      h += '<h3>Guild</h3><div class="quest"><b>' + GUILD + '</b><div class="qd muted">' + (g.joined ? 'Rank ' + RANKS[rk][1] + ' · ' + g.pts + ' point' + (g.pts === 1 ? '' : 's') + '. Contracts, hirelings and monster parts at the guild hall in any town.' : 'Not a member. Visit the guild hall in any town to join.') + '</div></div>';
      return h;
    }
    function bindPanel(el) {
      const s = S(), p = ensure(), c = p.comp;
      el.querySelectorAll('[data-pmanage]').forEach((b) => b.onclick = () => api.manage(b.dataset.pmanage || 'comp'));
      el.querySelectorAll('[data-phome]').forEach((b) => b.onclick = () => { const f = memberById(b.dataset.phome); if (f) sendHome(f, 'you sent them home'); });
      const g = el.querySelector('[data-pgift]'); if (g) g.onclick = () => { const cost = [60, 250, 1000, 4000][area()]; if (s.gold < cost || !c) return; s.gold -= cost; c.rel = Math.min(100, c.rel + 5); say('You give ' + c.name + ' a gift. They are touched (+5).', 'g'); sfx('coin'); api.dirty(); api.save(); };
      const pay = el.querySelector('[data-ppay]'); if (pay) pay.onclick = () => { if (!c || s.gold < c.owed) return; s.gold -= c.owed; say('You pay ' + c.name + ' the ' + fmt(c.owed) + ' gold you owed.', 'g'); c.owed = 0; c.refuse = false; sfx('coin'); api.dirty(); api.save(); };
      const lv = el.querySelector('[data-pleave]'); if (lv && c && c.src === 'friend') lv.onclick = () => leave('you sent them home', true);
      else if (lv) lv.onclick = () => api.modal('<h3>Part ways with ' + esc(c.name) + '?</h3><p>They leave with their own gear and bag.</p>', [{ text: 'Stay together' }, { text: 'Part ways', primary: true, fn: () => leave('you parted ways', true) }]);
      el.querySelectorAll('[data-pdrop]').forEach((b) => b.onclick = () => { p.escorts = p.escorts.filter((e) => e.id !== b.dataset.pdrop); say('You leave the traveller to find their own way.', 'm'); api.partyChanged(); api.save(); });
    }

    return { takeBack, lendPotion, friendLevel, gearPoints, capItem, applyUpdate, shareXp, shareTown, ensure, comp, friends, members, memberById, fkey, MAX_FRIENDS, statsOf, lookOf, label, termsText, offer, join, joinFriend, sendHome, leave, strike, daily, takeCut, firstPick, onWin, rescued,
      allies, rest, afterFight, sceneList, onTown, tavernAsk, roadStep, escortOffer, hallHtml, bindHall, onQuestClaimed, xpMult, partsStacks,
      panelHtml, bindPanel, bagUsed, BAG_SLOTS, guildRank, GUILD };
  };
})(window);
