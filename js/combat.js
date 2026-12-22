// Emberfall Idle — turn-by-turn combat between the hero and one monster, on the 5e rules in rules.js.
// A fight produces a list of events (rolls, hits, saves, heals) that the screen plays back; the offline
// simulation runs the same code and ignores the events.
(function (root) {
  'use strict';
  const R = root.EFR || require('./rules.js');
  const C = {};

  // ---------- rests ----------
  // max hit points now: a specter's Life Drain lowers it until a long rest
  C.maxHp = (s, res) => Math.max(0, s.maxHp - ((res && res.drained) || 0));
  // 5e hit dice: you have one per level; a short rest spends them to heal, a long rest gives back half your total
  C.hitDice = (res, s) => (res.hdLeft === undefined ? s.level : Math.min(s.level, res.hdLeft));
  C.longRest = (res, s) => {
    res.hdLeft = Math.min(s.level, C.hitDice(res, s) + Math.max(1, Math.floor(s.level / 2)));
    res.drained = 0;
    res.hp = s.maxHp;
    res.secondWind = s.secondWind || 0;
    res.actionSurge = s.actionSurge || 0;
    res.rage = s.rageUses || 0;
    res.slots = s.slots ? s.slots.slice() : [];
    res.breath = s.breath ? 1 : 0;
    res.relentless = s.traits.relentless ? 1 : 0;
    res.rebuke = s.rebuke ? 1 : 0;
    res.fightsSinceRest = 0;
    res.tempHp = 0;   // 5e: temporary hit points end at a long rest
    return res;
  };
  // a short rest: spend hit dice (roll + CON each) until at 75% HP or out of dice; short-rest features come back.
  // returns the rolls spent, for the log
  C.shortRest = (res, s) => {
    const mx = C.maxHp(s, res), rolls = [];
    res.hdLeft = C.hitDice(res, s);
    while (res.hp < mx * 0.75 && res.hdLeft > 0) {
      const r = 1 + Math.floor(R.rng() * s.hd), got = Math.max(1, r + s.mods.con);
      res.hp = Math.min(mx, res.hp + got); res.hdLeft--; rolls.push(r);
    }
    res.secondWind = s.secondWind || 0;
    res.actionSurge = s.actionSurge || 0;
    res.breath = s.breath ? 1 : 0;
    return rolls;
  };
  C.FIGHTS_PER_LONG_REST = 10;

  C.newFight = (s, res, monster, opts) => {
    opts = opts || {};
    // Inspiration (from a rest-skip ad): advantage on your attack rolls, one fight used up each time
    const inspired = res.inspired > 0; if (inspired) res.inspired--;
    const f = {
      inspired,
      s, res, m: monster, boss: !!opts.boss, round: 1,
      raging: false, reckless: false, dodging: false, shieldUp: false,
      over: false, won: false, events: [],
      // the party: a companion (and escorts, who don't fight) beside the hero. Each has its own s, res and turn state
      allies: (opts.allies || []).map((a) => ({ key: a.key, name: a.name, s: a.s, res: a.res, noAct: !!a.noAct, weight: a.weight || 1, st: {} })),
    };
    // ranged or melee, chosen once for the fight by what does more against this monster (the user's pick 2026-12-22).
    // opts.manual: the hero picks each action (boss fights: Attack or Shoot)
    f.ranged = !opts.manual && C.prefersRanged(s, res, monster);
    for (const a of f.allies) a.st.ranged = !a.noAct && C.prefersRanged(a.s, a.res, monster);
    // 5e initiative: everyone who fights rolls d20 + DEX once; the order holds for the whole fight.
    // Ties: the higher DEX goes first; party before monster; the hero before companions.
    const mDex = monster.dex == null ? 1 : monster.dex;
    const order = [{ key: 'hero', name: 'you', dex: s.mods.dex, init: R.d20(0, s.traits.lucky).natural + s.mods.dex, side: 0 }];
    for (const a of f.allies) if (!a.noAct) order.push({ key: a.key, name: a.name, dex: a.s.mods.dex, init: R.d20(0, a.s.traits && a.s.traits.lucky).natural + a.s.mods.dex, side: 1 });
    order.push({ key: 'monster', name: monster.name, dex: mDex, init: R.d20(0).natural + mDex, side: 2 });
    order.sort((a, b) => b.init - a.init || b.dex - a.dex || (a.side === 2) - (b.side === 2) || a.side - b.side);
    f.order = order; f.turn = 0;
    f.heroInit = order.find((o) => o.key === 'hero').init; f.monInit = order.find((o) => o.key === 'monster').init;
    f.heroFirst = order.findIndex((o) => o.key === 'hero') < order.findIndex((o) => o.key === 'monster');
    C.skipDown(f);
    return f;
  };
  // the turn order as text, e.g. "Mira 17, you 14, Goblin 12, Yara 9"
  C.orderText = (f) => f.order.map((o) => o.name + ' ' + o.init).join(', ');
  // whose turn it is now: 'hero', 'monster' or an ally's key
  C.whoseTurn = (f) => f.order[f.turn].key;
  C.turnName = (f) => f.order[f.turn].name;
  // play the current fighter's turn and move to the next; the round goes up when the order comes round again.
  // choice: the hero's choice (on the hero's turn); allySettings: companions' idle settings; monOpts: monster options
  C.takeTurn = (f, choice, allySettings, monOpts) => {
    const key = C.whoseTurn(f);
    if (key === 'hero') {
      if (f.res.hp > 0) oneTurn(f, choice || C.idleChoice(f, allySettings));
      else if (f.allies.length) ev(f, { t: 'note', who: 'hero', text: 'You are down; your party fights on' });
      settle(f);
    } else if (key === 'monster') C.monsterTurn(f, monOpts);
    else {
      const a = f.allies.find((x) => x.key === key);
      if (a && up(a) && !f.over && !f.m.dead) {
        asAlly(f, a, () => { oneTurn(f, C.idleChoice(f, allySettings || { autoPotion: true })); });
        settle(f);
      }
    }
    if (f.over && f.won && !f.ammoBack) recoverAmmo(f);
    if (++f.turn >= f.order.length) { f.turn = 0; f.round++; }
    C.skipDown(f);
    return key;
  };
  // ---------- ranged weapons ----------
  const hasAmmo = (s, res) => !!s.ranged && !!res.ammo && res.ammo[s.ranged.ammo] > 0;
  C.hasAmmo = hasAmmo;
  // the chance to hit and the damage after resistances, on average
  function expHit(a, m, type, magic) {
    let p = Math.max(0.05, Math.min(0.95, (21 - (m.ac - a.toHit)) / 20));
    if (a.adv > 0) p = 1 - (1 - p) * (1 - p); else if (a.adv < 0) p *= p;
    return { p, dmg: p * R.avgDice(a.dice.concat(a.extraDice || []), a.dmgBonus) * R.monsterTakes(m, 100, type, magic).n / 100 };
  }
  function rangedAttack(s) {
    const r = s.ranged;
    const a = { toHit: r.toHit, dice: r.dice.slice(), dmgBonus: r.dmgBonus, critMin: s.critMin, adv: 0, extraDice: r.fireDice ? [[r.fireDice, 6]] : [], extraCritDice: 0, lucky: !!s.traits.lucky };
    let adv = s.cls === 'rogue' ? 1 : 0;                  // Steady Aim (no off-hand attack while shooting)
    if (r.heavyDisadv) adv -= 1;
    a.adv = Math.max(-1, Math.min(1, adv));
    return a;
  }
  // average damage a turn, melee or ranged, against this monster
  C.turnDamage = (s, res, m, ranged) => {
    if (ranged) {
      const a = rangedAttack(s), r = s.ranged, e = expHit(a, m, r.type, r.magic);
      return e.dmg * r.attacks + (r.sneakDice && a.adv > 0 ? (1 - Math.pow(1 - e.p, r.attacks)) * r.sneakDice * 3.5 : 0);
    }
    if (s.cantrips) {
      let best = 0;
      for (const c of s.cantrips) best = Math.max(best, expHit({ toHit: s.toHit, dice: [[s.dice[0][0], c.die]], dmgBonus: s.dmgBonus, adv: 0 }, m, c.type, true).dmg);
      return best;
    }
    const a = R.heroAttack(s, { raging: s.cls === 'barbarian' && (res.rage > 0), reckless: !!s.reckless });
    const e = expHit(a, m, s.weapon.type, s.magicWeapon);
    let t = e.dmg * s.attacks;
    if (s.sneakDice && a.adv > 0) t += (1 - Math.pow(1 - e.p, s.attacks)) * s.sneakDice * 3.5;
    if (s.offhand) t += expHit({ toHit: s.offhand.toHit, dice: s.offhand.dice, dmgBonus: s.offhand.dmgBonus, extraDice: s.offhand.fireDice ? [[s.offhand.fireDice, 6]] : [], adv: 0 }, m, s.offhand.type, s.offhand.magic).dmg;
    return t;
  };
  C.prefersRanged = (s, res, m) => hasAmmo(s, res) && C.turnDamage(s, res, m, true) > C.turnDamage(s, res, m, false);
  // after a won fight: half the ammunition spent is found again (5e)
  function recoverAmmo(f) {
    f.ammoBack = true;
    const back = (spent, res, who) => {
      if (!spent) return;
      for (const k in spent) {
        const n = Math.floor(spent[k] / 2); if (!n) continue;
        res.ammo[k] = (res.ammo[k] || 0) + n;
        ev(f, { t: 'note', who: 'hero', kind: 'ammo', text: who + ' ' + n + ' ' + R.AMMO[k].name.toLowerCase() + ' back (of ' + spent[k] + ')' });
      }
    };
    back(f.spent, f.res, 'You pick');
    for (const a of f.allies) back(a.st.spent, a.res, a.name + ' picks');
  }
  // skip over companions who are down (they have no turn to show)
  C.skipDown = (f) => {
    for (let i = 0; i < f.order.length; i++) {
      const k = C.whoseTurn(f);
      if (k === 'hero' || k === 'monster') return;
      const a = f.allies.find((x) => x.key === k);
      if (a && up(a)) return;
      if (++f.turn >= f.order.length) { f.turn = 0; f.round++; }
    }
  };
  // the per-fighter turn state that lives on the fight object
  const ACTOR_STATE = ['raging', 'reckless', 'dodging', 'shieldUp', 'held', 'stunned', 'stunWhy', 'frightened', 'inspired', 'ranged', 'spent'];
  const up = (a) => a.res.hp > 0;
  // run fn as if this ally were the hero: the same rules, its own numbers; its events are tagged with its key
  function asAlly(f, a, fn) {
    const keep = { s: f.s, res: f.res, heroDown: f.heroDown }, st = {};
    for (const k of ACTOR_STATE) { st[k] = f[k]; f[k] = a.st[k]; }
    f.s = a.s; f.res = a.res;
    const from = f.events.length;
    try { fn(); } finally {
      for (let i = from; i < f.events.length; i++) {
        const e = f.events[i]; e.actor = a.key; e.actorName = a.name;
        if (e.t === 'down') { e.t = 'allyDown'; e.text = a.name + (a.noAct ? ' is badly hurt and can\'t go on' : ' drops to 0 hit points'); }
      }
      for (const k of ACTOR_STATE) { a.st[k] = f[k]; f[k] = st[k]; }
      f.s = keep.s; f.res = keep.res; f.heroDown = keep.heroDown;
    }
  }
  // with a party the fight goes on while the hero or a fighting companion is still up
  function partyUp(f) { return f.res.hp > 0 || f.allies.some((a) => !a.noAct && up(a)); }
  function settle(f) {
    if (f.m.dead) { f.over = true; f.won = true; }
    else if (f.over && !f.won && f.allies.length && partyUp(f)) f.over = false;
    if (f.res.hp <= 0) f.heroDown = true;
  }

  const ev = (f, e) => { f.events.push(e); return e; };

  // damage to the monster, after its resistances; returns what it took
  function hurtMonster(f, n, type, magic, crit) {
    const m = f.m, t = R.monsterTakes(m, n, type, magic);
    m.hp = Math.max(0, m.hp - t.n);
    // Ochre Jelly: slashing or lightning splits it, once; the second half fights on after the first dies
    if (m.split && !m.didSplit && t.n > 0 && m.hp >= 10 && (type === 'slashing' || type === 'lightning')) {
      m.didSplit = true;
      const half = Math.floor(m.hp / 2); m.hp -= half; m.pending = half;
      ev(f, { t: 'note', who: 'monster', kind: 'split', hp: m.hp, text: m.name + ' splits in two! (' + m.hp + ' HP now, ' + half + ' HP waiting)' });
    }
    if (m.hp <= 0 && m.fortitude && t.n > 0 && type !== 'radiant' && !crit) {
      // Zombie: Undead Fortitude, CON save DC 5 + the damage
      const sv = R.d20(0).natural + m.save, dc = 5 + t.n;
      if (sv >= dc) { m.hp = 1; ev(f, { t: 'note', who: 'monster', kind: 'fortitude', hp: 1, text: 'Undead Fortitude: its CON save ' + sv + ' vs DC ' + dc + ', it stays up at 1 HP' }); }
      else ev(f, { t: 'note', who: 'monster', text: 'Undead Fortitude: its CON save ' + sv + ' vs DC ' + dc + ', fails' });
    }
    if (m.hp <= 0 && m.pending) {
      m.hp = m.maxHp = m.pending; m.pending = 0;
      ev(f, { t: 'note', who: 'monster', kind: 'revive', hp: m.hp, text: 'The other half of ' + m.name + ' comes at you (' + m.hp + ' HP)' });
    }
    if (m.hp <= 0) m.dead = true;
    return t;
  }
  // damage to the hero, after resistances (Rage: physical; race: its own list); Relentless Endurance may save them
  function hurtHero(f, n, type) {
    const { s, res } = f;
    const notes = [];
    if (n && f.raging && R.PHYSICAL.indexOf(type) >= 0) { n = Math.floor(n / 2); notes.push('rage halves it'); }
    else if (n && s.traits.resist.indexOf(type) >= 0) { n = Math.floor(n / 2); notes.push('resistant to ' + type); }
    if (n && res.tempHp > 0) { const soak = Math.min(res.tempHp, n); res.tempHp -= soak; n -= soak; notes.push(soak + ' temp HP soaks it'); }
    res.hp = Math.max(0, res.hp - n);
    if (res.hp <= 0 && res.relentless > 0) {
      res.relentless--; res.hp = 1;
      ev(f, { t: 'buff', who: 'hero', label: 'Relentless!', text: 'Relentless Endurance: you drop to 1 HP instead of 0' });
    }
    return { n, notes };
  }
  // a saving throw: monster effect against the hero. Returns {total, ok, rolls, adv}
  function heroSaves(f, ab, dc, dmgType, magic) {
    const { s } = f;
    let adv = 0;
    if (s.traits.cunning && magic && ['int', 'wis', 'cha'].indexOf(ab) >= 0) adv = 1;
    if (s.traits.poisonRes && dmgType === 'poison') adv = 1;
    if (s.exhausted3) adv -= 1;   // 5e exhaustion 3: disadvantage on saving throws
    const r = R.d20(adv, s.traits.lucky);
    const total = r.natural + R.heroSave(s, ab);
    return { total, ok: total >= dc, rolls: r.rolls, natural: r.natural, adv };
  }

  // the monster is dead: a gas spore bursts first; the hero may drop from it even though the fight is won
  function killed(f) {
    const { m, res } = f;
    f.over = true; f.won = true;
    const b = m.deathBurst;
    if (b) {
      const r = R.roll(b.dice[0][0], b.dice[0][1]);
      const sv = heroSaves(f, b.save, m.dc, b.dmg, false);
      const hurt = hurtHero(f, sv.ok ? Math.floor(r.total / 2) : r.total, b.dmg);
      ev(f, { t: 'special', who: 'monster', kind: 'burst', label: b.name, dmgType: b.dmg, dmg: hurt.n, save: sv,
        text: m.name + ' bursts: ' + R.diceText(b.dice, 0) + ' = ' + r.total + ' ' + b.dmg + '. Your ' + b.save.toUpperCase() + ' save ' + (sv.adv ? '(advantage) ' : '') + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': half' : ': full') + (hurt.notes.length ? ', ' + hurt.notes.join(', ') : '') + ' → ' + hurt.n });
    }
    ev(f, { t: 'kill' });
    if (res.hp <= 0) { f.heroDown = true; ev(f, { t: 'down' }); }
  }

  // a STR check to break out of whatever holds you
  function escapeCheck(f) {
    const { s, m } = f, c = R.d20(0, s.traits.lucky), total = c.natural + s.mods.str;
    if (total >= m.dc) { ev(f, { t: 'note', who: 'hero', kind: 'free', text: 'STR check ' + total + ' vs DC ' + m.dc + ': you break free of ' + f.held.what }); f.held = null; }
    else ev(f, { t: 'note', who: 'hero', text: 'STR check ' + total + ' vs DC ' + m.dc + ': still held' });
  }
  const HOLDS = {
    grapple: { label: 'Constrict', what: 'the coils', escape: true, disadv: false, text: 'you are held in its coils' },
    engulf: { label: 'Engulfed', what: 'the cube', escape: true, disadv: true, text: 'you are engulfed: acid each turn, your attacks at disadvantage' },
    swallow: { label: 'Swallowed', what: 'its gullet', escape: false, disadv: true, text: 'you are swallowed: acid each turn, your attacks at disadvantage, until it dies' },
    drain: { label: 'Blood Drain', what: 'the stirge', escape: true, disadv: false, onMonsterTurn: true, text: 'it latches on and starts to drink' },
  };
  function hold(f, type, sp) {
    const H = HOLDS[type];
    f.held = { type, label: H.label, what: H.what, escape: H.escape, disadv: H.disadv, onMonsterTurn: !!H.onMonsterTurn, dice: sp.dice, dmgType: sp.dmg, drained: 0, cap: sp.cap || 0 };
    return H.text;
  }

  // ---------- the hero's turn ----------
  // choice: {action: 'attack'|'surgeAttack'|'magicMissile'|'scorchingRay'|'fireball'|'cantrip'|'breath'|'potion'|'dodge',
  //          bonus: 'secondWind'|'rage'|null, potion, reckless}
  function oneTurn(f, choice) {
    const { s, res, m } = f;
    f.dodging = false; f.shieldUp = false;
    if (f.held && !f.held.onMonsterTurn) {
      // held: constricted, engulfed or swallowed. It hurts at the start of your turn; then a STR check to get out, if there is one
      const g = f.held, r = R.roll(g.dice[0][0], g.dice[0][1]);
      const hurt = hurtHero(f, r.total, g.dmgType);
      ev(f, { t: 'special', who: 'monster', kind: 'hold', label: g.label, dmgType: g.dmgType, dmg: hurt.n, hit: true,
        text: g.label + ': ' + R.diceText(g.dice, 0) + ' = ' + r.total + ' ' + g.dmgType + (hurt.notes.length ? ', ' + hurt.notes.join(', ') : '') + ' → ' + hurt.n });
      if (res.hp <= 0) { f.over = true; f.won = false; ev(f, { t: 'down' }); return; }
      if (g.escape) escapeCheck(f);
    } else if (f.held && f.held.escape) escapeCheck(f);
    if (f.stunned) {
      f.stunned = false;
      ev(f, { t: 'note', who: 'hero', kind: 'stunned', text: (f.stunWhy || 'Stunned') + ': you lose this turn' });
      return;
    }
    let bonusUsed = false;
    if (choice.bonus === 'secondWind' && res.secondWind > 0) {
      res.secondWind--; bonusUsed = true;
      const r = R.roll(1, 10); const amt = r.total + s.level;
      res.hp = Math.min(C.maxHp(s, res), res.hp + amt);
      ev(f, { t: 'heal', who: 'hero', amt, label: 'Second Wind', text: 'Second Wind: 1d10+' + s.level + ' = ' + amt, rolls: r.rolls });
    }
    if (choice.bonus === 'rage' && res.rage > 0 && !f.raging) {
      res.rage--; f.raging = true; bonusUsed = true;
      ev(f, { t: 'buff', who: 'hero', label: 'RAGE!', fx: 'rage', text: 'Rage: +' + s.rageDmg + ' damage on STR attacks, physical damage halved' });
    }
    if (s.cls === 'barbarian') f.reckless = !!choice.reckless && s.reckless;
    const act = choice.action;
    if (act === 'attack' || act === 'surgeAttack' || act === 'shoot') {
      const shoot = act === 'shoot' || f.ranged;
      const shot = doAttacks(f, shoot && hasAmmo(s, res));
      if (act === 'surgeAttack' && res.actionSurge > 0 && !m.dead) {
        res.actionSurge--;
        ev(f, { t: 'buff', who: 'hero', label: 'Action Surge!', text: 'Action Surge: another action' });
        doAttacks(f, shoot && hasAmmo(s, res));
      }
      if (s.offhand && !s.cantrips && !bonusUsed && !shot && !m.dead) offAttack(f);
    } else if (act === 'potion') {
      const p = R.POTIONS.find((x) => x.key === choice.potion);
      if (p && (res.potions[p.key] || 0) > 0) {
        res.potions[p.key]--;
        const r = R.roll(p.dice[0][0], p.dice[0][1]); const amt = r.total + p.bonus;
        res.hp = Math.min(C.maxHp(s, res), res.hp + amt);
        ev(f, { t: 'heal', who: 'hero', amt, label: p.name, fx: 'potion', text: p.name + ': ' + R.diceText(p.dice, p.bonus) + ' = ' + amt, rolls: r.rolls });
      }
    } else if (act === 'dodge') {
      f.dodging = true;
      ev(f, { t: 'buff', who: 'hero', label: 'Dodge', text: 'Dodge: attacks against you have disadvantage' });
    } else if (act === 'cantrip' && s.cantrip) {
      const a = { toHit: s.cantrip.toHit, dice: s.cantrip.dice, dmgBonus: 0, critMin: 20, adv: 0, lucky: !!s.traits.lucky };
      const r = R.attack(a, m.ac);
      const e = ev(f, { t: 'attack', who: 'hero', res: r, ac: m.ac, label: 'Fire Bolt', fx: 'firebolt', spell: true });
      if (r.hit) e.took = hurtMonster(f, r.dmg, 'fire', true);
    } else if (act === 'breath' && s.breath && res.breath > 0) {
      res.breath--;
      const b = s.breath; const r = R.roll(b.dice[0][0], b.dice[0][1]);
      const save = R.d20(0).natural + m.save; const ok = save >= b.dc;
      const dmg = ok ? Math.floor(r.total / 2) : r.total;
      const took = hurtMonster(f, dmg, b.dmg, true);
      ev(f, { t: 'spell', who: 'hero', label: 'Breath Weapon', fx: 'breath', dmgType: b.dmg, rolls: r.rolls, dmg: took.n,
        text: 'Breath Weapon (' + b.dmg + '): ' + R.diceText(b.dice, 0) + ' = ' + r.total + '. Its ' + b.save.toUpperCase() + ' save ' + save + ' vs DC ' + b.dc + (ok ? ': half' : ': full') + (took.note ? ' (' + took.note + ')' : '') + ' → ' + took.n });
    } else if (act === 'magicMissile') {
      const lvl = useSlot(res, 1);
      if (lvl) {
        const darts = 2 + lvl; let total = 0; const rolls = [];
        for (let i = 0; i < darts; i++) { const r = R.d(4); rolls.push(r); total += r + 1; }
        const took = hurtMonster(f, total, 'force', true);
        ev(f, { t: 'spell', who: 'hero', label: 'Magic Missile', fx: 'missiles', text: 'Magic Missile (slot ' + lvl + '): ' + darts + ' darts of 1d4+1 = ' + total, rolls, dmg: took.n });
      }
    } else if (act === 'scorchingRay') {
      const lvl = useSlot(res, 2);
      if (lvl) {
        const rays = 1 + lvl;
        ev(f, { t: 'spell', who: 'hero', label: 'Scorching Ray', text: 'Scorching Ray (slot ' + lvl + '): ' + rays + ' rays' });
        for (let i = 0; i < rays && !m.dead; i++) {
          const a = { toHit: s.toHit, dice: [[2, 6]], dmgBonus: 0, critMin: 20, adv: 0, lucky: !!s.traits.lucky };
          const r = R.attack(a, m.ac);
          const e = ev(f, { t: 'attack', who: 'hero', res: r, ac: m.ac, label: 'Ray', fx: 'ray', spell: true });
          if (r.hit) e.took = hurtMonster(f, r.dmg, 'fire', true);
        }
      }
    } else if (act === 'fireball') {
      const lvl = useSlot(res, 3);
      if (lvl) {
        const n = 5 + lvl; const r = R.roll(n, 6);
        const save = R.d20(0).natural + m.save;
        const ok = save >= s.spellDC;
        const took = hurtMonster(f, ok ? Math.floor(r.total / 2) : r.total, 'fire', true);
        ev(f, { t: 'spell', who: 'hero', label: 'Fireball', fx: 'fireball', rolls: r.rolls, dmg: took.n,
          text: 'Fireball (slot ' + lvl + '): ' + n + 'd6 = ' + r.total + '. Its DEX save ' + save + ' vs DC ' + s.spellDC + (ok ? ': half' : ': full') + (took.note ? ' (' + took.note + ')' : '') + ' → ' + took.n });
      }
    }
    if (m.dead) killed(f);
  }

  // returns true if it shot (ranged); out of ammunition part way, the rest of the attacks are melee
  function doAttacks(f, ranged, count) {
    const { s, m, res } = f;
    let sneakUsed = false;
    if (ranged) {
      const r = s.ranged, k = r.ammo;
      let i = 0;
      for (; i < r.attacks && !m.dead; i++) {
        if (!(res.ammo[k] > 0)) { ev(f, { t: 'note', who: 'hero', kind: 'ammo', text: 'Out of ' + R.AMMO[k].name.toLowerCase() + ': back to ' + (s.cantrips ? 'spells' : s.weapon.name) }); f.ranged = false; break; }
        res.ammo[k]--; f.spent = f.spent || {}; f.spent[k] = (f.spent[k] || 0) + 1;
        const a = rangedAttack(s);
        if (f.inspired) a.adv = Math.sign(a.adv + 1);
        if ((f.held && f.held.disadv) || f.frightened || s.exhausted3) a.adv = Math.sign(a.adv - 1);
        const sneak = r.sneakDice && !sneakUsed && a.adv > 0;
        if (sneak) a.extraDice.push([r.sneakDice, 6]);
        const rr = R.attack(a, m.ac);
        if (rr.hit && sneak) { sneakUsed = true; rr.sneak = true; }
        const e = ev(f, { t: 'attack', who: 'hero', res: rr, ac: m.ac, label: r.name, fx: r.thrown ? 'throw' : 'arrow', weapon: r.key, ranged: true, dmgType: r.type });
        if (rr.hit) e.took = hurtMonster(f, rr.dmg, r.type, r.magic, rr.crit);
      }
      if (i < r.attacks && !m.dead && !r.loading) doAttacks(f, false, r.attacks - i);
      return true;
    }
    let label = s.weapon.name, fx = s.cls === 'wizard' ? 'firebolt' : 'melee', type = s.weapon.type;
    if (s.cantrips) {
      // the cantrip that does most against this monster
      let best = null, bestV = -1;
      for (const c of s.cantrips) {
        const t = R.monsterTakes(m, 100, c.type, true).n * (c.die + 1);
        if (t > bestV) { bestV = t; best = c; }
      }
      label = best.name; fx = best.fx; type = best.type;
    }
    for (let i = 0; i < (count || s.attacks) && !m.dead; i++) {
      const a = R.heroAttack(s, f);
      if (f.inspired) a.adv = Math.sign((a.adv || 0) + 1);
      if ((f.held && f.held.disadv) || f.frightened || s.exhausted3) a.adv = Math.sign((a.adv || 0) - 1);
      if (s.cantrips) a.dice = [[a.dice[0][0], s.cantrips.find((c) => c.name === label).die]];
      const sneak = s.cls === 'rogue' && s.sneakDice && !sneakUsed && a.adv > 0;
      if (sneak) a.extraDice.push([s.sneakDice, 6]);
      const r = R.attack(a, m.ac);
      if (r.hit && sneak) { sneakUsed = true; r.sneak = true; }
      const e = ev(f, { t: 'attack', who: 'hero', res: r, ac: m.ac, label, fx, weapon: s.weapon.key, spell: s.cls === 'wizard', dmgType: type });
      if (r.hit) {
        e.took = hurtMonster(f, r.dmg, type, s.cls === 'wizard' || s.magicWeapon, r.crit);
      }
    }
  }
  // two-weapon fighting: the off-hand weapon's one attack, a bonus action
  function offAttack(f) {
    const { s, m } = f, o = s.offhand;
    const a = { toHit: o.toHit, dice: o.dice.slice(), dmgBonus: o.dmgBonus, critMin: s.critMin, adv: 0, extraDice: o.fireDice ? [[o.fireDice, 6]] : [], extraCritDice: 0, lucky: !!s.traits.lucky };
    if (s.cls === 'barbarian') {
      if (f.raging && o.atkAbility === 'str') a.dmgBonus += s.rageDmg;
      if (f.reckless && o.atkAbility === 'str') a.adv = 1;
      a.extraCritDice += s.brutal;
    }
    if (s.traits.savage) a.extraCritDice += 1;
    if (s.heavyDisadv) a.adv -= 1;
    if (f.inspired) a.adv = Math.sign(a.adv + 1);
    if ((f.held && f.held.disadv) || f.frightened || s.exhausted3) a.adv = Math.sign(a.adv - 1);
    a.adv = Math.max(-1, Math.min(1, a.adv));
    const r = R.attack(a, m.ac);
    const e = ev(f, { t: 'attack', who: 'hero', res: r, ac: m.ac, label: o.name + ' (off-hand)', fx: 'melee', weapon: o.key, dmgType: o.type });
    if (r.hit) e.took = hurtMonster(f, r.dmg, o.type, o.magic, r.crit);
  }
  function useSlot(res, min) {
    for (let l = min; l <= res.slots.length; l++) if (res.slots[l - 1] > 0) { res.slots[l - 1]--; return l; }
    return 0;
  }
  C.hasSlot = (res, min) => { for (let l = min; l <= (res.slots || []).length; l++) if (res.slots[l - 1] > 0) return true; return false; };

  // ---------- the monster's turn ----------
  // opts.autoShield: a wizard casts Shield (1st-level slot) when +5 AC turns a hit into a miss
  // the monster picks who to attack: the hero, a companion, or an escort (escorts less often)
  C.monsterTurn = (f, opts) => {
    const pool = [{ key: 'hero', w: f.res.hp > 0 ? 3 : 0 }].concat(f.allies.map((a) => ({ key: a.key, a, w: up(a) ? (a.noAct ? 1 : 2) * a.weight : 0 })));
    let r = R.rng() * pool.reduce((t, p) => t + p.w, 0), pickd = pool[0];
    for (const p of pool) { if (p.w <= 0) continue; pickd = p; if ((r -= p.w) < 0) break; }
    if (!pickd.a) { monTurn(f, opts); settle(f); return; }
    const a = pickd.a;
    asAlly(f, a, () => {
      monTurn(f, Object.assign({}, opts, { autoShield: true }));
    });
    settle(f);
  };
  function monTurn(f, opts) {
    opts = opts || {};
    const { s, res, m } = f;
    // a used special recharges on a d6
    if (m.special && !m.special.charged) {
      const r = R.d(6);
      if (r >= m.special.recharge) { m.special.charged = true; ev(f, { t: 'note', who: 'monster', text: m.name + "'s " + m.special.name + ' recharges (d6: ' + r + ')' }); }
    }
    f.frightened = false;  // fear from its last turn has passed with your turn
    if (f.held && f.held.onMonsterTurn) {
      // Blood Drain: a latched stirge drinks instead of attacking, until it is full
      const g = f.held, r = R.roll(g.dice[0][0], g.dice[0][1]);
      const hurt = hurtHero(f, r.total, g.dmgType);
      g.drained += hurt.n;
      ev(f, { t: 'special', who: 'monster', kind: 'hold', label: g.label, dmgType: g.dmgType, dmg: hurt.n, hit: true,
        text: m.name + ' drinks: ' + R.diceText(g.dice, 0) + ' = ' + r.total + ' → ' + hurt.n + ' (' + g.drained + ' / ' + g.cap + ')' });
      afterHeroHurt(f, hurt.n);
      if (g.drained >= g.cap && res.hp > 0) { f.held = null; ev(f, { t: 'note', who: 'monster', kind: 'free', text: m.name + ' is full and lets go' }); }
    } else if (m.special && m.special.charged && !(f.held && HOLDS[m.special.type]) && (f.round > 1 || !f.heroFirst || R.rng() < 0.5)) {
      const sp = m.special; sp.charged = false;
      if (sp.type === 'engulf') {
        // no attack roll: a DEX save to step aside
        const sv = heroSaves(f, 'dex', m.dc, sp.dmg, false);
        let text = m.name + ' uses ' + sp.name + '. Your DEX save ' + sv.total + ' vs DC ' + m.dc, total = 0;
        if (sv.ok) text += ': you dodge aside';
        else {
          const r = R.roll(sp.dice[0][0], sp.dice[0][1]), hurt = hurtHero(f, r.total, sp.dmg); total = hurt.n;
          text += ': ' + hold(f, 'engulf', sp) + '. ' + R.diceText(sp.dice, 0) + ' = ' + r.total + ' ' + sp.dmg + ' → ' + hurt.n;
        }
        ev(f, { t: 'special', who: 'monster', kind: 'engulf', label: sp.name, dmgType: sp.dmg, dmg: total, hit: !sv.ok, text });
        afterHeroHurt(f, total);
      } else if (sp.type === 'wail') {
        // Banshee: once a fight; a failed CON save takes it all, a success none
        const sv = heroSaves(f, 'con', m.dc, sp.dmg, true);
        const r = R.roll(sp.dice[0][0], sp.dice[0][1]), hurt = sv.ok ? { n: 0, notes: [] } : hurtHero(f, r.total, sp.dmg);
        ev(f, { t: 'special', who: 'monster', kind: 'wail', label: sp.name, dmgType: sp.dmg, dmg: hurt.n, hit: !sv.ok, save: sv,
          text: m.name + ' wails! Your CON save ' + (sv.adv ? '(advantage) ' : '') + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': you hold firm' : ': ' + R.diceText(sp.dice, 0) + ' = ' + r.total + ' psychic' + (hurt.notes.length ? ', ' + hurt.notes.join(', ') : '') + ' → ' + hurt.n) });
        afterHeroHurt(f, hurt.n);
      } else if (sp.type === 'ray') {
        // Gazer: one eye ray, picked at random
        const ray = ['daze', 'fear', 'frost'][Math.floor(R.rng() * 3)];
        let text = m.name + ' fires its ', total = 0, hit = false, dmgType = 'psychic';
        if (ray === 'frost') {
          dmgType = 'cold';
          const sv = heroSaves(f, 'dex', m.dc, 'cold', true), r = R.roll(sp.dice[0][0], sp.dice[0][1]);
          const hurt = hurtHero(f, sv.ok ? Math.floor(r.total / 2) : r.total, 'cold'); total = hurt.n; hit = true;
          text += 'Frost Ray: ' + R.diceText(sp.dice, 0) + ' = ' + r.total + ' cold. Your DEX save ' + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': half' : ': full') + ' → ' + hurt.n;
        } else {
          const sv = heroSaves(f, 'wis', m.dc, 'psychic', true);
          hit = !sv.ok;
          if (ray === 'daze') { if (!sv.ok) { f.stunned = true; f.stunWhy = 'Dazed'; } text += 'Dazing Ray. Your WIS save ' + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': you shake it off' : ': dazed, you lose your next turn'); }
          else { if (!sv.ok) f.frightened = 'next'; text += 'Fear Ray. Your WIS save ' + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': you hold firm' : ': frightened, your next attacks at disadvantage'); }
        }
        ev(f, { t: 'special', who: 'monster', kind: 'ray', ray, label: sp.name, dmgType, dmg: total, hit, stun: ray === 'daze' && hit, text });
        afterHeroHurt(f, total);
      } else if (sp.type === 'stun') {
        const sv = heroSaves(f, sp.save, m.dc, sp.dmg, sp.magic);
        if (!sv.ok) { f.stunned = true; f.stunWhy = 'Stunned by the spores'; }
        ev(f, { t: 'special', who: 'monster', kind: 'stun', label: sp.name, dmgType: sp.dmg, dmg: 0, stun: !sv.ok, save: sv,
          text: m.name + ' uses ' + sp.name + '. Your CON save ' + (sv.adv ? '(advantage) ' : '') + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': you shrug it off' : ': stunned, you lose your next turn') });
      } else if (sp.type === 'stinger' || HOLDS[sp.type]) {
        // an attack roll first; on a hit, the sting's poison (CON save for half) or the coils (held until you break free)
        const ac = s.ac + (f.shieldUp ? 5 : 0);
        const a = R.attack(R.monsterAttack(m, f.reckless ? 1 : 0), ac);
        let total = 0, text = m.name + ' uses ' + sp.name + ': d20 ' + a.natural + ' = ' + a.total + ' vs AC ' + ac;
        if (a.hit) {
          const hurt = hurtHero(f, a.dmg, m.dmgType);
          total = hurt.n;
          text += ', hit, ' + a.dmgText + ' = ' + a.dmg + ' ' + m.dmgType + (hurt.notes.length ? ' (' + hurt.notes.join(', ') + ')' : '') + ' → ' + hurt.n;
          if (sp.type === 'stinger') {
            const r = R.roll(sp.dice[0][0], sp.dice[0][1]);
            const sv = heroSaves(f, sp.save, m.dc, 'poison', false);
            const ph = hurtHero(f, sv.ok ? Math.floor(r.total / 2) : r.total, 'poison');
            total += ph.n;
            text += '; then ' + R.diceText(sp.dice, 0) + ' = ' + r.total + ' poison, your CON save ' + (sv.adv ? '(advantage) ' : '') + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': half' : ': full') + (ph.notes.length ? ', ' + ph.notes.join(', ') : '') + ' → ' + ph.n;
          } else {
            text += '; ' + hold(f, sp.type, sp) + (HOLDS[sp.type].escape ? ' (STR check DC ' + m.dc + ' each turn to break free)' : '');
          }
        } else text += ', miss';
        ev(f, { t: 'special', who: 'monster', kind: sp.type, label: sp.name, dmgType: sp.type === 'stinger' ? 'poison' : m.dmgType, dmg: total, hit: a.hit, natural: a.natural, text });
        afterHeroHurt(f, total);
      } else {
      const r = R.roll(sp.dice[0][0], sp.dice[0][1]);
      const sv = heroSaves(f, sp.save, m.dc, sp.dmg, sp.magic);
      const raw = sv.ok ? Math.floor(r.total / 2) : r.total;
      const hurt = hurtHero(f, raw, sp.dmg);
      ev(f, { t: 'special', who: 'monster', label: sp.name, dmgType: sp.dmg, dmg: hurt.n, save: sv,
        text: m.name + ' uses ' + sp.name + ': ' + R.diceText(sp.dice, 0) + ' = ' + r.total + ' ' + sp.dmg + '. Your ' + sp.save.toUpperCase() + ' save ' +
          (sv.adv ? '(advantage) ' : '') + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': half' : ': full') + (hurt.notes.length ? ', ' + hurt.notes.join(', ') : '') + ' → ' + hurt.n });
      afterHeroHurt(f, hurt.n);
      }
    } else {
      let uncanny = !!s.uncannyDodge, usedExtra = false;
      for (let i = 0; i < m.attacks && res.hp > 0; i++) {
        const adv = (f.reckless ? 1 : 0) + (f.dodging ? -1 : 0);
        const a = R.monsterAttack(m, adv);
        const ac = s.ac + (f.shieldUp ? 5 : 0);
        const r = R.attack(a, ac);
        if (r.hit && !r.crit && !f.shieldUp && s.cls === 'wizard' && opts.autoShield !== false && r.total < s.ac + 5 && C.hasSlot(res, 1)) {
          useSlot(res, 1); f.shieldUp = true; r.hit = false; r.dmg = 0; r.shielded = true;
          ev(f, { t: 'spell', who: 'hero', label: 'Shield', fx: 'shield', text: 'Shield: +5 AC until your next turn' });
        }
        if (r.hit && m.extraOnce && !(m.extraOnce.perTurn ? usedExtra : m.extraUsed)) {
          // Hobgoblin's Martial Advantage (once a turn) / Bugbear's Surprise Attack (its first hit)
          const x = R.roll(2, 6); r.dmg += x.total; r.dmgText += ' + 2d6 ' + m.extraOnce.name; usedExtra = true; m.extraUsed = true;
        }
        let dmg = r.hit ? r.dmg : 0;
        const notes = [];
        if (dmg && uncanny) { uncanny = false; dmg = Math.floor(dmg / 2); notes.push('Uncanny Dodge halves it'); }
        const hurt = hurtHero(f, dmg, m.dmgType);
        if (hurt.n && m.lifeDrain) {
          // Specter: the necrotic damage also lowers your max HP until a long rest
          res.drained = (res.drained || 0) + hurt.n;
          const mx = C.maxHp(s, res); if (res.hp > mx) res.hp = mx;
          hurt.notes.push('max HP −' + hurt.n + ' until a long rest');
        }
        r.taken = hurt.n; r.notes = notes.concat(hurt.notes); r.dmgType = m.dmgType;
        ev(f, { t: 'attack', who: 'monster', res: r, ac, dmgType: m.dmgType });
        if (r.hit && m.paralyze && res.hp > 0 && !f.stunned) {
          // Ghoul claws: CON save or paralyzed for your next turn (elves are immune)
          if (s.race === 'elf') ev(f, { t: 'note', who: 'hero', text: 'Paralyzing claws: elves are immune' });
          else {
            const sv = heroSaves(f, 'con', m.dc, 'poison', false);
            if (!sv.ok) { f.stunned = true; f.stunWhy = 'Paralyzed'; }
            ev(f, { t: 'note', who: 'hero', kind: sv.ok ? '' : 'paralyzed', text: 'Paralyzing claws: your CON save ' + sv.total + ' vs DC ' + m.dc + (sv.ok ? ': you resist' : ': paralyzed, you lose your next turn') });
          }
        }
        if (res.hp <= 0 && C.maxHp(s, res) <= 0) res.hp = 0;
        afterHeroHurt(f, hurt.n);
        if (m.dead) break;
      }
    }
    if (m.dead) killed(f);
    else if (res.hp <= 0) { f.over = true; f.won = false; ev(f, { t: 'down' }); }
  }
  // Hellish Rebuke: a tiefling's reaction to being hurt, once per long rest
  function afterHeroHurt(f, n) {
    const { s, res, m } = f;
    if (!n || !s.rebuke || res.rebuke <= 0 || res.hp <= 0 || m.dead) return;
    res.rebuke--;
    const r = R.roll(3, 10);
    const save = R.d20(0).natural + m.save; const ok = save >= s.rebuke.dc;
    const took = hurtMonster(f, ok ? Math.floor(r.total / 2) : r.total, 'fire', true);
    ev(f, { t: 'spell', who: 'hero', label: 'Hellish Rebuke', fx: 'rebuke', rolls: r.rolls, dmg: took.n,
      text: 'Hellish Rebuke: 3d10 = ' + r.total + ' fire. Its DEX save ' + save + ' vs DC ' + s.rebuke.dc + (ok ? ': half' : ': full') + (took.note ? ' (' + took.note + ')' : '') + ' → ' + took.n });
  }

  // ---------- the idle hero's choices ----------
  C.idleChoice = (f, settings) => {
    const { s, res } = f;
    const c = { action: 'attack', bonus: null };
    const hpPct = res.hp / Math.max(1, C.maxHp(s, res));
    if (s.cls === 'fighter' && res.secondWind > 0 && hpPct < 0.5) c.bonus = 'secondWind';
    if (s.cls === 'barbarian') {
      if (!f.raging && res.rage > 0) c.bonus = 'rage';
      c.reckless = s.reckless && hpPct > 0.4;
    }
    if (s.cls === 'fighter' && res.actionSurge > 0 && f.round === 1 && f.m.hp > s.attacks * 10) c.action = 'surgeAttack';
    if (s.breath && res.breath > 0 && f.m.hp > 6) {
      const breathAvg = R.avgDice(s.breath.dice, 0) * (R.monsterTakes(f.m, 100, s.breath.dmg, true).n / 100);
      const turnAvg = (R.avgDice(s.dice, s.dmgBonus) + (s.sneakDice || 0) * 3.5) * s.attacks * 0.65;
      if (breathAvg > turnAvg) c.action = 'breath';
    }
    if (settings && settings.autoPotion && hpPct < 0.3) {
      const p = bestPotion(res, C.maxHp(s, res) - res.hp);
      if (p) { c.action = 'potion'; c.potion = p; }
    }
    return c;
  };
  function bestPotion(res, missing) {
    let best = null;
    for (const p of R.POTIONS) {
      if (!(res.potions[p.key] > 0)) continue;
      best = p.key;
      if (R.avgDice(p.dice, p.bonus) >= missing * 0.6) break;
    }
    return best;
  }

  C.runFight = (s, res, monster, settings, allies) => {
    const f = C.newFight(s, res, monster, { allies });
    let guard = 0;
    while (!f.over && guard++ < 200 * f.order.length) {
      C.takeTurn(f, C.whoseTurn(f) === 'hero' && res.hp > 0 ? C.idleChoice(f, settings) : null);
      f.events.length = 0;
    }
    if (!f.over) { f.over = true; f.won = false; }
    return f;
  };

  root.EFC = C;
  if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
