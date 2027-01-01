// Emberfall Idle — the game: save, idle loop, boss fight, gear, shop, offline progress, hero creation.
// The scene (hero, monsters, effects) is drawn by js/scene.js with pixelfx, through window.EFX.
(function () {
  'use strict';
  const R = window.EFR, C = window.EFC, SP = window.EFS, FX = window.EFX;
  const $ = (id) => document.getElementById(id);
  const A = window.EFA || { play() {}, music() {}, setMusic() {}, setSfx() {} };   // sound (js/audio.js)
  const sfx = (n) => A.play(n);
  const SAVE_KEY = 'emberfall.save.v1';
  const SAVE_VERSION = 2;
  const STEP_SECONDS = 3;            // one step of a road (fights take their own time)
  const SHORT_REST_MS = 2 * 60 * 1000, LONG_REST_MS = 16 * 60 * 1000;   // real time (the user's pick)
  const REST_BELOW = 0.25;           // the hero rests only under 25% HP
  const BAG_MAX = 40;
  const OFFLINE_CAP = 8 * 3600;      // seconds
  const ROUND_SECONDS = 1.6;         // the offline sim's pace per round

  // ---------- zones ----------
  // the four zones (the user approved these names, themes and bosses, 2026-12-21); town: the zone's base town
  const ZONES = [
    { name: 'The Greenmarch', town: 'Millbrook', sky: ['#1a1a34', '#3a3456', '#7a5a6a', '#d8945a'], far: '#1e3426', near: '#25432b', ground: '#2c3a1c', top: '#4f7a2c',
      weather: ['fireflies', 'leaves'], enemies: ['slime', 'bat', 'snake', 'frog', 'myconid', 'goblin'], boss: 'ogre', bossName: 'Gorrak the Ogre', bossTint: 0 },
    { name: 'The Drowned Fen', town: 'Reedhollow', sky: ['#0e1418', '#1a2628', '#2c3e38', '#4a5e50'], far: '#18261f', near: '#1f3226', ground: '#1c261a', top: '#34452a',
      weather: ['fog', 'rain'], enemies: ['constrictor', 'ochre', 'stirge', 'wisp', 'gasspore', 'bullywug'], boss: 'behir', bossName: 'The Fen Serpent', bossTint: 3 },
    { name: 'The Frostfell', town: 'Hearthold', sky: ['#070a1c', '#101a3a', '#1e3260', '#3a5a8a'], far: '#2a3a5a', near: '#3a4e70', ground: '#a8b8d0', top: '#e6eefa',
      weather: ['aurora', 'snow'], enemies: ['icemephit', 'skeleton', 'zombie', 'ghoul', 'specter', 'banshee', 'hobgoblin'], boss: 'wyvern', bossName: 'Rimefang', bossTint: 2 },
    { name: 'Starfall Crater', town: 'Ashgate', sky: ['#12060a', '#2e0a10', '#6a1414', '#c03a1a'], far: '#1a1014', near: '#24161a', ground: '#1a1418', top: '#3a2a30',
      weather: ['stars', 'embers'], enemies: ['magmamephit', 'skull', 'gazer', 'bugbear', 'claw', 'mimic'], boss: 'wyrm', bossName: 'The Star Wyrm', bossTint: 0 },
  ];
  // names: the 5e book creature, with the zone it lives in (the user's pick)
  const BOOK_NAMES = {
    slime: 'Ooze', bat: 'Giant Bat', mushroom: 'Myconid', myconid: 'Myconid', violet: 'Violet Fungus', gasspore: 'Gas Spore', wyvern: 'Wyvern', behir: 'Behir',
    ochre: 'Ochre Jelly', gelcube: 'Gelatinous Cube', stirge: 'Stirge', batswarm: 'Swarm of Bats', constrictor: 'Giant Constrictor Snake', frog: 'Giant Frog',
    magmamephit: 'Magma Mephit', icemephit: 'Ice Mephit', specter: 'Specter', banshee: 'Banshee', claw: 'Crawling Claw', gazer: 'Gazer',
    hobgoblin: 'Hobgoblin', bugbear: 'Bugbear', zombie: 'Zombie', ghoul: 'Ghoul', snake: 'Giant Poisonous Snake', wisp: "Will-o'-Wisp",
    ghost: 'Ghost', skull: 'Flameskull', eyeball: 'Spectator', goblin: 'Goblin', skeleton: 'Skeleton', mimic: 'Mimic', bullywug: 'Bullywug', boneking: 'Bone King',
  };
  const ZONE_WORD = ['Greenmarch', 'Fen', 'Frost', 'Crater'];
  const monName = (type, z) => ZONE_WORD[z] + ' ' + BOOK_NAMES[type];
  // a zone list names a type; some types come in versions, each its own monster with its own ability
  // each version equally likely (a tuning choice)
  const VERSIONS = {
    mushroom: ['myconid', 'violet', 'gasspore'], slime: ['slime', 'ochre', 'gelcube'], bat: ['bat', 'stirge', 'batswarm'],
    snake: ['snake', 'constrictor', 'frog'], wisp: ['wisp', 'magmamephit', 'icemephit'], ghost: ['ghost', 'specter', 'banshee'],
    skull: ['skull', 'claw'], eyeball: ['eyeball', 'gazer'], goblin: ['goblin', 'hobgoblin', 'bugbear'], skeleton: ['skeleton', 'zombie', 'ghoul'],
  };

  // ---------- state ----------
  let S = null;            // the save
  let stats = null;        // R.heroStats(hero)
  const hero = () => ({ cls: S.cls, race: S.race, sub: S.sub, level: S.level, scores: S.scores, equip: S.equip });
  const lookSpec = () => {
    const g = {};
    for (const sl of R.SLOTS) if (S.equip[sl]) g[sl] = { base: S.equip[sl].base, rarity: S.equip[sl].rarity };
    // the picture knows one ring, and a shield in the off-hand; an off-hand weapon is drawn as one
    g.ring = g.ring1 || g.ring2;
    if (S.equip.offhand && S.equip.offhand.slot === 'weapon') { g.offWeapon = g.offhand; delete g.offhand; }
    const sub = S.race === 'dragonborn' && R.RACES.dragonborn.sub[S.sub];
    return { race: S.race, sub: S.sub, cls: S.cls, scale: sub ? sub.color : undefined, gear: g };
  };
  const recalc = () => { stats = Bg.applyTo(R.heroStats(hero())); if (S.res.hp > stats.maxHp) S.res.hp = stats.maxHp; FX.setHero(lookSpec()); };

  function newSave(name, cls, race, sub, scores) {
    const s = {
      v: SAVE_VERSION, name, cls, race, sub, scores, level: 1, xp: 0, pendingAsi: 0, gold: 0,
      equip: {}, bag: [], maxStage: 1,
      res: { hp: 1, potions: { healing: 2 }, fightsSinceRest: 0 },
      settings: { autoPotion: true, autoSell: -1 },
      shop: { items: [], stage: 0 },
      stats: { kills: 0, downs: 0, bosses: 0 },
      lastSeen: Date.now(),
    };
    const st = R.startGear(cls, race);
    for (const slot in st) s.equip[slot] = R.starterItem(slot, st[slot]);
    return s;
  }
  // older saves: no race, four abilities, items without a base
  function migrate(s) {
    if (!s || s.v >= SAVE_VERSION) return s;
    s.race = s.race || 'human'; s.sub = s.sub === undefined ? R.firstSub(s.race) : s.sub;
    for (const a of R.ABILITIES) if (s.scores[a] === undefined) s.scores[a] = 10;
    const st = R.CLASSES[s.cls].start;
    const fix = (it) => {
      if (!it || it.base) return;
      if (it.slot === 'weapon') it.base = st.weapon;
      else if (it.slot === 'armor') it.base = st.armor || 'leather';
      else if (it.slot === 'helm') it.base = 'helm';
      else it.base = it.slot;
    };
    for (const k in s.equip) fix(s.equip[k]);
    s.bag.forEach(fix); (s.shop.items || []).forEach(fix);
    for (const slot in st) if (!s.equip[slot]) s.equip[slot] = R.starterItem(slot, st[slot]);
    s.v = SAVE_VERSION;
    return s;
  }
  function save() {
    if (!S || window.EFSyncBlocked) return;   // an account save is being loaded in
    S.lastSeen = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
  }
  window.emberfallSave = save;
  const t2s = (t) => (t ? migrate(JSON.parse(t)) : null);
  function load() {
    try {
      const s = t2s(localStorage.getItem(SAVE_KEY));
      if (s && s.equip && s.equip.ring) { if (!s.equip.ring1) s.equip.ring1 = s.equip.ring; else s.bag.push(s.equip.ring); delete s.equip.ring; }   // one ring slot became two
      return s;
    } catch (e) { return null; }
  }

  // ---------- helpers ----------
  const fmt = (n) => {
    n = Math.floor(n);
    if (n < 10000) return String(n);
    const u = ['K', 'M', 'B', 'T'];
    let i = -1; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    return n.toFixed(n < 100 ? 1 : 0) + u[i];
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sign = (n) => (n >= 0 ? '+' : '') + n;
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg;
    $('toasts').appendChild(t); setTimeout(() => t.remove(), 2700);
  }
  function modal(html, buttons) {
    $('modalBox').innerHTML = html + '<div class="actions"></div>';
    const bar = $('modalBox').querySelector('.actions');
    (buttons || [{ text: 'OK' }]).forEach((b) => {
      const el = document.createElement('button');
      el.className = 'btn' + (b.primary ? ' primary' : ''); el.textContent = b.text; el.disabled = !!b.disabled;
      el.onclick = () => { if (!b.keep) closeModal(); if (b.fn) b.fn(); };
      bar.appendChild(el);
    });
    $('modal').classList.add('on');
  }
  const closeModal = () => $('modal').classList.remove('on');
  const logLines = [];
  function log(text) {
    logLines.push(text); if (logLines.length > 3) logLines.shift();
    $('logline').innerHTML = logLines.map((l) => '<div>' + esc(l) + '</div>').join('');
  }

  // ---------- monsters ----------
  // a monster of a type at a stage's strength, in area z; opts.crUp: tougher, opts.reward: XP and gold multiplier
  // TUNING: monsters grow with the party (companion and friends' heroes, not escorts): +100% HP and +50% damage
  // for each member beside you, so a full party of 5 meets 5x HP and 3x damage. Fights take about as long as
  // alone; the blows are shared out, so a bigger party is safer and steadier, not faster.
  const PARTY_HP = 1.0, PARTY_DMG = 0.5;
  const partyScale = () => { const k = Pt.members().length; return { hp: 1 + PARTY_HP * k, dmg: 1 + PARTY_DMG * k }; };
  function makeMonster(type, z, stage, opts) {
    opts = opts || {};
    const ps = partyScale();
    if (window.EF && window.EF.forceNext) { type = window.EF.forceNext; window.EF.forceNext = null; }
    const m = R.makeMonster(R.stageCrIndex(stage) + (opts.crUp || 0), { kind: type, xpMult: opts.reward, goldMult: opts.reward, hpMult: ps.hp, dmgMult: ps.dmg });
    m.type = type; m.tint = z; m.name = monName(type, z);
    return m;
  }
  // the area's boss, at the strength of its last stage
  function makeBoss(z, kind, name, tint, crUp) {
    const zone = ZONES[z];
    kind = kind || zone.boss;
    const ps = partyScale();
    const m = R.makeMonster(R.stageCrIndex(z * 5 + 5) + R.BOSS_STEP + (crUp || 0), { kind, hpMult: R.BOSS_HP * ps.hp, dmgMult: ps.dmg, xpMult: 3, goldMult: 5 });
    m.type = kind; m.tint = tint != null ? tint : zone.bossTint || 0; m.name = name || zone.bossName; m.boss = true;
    return m;
  }

  // ---------- rewards ----------
  // raw: XP a friend sent (Online mail), added as it is, no boosts
  function gainXp(n, raw) {
    n = raw ? Math.max(0, Math.floor(n)) : Math.round(n * boost('xp') * Bg.xpMult() * Pt.xpMult());
    if (S.level >= R.MAX_LEVEL) { S.xp += n; return; }
    S.xp += n;
    const L = R.levelForXp(S.xp);
    if (L > S.level) {
      const before = stats.maxHp;
      for (const a of R.ASI_LEVELS) if (a > S.level && a <= L) S.pendingAsi++;
      S.level = L; recalc();
      S.res.hp = Math.min(stats.maxHp, S.res.hp + (stats.maxHp - before));
      toast('⬆ Level ' + L + '!' + (S.pendingAsi ? ' Ability Score Improvement ready' : ''));
      FX.levelUp(); sfx('levelup');
      dirty = true;
    }
  }
  const boost = (k) => (S.boosts && S.boosts[k] > Date.now() ? 1.5 : 1);   // token-shop boosts
  function gainGold(n) { S.gold += Pt.takeCut(Math.round(n * (1 + (stats.gold || 0) / 100) * boost('gold') * Pt.xpMult())); }
  // add an item to the bag, or sell it if auto-sell says so or the bag is full; returns 'kept' or 'sold'
  function addItem(it, quiet) {
    if (it.z == null) it.z = Wd.area();                  // the zone it was found in: its salvage tier
    if (!Bg.full() && Sm.markDrop(it)) { S.bag.push(it); dirty = true; if (!quiet) { toast('Found ' + rarSpan(it) + ' ⚒'); sfx('item'); } return 'kept'; }
    if (it.rarity > S.settings.autoSell && Pt.firstPick(it)) return 'claimed';
    if (it.rarity <= S.settings.autoSell || Bg.full()) { S.gold += it.value; if (!quiet) toast('Sold ' + rarSpan(it) + ' +' + it.value + 'g'); return 'sold'; }
    S.bag.push(it); dirty = true;
    if (!quiet) { toast('Found ' + rarSpan(it)); sfx('item'); }
    return 'kept';
  }
  const rarSpan = (it) => '<b style="color:' + R.RARITIES[it.rarity].color + '">' + esc(it.name) + '</b>';
  const dropItem = (crIndex, boss) => R.makeItem(R.lootRarity(crIndex, boss), null, null, crIndex);

  // ---------- the idle loop: walking a road ----------
  // phases: road (stepping), walk (a monster closes in), fight, camp (a timed rest), town (waiting for you), hold (a boss or rare waits), down
  const B = { phase: 'road', t: 0, m: null, f: null, queue: [], gap: 0, heroHpShown: 0, monHpShown: 0, mode: 'idle', zoneShown: -1 };
  let dirty = true;

  function setPhase(p, text) {
    if (p !== 'fight' && p !== 'walk' && logLines.length) { logLines.length = 0; $('logline').innerHTML = ''; }   // the fight log shows over the scene only in a fight
    B.phase = p; B.t = 0; FX.setPhase(p === 'road' ? 'walk' : p === 'hold' ? 'town' : p, text); }
  const inFight = () => BF.on || B.phase === 'fight' || B.phase === 'walk';
  function showZone() { const z = Wd.area(); if (z !== B.zoneShown) { B.zoneShown = z; FX.setZone(ZONES[z], z); } }
  // where the hero should be now: resting, in town, held by a boss, or on the road
  function resume() {
    showZone();
    if (S.rest) { FX.setMonster(null); setPhase('camp', restText()); return; }
    if (S.trip) { FX.setMonster(null); setPhase('road'); return; }   // out on a gathering trip (js/gather.js)
    if (S.travel.at != null) { enterTown(); return; }
    if (S.travel.hold) { holdUp(); return; }
    FX.setMonster(null); setPhase('road');
  }
  function enterTown() { FX.setMonster(null); showZone(); setPhase('town', Wd.here().name); dirty = true; }
  function doStep() {
    const r = Wd.rollStep(false);
    if (!r || !r.arrived) Bg.roadStep(false);
    sfx('step');
    showZone(); dirty = true;
    if (!r) { if (!checkRest()) setPhase('road'); return; }
    if (r.fight) { B.m = r.fight; B.monHpShown = B.m.hp; FX.setMonster(B.m); setPhase('walk'); }
    else if (r.hold) holdUp(true);
    else if (r.arrived) enterTown();
  }
  // a step of a gathering trip: a monster, a find, or home
  function tripStep() {
    const r = Gt.step(false);
    if (!r || !r.back) Bg.roadStep(false);
    sfx('step'); dirty = true; lastPanel = '';
    if (!r) { if (!checkRest()) setPhase('road'); return; }
    if (r.fight) { B.m = r.fight; B.monHpShown = B.m.hp; FX.setMonster(B.m); setPhase('walk'); }
    else if (r.back) enterTown();
  }
  // a boss or rare: it waits until you choose
  function holdUp(fresh) {
    const h = S.travel.hold;
    B.m = h.m; B.monHpShown = h.m.hp; FX.setMonster(h.m); setPhase('hold');
    if (fresh) sfx('rare');
    if (fresh && !document.hidden) askHold();
    dirty = true;
  }
  function askHold() {
    const h = S.travel.hold; if (!h || BF.on) return;
    const m = h.m;
    modal('<h3>' + (h.kind === 'boss' ? 'Boss: ' : 'Rare: ') + esc(m.name) + '</h3><p>CR ' + m.cr + ', AC ' + m.ac + ', ' + m.hp + ' HP. ' + (h.kind === 'boss' ? 'It blocks the road.' : 'It hasn\'t seen you yet.') + '</p><p class="muted">You have ' + S.res.hp + ' / ' + C.maxHp(stats, S.res) + ' HP.</p>', [
      { text: 'Avoid it', fn: () => { S.travel.hold = null; Wd.say('You give ' + m.name + ' a wide berth.', '', 'fight'); resume(); save(); } },
      { text: 'Let ' + S.name + ' fight', fn: () => { S.travel.hold = null; B.m = m; B.monHpShown = m.hp; FX.setMonster(m); setPhase('walk'); save(); } },
      { text: 'Fight it yourself', primary: true, fn: () => { S.travel.hold = null; startHandFight(m, { kind: 'road', onEnd: handFightEnd }); } },
    ]);
  }
  function startFight() {
    setPhase('fight'); noteBeast(B.m);
    B.f = C.newFight(stats, S.res, B.m, { boss: !!B.m.boss, allies: Pt.allies() }); FX.setAllies(Pt.sceneList());
    B.heroHpShown = S.res.hp;
    log('Initiative: ' + C.orderText(B.f) + '.');
  }
  function nextTurn() {
    const f = B.f;
    C.takeTurn(f, C.whoseTurn(f) === 'hero' && S.res.hp > 0 ? C.idleChoice(f, S.settings) : null, { autoPotion: true });
    B.queue.push(...f.events); f.events.length = 0;
  }
  // the bestiary: each kind met (once per monster) and killed
  function noteBeast(m, killed) {
    S.bestiary = S.bestiary || {};
    const b = S.bestiary[m.name] || (S.bestiary[m.name] = { cr: m.cr, seen: 0, killed: 0 });
    if (!m.met) { m.met = true; b.seen++; }
    if (killed) b.killed++;
  }
  // a win anywhere: XP, gold, a drop (always from bosses and rares), quests
  function winRewards(m) {
    noteBeast(m, true);
    const xp = Math.round(m.xp * (1 + (stats.xp || 0) / 100)), g0 = S.gold;
    S.stats.kills++; if (m.boss) S.stats.bosses++;
    gainXp(xp); gainGold(m.gold); Pt.shareXp(xp);
    let it = null, kept = null;
    if (m.boss || m.rare || Math.random() < R.DROP_CHANCE) { it = dropItem(m.crIndex, !!(m.boss || m.rare)); kept = addItem(it, true); }
    Wd.onKill(m);
    Bg.holdingDrop(m);
    Pt.onWin(m);
    Wd.say(m.name + ' defeated: +' + fmt(xp) + ' XP, +' + fmt(S.gold - g0) + ' gold' + (it ? ', ' + it.name + (kept === 'sold' ? ' (sold)' : kept === 'claimed' ? ' (claimed by ' + Pt.comp().name + ')' : '') : '') + '.', 'g', 'fight');
    if (m.rescue) Pt.rescued(m);
    if (it && kept === 'kept' && !m.boss && !m.rare) { toast('Found ' + rarSpan(it)); sfx('item'); }
    return { xp, gold: S.gold - g0, it, kept };
  }
  function endIdleFight() {
    const f = B.f, m = B.m;
    if (f.won) {
      winRewards(m);
      FX.label('+' + fmt(m.gold) + 'g', 'monster', '#ffd23a'); setTimeout(() => sfx('coin'), 350);
      const fell = Pt.afterFight();
      FX.setAllies(Pt.sceneList());
      if (f.heroDown || S.res.hp <= 0 || fell) { partyCamp(); return; }
      B.m = null;
      if (!checkRest()) setPhase('road');
    } else { Pt.afterFight(); goDown('Your party is down.'.replace('Your party is', Pt.members().length ? 'Your whole party is' : 'You are')); }
    dirty = true;
  }
  // the fight is won but someone fell: the party makes camp (a long rest)
  function partyCamp() {
    B.m = null; S.res.hp = Math.max(1, S.res.hp); B.heroHpShown = S.res.hp;
    Wd.say('The fight is won, but someone in your party fell. You make camp to recover.', 'm', 'fight');
    startRest('long');
  }
  function goDown(why) {
    S.stats.downs++; S.travel.hold = null;
    setPhase('down'); log(why + ' Someone drags you to a campfire.');
    Wd.say(why + ' You wake by a stranger\'s campfire and must make camp.', 'r');
    dirty = true;
  }
  function handFightEnd(won, fled, m) {
    const fell = !fled && Pt.afterFight(); FX.setAllies(Pt.sceneList());
    if (won) {
      const r = winRewards(m);
      if (S.res.hp <= 0 || fell) { modal('<h3>Victory!</h3><p>' + esc(m.name) + ' is defeated, but your party took a beating.</p><p>+' + fmt(r.xp) + ' XP · +' + fmt(r.gold) + ' gold</p>', [{ text: 'Make camp', primary: true }]); partyCamp(); return; }
      modal('<h3>Victory!</h3><p>' + esc(m.name) + ' is defeated.</p><p>+' + fmt(r.xp) + ' XP · +' + fmt(r.gold) + ' gold</p>' + (r.it ? '<p>Loot: ' + rarSpan(r.it) + (r.kept === 'sold' ? ' (bag full, sold)' : '') + '</p>' : ''), [{ text: 'Onward', primary: true }]);
      if (!checkRest()) resume();
    } else if (fled) { Wd.say('You slip away from ' + m.name + '.', '', 'fight'); resume(); }
    else goDown(m.name + ' drops you to 0 hit points.');
  }

  // ---------- rests: under 25% HP a short rest (2 min, spends hit dice); still under 25%, a long rest at camp (16 min) ----------
  const below = () => S.res.hp < C.maxHp(stats, S.res) * REST_BELOW;
  function checkRest() {
    if (S.rest || !below()) return false;
    startRest(C.hitDice(S.res, stats) > 0 ? 'short' : 'long');
    return true;
  }
  function startRest(kind, at, sim, morning) {
    const stew = Bg.restStart();   // a Camp Stew, if you carry one
    const longMs = LONG_REST_MS * (S.travel.at != null ? Tv.innMult() : 1) * (stew ? 0.75 : 1);   // a Trusted barkeep's room is quicker
    S.rest = { kind, stew, morning: !!morning, from: at || Date.now(), until: (at || Date.now()) + (kind === 'short' ? SHORT_REST_MS : longMs) };
    S.rest.heal = restPlan(kind);
    if (sim) return;
    try { On.refreshBorrowed(); } catch (e) { /* offline, or not loaded yet */ }   // friends' heroes catch up at the end of this rest
    const mins = Math.round(longMs / 60000);
    Wd.say((kind === 'short' ? 'Wounded, you sit down by the road to bind your wounds (short rest, 2 minutes).' : S.travel.at != null ? (morning ? 'You take a room at the inn and sleep until dawn (' + mins + ' minutes).' : 'You take a room at the inn (long rest, ' + mins + ' minutes).') : 'You make camp (long rest, ' + mins + ' minutes).') + (stew ? ' You eat a camp stew.' : ''), 'h');
    B.m = null; FX.setMonster(null); setPhase('camp', restText()); save(); dirty = true;
  }
  // HP comes back over a rest, a little at a time: plan each body's HP from start to end (a short rest rolls its hit
  // dice now). Breaking camp keeps what has come back; spells and abilities only return when the rest is over.
  function restBodies() { return [{ key: 'hero', res: S.res, st: stats }].concat(Pt.members().map((c) => ({ key: Pt.fkey(c), id: c.id, res: c.res, st: Pt.statsOf(c) }))); }
  function restPlan(kind) {
    return restBodies().map((b) => {
      const h0 = Math.max(0, b.res.hp), hd0 = C.hitDice(b.res, b.st);
      if (kind === 'long') return { key: b.key, h0, h1: Math.max(h0, b.st.maxHp), hd0, hd1: hd0 };
      const copy = JSON.parse(JSON.stringify(b.res));
      const rolls = C.shortRest(copy, b.st);
      return { key: b.key, h0, h1: Math.max(h0, copy.hp), hd0, hd1: copy.hdLeft, rolls };
    });
  }
  // set each body's HP to where the rest has brought it (frac 0..1); returns [{ key, gain }] for the +HP numbers
  function restHeal(frac) {
    const r = S.rest; if (!r || !r.heal) return [];
    const out = [];
    for (const b of restBodies()) {
      const p = r.heal.find((x) => x.key === b.key); if (!p) continue;
      const hp = Math.min(p.h1, p.h0 + Math.floor((p.h1 - p.h0) * Math.max(0, Math.min(1, frac))));
      if (hp > b.res.hp) { out.push({ key: b.key, gain: hp - b.res.hp }); b.res.hp = hp; }
    }
    return out;
  }
  function finishRest(sim) {
    const r = S.rest;
    // a short rest uses the dice it rolled at the start (no second roll)
    if (r.kind === 'short' && r.heal) for (const b of restBodies()) { const p = r.heal.find((x) => x.key === b.key); if (p) { b.res.hp = Math.max(b.res.hp, p.h1); b.res.hdLeft = p.hd1; } }
    S.rest = null;
    if (r.kind === 'short') Wd.addTime(60); else if (r.morning) Wd.toMorning(); else Wd.addTime(480);   // game time: 1 hour, 8 hours, or until dawn
    if (r.kind === 'short') {
      const planned = r.heal && r.heal.find((x) => x.key === 'hero');
      const rolled = C.shortRest(S.res, stats), rolls = planned ? planned.rolls || [] : rolled; Pt.rest('short');
      Bg.restEnd('short', r.stew, sim);
      if (!sim) Wd.say('Short rest over: ' + (rolls.length ? 'hit dice [' + rolls.join(', ') + '] +CON each' : 'no hit dice left') + ', now ' + S.res.hp + ' HP.', 'g');
      if (below()) { startRest('long', r.until, sim); return; }
    } else {
      Bg.restEnd('long', r.stew, sim); recalc();
      C.longRest(S.res, stats); Pt.rest('long'); if (!sim) FX.setAllies(Pt.sceneList());
      if (!sim) Wd.say((r.morning ? 'Morning: ' + Wd.timeText() + '. ' : '') + 'Long rest over: hit points, spells and abilities restored (' + [S.name + ' ' + S.res.hp + '/' + C.maxHp(stats, S.res)].concat(Pt.members().map((c) => c.name + ' ' + c.res.hp + '/' + C.maxHp(Pt.statsOf(c), c.res))).join(', ') + ').', 'g');
    }
    if (!sim) { B.heroHpShown = S.res.hp; resume(); save(); }
  }
  const clock = (ms) => { const sec = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
  function restText() { if (!S.rest) return ''; return (S.rest.kind === 'short' ? 'Short rest ' : S.travel.at != null ? 'At the inn ' : 'Camp ') + clock(S.rest.until - Date.now()); }
  function restInfo() { return S.rest ? { kind: S.rest.kind, text: restText() + ' left' + (S.rest.kind === 'short' ? ' (then hit dice heal you)' : ' (then everything is restored)') } : null; }
  function camp(morning) { if (S.rest || inFight() || S.travel.hold) return; startRest('long', null, null, morning === true && S.travel.at != null); }
  function skipRest() {
    if (!S.rest || inFight()) return;
    const k = S.rest.kind; if (!S.skips || !S.skips[k]) return;
    S.skips[k]--; S.rest.until = Date.now(); Wd.say('You use a ' + k + ' rest skip.', 'g');
  }
  // a rewarded ad (always the player's choice) ends the rest at once, then a d4 picks a bonus
  const AD_BONUS_MS = 10 * 60 * 1000;
  const AD_BONUSES = [
    ['Inspiration', 'advantage on your attack rolls for your next 3 fights'],
    ['Fortune', '+50% XP and gold for 10 minutes'],
    ['Lucky Road', 'chests, items and rares twice as likely for 10 minutes'],
    ['Heroic Vigor', 'temporary hit points'],
  ];
  function adSkipRest() {
    if (!S.rest || inFight() || !adAvailable()) return;
    showAd('rest', (ok) => {
      if (!ok) { toast('No reward this time'); return; }
      if (!S.rest) return;
      S.rest.until = Date.now(); finishRest();
      if (S.rest) { S.rest.until = Date.now(); finishRest(); }   // a short rest that left you under 25% rolls into a long rest: skip that too
      const roll = 1 + Math.floor(Math.random() * 4), [name, what] = AD_BONUSES[roll - 1];
      const until = (k) => { S.boosts = S.boosts || {}; S.boosts[k] = Math.max(Date.now(), S.boosts[k] || 0) + AD_BONUS_MS; };
      let detail = what;
      if (roll === 1) S.res.inspired = 3;
      else if (roll === 2) { until('xp'); until('gold'); }
      else if (roll === 3) until('luck');
      else { const t = 5 + 2 * S.level; S.res.tempHp = Math.max(S.res.tempHp || 0, t); detail = t + ' temporary hit points (they soak damage first, gone at your next long rest)'; }
      Wd.say('Rested and ready. Bonus d4 = ' + roll + ': ' + name + ', ' + detail + '.', 'g');
      sfx('buff');
      modal('<h3>Rest skipped</h3><p>You are fully rested.</p><p>Bonus roll: d4 = <b>' + roll + '</b></p><p><b>' + esc(name) + '</b>: ' + esc(detail) + '.</p>', [{ text: 'Onward', primary: true }]);
      save(); dirty = true;
    });
  }
  function breakCamp() {
    const r = S.rest; if (!r) return;
    // keep the HP that came back; a short rest spends its share of the hit dice it rolled
    const frac = r.heal ? Math.max(0, Math.min(1, (Date.now() - r.from) / Math.max(1, r.until - r.from))) : 0;
    restHeal(frac);
    if (r.kind === 'short' && r.heal) for (const b of restBodies()) { const p = r.heal.find((x) => x.key === b.key); if (p) b.res.hdLeft = Math.max(p.hd1, p.hd0 - Math.ceil((p.hd0 - p.hd1) * frac)); }
    S.rest = null; B.heroHpShown = S.res.hp;
    const p0 = r.heal && r.heal.find((x) => x.key === 'hero');
    Wd.say('You get up and move on' + (p0 && S.res.hp > p0.h0 ? ', partly rested (' + p0.h0 + ' → ' + S.res.hp + ' HP).' : ', unrested.'));
    resume(); save();
  }
  let restSec = -1, restPop = 0;
  function tickRest() {
    const left = S.rest.until - Date.now();
    if (left <= 0) { finishRest(); return; }
    const sec = Math.ceil(left / 1000);
    if (Math.random() < 0.03) sfx('crackle');
    // a rest from before 0.1.17 (or another device's older app) has no plan: make one now, over the time that's left
    if (!S.rest.heal) { S.rest.from = Date.now(); S.rest.heal = restPlan(S.rest.kind); }
    // HP coming back: the bars fill, with a green +HP over each member every few seconds
    if (S.rest.heal && (!restPop || Date.now() - restPop > 2500)) {
      restPop = Date.now();
      for (const g of restHeal((Date.now() - S.rest.from) / Math.max(1, S.rest.until - S.rest.from))) { if (g.key === 'hero') FX.healNum(g.gain); else FX.allyHeal(g.key, g.gain); }
      B.heroHpShown = S.res.hp;
    }
    if (sec !== restSec) { restSec = sec; FX.phaseText(restText()); if (tab === 'map') dirty = true; }
  }

  // ---------- what an event does on screen, and its log line ----------
  function attackLine(e) {
    const r = e.res, heroSide = e.who === 'hero';
    const rolls = r.d20.rolls.length > 1 ? 'd20 [' + r.d20.rolls.join(', ') + '] → ' + r.natural : 'd20 ' + r.natural;
    let line = (heroSide ? (e.actorName ? e.actorName + ' · ' : '') + (e.label || 'Attack') : (B.m ? B.m.name + (B.m.attackName ? ' (' + B.m.attackName + ')' : '') : 'Monster') + (e.actorName ? ' → ' + e.actorName : '')) + ': ' + rolls + ' ' + sign(r.total - r.natural) + ' = ' + r.total + ' vs AC ' + e.ac;
    if (r.shielded) return line + ', Shield turns it into a miss';
    if (!r.hit) return line + (r.natural === 1 ? ', natural 1, miss' : ', miss');
    line += (r.crit ? ', CRIT! ' : ', hit. ') + r.dmgText + ' = ' + r.dmg + (r.sneak ? ' (Sneak Attack)' : '');
    if (heroSide && e.took && e.took.note) line += ' (' + e.took.note + ') → ' + e.took.n;
    if (!heroSide && r.notes && r.notes.length) line += ', ' + r.notes.join(', ') + ' → ' + r.taken;
    return line;
  }
  // play one event; done() runs when its animation has landed
  function playEvent(e, done) {
    const heroSide = e.who === 'hero';
    done = done || (() => {});
    if (e.actor) return playAllyEvent(e, done);
    if (e.t === 'attack') {
      const r = e.res;
      FX.die(r.natural, heroSide ? 'hero' : 'monster', r.natural === 20 || (r.crit && r.hit), r.natural === 1);
      sfx('dice');
      setTimeout(() => sfx(heroSide ? (r.hit ? (r.crit ? 'crit' : 'hit') : 'miss') : r.shielded ? 'shield' : r.hit ? 'hurt' : 'miss'), 280);
      if (heroSide) {
        const dmg = e.took ? e.took.n : r.dmg;
        FX.heroStrike({ fx: e.fx || 'melee', hit: r.hit, crit: r.crit, dmg, dmgType: e.dmgType || (stats.weapon && stats.weapon.type), note: e.took && e.took.note }, () => {
          if (r.hit) B.monHpShown = Math.max(0, B.monHpShown - dmg);
          done();
        });
      } else {
        FX.monStrike({ hit: r.hit, crit: r.crit, dmg: r.taken, dmgType: e.dmgType, shielded: r.shielded }, () => {
          if (r.hit) B.heroHpShown = Math.max(0, B.heroHpShown - r.taken);
          done();
        });
      }
    } else if (e.t === 'special') {
      FX.label(e.label, 'monster', '#ff8a5a'); sfx(e.dmgType === 'fire' ? 'fire' : 'special');
      FX.monStrike({ special: true, kind: e.kind, stun: e.stun, hit: e.hit !== false, dmg: e.dmg, dmgType: e.dmgType }, () => { B.heroHpShown = Math.max(0, B.heroHpShown - e.dmg); done(); });
    } else if (e.t === 'heal') {
      B.heroHpShown = Math.min(C.maxHp(stats, S.res), B.heroHpShown + e.amt);
      FX.heal(e.amt, e.fx === 'potion'); sfx('heal');
      setTimeout(done, 500);
    } else if (e.t === 'buff') {
      FX.label(e.label, 'hero');
      if (e.fx === 'rage') FX.rage(true);
      sfx('buff');
      setTimeout(done, 350);
    } else if (e.t === 'spell') {
      if (e.fx === 'shield') { FX.shieldUp(); sfx('shield'); FX.label('Shield', 'hero', '#8ad0ff'); setTimeout(done, 300); return; }
      if (!e.fx) { FX.label(e.label, 'hero', '#ffb347'); setTimeout(done, 300); return; }  // Scorching Ray: its rays follow
      FX.label(e.label, 'hero', '#ffb347'); sfx(e.fx === 'fireball' || e.fx === 'breath' || e.fx === 'rebuke' ? 'fire' : 'spell');
      const darts = e.rolls ? e.rolls.length : 3;
      FX.heroStrike({ fx: e.fx, hit: e.dmg > 0, crit: false, dmg: e.dmg, dmgType: e.dmgType || 'fire', darts }, () => { B.monHpShown = Math.max(0, B.monHpShown - e.dmg); done(); });
    } else if (e.t === 'kill') {
      FX.kill(B.m && B.m.gold); sfx('kill');
      setTimeout(done, 700);
    } else if (e.t === 'note' && e.kind === 'stunned') {
      FX.label(e.text.split(':')[0], 'hero', '#c8a0ff'); setTimeout(done, 600);
    } else if (e.t === 'note' && e.kind === 'paralyzed') {
      FX.label('Paralyzed', 'hero', '#c8a0ff'); FX.status('paralyzed'); setTimeout(done, 400);
    } else if (e.t === 'note' && e.kind === 'free') {
      FX.label('Free!', 'hero', '#8aff8a'); FX.status('free'); setTimeout(done, 400);
    } else if (e.t === 'note' && (e.kind === 'split' || e.kind === 'revive' || e.kind === 'fortitude')) {
      B.monHpShown = e.hp;
      if (e.kind === 'revive') B.m.maxHpShown = e.hp;
      FX.label(e.kind === 'split' ? 'Splits!' : e.kind === 'revive' ? 'The other half!' : 'Undead Fortitude!', 'monster', '#ffcf6b');
      FX.monsterEvent(e.kind); setTimeout(done, 600);
    } else if (e.t === 'down') {
      B.heroHpShown = 0; sfx('down'); setTimeout(done, 300);
    } else setTimeout(done, 200);
  }
  // a companion's or escort's event: drawn on them, not the hero
  function playAllyEvent(e, done) {
    const key = e.actor, heroSide = e.who === 'hero';
    if (e.t === 'attack') {
      const r = e.res;
      sfx('dice'); setTimeout(() => sfx(heroSide ? (r.hit ? (r.crit ? 'crit' : 'hit') : 'miss') : r.hit ? 'hurt' : 'miss'), 280);
      if (heroSide) { const dmg = e.took ? e.took.n : r.dmg; FX.allyStrike(key, { fx: e.fx, hit: r.hit, crit: r.crit, dmg, dmgType: e.dmgType }, () => { if (r.hit) B.monHpShown = Math.max(0, B.monHpShown - dmg); done(); }); }
      else FX.strikeAlly(key, { hit: r.hit, crit: r.crit, dmg: r.taken }, done);
    } else if (e.t === 'special') {
      FX.label(e.label, 'monster', '#ff8a5a'); sfx('special');
      FX.strikeAlly(key, { special: true, hit: e.hit !== false, dmg: e.dmg }, done);
    } else if (e.t === 'spell' && heroSide && e.fx !== 'shield' && e.dmg != null) {
      FX.label(e.label, 'hero', '#ffb347'); sfx('spell');
      FX.allyStrike(key, { fx: 'spell', hit: e.dmg > 0, dmg: e.dmg }, () => { B.monHpShown = Math.max(0, B.monHpShown - e.dmg); done(); });
    } else if (e.t === 'heal') { FX.allyHeal(key, e.amt); sfx('heal'); setTimeout(done, 400); }
    else if (e.t === 'allyDown') { FX.allyDown(key, true); sfx('down'); setTimeout(done, 400); }
    else if (e.t === 'kill') { FX.kill(B.m && B.m.gold); sfx('kill'); setTimeout(done, 700); }
    else if (e.t === 'buff') { FX.label(e.label, 'hero'); sfx('buff'); setTimeout(done, 300); }
    else setTimeout(done, 150);
  }
  function eventText(e) {
    if (e.actorName && e.who === 'hero' && e.t !== 'attack' && e.text) return e.actorName + ': ' + e.text;
    if (e.t === 'attack') {
      if (e.who === 'hero' && e.res.hit) {
        const r = e.res;
        let t = attackLine(e).replace(r.dmgText + ' = ' + r.dmg, r.dmgText + ' [' + r.dmgRolls.join(', ') + '] = ' + r.dmg);
        return t + '.';
      }
      return attackLine(e) + '.';
    }
    if (e.t === 'kill') return B.m.name + ' falls!';
    if (e.t === 'down') return 'You drop to 0 hit points.';
    return e.text + (e.rolls && e.t !== 'spell' ? ' [' + e.rolls.join(', ') + ']' : '');
  }

  let playing = false;
  function tickIdle(dt) {
    B.t += dt;
    if (S.rest && !inFight()) { if (B.phase !== 'camp') setPhase('camp', restText()); tickRest(); return; }
    if (B.phase === 'road') {
      if (S.trip) { if (B.t >= STEP_SECONDS * (stats.slow ? 2 : 1)) tripStep(); return; }
      if (S.travel.at != null) { enterTown(); return; }
      if (S.travel.hold) { holdUp(); return; }
      if (B.t >= STEP_SECONDS * (stats.slow ? 2 : 1)) doStep();   // exhaustion 2: half speed
    } else if (B.phase === 'walk') {
      if (B.t >= 1.0) startFight();
    } else if (B.phase === 'fight') {
      if (playing) return;
      B.gap -= dt;
      if (B.gap > 0) return;
      if (B.queue.length) {
        const e = B.queue.shift();
        if (e.t === 'attack' || e.text) log(e.t === 'attack' ? attackLine(e) : eventText(e));
        if (e.t === 'kill') log(B.m.name + ' is defeated!');
        playing = true;
        playEvent(e, () => { playing = false; B.gap = e.t === 'attack' ? 0.22 : 0.12; });
      } else if (B.f.over) {
        B.heroHpShown = S.res.hp; endIdleFight();
      } else nextTurn();
    } else if (B.phase === 'down') {
      if (B.t >= 3) { S.res.hp = Math.max(S.res.hp, 1); B.heroHpShown = S.res.hp; startRest('long'); }
    }
  }

  // ---------- boss fight (turn-based, you choose) ----------
  const BF = { on: false, f: null, busy: false, bonus: null, reckless: false, autoShield: true, ctx: null };
  // a fight where you choose each turn: a boss or rare you chose to face (ctx.onEnd(won, fled, monster))
  function startHandFight(m, ctx) {
    BF.on = true; BF.ctx = ctx; B.mode = 'boss';
    B.m = m; B.monHpShown = B.m.hp; B.heroHpShown = S.res.hp; B.queue = [];
    FX.setMonster(B.m); setPhase('fight');
    BF.f = C.newFight(stats, S.res, B.m, { boss: !!B.m.boss, allies: Pt.allies(), manual: true }); FX.setAllies(Pt.sceneList());
    BF.bonus = null; BF.reckless = false; BF.busy = true;
    $('idleui').style.display = 'none'; $('tabs').style.display = 'none'; $('app').classList.remove('collapsed'); $('bossui').classList.add('on');
    $('bosslog').innerHTML = '';
    const sp = B.m.special ? ' Special: ' + B.m.special.name + ' (' + B.m.special.save.toUpperCase() + ' save DC ' + B.m.dc + ').' : '';
    blog('h', B.m.name + ' — CR ' + B.m.cr + ', AC ' + B.m.ac + ', ' + B.m.hp + ' HP, ' + B.m.attacks + ' attack' + (B.m.attacks > 1 ? 's' : '') + ' of ' + R.diceText(B.m.dice, B.m.dmgBonus) + ' ' + B.m.dmgType + ' (+' + B.m.toHit + ' to hit).' + sp);
    const notes = [];
    if (B.m.resist.length) notes.push('resists ' + B.m.resist.join(', '));
    if (B.m.vuln.length) notes.push('vulnerable to ' + B.m.vuln.join(', '));
    if (B.m.immune.length) notes.push('immune to ' + B.m.immune.join(', '));
    if (notes.length) blog('', 'It ' + notes.join('; ') + '.');
    blog('', 'Initiative: ' + C.orderText(BF.f) + '. ' + (C.whoseTurn(BF.f) === 'hero' ? 'You go first.' : C.turnName(BF.f) + ' goes first.'));
    setTimeout(() => { renderBossActions(); bossOthers(); }, 1000);
  }
  function blog(cls, text) {
    const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = text;
    const box = $('bosslog'); box.appendChild(d); box.scrollTop = box.scrollHeight;
  }
  // play queued boss events one by one (each waits for its animation), then call done
  function playBossEvents(done) {
    const q = BF.f.events.splice(0);
    const step = () => {
      if (!q.length) { done(); return; }
      const e = q.shift();
      blog(e.who === 'monster' ? 'm' : e.t === 'heal' ? 'g' : '', eventText(e));
      playEvent(e, () => setTimeout(step, 250));
    };
    step();
  }
  function bossAct(action, extra) {
    if (BF.busy || !BF.on) return;
    BF.busy = true; renderBossActions();
    const choice = Object.assign({ action, bonus: BF.bonus, reckless: BF.reckless }, extra || {});
    BF.bonus = null;
    C.takeTurn(BF.f, choice, null, { autoShield: BF.autoShield });
    playBossEvents(() => {
      B.heroHpShown = S.res.hp; B.monHpShown = B.m.hp;
      if (BF.f.over) return bossEnd();
      bossOthers();
    });
  }
  // everyone else's turns, in initiative order, until it is yours again
  function bossOthers() {
    const f = BF.f;
    if (f.over) return bossEnd();
    const key = C.whoseTurn(f);
    if (key === 'hero' && S.res.hp > 0) { BF.busy = false; renderBossActions(); return; }
    BF.busy = true;
    $('turnline').textContent = key === 'hero' ? 'You are down' : C.turnName(f) + "'s turn";
    C.takeTurn(f, null, null, { autoShield: BF.autoShield });
    playBossEvents(() => {
      B.heroHpShown = S.res.hp; B.monHpShown = B.m.hp;
      if (f.over) return bossEnd();
      setTimeout(bossOthers, key === 'hero' ? 400 : 0);
    });
  }
  function bossFlee() {
    if (BF.busy) return;
    modal('<h3>Flee the fight?</h3><p class="muted">' + (BF.ctx && BF.ctx.kind === 'map' ? 'It stays where it is; you can come back.' : 'You get away; it does not follow.') + '</p>', [
      { text: 'Stay' }, { text: 'Flee', primary: true, fn: () => { BF.f.over = true; BF.f.won = false; bossEnd(true); } }]);
  }
  function bossEnd(fled) {
    const won = BF.f.won && (!BF.f.heroDown || BF.f.allies.length > 0), m = B.m, ctx = BF.ctx;
    setTimeout(() => {
      BF.on = false; BF.ctx = null; B.mode = 'idle';
      $('bossui').classList.remove('on'); $('idleui').style.display = ''; $('tabs').style.display = '';
      recalc(); B.heroHpShown = S.res.hp; FX.setMonster(null); B.m = null;
      ctx.onEnd(won, !!fled, m); dirty = true; save();
    }, fled ? 0 : 900);
  }
  function renderBossActions() {
    const s = stats, res = S.res, f = BF.f, box = $('bossactions');
    if (!BF.on) return;
    $('turnline').textContent = BF.busy ? '…' : 'Your turn — round ' + f.round;
    const btns = [];
    const add = (label, sub, fn, opts) => btns.push({ label, sub, fn, ...(opts || {}) });
    if (s.cls === 'wizard') {
      const best = s.cantrips.slice().sort((a, b) => R.monsterTakes(B.m, 100, b.type, true).n * (b.die + 1) - R.monsterTakes(B.m, 100, a.type, true).n * (a.die + 1))[0];
      add(best.name, s.dice[0][0] + 'd' + best.die + (s.dmgBonus ? '+' + s.dmgBonus : '') + ' ' + best.type, () => bossAct('attack'));
      add('Magic Missile', 'slot 1+ · never misses', () => bossAct('magicMissile'), { disabled: !C.hasSlot(res, 1) });
      add('Scorching Ray', 'slot 2+ · 3 rays 2d6', () => bossAct('scorchingRay'), { disabled: !C.hasSlot(res, 2) });
      add('Fireball', 'slot 3+ · 8d6, DEX save', () => bossAct('fireball'), { disabled: !C.hasSlot(res, 3) });
      add('Auto Shield', BF.autoShield ? 'ON: +5 AC reaction' : 'OFF', () => { BF.autoShield = !BF.autoShield; renderBossActions(); }, { sel: BF.autoShield, free: true });
    } else {
      const n = s.attacks > 1 ? s.attacks + ' attacks' : '1 attack';
      add(s.cls === 'rogue' && !s.offhand ? 'Steady Aim + Attack' : 'Attack', n + ', ' + R.diceText(s.dice, s.dmgBonus + (f.raging ? s.rageDmg : 0)) + (s.cls === 'rogue' && s.sneakDice && !s.offhand ? ' +' + s.sneakDice + 'd6 sneak' : '') + (s.offhand && !s.cantrips ? ' + off-hand' : ''), () => bossAct('attack'));
      if (s.cantrip) add('Fire Bolt', R.diceText(s.cantrip.dice, 0) + ' fire (High Elf)', () => bossAct('cantrip'));
    }
    if (s.ranged) {
      const r = s.ranged, left = (res.ammo && res.ammo[r.ammo]) || 0;
      add('Shoot: ' + r.name, (r.attacks > 1 ? r.attacks + ' shots, ' : '') + R.diceText(r.dice, r.dmgBonus) + ' · ' + left + ' ' + R.AMMO[r.ammo].name.toLowerCase(), () => bossAct('shoot'), { disabled: !left });
    }
    if (s.breath) add('Breath Weapon', res.breath ? R.diceText(s.breath.dice, 0) + ' ' + s.breath.dmg + ', ' + s.breath.save.toUpperCase() + ' save DC ' + s.breath.dc : 'used (short rest)', () => bossAct('breath'), { disabled: !res.breath });
    if (s.cls === 'fighter') {
      add('Second Wind', res.secondWind ? 'bonus: 1d10+' + s.level + ' HP' : 'used', () => { BF.bonus = BF.bonus === 'secondWind' ? null : 'secondWind'; renderBossActions(); }, { disabled: !res.secondWind, sel: BF.bonus === 'secondWind', free: true });
      if (s.actionSurge) add('Action Surge', res.actionSurge ? 'attack twice this turn' : 'used', () => bossAct('surgeAttack'), { disabled: !res.actionSurge });
    }
    if (s.cls === 'barbarian') {
      add(f.raging ? 'Raging' : 'Rage', f.raging ? '+' + s.rageDmg + ' dmg, half physical damage taken' : 'bonus · ' + res.rage + ' left', () => { BF.bonus = BF.bonus === 'rage' ? null : 'rage'; renderBossActions(); }, { disabled: f.raging || !res.rage, sel: BF.bonus === 'rage' || f.raging, free: true });
      if (s.reckless) add('Reckless', BF.reckless ? 'ON: you and it get advantage' : 'OFF', () => { BF.reckless = !BF.reckless; renderBossActions(); }, { sel: BF.reckless, free: true });
    }
    for (const p of R.POTIONS) {
      const n = res.potions[p.key] || 0;
      if (n > 0) add(p.name.replace('Potion of ', ''), '×' + n + ' · ' + R.diceText(p.dice, p.bonus) + ' HP', () => bossAct('potion', { potion: p.key }));
    }
    add('Dodge', 'its attacks get disadvantage', () => bossAct('dodge'));
    add('Flee', 'leave the fight', bossFlee);
    box.innerHTML = '';
    for (const b of btns) {
      const el = document.createElement('button');
      el.className = 'btn' + (b.sel ? ' sel' : '');
      el.innerHTML = esc(b.label) + '<small>' + esc(b.sub) + '</small>';
      el.disabled = !!b.disabled || BF.busy;
      el.onclick = b.fn;
      box.appendChild(el);
    }
    if (s.cls === 'wizard') { const sl = S.res.slots.map((n, i) => (i + 1) + ':' + n).join(' '); $('turnline').textContent += sl ? '  ·  slots ' + sl : ''; }
  }

  // ---------- scene ----------
  FX.init($('scene'));
  function draw(dt) {
    FX.draw(dt, { heroHp: B.heroHpShown, heroMax: C.maxHp(stats, S.res), monHp: B.monHpShown, monMax: B.m ? B.m.maxHp : 1, monName: B.m ? B.m.name : '' });
  }

  // ---------- HUD + panels ----------
  let lastHud = '';
  function hud() {
    const L = S.level;
    const next = L < R.MAX_LEVEL ? R.XP_LEVEL[L] : null, prev = R.XP_LEVEL[L - 1];
    const pct = next ? (S.xp - prev) / (next - prev) : 1;
    const t = S.travel, where = S.rest ? restText() : t.at != null ? 'In town' : 'Road · step ' + t.step + ' / ' + t.len;
    const key = [S.name, L, S.xp, S.gold, where, !!t.hold, C.hitDice(S.res, stats), Math.round(B.heroHpShown), stats.maxHp, stats.ac, S.res.rage, S.res.secondWind, S.res.actionSurge, S.res.breath, S.res.rebuke, (S.res.slots || []).join(), S.pendingAsi, B.mode, JSON.stringify(S.res.potions), Pt.members().map((c) => c.name + c.res.hp).join(), S.quests && S.quests.log.map((q) => q.done ? 1 : 0).join()].join('|');
    if (key === lastHud) return;
    lastHud = key;
    $('hLv').textContent = 'Lv ' + L + (S.pendingAsi ? ' ★' : '');
    $('xpBar').firstChild.style.width = Math.min(100, pct * 100) + '%';
    $('xpBar').lastChild.textContent = next ? fmt(S.xp) + ' / ' + fmt(next) + ' XP' : 'MAX LEVEL';
    $('goldN').textContent = fmt(S.gold);
    $('zoneName').textContent = ZONES[Wd.area()].name;
    const hp = Math.max(0, Math.round(B.heroHpShown));
    const mx = C.maxHp(stats, S.res);
    const temp = S.res.tempHp > 0 ? ' +' + S.res.tempHp : '';
    const ms = Pt.members();
    if (!ms.length) {
      $('hpBar').firstChild.style.width = (hp / Math.max(1, mx) * 100) + '%';
      $('hpBar').lastChild.textContent = '❤ ' + hp + ' / ' + mx + temp + (mx < stats.maxHp ? ' (drained)' : '') + '  ·  🛡 AC ' + stats.ac;
      $('partyBars').innerHTML = '';
    } else {
      // the party bar: everyone's HP added up; then one bar each
      const rows = [{ name: S.name, hp, mx, cls: 'hp' }].concat(ms.map((c) => ({ name: c.name, hp: Math.max(0, c.res.hp), mx: C.maxHp(Pt.statsOf(c), c.res), cls: 'ally' })));
      const th = rows.reduce((a, r) => a + r.hp, 0), tm = rows.reduce((a, r) => a + r.mx, 0);
      $('hpBar').firstChild.style.width = (th / Math.max(1, tm) * 100) + '%';
      $('hpBar').lastChild.textContent = '❤ Party ' + th + ' / ' + tm + '  ·  🛡 AC ' + stats.ac;
      $('partyBars').innerHTML = rows.map((r) => '<div class="bar ' + r.cls + (r.hp <= 0 ? ' down' : '') + '"><i style="width:' + (r.hp / Math.max(1, r.mx) * 100) + '%"></i><span>' + esc(r.name) + ' ' + r.hp + ' / ' + r.mx + (r.cls === 'hp' ? temp : '') + '</span></div>').join('');
    }
    // feature icons with counts; tap one for its name
    const chips = [];
    const s = stats, res = S.res;
    if (s.cls === 'fighter') { chips.push(['💨', res.secondWind, 'Second Wind']); if (s.actionSurge) chips.push(['⚡', res.actionSurge, 'Action Surge']); }
    if (s.cls === 'barbarian') chips.push(['😤', s.rageUses > 50 ? '∞' : res.rage, 'Rage']);
    if (s.cls === 'wizard') { const sl = (res.slots || []).reduce((a, n) => a + n, 0); chips.push(['🔮', sl, 'Spell slots ' + (res.slots || []).join('/')]); }
    if (s.breath) chips.push(['🐉', res.breath, 'Breath Weapon']);
    if (s.rebuke) chips.push(['🔥', res.rebuke, 'Hellish Rebuke']);
    if (s.traits.relentless) chips.push(['💀', res.relentless, 'Relentless Endurance']);
    chips.push(['🎲', C.hitDice(res, s), 'Hit dice ' + C.hitDice(res, s) + '/' + s.level]);
    if (res.inspired > 0) chips.push(['🌟', res.inspired, 'Inspiration: advantage for ' + res.inspired + ' more fight' + (res.inspired > 1 ? 's' : '')]);
    if (res.tempHp > 0) chips.push(['💙', res.tempHp, res.tempHp + ' temporary hit points']);
    if (S.exhaust) chips.push(['😫', S.exhaust, 'Exhaustion ' + S.exhaust + ': eat a ration on a long rest to lift a level']);
    if (stats.fedHit || Bg.xpMult() > 1) chips.push(['🍖', 1, 'Well fed']);
    chips.push(['🍞', S.food ? S.food.rations : 0, 'Rations: one per 50 road steps']);
    const pc = Pt.comp(); if (pc && pc.refuse) chips.push(['🤝', '!', pc.name + ' is refusing to fight']);
    const pots = R.POTIONS.reduce((a, p) => a + (res.potions[p.key] || 0), 0);
    chips.push(['🧪', pots, 'Healing potions']);
    $('chips').innerHTML = chips.map(([i, n, tip]) => '<span class="chip' + (n ? ' on' : '') + '" data-tip="' + esc(tip) + '">' + i + (n === 1 && tip.indexOf('potion') < 0 && i !== '🎲' ? '' : n) + '</span>').join('');
    const bb = $('bossbtn');
    bb.style.display = t.hold ? '' : 'none';
    bb.classList.toggle('ready', !!t.hold);
    if (t.hold) bb.textContent = '⚔ ' + t.hold.m.name.toUpperCase() + ': CHOOSE';
    tabDot('hero', !!S.pendingAsi);
    questBadge();

  }

  function tabDot(t, on) {
    const b = document.querySelector('[data-tab=' + t + ']'), d = b.querySelector('.dot');
    if (on && !d) b.insertAdjacentHTML('beforeend', '<span class="dot"></span>'); else if (!on && d) d.remove();
  }
  $('chips').onclick = (e) => { const c = e.target.closest('.chip'); if (c) toast(c.dataset.tip); };
  let tab = 'hero', heroSub = 'hero', lastPanel = '', tavernOpen = false, hallOpen = false, smithOpen = false, buffWas = '', viewId = 'hero';
  // the 📜 badge on the scene: how many quests are ready to claim or hand in; tap for the quest window
  let qTabNow = 'daily';
  function questBadge() {
    const n = S.quests ? Wd.readyIn() : 0, b = $('qbadge'), t = n ? String(n) : '';
    if (b.dataset.n !== t) { b.dataset.n = t; b.querySelector('b').textContent = t; b.classList.toggle('ready', !!n); }
  }
  function openQuests(tabName) {
    if (tabName) qTabNow = tabName;
    else { const first = ['story', 'daily', 'guild', 'misc'].find((k) => Wd.readyIn(k)); if (first) qTabNow = first; }
    modal(Wd.questWindow(qTabNow), [{ text: 'Close', primary: true }]);
    Wd.bindQuestWindow($('modalBox'), openQuests, qTabNow);
  }
  $('qbadge').onclick = () => { if (S) openQuests(); };
  // the Hero tab holds three pages: the hero, gear and bag (quests moved to the 📜 badge on the scene)
  function heroTabs() {
    if (heroSub === 'quests') heroSub = 'hero';
    const subs = [['hero', 'Hero', S.pendingAsi], ['gear', 'Gear', false], ['bag', 'Bag', !S.food || !S.food.rations]];
    return '<div class="subtabs">' + subs.map(([k, n, dot]) => '<button data-sub="' + k + '"' + (k === heroSub ? ' class="on"' : '') + '>' + n + (dot ? ' <span class="sdot"></span>' : '') + '</button>').join('') + '</div>';
  }

  function renderPanel() {
    dirty = false;
    const p = $('panel');
    const html = tab === 'hero' ? heroTabs() + (heroSub === 'gear' ? gearPanel() : heroSub === 'bag' ? bagPanel() : V().isHero ? memberBar() + heroPanel() : memberBar() + compHeroPanel())
      : tab === 'party' ? Pt.panelHtml() : tab === 'map' ? (S.travel.at != null && smithOpen ? Sm.html() : S.travel.at != null && hallOpen ? Pt.hallHtml() : tavernOpen && S.travel.at != null ? Tv.html() : (tavernOpen = hallOpen = smithOpen = false, Wd.panelMap())) : tab === 'shop' ? shopPanel() : tab === 'online' ? On.html() : menuPanel();
    if (html === lastPanel) return;
    lastPanel = html;
    p.innerHTML = html;
    bindPanel();
    p.querySelectorAll('[data-sub]').forEach((b) => b.onclick = () => { heroSub = b.dataset.sub; renderPanel(); });
    if (tab === 'map') { if (smithOpen) Sm.bind(p); else if (hallOpen) Pt.bindHall(p); else if (tavernOpen) Tv.bind(p); else Wd.bindMap(p); }
    if (tab === 'party') Pt.bindPanel(p);
    if (tab === 'online') On.bind(p);
  }
  const avgRanged = (s) => {
    const r = s.ranged; if (!r) return 0;
    let t = (R.avgDice(r.dice, r.dmgBonus) + r.fireDice * 3.5) * r.attacks;
    if (r.sneakDice) t += r.sneakDice * 3.5;
    return Math.round(t * 10) / 10;
  };
  const avgTurn = (s) => {
    let per = R.avgDice(s.dice, s.dmgBonus) + (s.fireDice ? s.fireDice * 3.5 : 0);
    let t = per * s.attacks;
    if (s.cls === 'rogue' && !s.offhand) t += (s.sneakDice || 0) * 3.5;
    if (s.offhand && !s.cantrips) t += R.avgDice(s.offhand.dice, s.offhand.dmgBonus) + (s.offhand.fireDice || 0) * 3.5;
    return Math.round(t * 10) / 10;
  };
  function traitList(s) {
    const t = s.traits, out = [];
    if (t.resist.length) out.push('Resist ' + t.resist.join(', '));
    if (t.lucky) out.push('Lucky');
    if (t.poisonRes) out.push('Poison saves with advantage');
    if (t.hpPerLevel) out.push('Dwarven Toughness');
    if (t.cunning) out.push('Gnome Cunning');
    if (t.relentless) out.push('Relentless Endurance');
    if (t.savage) out.push('Savage Attacks');
    if (s.cantrip) out.push('Fire Bolt cantrip');
    if (s.breath) out.push('Breath Weapon ' + R.diceText(s.breath.dice, 0) + ' ' + s.breath.dmg + ' (' + s.breath.save.toUpperCase() + ' DC ' + s.breath.dc + ')');
    if (t.rebuke) out.push(s.rebuke ? 'Hellish Rebuke 3d10 (DC ' + s.rebuke.dc + ')' : 'Hellish Rebuke at level 3');
    if (R.RACES[s.race].size === 'small') out.push('Small: heavy weapons at disadvantage');
    return out.join(' · ') || 'none';
  }
  function heroPanel() {
    const s = stats;
    let h = '<div class="qhead"><b>' + esc(S.name) + '</b><span class="muted">' + esc(R.raceLabel(S.race, S.sub) + ' ' + R.CLASSES[S.cls].name) + ' · Level ' + S.level + '</span></div>';
    if (S.pendingAsi) h += asiBlock();
    h += '<div class="scores">' + R.ABILITIES.map((a) => {
      const base = S.scores[a], tot = s.scores[a], m = s.mods[a];
      return '<div class="score"><small>' + R.ABILITY_NAMES[a] + (s.saves.indexOf(a) >= 0 ? ' ●' : '') + '</small><b>' + tot + '</b><small>' + sign(m) + (tot !== base ? ' · base ' + base : '') + '</small></div>';
    }).join('') + '</div>';
    const w = s.weapon;
    const rows = [
      ['Race', R.raceLabel(S.race, S.sub)],
      ['Hit points', s.maxHp + ' (d' + s.hd + ' hit die)'], ['Armor Class', s.ac + ' · ' + s.armorName + (s.shield ? ' + shield' : '')], ['Proficiency', sign(s.prof)],
      ...(s.offhand ? [['Off-hand', s.offhand.name + ': ' + sign(s.offhand.toHit) + ' to hit, ' + R.diceText(s.offhand.dice, s.offhand.dmgBonus) + ' ' + s.offhand.type + (s.cantrips ? ' (not with spells)' : ' (bonus action)')]] : []),
      [s.cls === 'wizard' ? 'Cantrips' : w.name, sign(s.toHit) + ' to hit, ' + R.diceText(s.dice.concat(s.fireDice ? [[s.fireDice, 6]] : []), s.dmgBonus) + (s.attacks > 1 ? ' × ' + s.attacks : '') + (s.cls === 'wizard' ? ' (Fire Bolt d10 / Ray of Frost d8)' : ' ' + w.type)],
      ['Average damage / turn', avgTurn(s) + (s.cls === 'rogue' && s.sneakDice ? ' (incl. ' + s.sneakDice + 'd6 Sneak Attack)' : '')],
      ...(s.ranged ? [['Ranged: ' + s.ranged.name, sign(s.ranged.toHit) + ' to hit' + (s.ranged.archery ? ' (Archery +2)' : '') + ', ' + R.diceText(s.ranged.dice.concat(s.ranged.fireDice ? [[s.ranged.fireDice, 6]] : []), s.ranged.dmgBonus) + ' ' + s.ranged.type + (s.ranged.attacks > 1 ? ' × ' + s.ranged.attacks : '') + (s.ranged.loading ? ' (loading: one shot a turn)' : '') + ' · avg ' + avgRanged(s) + ' / turn<br><span class="muted">' + ((S.res.ammo && S.res.ammo[s.ranged.ammo]) || 0) + ' ' + R.AMMO[s.ranged.ammo].name.toLowerCase() + '. Each fight you shoot if it does more than ' + (s.cantrips ? 'your cantrips' : 'your ' + esc(s.weapon.name)) + '.</span>']] : []),
    ];
    if (s.ranged && !s.ranged.proficient) rows.push(['', '<span style="color:var(--bad)">Not proficient with ' + s.ranged.name + ': no proficiency bonus to hit</span>']);
    if (s.ranged && s.ranged.heavyDisadv) rows.push(['', '<span style="color:var(--bad)">Heavy ' + s.ranged.name + ': disadvantage for a small hero</span>']);
    if (s.cls !== 'wizard' && !w.proficient) rows.push(['', '<span style="color:var(--bad)">Not proficient with ' + w.name + ': no proficiency bonus to hit</span>']);
    if (s.heavyDisadv) rows.push(['', '<span style="color:var(--bad)">Heavy weapon: disadvantage for a small hero</span>']);
    if (s.cls === 'rogue' && !s.sneakDice) rows.push(['', '<span style="color:var(--bad)">Sneak Attack needs a finesse weapon</span>']);
    if (s.cls === 'fighter') rows.push(['Critical hit on', s.critMin < 20 ? s.critMin + '-20' : '20'], ['Features', (s.dueling ? 'Dueling, ' : '') + 'Second Wind' + (s.actionSurge ? ', Action Surge ×' + s.actionSurge : '') + (s.attacks > 1 ? ', Extra Attack' : '')]);
    if (s.cls === 'rogue') rows.push(['Features', 'Steady Aim (advantage)' + (s.sneakDice ? ', Sneak Attack ' + s.sneakDice + 'd6' : '') + (s.uncannyDodge ? ', Uncanny Dodge' : '')]);
    if (s.cls === 'wizard') rows.push(['Spell save DC', s.spellDC], ['Spell slots', s.slots.map((n, i) => (i + 1) + (['st', 'nd', 'rd'][i] || 'th') + ': ' + n).join(', ')]);
    if (s.cls === 'barbarian') rows.push(['Rage', (s.rageUses > 50 ? 'unlimited' : s.rageUses + ' per long rest') + ', +' + s.rageDmg + ' damage'], ['Features', (s.reckless ? 'Reckless Attack, ' : '') + (s.attacks > 1 ? 'Extra Attack, ' : '') + (s.brutal ? 'Brutal Critical +' + s.brutal + ' die' : 'Unarmored Defense')]);
    rows.push(['Race traits', traitList(s)]);
    rows.push(['Tools', Sm.profText()]);
    if (s.gold) rows.push(['Gold bonus', '+' + s.gold + '%']);
    if (s.xp) rows.push(['XP bonus', '+' + s.xp + '%']);
    rows.push(['Monsters here', 'CR ' + R.CR[R.stageCrIndex(Wd.area() * 5 + 1)][0] + ' · boss CR ' + R.CR[Math.min(R.CR.length - 1, R.stageCrIndex(Wd.area() * 5 + 5) + R.BOSS_STEP)][0]]);
    h += rows.map(([a, b]) => '<div class="row"><span class="muted">' + a + '</span><span style="text-align:right">' + b + '</span></div>').join('');
    h += '<p class="muted">● = saving throw proficiency</p>';
    return h;
  }
  // Ability Score Improvement: +2 to one score or +1 to two, max 20 (5e)
  let asiPick = {};
  function asiBlock() {
    const used = Object.values(asiPick).reduce((a, b) => a + b, 0);
    let h = '<h3>★ Ability Score Improvement' + (S.pendingAsi > 1 ? ' (' + S.pendingAsi + ')' : '') + '</h3><p class="muted">Add +2 to one score, or +1 to two. A score can\'t go above 20.</p><div class="scores">';
    for (const a of R.ABILITIES) {
      const cur = S.scores[a] + (asiPick[a] || 0);
      h += '<div class="score' + (asiPick[a] ? ' sel' : '') + '"><small>' + R.ABILITY_NAMES[a] + '</small><b>' + cur + '</b>' +
        '<button class="btn small" data-asi="' + a + '"' + (used >= 2 || cur >= R.ABILITY_CAP ? ' disabled' : '') + '>+1</button></div>';
    }
    h += '</div><div style="display:flex;gap:8px;margin-bottom:12px"><button class="btn small" data-asireset>Reset</button><button class="btn small primary" data-asiok' + (used === 2 || (used === 1 && R.ABILITIES.every((a) => S.scores[a] + (asiPick[a] || 0) >= R.ABILITY_CAP || asiPick[a])) ? '' : ' disabled') + '>Confirm</button></div>';
    return h;
  }

  function itemIcon(it, slot) {
    if (!it && slot === 'ranged') return FX.weaponIcon('shortbow', 0, 32);
    slot = it ? it.slot : R.POS_KIND[slot] || slot;
    if (slot === 'weapon') return FX.weaponIcon(it ? it.base : 'longsword', it ? it.rarity : 0, 32);
    if (slot === 'offhand') return FX.weaponIcon('shield', it ? it.rarity : 0, 32);
    return SP.url('i_' + slot, 4);
  }
  function cellHtml(it, attrs, label, v) {
    if (!it) return '<div class="cell empty" ' + (attrs || '') + '><img src="' + itemIcon(null, label) + '" alt=""><span class="lbl">' + R.POS_NAMES[label] + '</span></div>';
    const up = isUpgrade(it, v) ? '<span class="up">▲</span>' : '', bad = R.canUse((v || V()).cls, it) ? '<span class="up" style="color:var(--bad)">✕</span>' : '';
    return '<div class="cell" style="border-color:' + R.RARITIES[it.rarity].color + '" ' + (attrs || '') + '><img src="' + itemIcon(it) + '" alt="">' + (bad || up) + (it.salv ? '<span class="salv">⚒</span>' : '') + '</div>';
  }
  // the hero's numbers if this item were worn instead of what is in its slot
  // where it would go: the first empty place it fits, else the first
  const posOf = (it) => R.SLOTS.find((k) => V().equip[k] === it);
  const defaultPos = (it, v) => { v = v || V(); const ps = R.posFor(it); return it.slot === 'weapon' ? ps[0] : ps.find((k) => !v.equip[k]) || ps[0]; };
  function withItem(it, pos, v) {
    v = v || V();
    const eq = Object.assign({}, v.equip); eq[pos || defaultPos(it, v)] = it;
    return v.isHero ? R.heroStats({ cls: v.cls, race: v.race, sub: v.sub, level: S.level, scores: v.scores, equip: eq }) : Pt.statsOf(v.c, eq);
  }
  const slotLabel = (it, pos) => it.slot === 'weapon' ? R.POS_NAMES[pos] : R.POS_NAMES[pos] + ' ' + pos.slice(-1);
  // ---------- the gear card's comparison (the user's picks 2026-12-22) ----------
  // one table of bonuses: what is worn there now, this item, the change; then any ability score the swap changes
  // (with its modifier); then the numbers that come out of it
  const BONUS_ROWS = [['magic', 'To hit & damage'], ['fire', 'Fire damage'], ['ac', 'AC'], ['str', 'STR'], ['dex', 'DEX'], ['con', 'CON'], ['int', 'INT'], ['wis', 'WIS'], ['cha', 'CHA'], ['gold', 'Gold found'], ['xp', 'XP']];
  const bonusVal = (k, v) => v ? '+' + v + (k === 'fire' ? 'd6' : k === 'gold' || k === 'xp' ? '%' : '') : '–';
  const goodBad = (d) => 'color:' + (d > 0 ? 'var(--good)' : d < 0 ? 'var(--bad)' : 'var(--text)');
  const signed = (d) => (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d);
  function swapHtml(it, v, pick) {
    v = v || V();
    const pos = pick || defaultPos(it, v), worn = v.equip[pos], now = v.stats, then = withItem(it, pos, v);
    const wp = (worn && worn.props) || {}, np = it.props || {};
    let h = '<p class="muted">' + (worn ? 'In place of ' + rarSpan(worn) + (baseText(worn) ? ': ' + esc(baseText(worn)) : '') : 'Nothing worn there now') + '</p>';
    const rows = BONUS_ROWS.filter(([k]) => wp[k] || np[k]);
    if (rows.length) {
      h += '<table class="cmp"><tr><th>Bonus</th><th>Wearing</th><th>This</th><th>Change</th></tr>' + rows.map(([k, n]) => {
        const d = (np[k] || 0) - (wp[k] || 0);
        return '<tr><td class="muted">' + n + '</td><td>' + bonusVal(k, wp[k]) + '</td><td>' + bonusVal(k, np[k]) + '</td><td style="' + goodBad(d) + '">' + (d ? signed(d) + (k === 'fire' ? 'd6' : k === 'gold' || k === 'xp' ? '%' : '') : 'same') + '</td></tr>';
      }).join('') + '</table>';
    } else h += '<p class="muted">Neither has a magic bonus.</p>';
    const sc = R.ABILITIES.filter((a) => now.scores[a] !== then.scores[a]);
    h += '<h3>' + (v.isHero ? 'Your' : esc(v.name) + '\'s') + ' numbers if ' + (v.isHero ? 'you swap' : 'they swap') + '</h3>';
    h += sc.map((a) => {
      const d = then.scores[a] - now.scores[a], md = then.mods[a] - now.mods[a];
      return '<div class="row"><span class="muted">' + R.ABILITY_NAMES[a] + ' score</span><span>' + now.scores[a] + ' → <b style="' + goodBad(d) + '">' + then.scores[a] + '</b> <span class="muted">(modifier ' + sign(now.mods[a]) + ' → ' + sign(then.mods[a]) + (md ? '' : ', no change') + ')</span></span></div>';
    }).join('');
    h += compareKeys(now, then).map(([n, a, b]) => {
      const d = Math.round((b - a) * 10) / 10;
      return '<div class="row"><span class="muted">' + n + '</span><span>' + a + ' → <b style="' + goodBad(d) + '">' + b + '</b></span></div>';
    }).join('');
    return h;
  }
  // one short line for another party member: only the numbers that change
  // v: a party member's view (HERO_VIEW or memberView(c))
  function swapLine(it, v) {
    const c = v;
    const why = R.canUse(c.cls, it);
    if (why) return '<div class="row"><span>' + esc(c.name) + '</span><span class="muted">can\'t use it</span></div>';
    const then = withItem(it, null, v);
    const ch = compareKeys(v.stats, then).map(([n, a, b]) => [n, Math.round((b - a) * 10) / 10]).filter(([, d]) => d);
    return '<div class="row"><span>' + esc(c.name) + '</span><span>' + (ch.length ? ch.map(([n, d]) => n + ' <b style="' + goodBad(d) + '">' + signed(d) + '</b>').join(', ') : '<span class="muted">no change</span>') + '</span></div>';
  }
  function compareKeys(a, b) {
    return [['AC', a.ac, b.ac], ['To hit', a.toHit, b.toHit], ['Dmg/turn', avgTurn(a), avgTurn(b)], ['Max HP', a.maxHp, b.maxHp]]
      .concat(a.ranged || b.ranged ? [['Ranged to hit', a.ranged ? a.ranged.toHit : 0, b.ranged ? b.ranged.toHit : 0], ['Ranged/turn', avgRanged(a), avgRanged(b)]] : [])
      .concat(a.cls === 'wizard' ? [['Spell DC', a.spellDC, b.spellDC]] : []);
  }
  function isUpgrade(it, v) {
    v = v || V();
    if (posOf(it) || R.canUse(v.cls, it)) return false;
    const now = v.stats, then = withItem(it, null, v);
    const c = compareKeys(now, then);
    return c.some(([, x, y]) => y > x) && c.every(([, x, y]) => y >= x);
  }
  function baseText(it) {
    if (it.slot === 'weapon') {
      const w = R.WEAPONS[it.base]; if (!w) return '';
      const p = [];
      if (R.wHas(w, 'f')) p.push('finesse'); if (R.wHas(w, 'l')) p.push('light'); if (R.wHas(w, 'h')) p.push('heavy'); if (R.wHas(w, '2')) p.push('two-handed');
      if (w.vd) p.push('versatile (1d' + w.vd[1] + ' two-handed)');
      if (R.wHas(w, 'r')) p.unshift('ranged, ' + R.AMMO[w.ammo].name.toLowerCase()); if (R.wHas(w, 'o')) p.push('loading');
      if (R.wHas(w, 't')) p.push('thrown (from the Ranged slot, uses ' + R.AMMO[w.ammo].name.toLowerCase() + ')');
      return w.name + ': 1d' + w.dice[1] + (w.dice[0] > 1 ? ' ×' + w.dice[0] : '').replace('1d6 ×2', '2d6') + ' ' + w.type + (p.length ? ', ' + p.join(', ') : '') + ' · ' + w.cat;
    }
    if (it.slot === 'armor') { const a = R.ARMOR[it.base]; return a ? a.name + ': ' + a.kind + ', AC ' + a.base + (a.kind === 'light' ? ' + DEX' : a.kind === 'medium' ? ' + DEX (max 2)' : '') : ''; }
    if (it.slot === 'offhand') return 'Shield: +2 AC (not with a two-handed weapon)';
    if (it.slot === 'gloves' || it.slot === 'legs') return 'No armor of its own: the armor suit sets AC';
    if (it.slot === 'helm') return R.HELMS[it.base] || '';
    return '';
  }
  function propsText(it) {
    const keys = Object.keys(it.props);
    const b = baseText(it);
    const p = keys.length ? keys.map((k) => R.PROP_TEXT[k](it.props[k])).join('<br>') : '<span class="muted">No magic</span>';
    return (b ? '<span class="muted">' + esc(b) + '</span><br>' : '') + p;
  }
  // a body outline in the middle of the worn gear
  const DOLL_SVG = '<svg class="sil" viewBox="0 0 60 120" aria-hidden="true"><circle cx="30" cy="13" r="9"/><path d="M18 26h24l8 30-6 2-6-22v28l4 46h-9l-3-38-3 38h-9l4-46v-28l-6 22-6-2z"/></svg>';
  function gearPanel() {
    let h = memberBar() + (inFight() ? '<p class="lock">⚔ In a fight: gear is locked until it ends.</p>' : '') + '<h3>Equipped</h3><div class="doll">' + DOLL_SVG + R.SLOTS.map((sl) => cellHtml(V().equip[sl], 'data-eq="' + sl + '"', sl)).join('') + '</div>';
    if (isFriend(V())) h += reapplyHtml(V().c);
    if (V().stats.offIdle) h += '<p class="lock">The off-hand weapon gives no attack: both weapons must be light.</p>';
    // with a companion: both bags, and gear either of you can wear (the user's pick 2026-12-22)
    const o = partner(), wearable = (it) => !R.canUse(V().cls, it) || (o && !R.canUse(o.cls, it));
    const list = (v) => v.bag.map((it, i) => [it, i]).filter(([it]) => wearable(it)).sort((a, b) => b[0].rarity - a[0].rarity);
    const mine = list(V()), theirs = o ? list(o) : [];
    const whose = (v) => v.isHero ? 'your' : esc(v.name) + '\'s';
    h += '<h3>' + (o ? 'In ' + whose(V()) + ' bag' : 'Gear you can wear') + ' (' + mine.length + ')</h3>';
    h += '<div class="bag">' + (mine.length ? mine.map(([it, i]) => cellHtml(it, 'data-bag="' + i + '"')).join('') : '<p class="muted" style="grid-column:1/-1">' + (o ? 'Nothing either of you can wear.' : 'Nothing your class can use. Monsters drop gear now and then.') + '</p>') + '</div>';
    if (o) {
      h += '<h3>In ' + whose(o) + ' bag (' + theirs.length + ')</h3>';
      h += '<div class="bag">' + (theirs.length ? theirs.map(([it, i]) => cellHtml(it, 'data-obag="' + i + '"')).join('') : '<p class="muted" style="grid-column:1/-1">Nothing either of you can wear.</p>') + '</div>';
    }
    h += '<p class="muted">▲ = better ' + (o ? 'for ' + (V().isHero ? 'you' : esc(V().name)) + ' ' : '') + 'on every number shown, worse on none.' + (o ? ' ✕ = ' + (V().isHero ? 'you' : esc(V().name)) + ' can\'t use it (the other can).' : '') + ' Everything you carry, and gear your class can\'t use, is in the Bag tab.</p>';
    return h;
  }
  // what you lent this friend's hero last time, if any of it is still yours to lend again
  function presetOf(c) { return (S.party.presets && S.party.presets[c.terms.tag]) || null; }
  function reapplyHtml(c) {
    const pre = presetOf(c); if (!pre) return '';
    const items = Object.values(pre.equip), have = items.filter((u) => S.bag.some((it) => it.uid === u)).length;
    const extra = Object.keys(pre.potions).length + Object.keys(pre.ammo).length;
    if (!have && !extra) return '';
    return '<div class="row"><span class="muted">Last time you lent ' + esc(c.name) + ' ' + [items.length ? have + ' of ' + items.length + ' item' + (items.length > 1 ? 's' : '') + ' (still in your bag)' : '', extra ? 'potions/ammo' : ''].filter(Boolean).join(' and ') + '.</span><button class="btn small" data-reapply' + (inFight() ? ' disabled' : '') + '>Lend again</button></div>';
  }
  function reapply(c) {
    const pre = presetOf(c); if (!pre || inFight()) return;
    const v = memberView(c);
    for (const pos in pre.equip) {
      const idx = S.bag.findIndex((it) => it.uid === pre.equip[pos]); if (idx < 0) continue;
      const it = S.bag[idx]; if (R.canUse(c.cls, it) || R.posFor(it).indexOf(pos) < 0) continue;
      equipOn(v, HERO_VIEW, idx, pos);
    }
    for (const k in pre.potions) { const n = Math.min(pre.potions[k], S.res.potions[k] || 0); if (n) { S.res.potions[k] -= n; c.res.potions[k] = (c.res.potions[k] || 0) + n; Pt.lendPotion(c, k, n); } }
    for (const k in pre.ammo) { const n = Math.min(pre.ammo[k], (S.res.ammo && S.res.ammo[k]) || 0); if (n) { S.res.ammo[k] -= n; c.res.ammo = c.res.ammo || {}; c.res.ammo[k] = (c.res.ammo[k] || 0) + n; } }
    sfx('equip'); dirty = true; save();
  }
  // a food tile's card: what it does, and Eat for the meals you eat by hand
  function foodCard(k) {
    const F = Bg.FOODS[k], n = S.food[k] || 0, eatable = k === 'sausage' || k === 'cake' || k === 'boar', busy = inFight();
    const btns = eatable ? [{ text: busy ? 'Eat (not in a fight)' : 'Eat', primary: true, disabled: !n || busy, fn: () => Bg.eat(k) }, { text: 'Close' }] : [{ text: 'Close' }];
    modal('<div class="foodcard"><img src="' + SP.url('f_' + k, 5) + '" alt=""><div><h3>' + esc(F.name) + '</h3><p class="muted">You have ' + n + (eatable ? '' : ' · eaten automatically') + '</p></div></div><p>' + esc(F.text) + '</p>', btns);
  }
  // one potion between you and a party member (a friend can only hand back what you gave)
  function movePot(c, k, give) {
    const from = give ? S.res.potions : c.res.potions, to = give ? c.res.potions : S.res.potions;
    if (!(from[k] > 0)) return false;
    if (give ? Pt.bagUsed(c) >= Pt.BAG_SLOTS && !(to[k] % 20) : Bg.full() && !(to[k] % 20)) { toast('No room'); return false; }
    if (c.src === 'friend') { if (give) Pt.lendPotion(c, k, 1); else if (!(c.given && c.given[k] > 0)) return false; else Pt.lendPotion(c, k, -1); }
    from[k]--; to[k] = (to[k] || 0) + 1; sfx('equip'); dirty = true; save(); return true;
  }
  const potShort = (p) => p.name.replace('Potion of ', '').replace(' Healing', '');
  // a potion tile's card: what it heals, and Give 1 to your companion (the card stays open to give more)
  function potCard(k) {
    const p = R.POTIONS.find((x) => x.key === k), n = S.res.potions[k] || 0, c = Pt.comp();
    if (!n) { closeModal(); return; }
    const btns = (c ? [{ text: 'Give ' + c.name + ' 1', primary: true, keep: true, fn: () => { movePot(c, k, true); potCard(k); } }] : []).concat([{ text: 'Close' }]);
    modal('<div class="foodcard"><img src="' + SP.url('i_potion', 5) + '" alt=""><div><h3>' + esc(p.name) + '</h3><p class="muted">You have ' + n + (c ? ' · ' + esc(c.name) + ' has ' + (c.res.potions[k] || 0) : '') + '</p></div></div><p>Heals ' + R.diceText(p.dice, p.bonus) + ' HP. Drunk in a fight when you need it.</p>', btns);
  }
  // the Bag of Holding: all gear, food, potions and quest items (js/bag.js does space and food)
  function bagPanel() {
    if (!V().isHero) return memberBar() + compBagPanel();
    let h = memberBar() + Bg.headHtml();
    const sorted = V().bag.map((it, i) => [it, i]).sort((a, b) => b[0].rarity - a[0].rarity);
    h += '<div style="display:flex;justify-content:space-between;align-items:center"><h3>Gear (' + V().bag.length + ')</h3><button class="btn small" data-sellall>Sell all Common</button></div>';
    h += '<div class="bag">' + (sorted.length ? sorted.map(([it, i]) => cellHtml(it, 'data-bag="' + i + '"')).join('') : '<p class="muted" style="grid-column:1/-1">No gear.</p>') + '</div>';
    h += '<p class="muted">✕ = your class can\'t use it.</p>';
    const c = Pt.comp();
    const ammo = Object.keys(R.AMMO).filter((k) => S.res.ammo && S.res.ammo[k] > 0).map((k) => '<div class="row"><span>🏹 ' + R.AMMO[k].name + ' ×' + S.res.ammo[k] + '</span>' + (c && c.src !== 'friend' ? '<button class="btn small" data-giveammo="' + k + '">Give ' + esc(c.name) + ' ' + Math.min(R.AMMO_BUNDLE, S.res.ammo[k]) + '</button>' : '') + '</div>').join('');
    // food and potions: their own tile sections; empty kinds are hidden
    const foods = Object.keys(Bg.FOODS).filter((k) => S.food[k] > 0), potTiles = R.POTIONS.filter((p) => S.res.potions[p.key] > 0);
    const tile = (attr, img, n, name) => '<div class="cell food" ' + attr + '><img src="' + img + '" alt=""><span class="cnt">×' + n + '</span><span class="fname">' + name + '</span></div>';
    const foodSec = foods.length ? '<h4>Food</h4><div class="bag">' + foods.map((k) => tile('data-foodcard="' + k + '"', SP.url('f_' + k, 4), S.food[k], Bg.FOODS[k].name)).join('') + '</div>' : '';
    const potSec = potTiles.length ? '<h4>Potions</h4><div class="bag">' + potTiles.map((p) => tile('data-potcard="' + p.key + '"', SP.url('i_potion', 4), S.res.potions[p.key], potShort(p))).join('') + '</div>' : '';
    h += Bg.consumablesHtml(foodSec + potSec + (ammo ? '<h4>Ammunition</h4>' + ammo : ''));
    const qi = S.quests.log.filter((q) => q.kind === 'collect' && q.accepted && !q.claimed).map((q) => [q.title.replace('Collect: ', ''), Math.min(q.have, q.need), q.need]);
    h += Bg.questItemsHtml(qi);
    h += partsHtml() + Sm.matsHtml(false);
    return h;
  }
  // monster parts in the bag: sold at a guild hall
  function partsHtml() {
    const g = S.guild, keys = g ? Object.keys(g.parts).filter((k) => g.parts[k].n > 0) : [];
    return keys.length ? '<h4>Monster parts</h4>' + keys.map((k) => '<div class="row"><span>🦴 ' + esc(k) + ' parts ×' + g.parts[k].n + '</span><span class="muted">sell at a guild hall</span></div>').join('') : '';
  }
  // the companion's own bag: their gear and potions; move things between you
  function compBagPanel() {
    const c = viewed(), v = V();
    let h = '<div class="qhead"><b>🎒 ' + esc(c.name) + '\'s bag</b><span class="muted">' + Pt.bagUsed(c) + ' / ' + Pt.BAG_SLOTS + ' slots</span></div>';
    const sorted = c.bag.map((it, i) => [it, i]).sort((a, b) => b[0].rarity - a[0].rarity);
    h += '<h3>Gear (' + c.bag.length + ')</h3><div class="bag">' + (sorted.length ? sorted.map(([it, i]) => cellHtml(it, 'data-bag="' + i + '"')).join('') : '<p class="muted" style="grid-column:1/-1">' + (c.src === 'friend' ? 'No gear. Lend them gear from their Gear tab: it goes on, and comes back when they go home.' : 'No gear. Tap gear in your own bag to give it to them.') + '</p>') + '</div>';
    h += '<h4>Potions</h4>' + (R.POTIONS.filter((p) => c.res.potions[p.key]).map((p) => '<div class="row"><span>' + p.name + ' ×' + c.res.potions[p.key] + '<br><span class="muted">they drink one when hurt in a fight</span></span>' + (c.src !== 'friend' || (c.given && c.given[p.key] > 0) ? '<button class="btn small" data-takepot="' + p.key + '">Take 1</button>' : '<span class="muted">theirs</span>') + '</div>').join('') || '<p class="muted">None. Give them some from your bag.</p>');
    const am = Object.keys(R.AMMO).filter((k) => c.res.ammo && c.res.ammo[k] > 0);
    h += '<h4>Ammunition</h4>' + (am.map((k) => '<div class="row"><span>🏹 ' + R.AMMO[k].name + ' ×' + c.res.ammo[k] + '</span><button class="btn small" data-takeammo="' + k + '">Take ' + Math.min(R.AMMO_BUNDLE, c.res.ammo[k]) + '</button></div>').join('') || '<p class="muted">None. Give them some from your bag.</p>');
    // hand them potions and ammo from your own bag
    const myPots = R.POTIONS.filter((p) => S.res.potions[p.key] > 0), myAmmo = Object.keys(R.AMMO).filter((k) => S.res.ammo && S.res.ammo[k] > 0);
    if (myPots.length || myAmmo.length) h += '<h4>From your bag</h4>' + myPots.map((p) => '<div class="row"><span>' + p.name + ' ×' + S.res.potions[p.key] + '</span><button class="btn small" data-vgivepot="' + p.key + '">Give 1</button></div>').join('') +
      myAmmo.map((k) => '<div class="row"><span>🏹 ' + R.AMMO[k].name + ' ×' + S.res.ammo[k] + '</span><button class="btn small" data-vgiveammo="' + k + '">Give ' + Math.min(R.AMMO_BUNDLE, S.res.ammo[k]) + '</button></div>').join('');
    if (c.src === 'friend') h += '<p class="muted">What you give them comes back to your bag when they go home (the potions they brought stay theirs).</p>';
    void v;
    return h;
  }
  // "Give to …": move a bag item between you and your companion
  function giveBtn(it, idx) {
    const c = V().isHero ? Pt.comp() : viewed(); if (!c || inFight()) return [];
    const toHero = !V().isHero;
    if (c.src === 'friend' && !toHero) return [];   // a borrowed hero goes home with only what it came with
    return [{ text: toHero ? 'Take it' : 'Give to ' + c.name, disabled: toHero ? Bg.full() : Pt.bagUsed(c) >= Pt.BAG_SLOTS, fn: () => {
      const from = toHero ? c.bag : S.bag, to = toHero ? S.bag : c.bag;
      if (toHero && it.claimed) Pt.strike('you took gear they claimed');
      from.splice(idx, 1); delete it.claimed; to.push(it); sfx('equip'); dirty = true; save();
    } }];
  }
  // which party member the Hero tab shows: you or your companion
  function memberBar(card) {
    const ms = Pt.members(); if (!ms.length) { viewId = 'hero'; return ''; }
    if (!viewed()) viewId = 'hero';
    const row = '<div class="subtabs members"><button class="mstep" data-mstep="-1" aria-label="Previous member">◀</button><button data-view="hero"' + (viewId === 'hero' ? ' class="on"' : '') + '>🛡 ' + esc(S.name) + '</button>' +
      ms.map((c) => { const id = c.src === 'friend' ? c.id : 'comp'; return '<button data-view="' + esc(id) + '"' + (viewId === id ? ' class="on"' : '') + '>' + (c.src === 'friend' ? '🤝 ' : '⚔ ') + esc(c.name) + '</button>'; }).join('') + '<button class="mstep" data-mstep="1" aria-label="Next member">▶</button></div>';
    return card ? row.replace(/data-view=/g, 'data-cview=').replace(/data-mstep=/g, 'data-cstep=') : row;
  }
  // step to the previous or next party member, keeping the Hero/Gear/Bag page (the user's pick 2026-12-22: arrows and swipe)
  function stepMember(d) {
    const ids = ['hero'].concat(Pt.members().map((c) => c.src === 'friend' ? c.id : 'comp'));
    if (ids.length < 2) return;
    viewId = ids[(ids.indexOf(viewId) + d + ids.length) % ids.length]; renderPanel();
  }
  // the item card follows the member too: the same item, compared for whoever you step to (the user's pick 2026-12-22)
  let cardAgain = null;
  function cardStep(d, id) {
    if (!cardAgain) return;
    if (id) { viewId = id; renderPanel(); } else stepMember(d);
    cardAgain();
  }
  (function swipeCard() {
    const box = $('modalBox'); let sx = 0, sy = 0, st = 0;
    box.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
    box.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (!box.querySelector('[data-cstep]') || Date.now() - st > 600 || Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
      cardStep(dx < 0 ? 1 : -1);
    }, { passive: true });
  })();
  // owner: whose bag it is in (default the member the tab shows)
  // pick: which of its slots to compare with and equip to (two rings, two earrings, main/off-hand/ranged)
  function itemModal(it, from, idx, owner, pick) {
    owner = owner || V();
    const ps0 = R.posFor(it); if (ps0.indexOf(pick) < 0) pick = defaultPos(it);
    const eq = V().equip[from === 'bag' ? pick : posOf(it)];
    let h = '<h3 style="color:' + R.RARITIES[it.rarity].color + '">' + esc(it.name) + '</h3><p class="muted">' + R.RARITIES[it.rarity].name + ' ' + R.SLOT_NAMES[it.slot] + ' · sells for ' + it.value + 'g</p><p>' + propsText(it) + '</p>';
    cardAgain = null;
    if (from === 'bag') {
      h = memberBar(true) + h;
      const why = R.canUse(V().cls, it);
      if (why) h += '<p style="color:var(--bad)">' + esc(why) + '.</p>';
      else {
        // a switch between the slots it fits, each with what is worn there (the user's pick 2026-12-22)
        if (ps0.length > 1) h += '<div class="subtabs slotpick">' + ps0.map((pos) => { const w = V().equip[pos]; return '<button data-cmppos="' + pos + '"' + (pos === pick ? ' class="on"' : '') + '>' + slotLabel(it, pos) + '<br><span class="muted">' + (w ? esc(w.name) : 'empty') + '</span></button>'; }).join('') + '</div>';
        h += swapHtml(it, null, pick);
        if (it.slot === 'weapon') {
          if (!R.weaponProficient(V().cls, it.base) && V().cls !== 'wizard') h += '<p style="color:var(--bad)">Not proficient: no proficiency bonus to hit.</p>';
          if (R.WEAPONS[it.base] && R.wHas(R.WEAPONS[it.base], '2') && V().equip.offhand && !R.isRanged(it.base)) h += '<p class="muted">Two-handed: your ' + (V().equip.offhand.slot === 'weapon' ? 'off-hand weapon' : 'shield') + ' won\'t count while you use it.</p>';
          if (R.isRanged(it.base) || R.canThrow(it.base)) h += '<p class="muted">' + (R.isRanged(it.base) ? 'Goes in the Ranged slot' : 'Can go in the Ranged slot to be thrown') + ': each fight you shoot if it does more against that monster than your melee attack, while you have ' + R.AMMO[R.WEAPONS[it.base].ammo].name.toLowerCase() + '. Half of what you use is picked up after a won fight. Boss fights get a Shoot button.</p>';
          if (R.posFor(it).indexOf('offhand') >= 0) h += '<p class="muted">Light: it can go in your off-hand for an extra attack each turn (5e two-weapon fighting: a bonus action, no ability modifier to its damage). The numbers above are for your main hand.</p>';
        }
        if (it.slot === 'offhand' && V().equip.weapon && R.WEAPONS[V().equip.weapon.base] && R.wHas(R.WEAPONS[V().equip.weapon.base], '2')) h += '<p class="muted">Your weapon is two-handed: the shield won\'t count until you switch.</p>';
      }
      if (why && eq) h += '<p class="muted">Now wearing: ' + rarSpan(eq) + '<br>' + propsText(eq) + '</p>';
      const o = partner();
      if (o) h += '<h3>' + (o.isHero ? 'You' : esc(o.name)) + '</h3>' + swapLine(it, o).replace('<span>' + esc(o.name) + '</span>', '<span class="muted">If ' + (o.isHero ? 'you wear' : 'they wear') + ' it</span>');
      if (it.claimed && !owner.isHero && (V().isHero || o)) h += '<p style="color:var(--bad)">' + esc(owner.name) + ' claimed this (first pick): putting it on you counts as a strike.</p>';
      if (!same(owner, V())) h += '<p class="muted">In ' + (owner.isHero ? 'your' : esc(owner.name) + '\'s') + ' bag.</p>';
      if (isFriend(V()) && !why) { const cur = V().equip[pick]; h += '<p class="muted">Lent to ' + esc(V().name) + ': it stays yours and comes back to your bag when they go home. It is held back like their own gear at this level.' + (cur && cur.lent ? ' Their ' + esc(cur.name) + ' is set aside until you take yours back.' : '') + '</p>'; }
      const ps = R.posFor(it), btns = [
        { text: 'Sell +' + it.value + 'g', fn: () => { if (!owner.isHero && it.claimed) Pt.strike('you sold gear they claimed'); owner.bag.splice(idx, 1); S.gold += it.value; dirty = true; } },
        ...(owner.isHero ? [{ text: it.salv ? 'Unmark ⚒' : 'Mark ⚒ salvage', fn: () => { if (it.salv) delete it.salv; else it.salv = true; dirty = true; save(); } }] : []),
        ...(same(owner, V()) ? giveBtn(it, idx) : []),
        { text: 'Close' },
      ];
      const who = (v) => o ? (v.isHero ? 'you' : v.name) : '';
      if (ps.length === 1) btns.push({ text: inFight() ? 'Locked (fight)' : 'Equip' + (o ? ' on ' + who(V()) : ''), primary: true, disabled: !!why || inFight(), fn: () => equipOn(V(), owner, idx) });
      else {
        const offWhy = pick === 'offhand' ? R.offhandWhy(V().equip.weapon, it) : '';
        btns.push({ text: inFight() ? 'Locked (fight)' : (o ? who(V()) + ': ' : 'Equip: ') + slotLabel(it, pick), primary: true, disabled: !!why || !!offWhy || inFight(), fn: () => equipOn(V(), owner, idx, pick) });
      }
      // the other one: one button, to the place it would go first
      if (o && !R.canUse(o.cls, it)) {
        const opos = defaultPos(it, o), ofull = !same(o, owner) && o.equip[opos] && o.full();
        btns.push({ text: inFight() ? 'Locked (fight)' : ofull ? who(o) + ': bag full' : 'Equip on ' + who(o), disabled: inFight() || ofull, fn: () => equipOn(o, owner, idx, opos) });
      }
      if (ps.indexOf('offhand') >= 0) { const ow = R.offhandWhy(V().equip.weapon, it); if (ow) h += '<p class="muted">Off-hand: ' + esc(ow) + '.</p>'; }
      modal(h, btns);
      $('modalBox').querySelectorAll('[data-cmppos]').forEach((b) => b.onclick = () => itemModal(it, from, idx, owner, b.dataset.cmppos));
      const own = owner;
      cardAgain = () => { if (own.bag[idx] === it) itemModal(it, from, idx, own, pick); else closeModal(); };
      $('modalBox').querySelectorAll('[data-cstep]').forEach((b) => b.onclick = () => cardStep(+b.dataset.cstep));
      $('modalBox').querySelectorAll('[data-cview]').forEach((b) => b.onclick = () => cardStep(0, b.dataset.cview));
    } else {
      const fc = viewed(), lentPos = it.temp ? posOf(it) : null;
      if (it.temp) h += '<p class="muted">Your gear, lent to ' + esc(fc.name) + '.' + (fc.aside && fc.aside[lentPos] ? ' Their ' + esc(fc.aside[lentPos].name) + ' goes back on when you take it.' : '') + ' It comes back to your bag when they go home.</p>';
      if (it.lent || it.temp) {
        if (it.lent) h += '<p class="muted">Borrowed with their hero: it stays theirs.</p>';
        const c = viewed(), L = c && c.src === 'friend' ? Pt.friendLevel(c) : 0, held = L ? Pt.capItem(it, L) : it;
        if (held.heldFrom) h += '<p class="muted">Held back in your party: at level ' + L + ' one item brings at most ' + held.heldTo + ' enchantment point' + (held.heldTo > 1 ? 's' : '') + ' (gold and XP find aside). Here it gives:</p><p>' + propsText(held) + '</p>';
      }
      if (it.temp) { modal(h, [{ text: inFight() ? 'Locked (fight)' : Bg.full() ? 'Your bag is full' : 'Take back', disabled: inFight() || Bg.full(), fn: () => { S.bag.push(Pt.takeBack(fc, lentPos)); V().recalc(); dirty = true; save(); } }, { text: 'Close', primary: true }]); return; }
      modal(h, [{ text: 'Unequip', disabled: V().full() || inFight() || !!it.lent, fn: () => { V().bag.push(it); delete V().equip[posOf(it)]; V().recalc(); dirty = true; } }, { text: 'Close', primary: true }]);
    }
  }
  // put owner's bag item idx on wearer v; what it replaces goes to the wearer's bag (the user's pick 2026-12-22)
  function equipOn(v, owner, idx, pos) {
    const it = owner.bag[idx]; if (!it || R.canUse(v.cls, it) || inFight()) return;
    pos = pos || defaultPos(it, v);
    if (pos === 'offhand' && it.slot === 'weapon' && R.offhandWhy(v.equip.weapon, it)) return;
    const old = v.equip[pos];
    if (isFriend(v)) {
      // temp gear on a friend's hero (the user's pick 2026-12-22): their own piece is set aside, your earlier piece comes back to you
      if (!owner.isHero) return;
      owner.bag.splice(idx, 1);
      if (old && old.temp) S.bag.push(Pt.takeBack(v.c, pos));
      else if (old) { v.c.aside = v.c.aside || {}; v.c.aside[pos] = old; delete v.equip[pos]; }
      it.temp = true; it.uid = it.uid || Math.random().toString(36).slice(2, 10);
      const hpWas = v.stats.maxHp;
      v.equip[pos] = it; sfx('equip'); v.recalc();
      const hpNow = v.stats.maxHp; if (hpNow > hpWas) v.res.hp += hpNow - hpWas;
      dirty = true; save(); return;
    }
    if (old && old.lent) { toast('That slot holds gear borrowed with their hero'); return; }
    if (old && !same(owner, v) && v.full()) { toast((v.isHero ? 'Your' : v.name + '\'s') + ' bag is full'); return; }
    owner.bag.splice(idx, 1);
    if (!same(owner, v)) { if (v.isHero && it.claimed) Pt.strike('you took gear they claimed'); delete it.claimed; }
    if (old) v.bag.push(old);
    const hpWas = v.stats.maxHp;
    v.equip[pos] = it; sfx('equip');
    v.recalc(); if (!same(owner, v)) owner.recalc();
    const hpNow = v.stats.maxHp; if (hpNow > hpWas) v.res.hp += hpNow - hpWas;
    dirty = true; save();
  }

  // shop: potions always; a few pieces of gear that restock after each boss, or for gold
  const shopStage = () => Wd.area() * 5 + 5;
  function restockShop(free) {
    const cr = R.stageCrIndex(shopStage());
    S.shop.items = [];
    for (let i = 0; i < 4; i++) {
      const r = R.lootRarity(cr, false);
      const it = R.makeItem(r, null, null, cr); it.price = R.SHOP_PRICE[r]; it.z = Wd.area();
      S.shop.items.push(it);
    }
    S.shop.stage = shopStage();
    if (!free) toast('The shop has new stock');
    dirty = true;
  }
  const restockCost = () => 25 * shopStage();
  function buyItem(i) {
    const it = S.shop.items[i];
    if (!it || S.gold < it.price || Bg.full()) return;
    sfx('buy'); S.gold -= it.price; S.shop.items.splice(i, 1); delete it.price; S.bag.push(it); toast('Bought ' + rarSpan(it)); dirty = true;
  }
  // a shop item's card: the full comparison for you, a line for each companion you could hand it to
  function shopItemModal(i) {
    const it = S.shop.items[i]; if (!it) return;
    let h = '<h3 style="color:' + R.RARITIES[it.rarity].color + '">' + esc(it.name) + '</h3><p class="muted">' + R.RARITIES[it.rarity].name + ' ' + R.SLOT_NAMES[it.slot] + ' · ' + fmt(it.price) + 'g (sells back for ' + it.value + 'g)</p><p>' + propsText(it) + '</p>';
    const why = R.canUse(S.cls, it);
    h += why ? '<p style="color:var(--bad)">' + esc(why) + '.</p>' : swapHtml(it, HERO_VIEW);
    const others = Pt.members().filter((c) => c.src !== 'friend');   // a borrowed hero wears only what came with it
    if (others.length) h += '<h3>Your party</h3>' + others.map((c) => swapLine(it, memberView(c))).join('');
    modal(h, [{ text: 'Close' }, { text: Bg.full() ? 'Bag full' : fmt(it.price) + 'g: Buy', primary: true, disabled: S.gold < it.price || Bg.full(), fn: () => buyItem(i) }]);
  }
  // ---------- the Shop: a merchant counter (layout C, the user's pick 2026-12-22) ----------
  // Buy / Sell / Tokens, category chips, prices on the tiles, and a drawer at the bottom for the picked tile
  let shopMode = 'buy', shopCat = 'all', shopSel = '';
  const AMMO_ICON = { arrow: 'shortbow', bolt: 'lightxbow', bullet: 'sling', dart: 'dart', javelin: 'javelin', spear: 'spear', dagger: 'dagger', handaxe: 'handaxe' };
  const SELL_CATS = { weapons: (it) => it.slot === 'weapon' || it.slot === 'offhand', armor: (it) => ['armor', 'helm', 'gloves', 'boots', 'pants', 'legs', 'shirt'].indexOf(it.slot) >= 0 };
  const short = (n) => n >= 10000 ? Math.round(n / 1000) + 'K' : n >= 1000 ? (Math.round(n / 100) / 10) + 'K' : String(n);
  // one tile: an item picture (or an emoji), what you have, its price
  function shopTile(key, o) {
    const on = key === shopSel ? ' sel' : '', dim = o.dim ? ' dim' : '';
    let h;
    if (o.item) h = cellHtml(o.item, 'data-ssel="' + key + '"', null, V()).replace('class="cell"', 'class="cell stile' + on + dim + '"');
    else h = '<div class="cell stile' + on + dim + '" data-ssel="' + key + '"' + (o.color ? ' style="border-color:' + o.color + '"' : '') + '>' + (o.img ? '<img src="' + o.img + '" alt="">' : '<span class="emo">' + o.emo + '</span>') + '</div>';
    return h.replace(/<\/div>$/, (o.have ? '<span class="have">' + o.have + '</span>' : '') + '<span class="price">' + o.price + '</span></div>');
  }
  // every tile the current mode and chip show: [key, tile, drawer]
  function shopEntries() {
    const out = [], town = S.travel.at != null;
    if (shopMode === 'tokens') {
      for (const o of Wd.tokenShop().offers) {
        const t = { price: o.sold ? 'sold' : '🎟' + o.price, dim: o.sold };
        if (o.type === 'gear') t.item = o.item;
        else if (o.type === 'potion') { t.img = SP.url('i_potion', 2); t.have = o.n; }
        else t.emo = o.type === 'skip' ? '⏩' : o.type === 'boost' ? '✨' : '🎒';
        out.push(['t' + o.id, t, { kind: 'token', o }]);
      }
      return out;
    }
    if (shopMode === 'sell') {
      S.bag.map((it, i) => [it, i]).filter(([it]) => shopCat === 'all' || (SELL_CATS[shopCat] ? SELL_CATS[shopCat](it) : !SELL_CATS.weapons(it) && !SELL_CATS.armor(it)))
        .sort((x, y) => y[0].rarity - x[0].rarity).forEach(([it, i]) => out.push(['s' + i, { item: it, price: short(it.value) }, { kind: 'sell', it, i }]));
      return out;
    }
    const cat = (c) => shopCat === 'all' || shopCat === c;
    if (cat('gear')) S.shop.items.forEach((it, i) => out.push(['g' + i, { item: it, price: short(it.price), dim: S.gold < it.price }, { kind: 'gear', it, i }]));
    if (cat('potions')) for (const p of R.POTIONS) out.push(['p' + p.key, { img: SP.url('i_potion', 2), color: '#6a4a8a', have: S.res.potions[p.key] || '', price: short(p.price), dim: S.gold < p.price }, { kind: 'potion', p }]);
    if (cat('ammo')) {
      const uses = [stats.ranged].concat(Pt.members().map((c) => Pt.statsOf(c).ranged)).filter(Boolean).map((r) => r.ammo);
      for (const k of Object.keys(R.AMMO).sort((a, b) => (uses.indexOf(b) >= 0) - (uses.indexOf(a) >= 0))) out.push(['a' + k, { img: FX.weaponIcon(AMMO_ICON[k] || 'dart', 0, 32), have: (S.res.ammo && S.res.ammo[k]) || '', price: short(R.AMMO[k].price), dim: S.gold < R.AMMO[k].price, color: uses.indexOf(k) >= 0 ? 'var(--ember)' : '' }, { kind: 'ammo', k, inUse: uses.indexOf(k) >= 0 }]);
    }
    if (cat('supplies')) {
      for (const k of ['rations', 'stew']) { const F = Bg.FOODS[k], pr = Bg.priceOf(k); out.push(['f' + k, { img: SP.url('f_' + k, 4), have: S.food[k] || '', price: short(pr), dim: !town || S.gold < pr }, { kind: 'food', k, F, pr, town }]); }
      const c = Bg.nextGold(); if (c) out.push(['bag', { emo: '🎒', price: short(c), dim: !town || S.gold < c }, { kind: 'bagup', c, town }]);
    }
    return out;
  }
  function shopDrawer(d) {
    const head = (name, color, sub) => '<div class="sdhead"><b style="color:' + (color || 'var(--text)') + '">' + name + '</b></div>' + (sub ? '<div class="muted">' + sub + '</div>' : '');
    const btn = (attrs, text, primary, off) => '<button class="btn small' + (primary ? ' primary' : '') + '" ' + attrs + (off ? ' disabled' : '') + '>' + text + '</button>';
    const forWho = (it) => { const o = Pt.members().length ? '<span class="sdfor"><button class="mstep" data-mstep="-1" aria-label="Previous member">◀</button>' + esc(V().isHero ? S.name : V().name) + '<button class="mstep" data-mstep="1" aria-label="Next member">▶</button></span>' : ''; return '<div class="sdcmp">' + swapLine(it, V()).replace(/<div class="row"><span>[^<]*<\/span>/, '<div class="row">' + o) + '</div>'; };
    let h = '';
    if (d.kind === 'gear' || d.kind === 'sell' || (d.kind === 'token' && d.o.type === 'gear')) {
      const it = d.it || d.o.item;
      h += head(esc(it.name), R.RARITIES[it.rarity].color, R.RARITIES[it.rarity].name + ' ' + R.SLOT_NAMES[it.slot] + ' · ' + propsText(it)) + forWho(it);
      if (d.kind === 'gear') h += '<div class="sdbtns">' + btn('data-shopitem="' + d.i + '"', 'Details') + btn('data-buy="' + d.i + '"', 'Buy for ' + fmt(it.price) + 'g', true, S.gold < it.price || Bg.full()) + '</div>';
      else if (d.kind === 'sell') h += '<div class="sdbtns">' + btn('data-selldetail="' + d.i + '"', 'Details') + btn('data-sellidx="' + d.i + '"', 'Sell for ' + fmt(it.value) + 'g', true, inFight() && !!posOf(it)) + '</div>';
      else h += '<div class="sdbtns">' + btn('data-tbuy="' + d.o.id + '"', d.o.sold ? 'Sold' : 'Trade 🎟 ' + d.o.price, true, d.o.sold || S.tokens < d.o.price) + '</div>';
    } else if (d.kind === 'token') {
      const o = d.o, sub = o.type === 'skip' ? 'Kept until you use it in a rest.' : o.type === 'boost' ? 'Starts now.' : o.type === 'bag' ? 'Bigger Bag of Holding.' : 'For your Bag.';
      h += head(esc(Wd.offerName(o)), '', sub) + '<div class="sdbtns">' + btn('data-tbuy="' + o.id + '"', o.sold ? 'Sold' : 'Trade 🎟 ' + o.price, true, o.sold || S.tokens < o.price) + '</div>';
    } else if (d.kind === 'potion') {
      const p = d.p;
      h += head(esc(p.name), '#d6a6ff', R.diceText(p.dice, p.bonus) + ' HP · drunk in a fight when needed · you have ' + (S.res.potions[p.key] || 0)) + '<div class="sdbtns">' + btn('data-pot="' + p.key + '" data-n="5"', '×5 · ' + fmt(p.price * 5) + 'g', false, S.gold < p.price * 5) + btn('data-pot="' + p.key + '" data-n="1"', 'Buy for ' + fmt(p.price) + 'g', true, S.gold < p.price) + '</div>';
    } else if (d.kind === 'ammo') {
      const A = R.AMMO[d.k];
      h += head(esc(A.name), '', 'A bundle of ' + R.AMMO_BUNDLE + ' · you have ' + ((S.res.ammo && S.res.ammo[d.k]) || 0) + (d.inUse ? ' · in use' : '')) + '<div class="sdbtns">' + btn('data-ammo="' + d.k + '" data-n="5"', '×5 · ' + fmt(A.price * 5) + 'g', false, S.gold < A.price * 5) + btn('data-ammo="' + d.k + '" data-n="1"', 'Buy ' + R.AMMO_BUNDLE + ' for ' + fmt(A.price) + 'g', true, S.gold < A.price) + '</div>';
    } else if (d.kind === 'food') {
      h += head('<img class="coin" src="' + SP.url('f_' + d.k, 2) + '"> ' + esc(d.F.name), '', esc(d.F.text) + ' · you have ' + (S.food[d.k] || 0) + (d.town ? '' : ' · sold in town')) + '<div class="sdbtns">' + btn('data-food="' + d.k + '" data-n="10"', '×10 · ' + fmt(d.pr * 10) + 'g', false, !d.town || S.gold < d.pr * 10) + btn('data-food="' + d.k + '" data-n="1"', 'Buy for ' + fmt(d.pr) + 'g', true, !d.town || S.gold < d.pr) + '</div>';
    } else if (d.kind === 'bagup') {
      h += head('🎒 Bigger bag', '', '+5 slots (now ' + Bg.max() + ')' + (d.town ? '' : ' · sold in town')) + '<div class="sdbtns">' + btn('data-bagup', 'Buy for ' + fmt(d.c) + 'g', true, !d.town || S.gold < d.c) + '</div>';
    }
    return '<div class="sdrawer">' + h + '</div>';
  }
  function shopPanel() {
    const modes = [['buy', 'Buy'], ['sell', 'Sell'], ['tokens', 'Tokens']];
    let h = '<div class="shead"><div class="subtabs">' + modes.map(([k, n]) => '<button data-smode="' + k + '"' + (k === shopMode ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>' +
      '<span class="swallet">' + (shopMode === 'tokens' ? '🎟 ' + S.tokens : '<img class="coin" src="' + SP.url('i_coin', 2) + '"> ' + fmt(S.gold)) + '</span></div>';
    const cats = shopMode === 'buy' ? [['all', 'All'], ['gear', 'Gear'], ['potions', 'Potions'], ['ammo', 'Ammo'], ['supplies', 'Supplies']] : shopMode === 'sell' ? [['all', 'All'], ['weapons', 'Weapons'], ['armor', 'Armor'], ['jewelry', 'Jewelry']] : [];
    if (cats.length && !cats.some(([k]) => k === shopCat)) shopCat = 'all';
    if (cats.length) h += '<div class="chips">' + cats.map(([k, n]) => '<button data-scat="' + k + '"' + (k === shopCat ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>';
    const list = shopEntries();
    if (!list.some(([k]) => k === shopSel)) shopSel = list.length ? list[0][0] : '';
    h += list.length ? '<div class="bag sgrid">' + list.map(([k, t]) => shopTile(k, t)).join('') + '</div>' : '<p class="muted">' + (shopMode === 'sell' ? 'Nothing in your bag to sell.' : 'Nothing here.') + '</p>';
    if (shopMode === 'buy' && (shopCat === 'all' || shopCat === 'gear')) h += '<div class="row"><span class="muted">' + (S.shop.items.length ? 'Gear restocks after each boss.' : 'Gear sold out. It restocks after each boss.') + '</span><button class="btn small" data-restock' + (S.gold < restockCost() ? ' disabled' : '') + '>Restock ' + fmt(restockCost()) + 'g</button></div>';
    if (shopMode === 'sell') h += '<div class="row"><span class="muted">Equipped gear is not listed.</span><button class="btn small" data-sellall>Sell all Common</button></div>';
    if (shopMode === 'tokens') h += '<p class="muted">New offers each day. Earn tokens from quests.</p>';
    const sel = list.find(([k]) => k === shopSel);
    if (sel) h += shopDrawer(sel[2]);
    return h;
  }

  function menuPanel() {
    const sell = S.settings.autoSell;
    let h = '<h3>Settings</h3>';
    h += '<div class="row"><label class="tog"><input type="checkbox" data-set="autoPotion"' + (S.settings.autoPotion ? ' checked' : '') + '> Drink potions in idle fights below 30% HP</label></div>';
    h += '<div class="row"><label class="tog"><input type="checkbox" data-set="music"' + (S.settings.music !== false ? ' checked' : '') + '> Music</label></div>';
    h += '<div class="row"><label class="tog"><input type="checkbox" data-set="sfx"' + (S.settings.sfx !== false ? ' checked' : '') + '> Sound effects</label></div>';
    h += '<div class="row"><span>Auto-sell new drops</span><select data-autosell>' +
      '<option value="-1"' + (sell === -1 ? ' selected' : '') + '>Off</option>' +
      R.RARITIES.slice(0, 3).map((r, i) => '<option value="' + i + '"' + (sell === i ? ' selected' : '') + '>' + r.name + (i ? ' and below' : '') + '</option>').join('') + '</select></div>';
    h += Sm.settingHtml();
    h += Sy.html();
    h += Rp.buttonHtml();
    h += '<h3 style="margin-top:14px">About</h3><p class="muted">Emberfall Idle — rules follow D&amp;D 5e: d20 + modifier vs AC, damage dice, six ability scores, races, levels 1-20. Your hero keeps fighting for up to 8 hours while the app is closed. Art and effects drawn with pixelfx (MIT).</p>';
    h += '<div class="row"><span class="muted">Offline progress cap</span><span>8 hours</span></div>';
    h += '<div class="row"><span class="muted">Record</span><span>' + S.stats.kills + ' kills · ' + S.stats.bosses + ' bosses · ' + S.stats.downs + ' downs</span></div>';
    h += '<button class="btn" data-reset style="margin-top:12px;border-color:#7a2a2a">Start a new hero…</button>';
    return h;
  }

  function bindPanel() {
    const p = $('panel');
    Sy.bind(p);
    Rp.bind(p);
    p.querySelectorAll('[data-asi]').forEach((b) => b.onclick = () => { const a = b.dataset.asi; asiPick[a] = (asiPick[a] || 0) + 1; renderPanel(); });
    const rs = p.querySelector('[data-asireset]'); if (rs) rs.onclick = () => { asiPick = {}; renderPanel(); };
    const ok = p.querySelector('[data-asiok]'); if (ok) ok.onclick = () => {
      // keep a record of each improvement and the level it came at (a borrowed copy of this hero counts only those
      // up to the level it fights at). old: improvements spent before this record was kept
      if (!S.asi) S.asi = { old: R.ASI_LEVELS.filter((l) => l <= S.level).length - S.pendingAsi, log: [] };
      const add = {}; for (const a in asiPick) { const v = Math.min(R.ABILITY_CAP, S.scores[a] + asiPick[a]) - S.scores[a]; if (v > 0) add[a] = v; }
      S.asi.log.push({ lv: R.ASI_LEVELS[S.asi.old + S.asi.log.length] || S.level, add });
      for (const a in asiPick) S.scores[a] = Math.min(R.ABILITY_CAP, S.scores[a] + asiPick[a]);
      asiPick = {}; S.pendingAsi--; const hpWas = stats.maxHp; recalc(); if (stats.maxHp > hpWas) S.res.hp += stats.maxHp - hpWas; dirty = true; save();
    };
    p.querySelectorAll('[data-eq]').forEach((c) => c.onclick = () => { const it = V().equip[c.dataset.eq]; if (it) itemModal(it, 'eq'); });
    p.querySelectorAll('[data-bag]').forEach((c) => c.onclick = () => { const i = +c.dataset.bag; itemModal(V().bag[i], 'bag', i); });
    p.querySelectorAll('[data-foodcard]').forEach((c) => c.onclick = () => foodCard(c.dataset.foodcard));
    p.querySelectorAll('[data-obag]').forEach((c) => c.onclick = () => { const o = partner(), i = +c.dataset.obag; if (o) itemModal(o.bag[i], 'bag', i, o); });
    p.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => { viewId = b.dataset.view; renderPanel(); });
    p.querySelectorAll('[data-mstep]').forEach((b) => b.onclick = () => stepMember(+b.dataset.mstep));
    if (!p.dataset.swipe) {
      p.dataset.swipe = '1';
      let sx = 0, sy = 0, st = 0;
      p.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
      p.addEventListener('touchend', (e) => {
        const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (tab !== 'hero' || !p.querySelector('.members') || Date.now() - st > 600 || Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
        stepMember(dx < 0 ? 1 : -1);
      }, { passive: true });
    }
    const rp = p.querySelector('[data-reapply]'); if (rp) rp.onclick = () => { const c = viewed(); if (c) reapply(c); };
    p.querySelectorAll('[data-givepot],[data-takepot],[data-vgivepot]').forEach((b) => b.onclick = () => {
      const c = b.dataset.givepot ? Pt.comp() : viewed(); if (!c) return;
      movePot(c, b.dataset.givepot || b.dataset.takepot || b.dataset.vgivepot, !b.dataset.takepot);
    });
    p.querySelectorAll('[data-potcard]').forEach((c) => c.onclick = () => potCard(c.dataset.potcard));
    // ammunition moves between you and your companion a bundle at a time
    p.querySelectorAll('[data-giveammo],[data-takeammo],[data-vgiveammo]').forEach((b) => b.onclick = () => {
      const give = !b.dataset.takeammo, k = b.dataset.giveammo || b.dataset.takeammo || b.dataset.vgiveammo, c = b.dataset.giveammo ? Pt.comp() : viewed(); if (!c) return;
      const from = give ? S.res : c.res, to = give ? c.res : S.res;
      const n = Math.min(R.AMMO_BUNDLE, (from.ammo && from.ammo[k]) || 0); if (!n) return;
      to.ammo = to.ammo || {};
      const fits = give ? Pt.bagUsed(c) < Pt.BAG_SLOTS || (to.ammo[k] || 0) % R.AMMO_BUNDLE : !Bg.full() || (to.ammo[k] || 0) % R.AMMO_BUNDLE;
      if (!fits) { toast('No room'); return; }
      from.ammo[k] -= n; to.ammo[k] = (to.ammo[k] || 0) + n; sfx('equip'); dirty = true; save();
    });
    const sa = p.querySelector('[data-sellall]'); if (sa) sa.onclick = () => {
      let g = 0; S.bag = S.bag.filter((it) => { if (it.rarity === 0) { g += it.value; return false; } return true; });
      if (g) toast('Sold commons for ' + g + 'g'); S.gold += g; dirty = true;
    };
    Bg.bind(p);
    p.querySelectorAll('[data-pot]').forEach((b) => b.onclick = () => {
      const pt = R.POTIONS.find((x) => x.key === b.dataset.pot), n = +b.dataset.n;
      if (S.gold < pt.price * n) return;
      sfx('buy'); S.gold -= pt.price * n; S.res.potions[pt.key] = (S.res.potions[pt.key] || 0) + n; dirty = true;
    });
    p.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => buyItem(+b.dataset.buy));
    p.querySelectorAll('[data-smode]').forEach((b) => b.onclick = () => { shopMode = b.dataset.smode; shopSel = ''; renderPanel(); });
    p.querySelectorAll('[data-scat]').forEach((b) => b.onclick = () => { shopCat = b.dataset.scat; shopSel = ''; renderPanel(); });
    p.querySelectorAll('[data-ssel]').forEach((b) => b.onclick = () => { shopSel = b.dataset.ssel; renderPanel(); });
    p.querySelectorAll('[data-selldetail]').forEach((b) => b.onclick = () => { const i = +b.dataset.selldetail; if (S.bag[i]) itemModal(S.bag[i], 'bag', i, HERO_VIEW); });
    p.querySelectorAll('[data-sellidx]').forEach((b) => b.onclick = () => { const i = +b.dataset.sellidx, it = S.bag[i]; if (!it) return; S.bag.splice(i, 1); S.gold += it.value; sfx('buy'); toast('Sold ' + rarSpan(it) + ' +' + fmt(it.value) + 'g'); dirty = true; save(); });
    p.querySelectorAll('[data-tbuy]').forEach((b) => b.onclick = () => { Wd.buyToken(+b.dataset.tbuy); dirty = true; });
    p.querySelectorAll('[data-ammo]').forEach((b) => b.onclick = () => {
      const k = b.dataset.ammo, n = +b.dataset.n, A = R.AMMO[k];
      if (!A || S.gold < A.price * n) return;
      sfx('buy'); S.gold -= A.price * n; S.res.ammo = S.res.ammo || {}; S.res.ammo[k] = (S.res.ammo[k] || 0) + n * R.AMMO_BUNDLE; dirty = true;
    });
    p.querySelectorAll('[data-shopitem]').forEach((b) => b.onclick = () => shopItemModal(+b.dataset.shopitem));
    const rk = p.querySelector('[data-restock]'); if (rk) rk.onclick = () => { if (S.gold >= restockCost()) { S.gold -= restockCost(); restockShop(); } };
    p.querySelectorAll('[data-set]').forEach((c) => c.onchange = () => { S.settings[c.dataset.set] = c.checked; applySound(); save(); });
    const as = p.querySelector('[data-autosell]'); if (as) as.onchange = () => { S.settings.autoSell = +as.value; save(); };
    Sm.bindSetting(p);
    const rsBtn = p.querySelector('[data-reset]'); if (rsBtn) rsBtn.onclick = () => modal('<h3>Start over?</h3><p>This deletes ' + esc(S.name) + ', all gear and gold. It cannot be undone.</p>', [
      { text: 'Keep playing', primary: true }, { text: 'Delete and start over', fn: () => { S = null; localStorage.removeItem(SAVE_KEY); location.reload(); } }]);
  }
  // wide screens (a computer): the scene as a big window with the tabs in a sidebar (layout C); phones keep the column
  const WIDE = window.matchMedia('(min-width: 1000px) and (min-height: 560px)');
  function layout() {
    const w = WIDE.matches;
    $('app').classList.toggle('wide', w);
    if (w) $('app').classList.remove('collapsed');
    FX.size();
  }
  WIDE.addEventListener('change', layout);
  layout();
  // tapping the open tab hides the panel so the scene gets the room; any tab brings it back (not on wide screens)
  function gotoTab(t) {
    if (BF.on) return;
    $('app').classList.remove('collapsed'); FX.size();
    tab = t; lastPanel = '';
    if (t === 'online') On.open();
    document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x.dataset.tab === t));
    renderPanel();
  }
  document.querySelectorAll('#tabs button').forEach((b) => b.onclick = () => {
    if (b.dataset.tab === tab && !$('app').classList.contains('collapsed') && !$('app').classList.contains('wide')) { $('app').classList.add('collapsed'); FX.size(); }
    else gotoTab(b.dataset.tab);
  });
  $('bossbtn').onclick = () => { if (S.travel.hold) askHold(); };

  // ---------- offline progress: the same fights, simulated ----------
  function offlineProgress(seconds) {
    seconds = Math.min(OFFLINE_CAP, seconds);
    if (seconds < 60) return;
    const res = S.res, base = S.lastSeen || (Date.now() - seconds * 1000);
    const out = { secs: seconds, kills: 0, xp: 0, gold: 0, items: [], sold: 0, soldGold: 0, downs: 0, levelFrom: S.level, potions: 0, steps: 0, rests: 0, goldFrom: S.gold };
    const potsBefore = R.POTIONS.reduce((a, p) => a + (res.potions[p.key] || 0), 0);
    const sim = { items: out.items };
    let t = 0, guard = 0;
    const at = () => base + t * 1000;
    while (t < seconds && guard++ < 20000) {
      if (S.rest) {
        const end = (S.rest.until - base) / 1000;
        if (end > seconds) break;
        t = Math.max(t, end); out.rests++; finishRest(true); continue;
      }
      if ((S.travel.at != null && !S.trip) || S.travel.hold) break;      // in town (not out gathering), or a boss or rare waits for you
      t += STEP_SECONDS * (stats.slow ? 2 : 1); out.steps++;
      const r = S.trip ? Gt.step(true) : Wd.rollStep(sim);
      if (r && r.back) break;
      if (!r || !r.arrived) { const ex = S.exhaust; Bg.roadStep(true); if (S.exhaust !== ex) { recalc(); out.exhaust = S.exhaust; } }
      if (r && r.fight) {
        const m = r.fight, f = C.runFight(stats, res, m, S.settings, Pt.allies());
        noteBeast(m, f.won);
        t += f.round * ROUND_SECONDS + 1.2;
        if (f.won) {
          out.kills++; S.stats.kills++;
          Wd.onKill(m, true); Pt.onWin(m);
          const xp = Math.round(m.xp * (1 + (stats.xp || 0) / 100));
          out.xp += xp; gainGold(m.gold); gainXpQuiet(xp); Pt.shareXp(xp);
          if (Math.random() < R.DROP_CHANCE) {
            const it = dropItem(m.crIndex, false);
            if (addItem(it, true) === 'kept') out.items.push(it); else { out.sold++; out.soldGold += it.value; }
          }
        }
        const fell = Pt.afterFight(true);
        if (!f.won || f.heroDown || res.hp <= 0 || fell) { if (!f.won) { out.downs++; S.stats.downs++; } res.hp = Math.max(1, res.hp); startRest('long', at(), true); continue; }
      } else if (r && r.hold) { out.held = r.hold.name; break; }
      else if (r && r.arrived) { out.arrived = Wd.here().name; break; }
      if (below() && !S.rest) startRest(C.hitDice(res, stats) > 0 ? 'short' : 'long', at(), true);
    }
    out.gold = S.gold - out.goldFrom;
    out.potions = potsBefore - R.POTIONS.reduce((a, p) => a + (res.potions[p.key] || 0), 0);
    if (out.steps || out.rests) Wd.say('While you were away: ' + out.steps + ' steps, ' + out.kills + ' monsters defeated.', 'h');
    showOffline(out);
  }
  function gainXpQuiet(n) {
    S.xp += Math.round(n * boost('xp') * Bg.xpMult() * Pt.xpMult());
    if (S.level >= R.MAX_LEVEL) return;
    const L = R.levelForXp(S.xp);
    if (L > S.level) { for (const a of R.ASI_LEVELS) if (a > S.level && a <= L) S.pendingAsi++; S.level = L; recalc(); }
  }
  function adAvailable() {
    if (window.EmberfallApp && window.EmberfallApp.adReady) return !!window.EmberfallApp.adReady();
    return /^(localhost|127\.0\.0\.1)$/.test(location.hostname);   // a stand-in "test ad" in the local browser build
  }
  function showAd(kind, cb) {
    pendingAd = cb;
    if (window.EmberfallApp && window.EmberfallApp.showAd) window.EmberfallApp.showAd(kind);
    else { toast('Test ad (browser build)…'); setTimeout(() => window.emberfallAdDone(kind, true), 1200); }
  }
  let pendingAd = null;
  window.emberfallAdDone = (kind, ok) => { const cb = pendingAd; pendingAd = null; if (cb) cb(!!ok); };

  function showOffline(o) {
    const hrs = Math.floor(o.secs / 3600), mins = Math.floor((o.secs % 3600) / 60);
    let h = '<h3>While you were away</h3><p class="muted">' + (hrs ? hrs + 'h ' : '') + mins + 'm away' + (o.secs >= OFFLINE_CAP ? ' (8 hour cap)' : '') + '</p>';
    h += '<div class="row"><span>Steps walked</span><b>' + o.steps + '</b></div>';
    if (o.rests) h += '<div class="row"><span>Rests finished</span><b>' + o.rests + '</b></div>';
    if (o.arrived) h += '<div class="row"><span>Arrived</span><b>' + esc(o.arrived) + '</b></div>';
    if (o.held) h += '<div class="row"><span>Waiting for you</span><b style="color:var(--ember2)">' + esc(o.held) + '</b></div>';
    else if (S.travel.at != null && !o.arrived) h += '<div class="row"><span>Waiting in town</span><b>' + esc(Wd.here().name) + '</b></div>';
    h += '<div class="row"><span>Monsters defeated</span><b>' + o.kills + '</b></div>';
    h += '<div class="row"><span>Experience</span><b>+' + fmt(o.xp) + '</b></div>';
    h += '<div class="row"><span>Gold</span><b>+' + fmt(o.gold) + '</b></div>';
    if (S.level > o.levelFrom) h += '<div class="row"><span>Level</span><b>' + o.levelFrom + ' → ' + S.level + '</b></div>';
    if (o.items.length) {
      const counts = R.RARITIES.map((r, i) => [r, o.items.filter((it) => it.rarity === i).length]).filter(([, n]) => n);
      h += '<div class="row"><span>Gear kept</span><span>' + counts.map(([r, n]) => '<b style="color:' + r.color + '">' + n + ' ' + r.name + '</b>').join(', ') + '</span></div>';
      const best = o.items.filter((it) => it.rarity >= 2);
      if (best.length) h += '<div class="row"><span class="muted">Best finds</span><span>' + best.slice(0, 6).map(rarSpan).join(', ') + '</span></div>';
    }
    if (o.sold) h += '<div class="row"><span>Sold (auto-sell or full bag)</span><span>' + o.sold + ' for ' + fmt(o.soldGold) + 'g</span></div>';
    if (o.potions) h += '<div class="row"><span>' + (o.potions > 0 ? 'Potions used' : 'Potions gained') + '</span><span>' + Math.abs(o.potions) + '</span></div>';   // net: found on the road minus drunk
    if (o.downs) h += '<div class="row"><span>Times dropped to 0 HP</span><span>' + o.downs + '</span></div>';
    const buttons = [{ text: 'Collect', primary: true }];
    if (adAvailable() && (o.xp || o.gold)) buttons.unshift({ text: '▶ Watch an ad: double XP & gold', fn: () => showAd('offline', (ok) => {
      if (!ok) { toast('No reward this time'); return; }
      S.gold += o.gold; gainXp(o.xp); toast('Doubled: +' + fmt(o.xp) + ' XP, +' + fmt(o.gold) + 'g'); save();
    }) });
    modal(h, buttons);
    dirty = true;
  }

  // ---------- character creation ----------
  function showCreate() {
    const el = $('create');
    let cls = 'fighter', race = 'human', sub = null, name = '', mode = 'array', rolled = null, assign = null, swapSel = null;
    const suggested = (values) => { const o = {}; R.CLASSES[cls].suggest.forEach((a, i) => o[a] = values[i]); return o; };
    const values = () => (mode === 'array' ? R.STANDARD_ARRAY.slice() : rolled.map((r) => r.total).sort((a, b) => b - a));
    let previewTimer = null;
    const previewSpec = () => {
      const st = R.startGear(cls, race), g = {};
      for (const k in st) g[k] = { base: st[k], rarity: 0 };
      const sd = race === 'dragonborn' && R.RACES.dragonborn.sub[sub];
      return { race, sub, cls, scale: sd ? sd.color : undefined, gear: g };
    };
    const drawPreview = () => {
      const c = el.querySelector('#cPreview'); if (!c) return;
      const pic = FX.portrait(previewSpec(), 2, performance.now() / 1000);
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0);
    };
    const render = () => {
      if (!assign) assign = suggested(values());
      const rc = R.RACES[race], sb = rc.sub && rc.sub[sub];
      const bonus = R.raceBonus(race, sub);
      let h = '<h1>EMBERFALL</h1><div class="sub">Create your hero</div>';
      if (Sy.on) h += '<button class="btn" data-mbload style="margin-bottom:8px">Have a hero in your Midnight Bitworks account? Sign in</button>';
      h += '<input type="text" id="cName" maxlength="16" placeholder="Hero name" value="' + esc(name) + '">';
      h += '<h3 style="margin-top:14px">Race</h3><div class="races">' + Object.keys(R.RACES).map((k) => '<button class="racecard' + (k === race ? ' sel' : '') + '" data-race="' + k + '">' + R.RACES[k].name + '</button>').join('') + '</div>';
      if (rc.sub) h += '<div class="subs">' + Object.keys(rc.sub).map((k) => '<button class="btn small' + (k === sub ? ' sel' : '') + '" data-sub="' + k + '"' + (rc.sub[k].color ? ' style="border-color:' + rc.sub[k].color + '"' : '') + '>' + rc.sub[k].name + '</button>').join('') + '</div>';
      const st = R.startGear(cls, race);
      h += '<div class="preview"><canvas id="cPreview" width="128" height="120"></canvas><div><b>' + esc(R.raceLabel(race, sub)) + ' ' + R.CLASSES[cls].name + '</b>' +
        '<p class="muted">' + esc(rc.blurb) + '</p>' + (sb && sb.blurb ? '<p class="muted">' + esc(sb.blurb) + '</p>' : '') +
        (race === 'dragonborn' && sb ? '<p class="muted">' + esc(sb.name) + ' ancestry: ' + sb.dmg + ' breath (' + sb.save.toUpperCase() + ' save), resistance to ' + sb.dmg + '.</p>' : '') +
        '<p class="muted">Starts with: ' + Object.keys(st).map((k) => k === 'weapon' ? R.WEAPONS[st[k]].name : k === 'armor' ? R.ARMOR[st[k]].name : 'Shield').join(', ') + '</p></div></div>';
      h += '<h3 style="margin-top:14px">Class</h3><div class="classes">' + Object.keys(R.CLASSES).map((k) => {
        const c = R.CLASSES[k];
        return '<button class="clscard' + (k === cls ? ' sel' : '') + '" data-cls="' + k + '"><b>' + c.name + '</b><p>' + c.blurb + '</p></button>';
      }).join('') + '</div>';
      h += '<h3 style="margin-top:14px">Ability scores</h3><p class="muted">' + (mode === 'array' ? 'Standard array 15, 14, 13, 12, 10, 8.' : 'Rolled 4d6, dropping the lowest die.') + ' Tap two scores to swap them. Race bonuses are added on top.</p>';
      h += '<div class="scores">' + R.ABILITIES.map((a) => {
        const tot = assign[a] + (bonus[a] || 0);
        return '<div class="score' + (swapSel === a ? ' sel' : '') + '" data-ab="' + a + '"><small>' + R.ABILITY_NAMES[a] + (a === R.CLASSES[cls].primary ? ' ★' : '') + '</small><b>' + tot + '</b><small>' + sign(R.mod(tot)) + (bonus[a] ? ' · ' + assign[a] + '+' + bonus[a] : '') + '</small></div>';
      }).join('') + '</div>';
      if (mode === 'roll') h += '<p class="dice">' + rolled.map((r) => '[' + r.rolls.join(', ') + '] → ' + r.total).join(' · ') + '</p>';
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="btn small' + (mode === 'array' ? ' sel' : '') + '" data-mode="array">Standard array</button>' +
        '<button class="btn small' + (mode === 'roll' ? ' sel' : '') + '" data-mode="roll">🎲 Roll 4d6' + (mode === 'roll' ? ' again' : '') + '</button></div>';
      h += '<button class="btn primary" id="cGo" style="width:100%;margin-top:18px;padding:14px">Begin the adventure</button>';
      const scrollY = el.scrollTop;
      el.innerHTML = h; el.classList.add('on'); el.scrollTop = scrollY;
      drawPreview();
      $('cName').oninput = (e) => { name = e.target.value; };
      el.querySelectorAll('[data-race]').forEach((b) => b.onclick = () => { race = b.dataset.race; sub = R.firstSub(race); render(); });
      el.querySelectorAll('[data-sub]').forEach((b) => b.onclick = () => { sub = b.dataset.sub; render(); });
      el.querySelectorAll('[data-cls]').forEach((b) => b.onclick = () => { cls = b.dataset.cls; assign = suggested(values()); swapSel = null; render(); });
      el.querySelectorAll('[data-ab]').forEach((b) => b.onclick = () => {
        const a = b.dataset.ab;
        if (!swapSel) swapSel = a;
        else { if (swapSel !== a) { const t = assign[a]; assign[a] = assign[swapSel]; assign[swapSel] = t; } swapSel = null; }
        render();
      });
      el.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => {
        mode = b.dataset.mode;
        if (mode === 'roll') rolled = R.ABILITIES.map(() => R.roll4d6());
        assign = suggested(values()); swapSel = null; render();
      });
      const ml = el.querySelector('[data-mbload]'); if (ml) ml.onclick = () => Sy.signIn();
      $('cGo').onclick = () => {
        clearInterval(previewTimer);
        S = newSave((name || '').trim() || 'Hero', cls, race, sub, Object.assign({}, assign));
        recalc(); C.longRest(S.res, stats);
        el.classList.remove('on');
        startGame(); save();
        modal('<h3>Welcome to Emberfall</h3><p>' + esc(S.name) + ' the ' + esc(R.raceLabel(race, sub)) + ' ' + R.CLASSES[cls].name + ' walks the roads on their own, rolling real dice for every step and every attack. Pick a road on the <b>Map</b>. When a boss or rare turns up, <b>you</b> choose: fight it yourself turn by turn, let your hero fight, or avoid it.</p><p class="muted">You start with 2 Potions of Healing and your class\'s gear. Gear drops from monsters; the Shop sells potions and gear for gold.</p>', [{ text: "Let's go", primary: true }]);
      };
    };
    render();
    previewTimer = setInterval(drawPreview, 1000 / 12);
  }

  // ---------- the world: zone maps and the quest board (js/world.js) ----------
  // the Midnight Bitworks account in the Android app: Google sign-in and save sync (js/sync.js)
  const Sy = window.EFSync({ save: () => save(), refresh: () => { dirty = true; }, modal: (h, b) => modal(h, b), esc });
  // bug reports and requests to Midnight Bitworks (js/report.js): the app only
  const Rp = window.EFReport({ esc, modal, toast, Sy });
  // the Online tab: hero tag and profile cards (js/online.js)
  const picCache = {};
  const On = window.EFOnline({ Sy, esc, fmt, refresh: () => { dirty = true; }, heroName: () => (S && S.name) || '',
    party: () => Pt, tab: () => tab, toast: (t) => toast(t), modal: (h, b) => modal(h, b), save: () => save(), S: () => S,
    // gold a friend sent you (their share from your borrowed hero): straight into your purse, no boosts or cuts
    addGold: (g) => { S.gold += g; dirty = true; },
    addXp: (n) => { gainXp(n, true); dirty = true; },
    say: (t) => Wd.say(t, 'h'),
    // towns a friend's hero found with someone else: onto your map
    addTowns: (list, from) => (list || []).map((t) => Wd.addShared(t, from)).filter(Boolean).map((d) => d.name),
    heroLine: (c) => (R.RACES[c.race] ? R.raceLabel(c.race, c.sub) + ' ' : '') + (R.CLASSES[c.cls] ? R.CLASSES[c.cls].name : '') + ' · level ' + c.level,
    // another hero's picture, from their card's gear (same rules as lookSpec)
    portrait: (c) => {
      if (!R.RACES[c.race] || !R.CLASSES[c.cls]) return '';
      const key = JSON.stringify([c.race, c.sub, c.cls, c.gear]);
      if (picCache[key]) return picCache[key];
      const g = {};
      for (const it of c.gear || []) g[it.slot] = { base: it.base, rarity: it.rarity };
      g.ring = g.ring1 || g.ring2;
      if (g.offhand && R.WEAPONS[g.offhand.base]) { g.offWeapon = g.offhand; delete g.offhand; }
      const sub = c.race === 'dragonborn' && R.RACES.dragonborn.sub[c.sub];
      try { return (picCache[key] = FX.portrait({ race: c.race, sub: c.sub, cls: c.cls, scale: sub ? sub.color : undefined, gear: g }, 2, 0).toDataURL()); }
      catch (e) { return ''; }
    } });
  // the Bag of Holding: space, food and exhaustion (js/bag.js)
  const Bg = window.EFBag({
    R, esc, fmt, toast, sfx, save,
    S: () => S,
    dirty: () => { dirty = true; },
    say: (t, c, cat) => Wd.say(t, c, cat),
    recalc: () => { recalc(); B.heroHpShown = Math.min(B.heroHpShown, S.res.hp); dirty = true; },
    maxHp: () => C.maxHp(stats, S.res),
    inFight: () => inFight(),
    partsStacks: () => (typeof Pt !== 'undefined' && S.guild ? Pt.partsStacks() : 0) + (typeof Sm !== 'undefined' && S.mats ? Sm.stacks() : 0),
  });
  // gathering trips out from town (js/gather.js, DESIGN-CRAFTING.md step 4)
  const Gt = window.EFGather({
    R, esc, fmt, toast, modal, sfx, save, makeMonster,
    S: () => S, stats: () => stats,
    allies: () => Pt.allies(), bagFull: () => Bg.full(), matName: (k) => Sm.matName(k),
    say: (t, c, cat) => Wd.say(t, c, cat), town: () => Wd.here(), addTime: (m) => Wd.addTime(m), timeText: () => Wd.timeText(),
    randomType: (z) => Wd.randomType(z), zoneStage: (z) => Wd.zoneStage(z), inFight: () => inFight(),
    started: () => { lastPanel = ''; dirty = true; resume(); },
  });
  const Wd = window.EFWorld({
    trip: () => Gt,
    R, C, FX, ZONES, VERSIONS, BOOK_NAMES, esc, fmt, rarSpan, toast, modal, addItem, dropItem, gainGold, gainXp, gotoTab, save,
    S: () => S, stats: () => stats, makeMonster, makeBoss, restInfo, camp, breakCamp, askHold, skipRest, adSkipRest, noteBeast, adAvailable, BAG_MAX, sfx, partyStep: (z, sim) => Pt.roadStep(z, sim), openHall: () => { hallOpen = true; tavernOpen = smithOpen = false; lastPanel = ''; dirty = true; }, openSmithy: () => { smithOpen = true; hallOpen = tavernOpen = false; lastPanel = ''; dirty = true; }, bagFull: () => Bg.full(), bagTokenUp: () => Bg.tokenUpgrade(), addFood: (k, n) => Bg.addFood(k, n), foodName: (k) => Bg.FOODS[k].name,
    dirty: () => { dirty = true; },
    openTavern: () => { tavernOpen = true; lastPanel = ''; dirty = true; },
    tavernName: () => Tv.name(),
    actDone: (z) => St.actDone(z), actName: (a) => St.actName(a), storyStep: (q, z, sim) => St.step(q, z, sim), onEvent: (z, ok, sim) => St.onEvent(z, ok, sim),
    storyKill: (m, sim) => St.kill(m, sim), storyButton: () => St.button(), storyTalk: () => St.talk(), storyHtml: () => St.html(),
    innMinutes: () => Math.round(LONG_REST_MS * Tv.innMult() / 60000),
    onQuestClaimed: (q) => { Tv.onQuestClaimed(q); Pt.onQuestClaimed(q); Sm.onQuestClaimed(q); },
    craftQ: () => Sm,
    setHp: () => { B.heroHpShown = S.res.hp; dirty = true; },
    onRoad: () => { resume(); dirty = true; },
    onHear: (id) => Pt.shareTown(id),
    onTown: (z, isNew, sim, id) => { restockShop(true); Pt.onTown(z, id); Sm.onTown(); if (isNew) Pt.shareTown(id); if (!sim) { sfx('town'); toast((isNew ? '🏘 New town: ' : '🏘 ') + esc(Wd.here().name)); enterTown(); St.arrive(id); } },
  });

  // the tavern in town (js/tavern.js)
  const Tv = window.EFTavern({
    R, ZONES, esc, fmt, rarSpan, toast, sfx, save,
    S: () => S, stats: () => stats,
    dirty: () => { dirty = true; },
    setHp: () => { B.heroHpShown = S.res.hp; dirty = true; },
    bagFull: () => Bg.full(),
    bag: () => Bg,
    askJoin: (p, rel) => Pt.tavernAsk(p, rel, S.travel.at),
    town: () => Wd.here(),
    gameDay: () => Wd.gameDay(), timeText: () => Wd.timeText(),
    askAround: (who, done) => Wd.askAround(who, done),
    closeTavern: () => { tavernOpen = false; lastPanel = ''; dirty = true; },
  }, Wd);

  // the party and the guild (js/party.js)
  const Pt = window.EFParty({
    R, C, ZONES, esc, fmt, toast, modal, sfx, save, gainGold, makeMonster,
    townCard: (id) => Wd.townCard(id),
    S: () => S,
    dirty: () => { dirty = true; },
    bagFull: () => Bg.full(),
    partyChanged: () => { FX.setAllies(Pt.sceneList()); if (!viewed()) viewId = 'hero'; dirty = true; lastHud = ''; },
    onFriendGone: (c) => On.friendGone(c),
    tavernRel: (id, n) => Tv.adjust(id, n),
    manage: (who) => { viewId = who; tab = 'hero'; heroSub = 'gear'; gotoTab('hero'); dirty = true; },
    closeHall: () => { hallOpen = false; lastPanel = ''; dirty = true; },
    town: () => Wd.here(),
    bank: () => Bk,
  }, Wd);

  // the guild bank: members only, at any guild hall (js/bank.js)
  const Bk = window.EFBank({
    R, esc, fmt, toast, sfx, save,
    S: () => S,
    dirty: () => { lastPanel = ''; dirty = true; },
    bagMax: () => Bg.max(), bagUsed: () => Bg.used(),
    matName: (k) => Sm.matName(k), foodName: (k) => Bg.FOODS[k].name,
  });

  // the Smithy: materials and salvage (js/smithy.js, DESIGN-CRAFTING.md step 1)
  const Sm = window.EFSmithy({
    R, esc, fmt, toast, modal, sfx, save, cellHtml,
    S: () => S, stats: () => stats, bagFull: () => Bg.full(),
    dirty: () => { dirty = true; },
    say: (t, c, cat) => Wd.say(t, c, cat),
    town: () => Wd.here(),
    hasSmithy: (d) => Wd.has(d, 'smithy'),
    strike: (why) => Pt.strike(why),
    close: () => { smithOpen = false; lastPanel = ''; dirty = true; },
    zoneName: (z) => ZONES[z].name,
    makeQuest: (...a) => Wd.makeQuest(...a), claim: (id) => Wd.claim(id, () => { lastPanel = ''; dirty = true; }),
  });

  // the campaign: four acts, one per zone, told in dialogue with choices (js/story.js)
  const St = window.EFStory({
    R, C, ZONES, esc, fmt, toast, modal, sfx, save, gainGold, gainXp, addItem, makeMonster, makeBoss, rarSpan,
    S: () => S, stats: () => stats,
    dirty: () => { dirty = true; },
    escort: (name, to, why, reward) => Pt.escortOffer(name, to, why, reward, false),
    modalOpen: () => $('modal').classList.contains('on'),
    busy: () => BF.on,
  }, Wd);
  // the party member the Hero tab is showing
  const HERO_VIEW = { isHero: true, get name() { return S.name; }, get equip() { return S.equip; }, get bag() { return S.bag; }, get cls() { return S.cls; }, get race() { return S.race; }, get sub() { return S.sub; }, get scores() { return S.scores; }, get stats() { return stats; }, get res() { return S.res; }, full: () => Bg.full(), recalc: () => recalc() };
  function V() {
    const c = viewed();
    return c ? memberView(c) : HERO_VIEW;
  }
  function memberView(c) {
    return { isHero: false, c, name: c.name, equip: c.equip, bag: c.bag, cls: c.cls, race: c.race, sub: c.sub, scores: c.scores, get stats() { return Pt.statsOf(c); }, res: c.res,
      full: () => Pt.bagUsed(c) >= Pt.BAG_SLOTS, recalc: () => { FX.setAllies(Pt.sceneList()); const mx = Pt.statsOf(c).maxHp; if (c.res.hp > mx) c.res.hp = mx; } };
  }
  // the party member the Hero tab shows, other than you: the NPC companion or a friend's hero
  function viewed() { return viewId === 'hero' ? null : viewId === 'comp' ? Pt.comp() : Pt.memberById(viewId); }
  // the other one for gear swaps: you and your hired companion; a friend's hero pairs with you (your bag lends them temp gear)
  const same = (a, b) => a.isHero ? !!b.isHero : !b.isHero && a.c === b.c;
  function partner() {
    if (V().isHero) { const c = Pt.comp(); return c ? memberView(c) : null; }
    return viewed() ? HERO_VIEW : null;
  }
  const isFriend = (v) => !v.isHero && v.c.src === 'friend';
  // the companion's sheet
  function compHeroPanel() {
    const c = viewed(), st = Pt.statsOf(c), mx = C.maxHp(st, c.res);
    const lvText = c.src !== 'friend' ? S.level + ' (levels with you)'
      : st.level + (c.level && c.level > st.level ? ' (they are level ' + c.level + ', held to yours)' : c.level ? ' (their level)' : ' (your level)');
    let h = '<h3>' + esc(Pt.label(c)) + '</h3><div class="row"><span class="muted">Level</span><span>' + lvText + '</span></div>';
    h += '<div class="row"><span class="muted">Hit points</span><span>' + c.res.hp + ' / ' + mx + '</span></div><div class="row"><span class="muted">Armor class</span><span>' + st.ac + '</span></div>';
    h += '<div class="row"><span class="muted">Attack</span><span>' + esc(st.weapon.name) + ' +' + st.toHit + ', ' + R.diceText(st.dice, st.dmgBonus) + (st.attacks > 1 ? ' ×' + st.attacks : '') + '</span></div>';
    if (st.offhand) h += '<div class="row"><span class="muted">Off-hand</span><span>' + esc(st.offhand.name) + ' +' + st.offhand.toHit + '</span></div>';
    if (st.ranged) { const n = (c.res.ammo && c.res.ammo[st.ranged.ammo]) || 0; h += '<div class="row"><span class="muted">Ranged</span><span>' + esc(st.ranged.name) + ' +' + st.ranged.toHit + ' · ' + (n ? n + ' ' + R.AMMO[st.ranged.ammo].name.toLowerCase() : '<span style="color:var(--bad)">no ' + R.AMMO[st.ranged.ammo].name.toLowerCase() + ': give some in their Bag tab</span>') + '</span></div>'; }
    h += '<div class="row"><span class="muted">Abilities</span><span>' + R.ABILITIES.map((a) => a.toUpperCase() + ' ' + st.scores[a]).join(' · ') + '</span></div>';
    h += '<div class="row"><span class="muted">Terms</span><span style="text-align:right">' + esc(Pt.termsText(c)) + '</span></div>';
    h += c.src === 'friend' ? '<p class="muted">A friend\'s hero: it fights with its own idle actions, in its owner\'s gear (which stays theirs). It is never above your level, and its gear and ability score improvements are held to the level it fights at. Changes its owner makes reach it at your next rest.</p>' : '<p class="muted">They fight with their own idle actions and drink their own potions. Change their gear in Gear and their bag in Bag.</p>';
    return h;
  }

  // ---------- sound ----------
  function applySound() { A.setMusic(S.settings.music !== false); A.setSfx(S.settings.sfx !== false); }
  // which theme plays: boss fights (and a boss waiting), town and rests, or the area you walk in
  function musicNow() {
    if (BF.on || B.phase === 'hold') return 'boss';
    if (S.rest || B.phase === 'town') return 'town';
    return ['meadows', 'cinder', 'crypt', 'peak'][Wd.area()] || 'meadows';
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button, .cell, select, input')) sfx('click'); }, true);

  // ---------- start + main loop ----------
  let last = 0, dailyT = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    if (S) {
      if (B.mode === 'idle') tickIdle(dt);
      dailyT += dt; if (dailyT > 5) { dailyT = 0; if (Wd.daily()) { toast('📜 New daily quests'); dirty = true; } if (Bg.buffKey() !== buffWas) { buffWas = Bg.buffKey(); recalc(); dirty = true; } if (Pt.daily()) dirty = true; St.tick(); }
      A.music(musicNow());
      draw(dt);
      hud();
      if (dirty && !BF.on) renderPanel();
    }
    requestAnimationFrame(frame);
  }
  function startGame() {
    Wd.ensure(); Bg.ensure(); Pt.ensure(); Sm.ensure(); applySound();
    recalc();
    if (!S.res.slots) C.longRest(S.res, stats);
    B.heroHpShown = S.res.hp;
    FX.size(); resume(); dirty = true;
    if (!S.shop.items.length) restockShop(true);
  }
  // closing or hiding the app: save; coming back after a while counts as time away
  document.addEventListener('visibilitychange', () => {
    if (!S) return;
    if (document.hidden) save();
    else {
      const away = (Date.now() - S.lastSeen) / 1000;
      if (away >= 60 && !BF.on && !inFight()) { offlineProgress(away); B.heroHpShown = S.res.hp; resume(); }
      S.lastSeen = Date.now();
    }
  });
  window.addEventListener('pagehide', save);
  setInterval(() => { if (S && !document.hidden) { Sm.tick(); Sm.tickJobs(); save(); } }, 15000);

  $('coinImg').src = SP.url('i_coin', 4);
  S = load();
  if (S) {
    startGame();
    const away = (Date.now() - (S.lastSeen || Date.now())) / 1000;
    if (away >= 60) { offlineProgress(away); B.heroHpShown = S.res.hp; resume(); }
  } else showCreate();
  requestAnimationFrame(frame);

  // for testing in the browser console
  // debug (browser console): EF.forceNext = 'behir' makes the next fight that monster
  window.EF = { forceNext: null, get S() { return S; }, get stats() { return stats; }, offline: (s) => offlineProgress(s), save, B, BF, forceStep: null, askHold, Pt, Wd, St, ZONES, startRest, breakCamp };
})();
