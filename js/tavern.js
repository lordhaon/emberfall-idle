// Emberfall Idle — the tavern in each town: named regulars and passing visitors to talk to, listen in on,
// buy drinks for, gamble and compete with. Each NPC has a relationship that grows (or sours) with what you do,
// and opens better trade, personal quests, better rumors and perks.
// window.EFTavern(api, Wd) returns { html, bind, innMult, onQuestClaimed }.
(function (root) {
  'use strict';

  // relationship tiers (points from -20 to 100)
  const TIERS = [[-20, 'Unfriendly', '#ff6a4a'], [0, 'Stranger', '#a8977f'], [10, 'Acquaintance', '#c8b8a8'], [25, 'Friend', '#6ee07a'], [50, 'Trusted', '#6aa8ff'], [80, 'Sworn', '#ffcf6b']];
  const tierOf = (p) => { let t = 0; for (let i = 0; i < TIERS.length; i++) if (p >= TIERS[i][0]) t = i; return t; };   // 0 Unfriendly … 5 Sworn
  const FRIEND = 3, TRUSTED = 4, SWORN = 5;

  // what each role does on top of talk, listen in, drink and gift
  const ROLES = {
    barkeep: { tag: 'Barkeep', extra: [] },
    trader: { tag: 'Trader', extra: ['trade'] },
    gossip: { tag: 'Gossip', extra: [] },
    gambler: { tag: 'Gambler', extra: ['gamble'] },
    brawler: { tag: 'Brawler', extra: ['contest'] },
  };
  // the regulars, five per town
  const TAVERNS = [
    { name: 'The Singed Goose', regulars: [['Marta Holloway', 'barkeep'], ['Pell the Tinker', 'trader'], ['Old Wenna', 'gossip'], ['Dice-Hand Ruskin', 'gambler'], ['Big Tobb', 'brawler']] },
    { name: 'The Charred Stump', regulars: [['Garrick Ashby', 'barkeep'], ['Nim Quickfingers', 'trader'], ['Sister Ilse', 'gossip'], ['Lucky Vey', 'gambler'], ['Hrolf Emberjaw', 'brawler']] },
    { name: 'The Last Candle', regulars: [['Mortimer Gray', 'barkeep'], ['Ossa the Bonewright', 'trader'], ['Whispering Jory', 'gossip'], ['Cass Nightdice', 'gambler'], ['Grave-Digger Brann', 'brawler']] },
    { name: 'The Molten Mug', regulars: [['Durna Flintmug', 'barkeep'], ['Kesh Ironbargain', 'trader'], ['Ysolde the Seer', 'gossip'], ['Red Mara', 'gambler'], ['Torg Halfmountain', 'brawler']] },
  ];
  // the taverns of random towns: named and peopled from these, the same every time for the same town
  const T_ADJ = ['Crooked', 'Sleeping', 'Drowned', 'Golden', 'Rusty', 'Laughing', 'Frozen', 'Lucky', 'Wandering', 'Smoking', 'Silver', 'Muddy'];
  const T_NOUN = ['Boot', 'Lantern', 'Frog', 'Kettle', 'Stag', 'Barrel', 'Anvil', 'Crow', 'Pike', 'Hearth', 'Wheel', 'Bell'];
  const FIRST = ['Agna', 'Bertil', 'Cobb', 'Della', 'Ewan', 'Frida', 'Gus', 'Hanne', 'Ilsa', 'Jasper', 'Kit', 'Lotte', 'Magnus', 'Nell', 'Osric', 'Prue', 'Quill', 'Rosk', 'Sabine', 'Tamsin', 'Ulf', 'Vera', 'Wim', 'Yara'];
  const LAST = ['Barrow', 'Cask', 'Dunmore', 'Fenwick', 'Greaves', 'Hobb', 'Ironside', 'Kettle', 'Larkin', 'Mossfoot', 'Pike', 'Quarry', 'Rook', 'Stubb', 'Thatch', 'Underhill'];
  const ROLE_ORDER = ['barkeep', 'trader', 'gossip', 'gambler', 'brawler'];
  // passing visitors: one or two a day per tavern, drawn from these; the same name can come back
  const VISITOR_KINDS = [['Sellsword', 'brawler'], ['Pilgrim', 'gossip'], ['Peddler', 'trader'], ['Card Sharp', 'gambler'], ['Wandering Scholar', 'gossip']];
  const VISITOR_NAMES = ['Alder', 'Bryn', 'Corin', 'Dessa', 'Edric', 'Fenna', 'Gale', 'Hask', 'Ivo', 'Juna', 'Kael', 'Lira', 'Mott', 'Nessa', 'Orrin', 'Pia'];

  // prices and stakes by area (gold grows a lot between areas)
  const DRINK = [10, 40, 150, 500], GIFT = [60, 250, 1000, 4000];
  const STAKE = [[10, 50, 200], [40, 200, 800], [150, 750, 3000], [500, 2500, 10000]];
  const TOWN_LISTEN = 0.4, TOWN_TALK = 0.3;   // chance a plain overheard rumor, or a friend's talk, is about a town (tuning values)
  const DISCOUNT = [-0.2, 0, 0.05, 0.1, 0.15, 0.2];   // by tier: Unfriendly pays 20% more
  const CONTESTS = { arm: ['Arm wrestling', 'str'], drink: ['Drinking contest', 'con'], cards: ['Card tricks', 'dex'] };
  const ABN = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };

  // what they say: by role, by how well they know you (low, mid, high)
  const TALK = {
    barkeep: [['"Ale\'s warm, coin\'s cold. What\'ll it be?"', '"Mind the stool, it bites."'], ['"Good to see you back in one piece."', '"Folk talk about you, you know. Mostly kind."'], ['"Your mug\'s always here, friend. Nobody else touches it."', '"If trouble finds this town, I\'m glad you\'re in it."']],
    trader: [['"Everything has a price. Even you."', '"Browse, don\'t touch. Well, touch a little."'], ['"For you? I might find something better in the back."', '"Roads are rough. Good gear keeps you breathing."'], ['"I saved the good stock. Don\'t tell the others."', '"You\'re the only customer I don\'t have to watch."']],
    gossip: [['"Who are you, then? Never mind, I\'ll find out."', '"Strangers always bring the best stories."'], ['"Sit, sit. Have you heard about the miller\'s goat?"', '"You hear everything if you just keep quiet."'], ['"I\'ll tell you what I tell nobody else."', '"You and I, we notice things."']],
    gambler: [['"Fancy your luck? Most do, once."', '"Dice don\'t care who you are."'], ['"You\'ve got a steady hand. Annoying."', '"Another round? I need my coin back."'], ['"Best game in town is with you, and I mean that."', '"Luck likes you. So do I, I suppose."']],
    brawler: [['"You don\'t look like much."', '"Keep your elbows off my table."'], ['"Not bad. Not bad at all."', '"Rematch. Tomorrow. I wasn\'t ready."'], ['"Nobody else here gives me a real fight."', '"If you need a shield-mate on the road, you know where I sit."']],
  };
  // rumors overheard: plain ones, and better ones from people who trust you
  const RUMORS = ['the miller swears he saw lights on the old road', 'a caravan lost two wagons near the river', 'the guard captain owes half the town money', 'someone has been buying up all the rope', 'a hermit in the hills sells strange potions'];

  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function rngOf(seed) { let a = hash(String(seed)) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  root.EFTavern = function (api, Wd) {
    const { R, ZONES } = api;
    const S = () => api.S(), stats = () => api.stats();
    const esc = api.esc, fmt = api.fmt;
    const sfx = (n) => api.sfx && api.sfx(n);
    let sel = null, stakeI = 0, lastResult = null;

    function data() {
      const s = S();
      if (!s.tavern) s.tavern = { rel: {}, used: {}, day: '', visitors: {}, stock: {}, pq: {} };
      const t = s.tavern, d = 'game-day-' + api.gameDay();   // everyone's "today" is the in-game day (the user's pick)
      if (t.day !== d) { t.day = d; t.used = {}; t.visitors = {}; t.stock = {}; }
      return t;
    }
    // this town's tavern: a base town keeps its fixed one, a random town gets its own (made from the town's id)
    const made = {};
    function tavernOf(town) {
      if (town.size === 'base') return { name: TAVERNS[town.z].name, key: town.z, regulars: TAVERNS[town.z].regulars };
      if (!made[town.id]) {
        const rnd = rngOf('tavern:' + town.id + ':' + town.name), p = (a) => a[Math.floor(rnd() * a.length)], names = {};
        const regulars = ROLE_ORDER.map((role) => { let n; do n = p(FIRST) + ' ' + p(LAST); while (names[n]); names[n] = 1; return [n, role]; });
        made[town.id] = { name: 'The ' + p(T_ADJ) + ' ' + p(T_NOUN), key: town.id, regulars };
      }
      return made[town.id];
    }
    const here = () => api.town();
    // everyone in this town's tavern today
    function people() {
      const t = data(), tv = tavernOf(here()), z = tv.key;
      const list = tv.regulars.map(([name, role]) => ({ id: 'r' + z + ':' + name, name, role, regular: true }));
      if (!t.visitors[z]) {
        const rnd = rngOf('visit:' + t.day + ':' + z + ':' + (S().name || '')), n = 1 + (rnd() < 0.5 ? 1 : 0), out = [];
        for (let i = 0; i < n; i++) {
          const [kind, role] = VISITOR_KINDS[Math.floor(rnd() * VISITOR_KINDS.length)], nm = VISITOR_NAMES[Math.floor(rnd() * VISITOR_NAMES.length)];
          const name = nm + ' the ' + kind;
          if (!out.some((v) => v.name === name)) out.push({ id: 'v:' + name, name, role, regular: false });
        }
        t.visitors[z] = out;
      }
      return list.concat(t.visitors[z]);
    }
    const rel = (id) => data().rel[id] || 0;
    function addRel(p, n) {
      const t = data(), was = tierOf(rel(p.id));
      t.rel[p.id] = Math.max(-20, Math.min(100, rel(p.id) + n));
      const now = tierOf(t.rel[p.id]);
      if (now !== was) api.toast((now > was ? '💛 ' : '💔 ') + esc(p.name) + ' is now ' + TIERS[now][1]);
    }
    const used = (id, k) => { const u = data().used[id]; return !!(u && u[k]); };
    const use = (id, k) => { const t = data(); (t.used[id] = t.used[id] || {})[k] = (t.used[id][k] || 0) + 1; };
    const area = () => S().travel.at;
    const dc = () => 10 + 2 * area();
    // a d20 ability check: d20 + modifier
    function check(ab) {
      const st = stats(), r = R.d20(st.checkAdv || 0, st.traits.lucky), mod = st.mods[ab];
      return { nat: r.natural, total: r.natural + mod, mod, text: ABN[ab] + ' check: d20 ' + r.natural + (mod >= 0 ? ' +' : ' ') + mod + ' = ' + (r.natural + mod) };
    }
    function result(p, text, good) {
      lastResult = { id: p.id, text, good };
      Wd.say(text, good === true ? 'g' : good === false ? 'm' : 'n', 'npc');
      api.dirty(); api.save();
    }
    const gold = (n) => { S().gold += n; };

    // ---------- actions ----------
    function talk(p) {
      if (used(p.id, 'talk')) return;
      use(p.id, 'talk');
      const c = check('cha'), d = dc(), tr = tierOf(rel(p.id));
      const line = pick(TALK[p.role][tr >= TRUSTED ? 2 : tr >= FRIEND ? 1 : 0]);
      if (c.nat === 20 || c.total >= d) {
        addRel(p, c.nat === 20 ? 6 : 3); sfx('npc');
        let extra = '';
        // a small daily kindness from those who trust you
        if (tr >= TRUSTED && !used(p.id, 'perk')) { use(p.id, 'perk'); extra = ' ' + perkGift(p); }
        // friends sometimes tell you of a town (once a day each)
        if (tr >= FRIEND && !used(p.id, 'town') && Math.random() < TOWN_TALK) { use(p.id, 'town'); const d = Wd.hear(tr >= TRUSTED ? 'trusted' : 'friend', true); d.asked = true; extra += ' They tell you of ' + d.name + ', a ' + d.size + ' ' + d.dist + ' steps to the ' + d.dir + ' (on your Map).'; api.toast('🗺 Heard of ' + esc(d.name)); }
        result(p, p.name + ': ' + line + ' (' + c.text + ' vs DC ' + d + ', they warm to you.)' + extra, true);
        api.askJoin(p, rel(p.id));
      } else {
        const bad = c.nat === 1 ? -3 : c.total <= d - 5 ? -2 : 0;
        if (bad) addRel(p, bad);
        sfx('deny');
        result(p, p.name + ' ' + (bad ? 'takes your words the wrong way' : 'nods politely, nothing more') + ' (' + c.text + ' vs DC ' + d + ').', bad ? false : null);
      }
    }
    function perkGift(p) {
      const s = S(), z = area();
      if (p.role === 'trader' || p.role === 'barkeep') { const k = z >= 2 ? 'greater' : 'healing'; s.res.potions[k] = (s.res.potions[k] || 0) + 1; return 'They slip you a potion, on the house.'; }
      if (p.role === 'gambler') { const g = STAKE[z][0] * 2; gold(g); return 'They press ' + fmt(g) + ' gold into your hand: "For luck."'; }
      if (p.role === 'brawler') { const t = 5 + s.level; s.res.tempHp = Math.max(s.res.tempHp || 0, t); return 'A slap on the back: +' + t + ' temporary hit points.'; }
      s.travel.hint = Math.max(s.travel.hint || 0, 25); return 'They tell you where a rare beast was seen (rares more likely on your next road).';
    }
    function listen(p) {
      if (used(p.id, 'listen')) return;
      use(p.id, 'listen');
      const c = check('wis'), d = dc() + 2, tr = tierOf(rel(p.id)), s = S();
      if (c.nat === 1) { addRel(p, -3); sfx('deny'); return result(p, 'You lean in too close. ' + p.name + ' catches you listening (' + c.text + ' vs DC ' + d + ').', false); }
      if (c.total < d) { sfx('deny'); return result(p, 'Too much noise; you catch nothing useful (' + c.text + ' vs DC ' + d + ').', null); }
      sfx('npc');
      // gossips and those who trust you say the useful things
      const good = p.role === 'gossip' || tr >= TRUSTED;
      if (good && tr >= TRUSTED) {
        s.travel.bossHint = Math.max(s.travel.bossHint || 0, 30);
        return result(p, 'You overhear ' + p.name + ': the beast that rules these lands has been seen near the roads (bosses more likely on your next road). (' + c.text + ' vs DC ' + d + ')', true);
      }
      if (good) {
        s.travel.hint = Math.max(s.travel.hint || 0, tr >= FRIEND ? 50 : 25);
        return result(p, 'You overhear ' + p.name + ': something rare hunts the roads from here (rares more likely on your next road). (' + c.text + ' vs DC ' + d + ')', true);
      }
      if (Math.random() < TOWN_LISTEN) {
        const tw = Wd.hear('listen', true); api.toast('🗺 Heard of ' + esc(tw.name));
        return result(p, 'You overhear ' + p.name + ' talk about ' + tw.name + ', ' + tw.dist + ' steps to the ' + tw.dir + ' (on your Map). (' + c.text + ' vs DC ' + d + ')', true);
      }
      return result(p, 'You overhear ' + p.name + ': ' + pick(RUMORS) + '. (' + c.text + ' vs DC ' + d + ')', null);
    }
    function treat(p, kind) {
      const cost = (kind === 'drink' ? DRINK : GIFT)[area()];
      if (used(p.id, kind) || S().gold < cost) return;
      use(p.id, kind); gold(-cost); addRel(p, kind === 'drink' ? 2 : 5); sfx('coin');
      result(p, kind === 'drink' ? 'You buy ' + p.name + ' a drink (' + fmt(cost) + ' gold). They raise it to you.' : 'You give ' + p.name + ' a gift (' + fmt(cost) + ' gold). They are touched.', true);
    }
    // Knucklebones: both roll 2d6, high total wins the stake; a cheat (DEX) rerolls your lowest die
    function gamble(p, cheat) {
      const stake = STAKE[area()][stakeI];
      if (S().gold < stake) return;
      const st = stats();
      let mine = [R.d(6), R.d(6)], theirs = [R.d(6), R.d(6)], note = '';
      if (cheat) {
        const c = check('dex'), d = dc() + 2;
        if (c.total < d) { gold(-stake); addRel(p, -5); sfx('deny'); return result(p, 'You palm a die and ' + p.name + ' sees it. You lose the ' + fmt(stake) + ' gold stake (' + c.text + ' vs DC ' + d + ').', false); }
        const lo = mine[0] <= mine[1] ? 0 : 1, was = mine[lo]; mine[lo] = R.d(6); note = ' (you swap a ' + was + ' for a ' + mine[lo] + ', unseen)';
      }
      const a = mine[0] + mine[1], b = theirs[0] + theirs[1];
      sfx('dice');
      const line = 'Knucklebones with ' + p.name + ' for ' + fmt(stake) + ': you roll ' + mine.join('+') + ' = ' + a + note + ', they roll ' + theirs.join('+') + ' = ' + b + '. ';
      if (a > b) { gold(stake); if (!used(p.id, 'gwin')) { use(p.id, 'gwin'); addRel(p, 1); } setTimeout(() => sfx('coin'), 300); return result(p, line + 'You win ' + fmt(stake) + ' gold.', true); }
      if (a < b) { gold(-stake); return result(p, line + 'You lose ' + fmt(stake) + ' gold.', false); }
      return result(p, line + 'A tie; stakes back.', null);
    }
    // contests: your d20 + ability against theirs; a natural 1 in arm wrestling or drinking starts a brawl
    function contest(p, kind) {
      const stake = STAKE[area()][stakeI];
      if (S().gold < stake) return;
      const [label, ab] = CONTESTS[kind], c = check(ab), z = area();
      const theirMod = 2 + z * 2 + (p.regular ? 1 : 0), tr = R.d20(0).natural, them = tr + theirMod;
      sfx('dice');
      const line = label + ' with ' + p.name + ' for ' + fmt(stake) + ': ' + c.text + ' vs their d20 ' + tr + ' +' + theirMod + ' = ' + them + '. ';
      if (c.nat === 1 && kind !== 'cards') {
        const s = S(), hurt = R.roll(z + 1, 6).total;
        s.res.hp = Math.max(1, s.res.hp - hurt); api.setHp(); gold(-stake); addRel(p, -3); sfx('hurt');
        return result(p, line + 'It turns into a brawl! You take ' + hurt + ' damage and lose the stake.', false);
      }
      if (c.total > them) { gold(stake); if (!used(p.id, 'cwin')) { use(p.id, 'cwin'); addRel(p, 2); } setTimeout(() => sfx('coin'), 300); return result(p, line + 'You win ' + fmt(stake) + ' gold and some respect.', true); }
      if (c.total < them) { gold(-stake); return result(p, line + 'You lose ' + fmt(stake) + ' gold.', false); }
      return result(p, line + 'Dead even; stakes back.', null);
    }
    // a trader's own stock: three items a day, better and cheaper the more they like you
    function stockOf(p) {
      const t = data(), z = area();
      if (!t.stock[p.id]) {
        const tr = tierOf(rel(p.id)), base = [1, 2, 2, 3][z] + (tr >= TRUSTED ? 1 : 0), cr = R.stageCrIndex(z * 5 + 5);
        t.stock[p.id] = [0, 1, 2].map((i) => { const it = R.makeItem(Math.min(4, base + (i === 2 && tr >= SWORN ? 1 : 0)), null, null, cr); return it; });
      }
      return t.stock[p.id];
    }
    const priceOf = (p, it) => Math.round(R.SHOP_PRICE[it.rarity] * (1 - DISCOUNT[tierOf(rel(p.id))]));
    function buy(p, i) {
      const st = stockOf(p), it = st[i]; if (!it) return;
      const cost = priceOf(p, it); if (S().gold < cost) return;
      if (api.bagFull()) { api.toast('Bag full'); return; }
      gold(-cost); st.splice(i, 1); S().bag.push(it); api.toast('Bought ' + api.rarSpan(it)); addRel(p, 1); sfx('buy');
      result(p, 'You buy ' + it.name + ' from ' + p.name + ' for ' + fmt(cost) + ' gold.', true);
    }
    // personal quests: a regular who counts you a Friend has a job for you, one at a time
    function personalQuest(p) {
      const s = S(), t = data();
      return s.quests.log.find((q) => q.personal === p.id && !q.claimed) || null;
    }
    function offerQuest(p) {
      const t = data(), n = (t.pq[p.id] || 0);
      const rnd = rngOf('pq:' + p.id + ':' + n + ':' + t.day);
      const q = Wd.makeQuest(rnd() < 0.25 ? 'handin' : rnd() < 0.6 ? 'hunt' : 'collect', area(), false, rnd, 90 + n, 'p:' + p.id);   // a quarter ask for materials or a made piece (tuning)
      q.id = 'p:' + p.id + ':' + n; q.personal = p.id; q.giver = p.name;
      q.title = p.name.split(' ')[0] + ': ' + q.title; q.reward.tokens = 1;
      return q;
    }
    function takeQuest(p) {
      if (used(p.id, 'quest') || personalQuest(p)) return;
      const q = offerQuest(p), t = data();
      t.pq[p.id] = (t.pq[p.id] || 0) + 1; use(p.id, 'quest');
      q.accepted = true; S().quests.log.push(q); sfx('quest');
      result(p, p.name + ' asks a favor: ' + q.text + ' (Quest added.)', true);
    }
    // called by the quest log when a personal quest is claimed
    function onQuestClaimed(q) {
      if (!q.personal) return;
      const z = +q.personal.slice(1, q.personal.indexOf(':')), name = q.giver || '';
      addRel({ id: q.personal, name }, 10);
      Wd.say(name + ' is grateful for your help.', 'g', 'npc');
    }
    // the barkeep's room: a Trusted barkeep halves the long rest, a Sworn one quarters it
    function innMult() {
      const z = S().travel && S().travel.at; if (z == null) return 1;
      const tv = tavernOf(here()), id = 'r' + tv.key + ':' + tv.regulars[0][0], tr = tierOf(rel(id));
      return tr >= SWORN ? 0.25 : tr >= TRUSTED ? 0.5 : 1;
    }

    // ---------- the screen ----------
    function relBar(p) {
      const v = rel(p.id), t = tierOf(v), [lo, name, color] = TIERS[t], hi = TIERS[t + 1] ? TIERS[t + 1][0] : 100;
      const pct = t === TIERS.length - 1 ? 100 : Math.round((v - lo) / (hi - lo) * 100);
      return '<span class="tier" style="color:' + color + '">' + name + '</span><div class="bar relbar"><i style="width:' + pct + '%;background:' + color + '"></i></div>';
    }
    function html() {
      const z = area(); if (z == null) return '';
      const s = S(), list = people();
      let h = '<div class="qhead"><b>🍺 ' + esc(tavernOf(here()).name) + '</b><button class="btn small" data-tleave>Back to town</button></div>';
      h += '<p class="muted">' + esc(here().name) + ', ' + esc(ZONES[z].name) + ' · talk, drink, gamble and compete. Checks are DC ' + dc() + ' here. 🕒 ' + esc(api.timeText()) + ': what you do with each person resets at the next game day (travel, rest or wait until morning).</p>';
      for (const p of list) {
        const open = sel === p.id, pq = personalQuest(p);
        h += '<div class="quest npc' + (open ? ' bonus' : '') + '" data-npc="' + esc(p.id) + '"><div class="qr"><span><b>' + esc(p.name) + '</b> <span class="muted">' + ROLES[p.role].tag + (p.regular ? '' : ' · visitor') + '</span></span>' + relBar(p) + '</div>';
        if (open) h += actionsHtml(p, pq);
        h += '</div>';
      }
      return h;
    }
    function btn(attr, label, sub, disabled) { return '<button class="btn small" ' + attr + (disabled ? ' disabled' : '') + '>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; }
    function actionsHtml(p, pq) {
      const z = area(), g = S().gold, tr = tierOf(rel(p.id)), stake = STAKE[z][stakeI];
      let h = '';
      if (lastResult && lastResult.id === p.id) h += '<div class="restbox" style="color:' + (lastResult.good === true ? 'var(--good)' : lastResult.good === false ? '#ff9a7a' : '#d8c8ff') + '">' + esc(lastResult.text) + '</div>';
      h += '<div class="npcacts">';
      h += btn('data-act="talk"', 'Talk', 'CHA · ' + (used(p.id, 'talk') ? 'done today' : '+relationship'), used(p.id, 'talk'));
      h += btn('data-act="listen"', 'Listen in', 'WIS · ' + (used(p.id, 'listen') ? 'done today' : 'rumors'), used(p.id, 'listen'));
      h += btn('data-act="ask"', 'Ask around', 'CHA/INT · ' + (used(p.id, 'ask') ? 'done today' : tr >= FRIEND ? '2 hours, advantage' : '2 hours'), used(p.id, 'ask'));
      h += btn('data-act="drink"', 'Buy a drink', fmt(DRINK[z]) + 'g · ' + (used(p.id, 'drink') ? 'done today' : '+2'), used(p.id, 'drink') || g < DRINK[z]);
      h += btn('data-act="gift"', 'Gift', fmt(GIFT[z]) + 'g · ' + (used(p.id, 'gift') ? 'done today' : '+5'), used(p.id, 'gift') || g < GIFT[z]);
      if (p.regular && tr >= FRIEND) h += pq ? btn('data-act="none"', 'Their quest', pq.done ? 'done: claim from 📜 Quests' : Math.min(pq.have, pq.need) + ' / ' + pq.need, true)
        : btn('data-act="quest"', 'Ask for work', used(p.id, 'quest') ? 'tomorrow' : 'a personal quest', used(p.id, 'quest'));
      h += '</div>';
      const extra = ROLES[p.role].extra;
      if (extra.indexOf('gamble') >= 0 || extra.indexOf('contest') >= 0) {
        h += '<div class="stakes"><span class="muted">Stake</span>' + STAKE[z].map((v, i) => '<button class="btn small' + (i === stakeI ? ' sel' : '') + '" data-stake="' + i + '">' + fmt(v) + 'g</button>').join('') + '</div>';
      }
      if (extra.indexOf('gamble') >= 0) {
        h += '<div class="npcacts">' + btn('data-act="gamble"', 'Knucklebones', '2d6 each, high wins', g < stake) + btn('data-act="cheat"', 'Play and cheat', 'DEX DC ' + (dc() + 2) + ' to swap a die', g < stake) + '</div>';
      }
      if (extra.indexOf('contest') >= 0) {
        h += '<div class="npcacts">' + Object.keys(CONTESTS).map((k) => btn('data-contest="' + k + '"', CONTESTS[k][0], ABN[CONTESTS[k][1]] + ' vs theirs', g < stake)).join('') + '</div>';
      }
      if (extra.indexOf('trade') >= 0) {
        const d = DISCOUNT[tr];
        h += '<h4>Their stock' + (d ? ' <span class="muted">(' + (d > 0 ? d * 100 + '% off' : Math.round(-d * 100) + '% more') + ')</span>' : '') + '</h4>';
        const st = stockOf(p);
        h += st.length ? st.map((it, i) => '<div class="row"><span>' + api.rarSpan(it) + ' <span class="muted">' + R.SLOT_NAMES[it.slot] + '</span></span><button class="btn small" data-tbuyitem="' + i + '"' + (g < priceOf(p, it) ? ' disabled' : '') + '>' + fmt(priceOf(p, it)) + 'g</button></div>').join('') : '<p class="muted">Sold out until tomorrow.</p>';
      }
      if (p.role === 'barkeep') {   // hot meals from the kitchen
        const Bg = api.bag();
        h += '<h4>From the kitchen</h4>' + ['sausage', 'boar', 'cake'].map((k) => { const F = Bg.FOODS[k], c = Bg.priceOf(k); return '<div class="row"><span>' + (window.EFS ? '<img class="coin" src="' + window.EFS.url('f_' + k, 2) + '"> ' : F.icon + ' ') + F.name + ' <span class="muted">have ' + (S().food[k] || 0) + '<br>' + F.text + '</span></span><button class="btn small" data-meal="' + k + '"' + (g < c ? ' disabled' : '') + '>' + fmt(c) + 'g</button></div>'; }).join('');
      }
      if (p.role === 'barkeep') h += '<p class="muted">' + (tr >= SWORN ? 'Your room here: a long rest takes a quarter of the time.' : tr >= TRUSTED ? 'Your room here: a long rest takes half the time.' : 'Trusted barkeeps give you a quicker room at the inn.') + '</p>';
      h += '<p class="muted">' + perkHint(p, tr) + '</p>';
      return h;
    }
    function perkHint(p, tr) {
      const next = [];
      if (tr < FRIEND && p.regular) next.push('Friend: personal quests');
      if (tr < TRUSTED) next.push('Trusted: a small gift when you talk, better rumors');
      if (tr < SWORN) next.push('Sworn: ' + (p.role === 'barkeep' ? 'a room that rests you in a quarter of the time' : p.role === 'trader' ? 'their very best stock' : 'their full trust'));
      return next.length ? 'Next: ' + next.join(' · ') : 'They would do anything for you.';
    }
    function bind(panel) {
      const z = area(); if (z == null) return;
      const list = people(), find = (id) => list.find((p) => p.id === id);
      const lv = panel.querySelector('[data-tleave]'); if (lv) lv.onclick = () => { api.closeTavern(); };
      panel.querySelectorAll('[data-npc]').forEach((el) => {
        el.onclick = (e) => {
          if (e.target.closest('button')) return;
          sel = sel === el.dataset.npc ? null : el.dataset.npc; api.dirty();
        };
      });
      const p = sel && find(sel); if (!p) return;
      panel.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => {
        const a = b.dataset.act;
        if (a === 'talk') talk(p); else if (a === 'listen') listen(p); else if (a === 'drink' || a === 'gift') treat(p, a);
        else if (a === 'gamble') gamble(p, false); else if (a === 'cheat') gamble(p, true); else if (a === 'quest') takeQuest(p);
        else if (a === 'ask' && !used(p.id, 'ask')) api.askAround({ name: p.name, friend: tierOf(rel(p.id)) >= FRIEND }, () => { use(p.id, 'ask'); addRel(p, 1); api.dirty(); });
      });
      panel.querySelectorAll('[data-stake]').forEach((b) => b.onclick = () => { stakeI = +b.dataset.stake; api.dirty(); });
      panel.querySelectorAll('[data-contest]').forEach((b) => b.onclick = () => contest(p, b.dataset.contest));
      panel.querySelectorAll('[data-meal]').forEach((b) => b.onclick = () => { if (api.bag().buyFood(b.dataset.meal, 1)) { api.toast('Bought ' + api.bag().FOODS[b.dataset.meal].name); api.dirty(); } });
      panel.querySelectorAll('[data-tbuyitem]').forEach((b) => b.onclick = () => buy(p, +b.dataset.tbuyitem));
    }
    // a change from outside the tavern (a companion who left you)
    function adjust(id, n) { const t = data(); t.rel[id] = Math.max(-20, Math.min(100, (t.rel[id] || 0) + n)); }
    return { html, bind, innMult, onQuestClaimed, adjust, name: () => tavernOf(here()).name };
  };
})(window);
