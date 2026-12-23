// Emberfall Idle — the D&D 5e-style rules: dice, six abilities, races, classes, weapons, armor, monsters by
// challenge rating, attacks and saving throws. Pure functions with no DOM, so the idle loop, the boss fight and the
// offline simulation all share them.
(function (root) {
  'use strict';
  const R = {};
  R.rng = Math.random;

  // ---------- dice ----------
  R.d = (sides) => 1 + Math.floor(R.rng() * sides);
  R.roll = (count, sides) => {
    const rolls = [];
    for (let i = 0; i < count; i++) rolls.push(R.d(sides));
    return { rolls, total: rolls.reduce((a, b) => a + b, 0) };
  };
  // a d20 with advantage (+1), disadvantage (-1) or neither (0). lucky: a natural 1 is rerolled once (Halfling Lucky).
  R.d20 = (adv, lucky) => {
    const one = () => { let r = R.d(20); if (lucky && r === 1) r = R.d(20); return r; };
    const a = one();
    if (!adv) return { natural: a, rolls: [a] };
    const b = one();
    return { natural: adv > 0 ? Math.max(a, b) : Math.min(a, b), rolls: [a, b] };
  };
  R.diceText = (dice, bonus) => {
    const parts = dice.filter(([n]) => n > 0).map(([n, s]) => n + 'd' + s);
    let t = parts.join('+') || '0';
    if (bonus > 0) t += '+' + bonus; else if (bonus < 0) t += bonus;
    return t;
  };
  R.avgDice = (dice, bonus) => dice.reduce((a, [n, s]) => a + n * (s + 1) / 2, 0) + (bonus || 0);

  // ---------- abilities and levels ----------
  R.ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  R.ABILITY_NAMES = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };
  R.STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
  R.mod = (score) => Math.floor((score - 10) / 2);
  R.prof = (level) => 2 + Math.floor((level - 1) / 4);
  R.XP_LEVEL = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
  R.MAX_LEVEL = 20;
  R.ASI_LEVELS = [4, 8, 12, 16, 19];
  R.ABILITY_CAP = 20;
  R.levelForXp = (xp) => { let l = 1; while (l < R.MAX_LEVEL && xp >= R.XP_LEVEL[l]) l++; return l; };
  R.roll4d6 = () => { const r = R.roll(4, 6).rolls.sort((a, b) => b - a); return { rolls: r, total: r[0] + r[1] + r[2] }; };
  R.DAMAGE_TYPES = ['slashing', 'piercing', 'bludgeoning', 'fire', 'cold', 'lightning', 'acid', 'poison', 'necrotic'];
  R.PHYSICAL = ['slashing', 'piercing', 'bludgeoning'];

  // ---------- races (5e) ----------
  // bonus: ability score increases. sub: subraces the player picks from. traits are read by the combat code.
  R.RACES = {
    human: { name: 'Human', bonus: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, size: 'medium',
      blurb: '+1 to every ability score.', sub: null },
    dwarf: { name: 'Dwarf', bonus: { con: 2 }, size: 'medium', traits: { poisonRes: true },
      blurb: '+2 CON. Dwarven Resilience: resistance to poison damage, advantage on saves against poison.',
      sub: {
        hill: { name: 'Hill Dwarf', bonus: { wis: 1 }, traits: { hpPerLevel: 1 }, blurb: '+1 WIS. Dwarven Toughness: +1 hit point per level.' },
        mountain: { name: 'Mountain Dwarf', bonus: { str: 2 }, blurb: '+2 STR.' },
      } },
    elf: { name: 'Elf', bonus: { dex: 2 }, size: 'medium', blurb: '+2 DEX.',
      sub: {
        high: { name: 'High Elf', bonus: { int: 1 }, traits: { cantrip: true }, blurb: '+1 INT. Knows the Fire Bolt cantrip (INT).' },
        wood: { name: 'Wood Elf', bonus: { wis: 1 }, blurb: '+1 WIS.' },
      } },
    halfling: { name: 'Halfling', bonus: { dex: 2 }, size: 'small', traits: { lucky: true },
      blurb: '+2 DEX. Lucky: reroll a natural 1 on attacks and saves. Small: heavy weapons have disadvantage.',
      sub: {
        lightfoot: { name: 'Lightfoot', bonus: { cha: 1 }, blurb: '+1 CHA.' },
        stout: { name: 'Stout', bonus: { con: 1 }, traits: { poisonRes: true }, blurb: '+1 CON. Stout Resilience: resistance to poison, advantage on saves against poison.' },
      } },
    halforc: { name: 'Half-Orc', bonus: { str: 2, con: 1 }, size: 'medium', traits: { relentless: true, savage: true },
      blurb: '+2 STR, +1 CON. Relentless Endurance: once per long rest, drop to 1 HP instead of 0. Savage Attacks: one extra weapon die on a melee crit.', sub: null },
    tiefling: { name: 'Tiefling', bonus: { cha: 2, int: 1 }, size: 'medium', traits: { resist: ['fire'], rebuke: true },
      blurb: '+2 CHA, +1 INT. Fire resistance. Hellish Rebuke from level 3: once per long rest, burn whoever hurts you (2d10 fire as a 2nd-level spell, DEX save for half).', sub: null },
    dragonborn: { name: 'Dragonborn', bonus: { str: 2, cha: 1 }, size: 'medium', traits: { breath: true },
      blurb: '+2 STR, +1 CHA. Breath Weapon (2d6, more at levels 6/11/16; once per short rest) and resistance to your ancestry\'s damage.',
      sub: {
        black: { name: 'Black', dmg: 'acid', save: 'dex', color: '#2a2a33' }, blue: { name: 'Blue', dmg: 'lightning', save: 'dex', color: '#2f6fd6' },
        brass: { name: 'Brass', dmg: 'fire', save: 'dex', color: '#c99a3a' }, bronze: { name: 'Bronze', dmg: 'lightning', save: 'dex', color: '#a8702a' },
        copper: { name: 'Copper', dmg: 'acid', save: 'dex', color: '#c2683a' }, gold: { name: 'Gold', dmg: 'fire', save: 'dex', color: '#e0b030' },
        green: { name: 'Green', dmg: 'poison', save: 'con', color: '#3a9a4a' }, red: { name: 'Red', dmg: 'fire', save: 'dex', color: '#c8302a' },
        silver: { name: 'Silver', dmg: 'cold', save: 'con', color: '#b8c4d0' }, white: { name: 'White', dmg: 'cold', save: 'con', color: '#e8eef4' },
      } },
    gnome: { name: 'Gnome', bonus: { int: 2 }, size: 'small', traits: { cunning: true },
      blurb: '+2 INT. Gnome Cunning: advantage on INT, WIS and CHA saves against magic. Small: heavy weapons have disadvantage.',
      sub: {
        rock: { name: 'Rock Gnome', bonus: { con: 1 }, blurb: '+1 CON.' },
        forest: { name: 'Forest Gnome', bonus: { dex: 1 }, blurb: '+1 DEX.' },
      } },
  };
  R.firstSub = (race) => { const s = R.RACES[race].sub; return s ? Object.keys(s)[0] : null; };
  R.raceBonus = (race, sub) => {
    const r = R.RACES[race], b = Object.assign({}, r.bonus);
    const s = r.sub && sub && r.sub[sub];
    if (s && s.bonus) for (const k in s.bonus) b[k] = (b[k] || 0) + s.bonus[k];
    return b;
  };
  R.raceTraits = (race, sub) => {
    const r = R.RACES[race], t = Object.assign({}, r.traits || {});
    const s = r.sub && sub && r.sub[sub];
    if (s && s.traits) Object.assign(t, s.traits);
    t.resist = (r.traits && r.traits.resist ? r.traits.resist.slice() : []);
    if (race === 'dragonborn' && s) { t.resist.push(s.dmg); t.breathDmg = s.dmg; t.breathSave = s.save; }
    if (t.poisonRes) t.resist.push('poison');
    return t;
  };
  R.raceLabel = (race, sub) => {
    const r = R.RACES[race]; const s = r.sub && sub && r.sub[sub];
    if (!s) return r.name;
    return race === 'dragonborn' ? s.name + ' Dragonborn' : s.name;
  };

  // ---------- weapons (5e) ----------
  // dice; type; props: f finesse, l light, h heavy, 2 two-handed, v versatile (vd = its two-handed die); cat: simple/martial
  R.WEAPONS = {
    dagger: { name: 'Dagger', dice: [1, 4], type: 'piercing', props: 'flt', cat: 'simple', ammo: 'dagger' },
    quarterstaff: { name: 'Quarterstaff', dice: [1, 6], vd: [1, 8], type: 'bludgeoning', props: 'v', cat: 'simple' },
    mace: { name: 'Mace', dice: [1, 6], type: 'bludgeoning', props: '', cat: 'simple' },
    handaxe: { name: 'Handaxe', dice: [1, 6], type: 'slashing', props: 'lt', cat: 'simple', ammo: 'handaxe' },
    spear: { name: 'Spear', dice: [1, 6], vd: [1, 8], type: 'piercing', props: 'vt', cat: 'simple', ammo: 'spear' },
    javelin: { name: 'Javelin', dice: [1, 6], type: 'piercing', props: 't', cat: 'simple', ammo: 'javelin' },
    shortsword: { name: 'Shortsword', dice: [1, 6], type: 'piercing', props: 'fl', cat: 'martial' },
    scimitar: { name: 'Scimitar', dice: [1, 6], type: 'slashing', props: 'fl', cat: 'martial' },
    rapier: { name: 'Rapier', dice: [1, 8], type: 'piercing', props: 'f', cat: 'martial' },
    longsword: { name: 'Longsword', dice: [1, 8], vd: [1, 10], type: 'slashing', props: 'v', cat: 'martial' },
    battleaxe: { name: 'Battleaxe', dice: [1, 8], vd: [1, 10], type: 'slashing', props: 'v', cat: 'martial' },
    warhammer: { name: 'Warhammer', dice: [1, 8], vd: [1, 10], type: 'bludgeoning', props: 'v', cat: 'martial' },
    greatsword: { name: 'Greatsword', dice: [2, 6], type: 'slashing', props: 'h2', cat: 'martial' },
    greataxe: { name: 'Greataxe', dice: [1, 12], type: 'slashing', props: 'h2', cat: 'martial' },
    maul: { name: 'Maul', dice: [2, 6], type: 'bludgeoning', props: 'h2', cat: 'martial' },
    // ranged weapons (5e PHB): they go in the Ranged slot only. r = ranged (ammunition), o = loading (one shot per action)
    shortbow: { name: 'Shortbow', dice: [1, 6], type: 'piercing', props: 'r2', cat: 'simple', ammo: 'arrow' },
    longbow: { name: 'Longbow', dice: [1, 8], type: 'piercing', props: 'rh2', cat: 'martial', ammo: 'arrow' },
    handxbow: { name: 'Hand Crossbow', dice: [1, 6], type: 'piercing', props: 'ro', cat: 'martial', ammo: 'bolt' },
    lightxbow: { name: 'Light Crossbow', dice: [1, 8], type: 'piercing', props: 'r2o', cat: 'simple', ammo: 'bolt' },
    heavyxbow: { name: 'Heavy Crossbow', dice: [1, 10], type: 'piercing', props: 'rh2o', cat: 'martial', ammo: 'bolt' },
    sling: { name: 'Sling', dice: [1, 4], type: 'bludgeoning', props: 'r', cat: 'simple', ammo: 'bullet' },
    dart: { name: 'Darts', dice: [1, 4], type: 'piercing', props: 'rf', cat: 'simple', ammo: 'dart' },
  };
  // ammunition, and the supply a thrown weapon in the Ranged slot throws from (the user's picks 2026-12-22: tracked,
  // bought in bundles, half recovered after a fight). Prices are 5e PHB prices for a bundle of 20, rounded up to 1 gold.
  R.AMMO = {
    arrow: { name: 'Arrows', price: 1 }, bolt: { name: 'Crossbow bolts', price: 1 }, bullet: { name: 'Sling bullets', price: 1 }, dart: { name: 'Darts', price: 1 },
    javelin: { name: 'Javelins', price: 10 }, spear: { name: 'Throwing spears', price: 20 }, dagger: { name: 'Throwing daggers', price: 40 }, handaxe: { name: 'Throwing axes', price: 100 },
  };
  R.AMMO_BUNDLE = 20;
  R.isRanged = (key) => !!R.WEAPONS[key] && R.wHas(R.WEAPONS[key], 'r');
  R.canThrow = (key) => !!R.WEAPONS[key] && R.wHas(R.WEAPONS[key], 't');
  R.UNARMED = { name: 'Unarmed strike', dice: [1, 1], type: 'bludgeoning', props: '', cat: 'simple' };
  R.wHas = (w, p) => w.props.indexOf(p) >= 0;

  // ---------- armor (5e) ----------
  // kind light: base + DEX; medium: base + DEX (max 2); heavy: base
  R.ARMOR = {
    padded: { name: 'Padded', kind: 'light', base: 11 }, leather: { name: 'Leather', kind: 'light', base: 11 },
    studded: { name: 'Studded Leather', kind: 'light', base: 12 },
    hide: { name: 'Hide', kind: 'medium', base: 12 }, chainshirt: { name: 'Chain Shirt', kind: 'medium', base: 13 },
    scale: { name: 'Scale Mail', kind: 'medium', base: 14 }, breastplate: { name: 'Breastplate', kind: 'medium', base: 14 },
    halfplate: { name: 'Half Plate', kind: 'medium', base: 15 },
    ringmail: { name: 'Ring Mail', kind: 'heavy', base: 14 }, chainmail: { name: 'Chain Mail', kind: 'heavy', base: 16, str: 13 },
    splint: { name: 'Splint', kind: 'heavy', base: 17, str: 15 }, plate: { name: 'Plate', kind: 'heavy', base: 18, str: 15 },
  };
  R.HELMS = { hood: 'Hood', cap: 'Cap', helm: 'Helm', greathelm: 'Greathelm', horned: 'Horned Helm', circlet: 'Circlet' };

  // ---------- classes ----------
  R.CLASSES = {
    fighter: {
      name: 'Fighter', hd: 10, primary: 'str', saves: ['str', 'con'], suggest: ['str', 'con', 'dex', 'wis', 'cha', 'int'],
      weapons: ['simple', 'martial'], armor: ['light', 'medium', 'heavy'], shield: true,
      start: { weapon: 'longsword', armor: 'chainmail', offhand: 'shield' },
      blurb: 'd10. Any weapon, armor and shield. Second Wind, Action Surge, Extra Attack, crits on 19-20 from level 3.',
    },
    rogue: {
      name: 'Rogue', hd: 8, primary: 'dex', saves: ['dex', 'int'], suggest: ['dex', 'con', 'int', 'wis', 'cha', 'str'],
      weapons: ['simple', 'longsword', 'rapier', 'shortsword', 'handxbow'], armor: ['light'], shield: false,
      start: { weapon: 'rapier', armor: 'leather' },
      blurb: 'd8. Light armor. Steady Aim for advantage, Sneak Attack with finesse weapons, Uncanny Dodge from level 5.',
    },
    wizard: {
      name: 'Wizard', hd: 6, primary: 'int', saves: ['int', 'wis'], suggest: ['int', 'con', 'dex', 'wis', 'cha', 'str'],
      weapons: ['dagger', 'quarterstaff', 'dart', 'sling', 'lightxbow'], armor: [], shield: false,
      start: { weapon: 'quarterstaff' },
      blurb: 'd6. No armor (Mage Armor). Fire Bolt at will; spell slots for Magic Missile, Scorching Ray, Fireball and Shield.',
    },
    barbarian: {
      name: 'Barbarian', hd: 12, primary: 'str', saves: ['str', 'con'], suggest: ['str', 'con', 'dex', 'wis', 'cha', 'int'],
      weapons: ['simple', 'martial'], armor: ['light', 'medium'], shield: true,
      start: { weapon: 'greataxe' },
      blurb: 'd12. Light/medium armor or Unarmored Defense, shields. Rage, Reckless Attack, Extra Attack, Brutal Critical.',
    },
  };
  R.WIZARD_SLOTS = [
    [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
    [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
  ];
  R.rageUses = (l) => l >= 20 ? 99 : l >= 17 ? 6 : l >= 12 ? 5 : l >= 6 ? 4 : l >= 3 ? 3 : 2;
  R.rageDamage = (l) => l >= 16 ? 4 : l >= 9 ? 3 : 2;
  R.cantripDice = (l) => 1 + (l >= 5) + (l >= 11) + (l >= 17);

  // can this class use this item? returns '' if yes, else the reason
  R.canUse = (cls, it) => {
    const c = R.CLASSES[cls];
    if (it.slot === 'armor') { const a = R.ARMOR[it.base]; if (a && c.armor.indexOf(a.kind) < 0) return R.CLASSES[cls].name + 's aren\'t trained in ' + a.kind + ' armor'; }
    if (it.slot === 'offhand' && !c.shield) return R.CLASSES[cls].name + 's aren\'t trained with shields';
    return '';
  };
  R.weaponProficient = (cls, key) => {
    const w = R.WEAPONS[key]; if (!w) return true;
    const list = R.CLASSES[cls].weapons;
    return list.indexOf(w.cat) >= 0 || list.indexOf(key) >= 0;
  };

  // The hero's numbers with race and gear included. hero: {cls, race, sub, level, scores, equip}
  R.heroStats = (hero) => {
    const c = R.CLASSES[hero.cls];
    const L = hero.level;
    const b = R.gearBonuses(hero.equip);
    const race = hero.race || 'human';
    const rb = R.raceBonus(race, hero.sub);
    const traits = R.raceTraits(race, hero.sub);
    const sc = {};
    for (const a of R.ABILITIES) sc[a] = Math.min(24, (hero.scores[a] || 10) + (rb[a] || 0) + (b[a] || 0));
    const m = {}; for (const a of R.ABILITIES) m[a] = R.mod(sc[a]);
    const prof = R.prof(L);
    const perLevel = Math.max(1, c.hd / 2 + 1 + m.con);
    const maxHp = Math.max(1, c.hd + m.con) + (L - 1) * perLevel + (traits.hpPerLevel || 0) * L;
    // armor class
    const eq = hero.equip || {};
    const armorIt = eq.armor, shieldIt = eq.offhand && eq.offhand.slot === 'offhand' ? eq.offhand : null;
    const offIt = eq.offhand && eq.offhand.slot === 'weapon' ? eq.offhand : null;
    const weaponIt = eq.weapon;
    const wkey = weaponIt && weaponIt.base;
    const W = R.WEAPONS[wkey] || R.UNARMED;
    const twoHanded = R.wHas(W, '2');
    const shield = !!shieldIt && !twoHanded && c.shield;
    const OW = offIt && R.WEAPONS[offIt.base];
    const dual = !!OW && !!wkey && R.wHas(W, 'l') && R.wHas(OW, 'l');     // 5e two-weapon fighting: both light
    let ac;
    const A = armorIt && R.ARMOR[armorIt.base];
    if (A) ac = A.base + (A.kind === 'light' ? m.dex : A.kind === 'medium' ? Math.min(2, m.dex) : 0);
    else if (hero.cls === 'barbarian') ac = 10 + m.dex + m.con;                  // Unarmored Defense
    else if (hero.cls === 'wizard') ac = 13 + m.dex;                            // Mage Armor
    else ac = 10 + m.dex;
    if (shield) ac += 2;
    ac += b.ac || 0;
    // the weapon attack
    const finesse = R.wHas(W, 'f');
    const atkAbility = finesse && m.dex > m.str ? 'dex' : 'str';
    const profOk = R.weaponProficient(hero.cls, wkey);
    const magic = weaponIt ? (weaponIt.props.magic || 0) : 0;
    let die = W.dice;
    if (W.vd && !shield && !offIt) die = W.vd;                                  // versatile, held in two hands
    const s = { race,
      cls: hero.cls, race, sub: hero.sub, traits, level: L, scores: sc, mods: m, prof, maxHp, ac, hd: c.hd,
      saves: c.saves, shield, armor: A ? A.kind : 'none', armorName: A ? A.name : (hero.cls === 'barbarian' ? 'Unarmored Defense' : hero.cls === 'wizard' ? 'Mage Armor' : 'No armor'),
      weapon: { key: wkey || 'unarmed', name: W.name, type: W.type, finesse, heavy: R.wHas(W, 'h'), twoHanded, proficient: profOk },
      atkAbility, toHit: m[atkAbility] + (profOk ? prof : 0) + magic,
      dice: [[die[0], die[1]]], dmgBonus: m[atkAbility] + magic,
      fireDice: weaponIt ? (weaponIt.props.fire || 0) : 0,
      magicWeapon: magic > 0 || !!(weaponIt && weaponIt.props.fire),
      gold: b.gold || 0, xp: b.xp || 0, critMin: 20,
      heavyDisadv: R.RACES[race].size === 'small' && R.wHas(W, 'h'),
      offIdle: !!offIt && !dual,
    };
    // the off-hand attack: a bonus action after the Attack action; no ability modifier to damage unless it is negative
    if (dual) {
      const oFin = R.wHas(OW, 'f'), oAb = oFin && m.dex > m.str ? 'dex' : 'str', oMagic = offIt.props.magic || 0;
      s.offhand = { key: offIt.base, name: OW.name, type: OW.type, atkAbility: oAb, toHit: m[oAb] + (R.weaponProficient(hero.cls, offIt.base) ? prof : 0) + oMagic,
        dice: [[OW.dice[0], OW.dice[1]]], dmgBonus: Math.min(0, m[oAb]) + oMagic, fireDice: offIt.props.fire || 0, magic: oMagic > 0 || !!offIt.props.fire };
    }
    if (hero.cls === 'fighter') {
      s.attacks = 1 + (L >= 5) + (L >= 11) + (L >= 20);
      if (!twoHanded && wkey && !offIt) s.dmgBonus += 2, s.dueling = true;    // Dueling: one weapon in one hand, nothing else
      s.critMin = L >= 15 ? 18 : L >= 3 ? 19 : 20;
      s.secondWind = 1; s.actionSurge = L >= 17 ? 2 : L >= 2 ? 1 : 0;
    } else if (hero.cls === 'rogue') {
      s.attacks = 1;
      s.sneakDice = finesse ? Math.ceil(L / 2) : 0;                             // Sneak Attack needs a finesse weapon
      s.uncannyDodge = L >= 5;
    } else if (hero.cls === 'wizard') {
      // the wizard's attack is the Fire Bolt cantrip; a magic weapon's bonus counts as a focus
      s.attacks = 1; s.atkAbility = 'int';
      s.toHit = m.int + prof + magic;
      s.dice = [[R.cantripDice(L), 10]]; s.dmgBonus = magic; s.fireDice = 0;
      // two attack cantrips: Fire Bolt (d10 fire) and Ray of Frost (d8 cold); each turn the one that hurts most
      s.cantrips = [{ name: 'Fire Bolt', die: 10, type: 'fire', fx: 'firebolt' }, { name: 'Ray of Frost', die: 8, type: 'cold', fx: 'frost' }];
      s.weapon = { key: 'firebolt', name: 'Fire Bolt', type: 'fire', finesse: false, heavy: false, twoHanded: false, proficient: true, spell: true };
      s.slots = R.WIZARD_SLOTS[L - 1].slice();
      s.spellDC = 8 + prof + m.int + magic;
      s.heavyDisadv = false;
    } else {
      s.attacks = 1 + (L >= 5);
      s.rageUses = R.rageUses(L); s.rageDmg = R.rageDamage(L);
      s.reckless = L >= 2;
      s.brutal = L >= 17 ? 3 : L >= 13 ? 2 : L >= 9 ? 1 : 0;
    }
    // the Ranged slot (the user's design 2026-12-22): ammunition weapons use DEX; a thrown weapon the ability its melee
    // attack would use (STR, or DEX if finesse and higher). Loading: one shot per action. Fighters get Archery: +2 to hit.
    const rIt = eq.ranged, RW = rIt && R.WEAPONS[rIt.base];
    if (RW) {
      const shot = R.wHas(RW, 'r'), rAb = shot ? 'dex' : R.wHas(RW, 'f') && m.dex > m.str ? 'dex' : 'str', rMagic = rIt.props.magic || 0;
      const rProf = R.weaponProficient(hero.cls, rIt.base);
      s.ranged = { key: rIt.base, name: RW.name, type: RW.type, ammo: RW.ammo, atkAbility: rAb, thrown: !shot,
        toHit: m[rAb] + (rProf ? prof : 0) + rMagic + (hero.cls === 'fighter' ? 2 : 0), proficient: rProf, archery: hero.cls === 'fighter',
        dice: [[RW.dice[0], RW.dice[1]]], dmgBonus: m[rAb] + rMagic, fireDice: rIt.props.fire || 0, magic: rMagic > 0 || !!rIt.props.fire,
        attacks: R.wHas(RW, 'o') ? 1 : s.attacks, loading: R.wHas(RW, 'o'),
        sneakDice: hero.cls === 'rogue' ? Math.ceil(L / 2) : 0,                // Sneak Attack works with any ranged weapon
        heavyDisadv: R.RACES[race].size === 'small' && R.wHas(RW, 'h') };
    }
    if (traits.cantrip && hero.cls !== 'wizard') s.cantrip = { toHit: m.int + prof, dice: [[R.cantripDice(L), 10]] };
    if (traits.breath) s.breath = { dice: [[L >= 16 ? 5 : L >= 11 ? 4 : L >= 6 ? 3 : 2, 6]], dc: 8 + m.con + prof, dmg: traits.breathDmg, save: traits.breathSave };
    if (traits.rebuke && L >= 3) s.rebuke = { dice: [[3, 10]], dc: 8 + m.cha + prof };
    return s;
  };
  // the hero's bonus to a saving throw
  R.heroSave = (s, ab) => s.mods[ab] + (s.saves.indexOf(ab) >= 0 ? s.prof : 0);

  // ---------- monsters by challenge rating (5e DMG "Monster Statistics by Challenge Rating") ----------
  // [label, xp, ac, hpMin, hpMax, attack bonus, damage-per-round min, max, save DC]
  R.CR = [
    ['1/8', 25, 13, 7, 35, 3, 2, 3, 13], ['1/4', 50, 13, 36, 49, 3, 4, 5, 13], ['1/2', 100, 13, 50, 70, 3, 6, 8, 13],
    ['1', 200, 13, 71, 85, 3, 9, 14, 13], ['2', 450, 13, 86, 100, 3, 15, 20, 13], ['3', 700, 13, 101, 115, 4, 21, 26, 13],
    ['4', 1100, 14, 116, 130, 5, 27, 32, 14], ['5', 1800, 15, 131, 145, 6, 33, 38, 15], ['6', 2300, 15, 146, 160, 6, 39, 44, 15],
    ['7', 2900, 15, 161, 175, 6, 45, 50, 15], ['8', 3900, 16, 176, 190, 7, 51, 56, 16], ['9', 5000, 16, 191, 205, 7, 57, 62, 16],
    ['10', 5900, 17, 206, 220, 7, 63, 68, 16], ['11', 7200, 17, 221, 235, 8, 69, 74, 17], ['12', 8400, 17, 236, 250, 8, 75, 80, 17],
    ['13', 10000, 18, 251, 265, 8, 81, 86, 18], ['14', 11500, 18, 266, 280, 8, 87, 92, 18], ['15', 13000, 18, 281, 295, 8, 93, 98, 18],
    ['16', 15000, 18, 296, 310, 9, 99, 104, 18], ['17', 18000, 19, 311, 325, 10, 105, 110, 19], ['18', 20000, 19, 326, 340, 10, 111, 116, 19],
    ['19', 22000, 19, 341, 355, 10, 117, 122, 19], ['20', 25000, 19, 356, 400, 10, 123, 140, 19], ['21', 33000, 19, 401, 445, 11, 141, 158, 20],
    ['22', 41000, 19, 446, 490, 11, 159, 176, 20], ['23', 50000, 19, 491, 535, 11, 177, 194, 20], ['24', 62000, 19, 536, 580, 12, 195, 212, 21],
    ['25', 75000, 19, 581, 625, 12, 213, 230, 21], ['26', 90000, 19, 626, 670, 12, 231, 248, 21], ['27', 105000, 19, 671, 715, 13, 249, 266, 22],
    ['28', 120000, 19, 716, 760, 13, 267, 284, 22], ['29', 135000, 19, 761, 805, 13, 285, 302, 22], ['30', 155000, 19, 806, 850, 14, 303, 320, 23],
  ];
  // The table is built for a party of four. A lone hero meets lighter versions: these two factors set how much lighter.
  R.SOLO_HP = 0.4;
  R.SOLO_DMG = 0.55;
  R.stageCrIndex = (stage) => {
    if (stage <= 3) return stage - 1;
    return Math.min(R.CR.length - 1, 3 + Math.floor((stage - 4) / 2));
  };
  R.BOSS_STEP = 2;
  R.BOSS_HP = 1.5;
  R.XP_MULT = 0.1;
  R.GOLD_MULT = 0.4;

  // What each kind of monster does: its damage type, resistances and vulnerabilities (5e-style), and a special.
  // special: a save-or-take-damage ability used instead of its attacks when charged (recharge: d6 roll needed).
  R.MONSTER_KINDS = {
    slime: { dmg: 'acid', resist: ['acid'] },
    bat: { dmg: 'piercing' },
    snake: { dmg: 'poison', special: { name: 'Venom Spit', save: 'con', dmg: 'poison', recharge: 5, mult: 1.1 } },
    // three fungi from the 5e book (the user's pick): each has its own trick
    myconid: { dmg: 'bludgeoning', special: { name: 'Pacifying Spores', type: 'stun', save: 'con', dmg: 'poison', recharge: 5, mult: 0 } },
    violet: { dmg: 'necrotic', attackName: 'Rotting Touch' },
    gasspore: { dmg: 'bludgeoning', deathBurst: { name: 'Death Burst', save: 'con', dmg: 'poison', mult: 1.5 } },
    wisp: { dmg: 'lightning', resist: ['lightning'], special: { name: 'Shock', save: 'dex', dmg: 'lightning', recharge: 5, mult: 1.1, magic: true } },
    goblin: { dmg: 'slashing' },
    bullywug: { dmg: 'piercing', attackName: 'Spear' },   // 5e Bullywug: frog-folk of the swamps
    skeleton: { dmg: 'piercing', vuln: ['bludgeoning'], immune: ['poison'] },
    ghost: { dmg: 'necrotic', resistNonmagic: true, resist: ['acid', 'fire', 'lightning'], immune: ['poison', 'cold', 'necrotic'] },
    skull: { dmg: 'fire', immune: ['fire', 'poison'], special: { name: 'Flame Spit', save: 'dex', dmg: 'fire', recharge: 5, mult: 1.2 } },
    eyeball: { dmg: 'piercing', special: { name: 'Mind Ray', save: 'wis', dmg: 'necrotic', recharge: 4, mult: 1.1, magic: true } },
    ogre: { dmg: 'bludgeoning', special: { name: 'Ground Slam', save: 'dex', dmg: 'bludgeoning', recharge: 5, mult: 1.4 } },
    wyrm: { dmg: 'piercing', resist: ['fire'], special: { name: 'Fire Breath', save: 'dex', dmg: 'fire', recharge: 5, mult: 1.6 } },
    // the other two wyrms (rare mobs): a wyvern's sting and a behir-like squeeze
    wyvern: { dmg: 'piercing', special: { name: 'Stinger', type: 'stinger', save: 'con', dmg: 'poison', recharge: 5, mult: 1.3 } },
    behir: { dmg: 'piercing', special: { name: 'Constrict', type: 'grapple', save: 'str', dmg: 'bludgeoning', recharge: 5, mult: 0.8 } },
    boneking: { dmg: 'slashing', vuln: ['bludgeoning'], immune: ['poison'], special: { name: 'Necrotic Bolt', save: 'wis', dmg: 'necrotic', recharge: 4, mult: 1.5, magic: true } },
  };

  // versions of the other types (5e book creatures, the user's pick 2026-12-20)
  Object.assign(R.MONSTER_KINDS, {
    ochre: { dmg: 'acid', resist: ['acid'], split: true },
    gelcube: { dmg: 'acid', special: { name: 'Engulf', type: 'engulf', save: 'dex', dmg: 'acid', recharge: 5, mult: 0.9 } },
    stirge: { dmg: 'piercing', special: { name: 'Blood Drain', type: 'drain', save: 'str', dmg: 'piercing', recharge: 4, mult: 0.7, capMult: 2.5 } },
    batswarm: { dmg: 'piercing', resist: ['piercing', 'slashing', 'bludgeoning'] },
    constrictor: { dmg: 'piercing', special: { name: 'Constrict', type: 'grapple', save: 'str', dmg: 'bludgeoning', recharge: 5, mult: 0.8 } },
    frog: { dmg: 'piercing', special: { name: 'Swallow', type: 'swallow', save: 'str', dmg: 'acid', recharge: 5, mult: 0.6 } },
    magmamephit: { dmg: 'slashing', immune: ['fire', 'poison'], special: { name: 'Fire Breath', save: 'dex', dmg: 'fire', recharge: 6, mult: 1.1 }, deathBurst: { name: 'Death Burst', save: 'dex', dmg: 'fire', mult: 0.8 } },
    icemephit: { dmg: 'slashing', immune: ['cold', 'poison'], vuln: ['bludgeoning', 'fire'], special: { name: 'Frost Breath', save: 'dex', dmg: 'cold', recharge: 6, mult: 1.1 }, deathBurst: { name: 'Death Burst', save: 'dex', dmg: 'cold', mult: 0.8 } },
    specter: { dmg: 'necrotic', lifeDrain: true, resistNonmagic: true, resist: ['acid', 'cold', 'fire', 'lightning', 'thunder'], immune: ['necrotic', 'poison'] },
    banshee: { dmg: 'necrotic', resistNonmagic: true, resist: ['acid', 'fire', 'lightning', 'thunder'], immune: ['cold', 'necrotic', 'poison'], special: { name: 'Wail', type: 'wail', save: 'con', dmg: 'psychic', recharge: 7, mult: 1.8, magic: true } },
    claw: { dmg: 'bludgeoning', immune: ['poison'], crShift: -1 },
    gazer: { dmg: 'piercing', special: { name: 'Eye Rays', type: 'ray', save: 'wis', dmg: 'cold', recharge: 4, mult: 1.0, magic: true } },
    hobgoblin: { dmg: 'slashing', acBonus: 2, extraOnce: { name: 'Martial Advantage', perTurn: true } },
    bugbear: { dmg: 'bludgeoning', extraOnce: { name: 'Surprise Attack' } },
    zombie: { dmg: 'bludgeoning', immune: ['poison'], fortitude: true },
    ghoul: { dmg: 'slashing', immune: ['poison'], paralyze: true },
    // a chest that bites: 5e Mimic, Pseudopod sticks to you (Adhesive), immune to acid
    mimic: { dmg: 'bludgeoning', attackName: 'Pseudopod', immune: ['acid'], special: { name: 'Adhesive', type: 'grapple', save: 'str', dmg: 'acid', recharge: 5, mult: 0.8 } },
  });
  R.MONSTER_KINDS.mushroom = R.MONSTER_KINDS.myconid;
  // each kind's DEX modifier, for initiative (from the 5e creature each is based on; the user's pick 2026-12-21)
  R.MONSTER_DEX = {
    slime: -2, bat: 3, snake: 4, myconid: 0, violet: -5, gasspore: -5, wisp: 9, goblin: 2, bullywug: 1, skeleton: 2,
    ghost: 1, skull: 3, eyeball: 2, ogre: -1, wyrm: 0, wyvern: 0, behir: 3, boneking: 2,
    ochre: -2, gelcube: -4, stirge: 3, batswarm: 2, constrictor: 2, frog: 1, magmamephit: 1, icemephit: 1,
    specter: 2, banshee: 1, claw: 2, gazer: 3, hobgoblin: 1, bugbear: 2, zombie: -2, ghoul: 2, mimic: 1,
  };
  R.MONSTER_DEX.mushroom = R.MONSTER_DEX.myconid;

  R.makeMonster = (crIndex, opts) => {
    opts = opts || {};
    const kind = R.MONSTER_KINDS[opts.kind] || {};
    crIndex = Math.max(0, crIndex + (kind.crShift || 0));
    const row = R.CR[Math.max(0, Math.min(R.CR.length - 1, crIndex))];
    const [label, xp, ac, hpMin, hpMax, atk, dMin, dMax, dc] = row;
    const hp = Math.max(4, Math.round((hpMin + R.rng() * (hpMax - hpMin)) * R.SOLO_HP * (opts.hpMult || 1)));
    const dpr = ((dMin + dMax) / 2) * R.SOLO_DMG * (opts.dmgMult || 1);
    const cr = crIndex <= 2 ? [0.125, 0.25, 0.5][crIndex] : crIndex - 2;
    const n = cr >= 16 ? 4 : cr >= 8 ? 3 : cr >= 3 ? 2 : 1;
    const per = dpr / n;
    const sides = per < 3 ? 4 : per < 5 ? 6 : per < 9 ? 8 : 10;
    const avgDie = (sides + 1) / 2;
    let count = Math.max(1, Math.round(per * 0.7 / avgDie));
    let bonus = Math.round(per - count * avgDie);
    while (bonus < 0 && count > 1) { count--; bonus = Math.round(per - count * avgDie); }
    bonus = Math.max(0, bonus);
    const m = {
      kind: opts.kind, dex: R.MONSTER_DEX[opts.kind] == null ? 1 : R.MONSTER_DEX[opts.kind], cr: label, crIndex, xp: Math.max(1, Math.round(xp * R.XP_MULT * (opts.xpMult || 1))), ac: ac + (kind.acBonus || 0), hp, maxHp: hp, toHit: atk,
      attacks: n, dice: [[count, sides]], dmgBonus: bonus, dmgType: kind.dmg || 'bludgeoning', dc,
      save: Math.max(0, atk - 2),
      resist: kind.resist || [], vuln: kind.vuln || [], immune: kind.immune || [], resistNonmagic: !!kind.resistNonmagic,
      gold: Math.max(1, Math.round(xp / 4 * R.GOLD_MULT * (opts.goldMult || 1))),
    };
    if (kind.special) {
      const sp = kind.special, avg = dpr * sp.mult, nd = Math.max(1, Math.round(avg / 3.5));
      m.special = { name: sp.name, type: sp.type || 'save', save: sp.save, dmg: sp.dmg, recharge: sp.recharge, magic: !!sp.magic, dice: [[nd, 6]], charged: true, cap: Math.max(4, Math.round(dpr * (sp.capMult || 0))) };
    }
    if (kind.deathBurst) {
      const b = kind.deathBurst;
      m.deathBurst = { name: b.name, save: b.save, dmg: b.dmg, dice: [[Math.max(1, Math.round(dpr * b.mult / 5.5)), 10]] };
    }
    if (kind.attackName) m.attackName = kind.attackName;
    for (const k of ['split', 'fortitude', 'lifeDrain', 'paralyze']) if (kind[k]) m[k] = true;
    if (kind.extraOnce) m.extraOnce = kind.extraOnce;
    return m;
  };
  // damage after a monster's resistances; magic: the attack is magical (a +N weapon or a spell)
  R.monsterTakes = (m, n, type, magic) => {
    if (m.immune.indexOf(type) >= 0) return { n: 0, note: 'immune' };
    if (m.vuln.indexOf(type) >= 0) return { n: n * 2, note: 'vulnerable' };
    if (m.resist.indexOf(type) >= 0 || (m.resistNonmagic && !magic && R.PHYSICAL.indexOf(type) >= 0)) return { n: Math.floor(n / 2), note: 'resists' };
    return { n, note: '' };
  };

  // ---------- attacks ----------
  // atk: {toHit, dice, dmgBonus, critMin, adv, extraDice, extraCritDice, lucky}
  R.attack = (atk, targetAc) => {
    const r = R.d20(atk.adv || 0, atk.lucky);
    const total = r.natural + atk.toHit;
    const crit = r.natural >= (atk.critMin || 20);
    const hit = r.natural !== 1 && (crit || total >= targetAc);
    const out = { d20: r, total, crit, hit, natural: r.natural, dmg: 0, dmgRolls: [], dmgText: '' };
    if (!hit) return out;
    let dice = atk.dice.map(([n, s]) => [n, s]);
    if (atk.extraDice) dice = dice.concat(atk.extraDice);
    if (crit) {
      dice = dice.map(([n, s]) => [n * 2, s]);
      if (atk.extraCritDice) dice.push([atk.extraCritDice, atk.dice[0][1]]);
    }
    let sum = 0;
    for (const [n, s] of dice) { const r2 = R.roll(n, s); out.dmgRolls.push(...r2.rolls); sum += r2.total; }
    out.dmg = Math.max(1, sum + (atk.dmgBonus || 0));
    out.dmgText = R.diceText(dice, atk.dmgBonus || 0);
    return out;
  };

  // the hero's weapon (or Fire Bolt) attack as an attack descriptor
  R.heroAttack = (s, st) => {
    const a = { toHit: s.toHit, dice: s.dice.slice(), dmgBonus: s.dmgBonus, critMin: s.critMin, adv: 0, extraDice: [], extraCritDice: 0, lucky: !!s.traits.lucky };
    if (s.fireDice) a.extraDice.push([s.fireDice, 6]);
    let adv = 0;
    if (s.cls === 'barbarian') {
      if (st.raging && s.atkAbility === 'str') a.dmgBonus += s.rageDmg;
      if (st.reckless && s.atkAbility === 'str') adv = 1;
      a.extraCritDice += s.brutal;
    }
    if (s.cls === 'rogue' && !s.offhand) adv = 1;         // Steady Aim, its bonus action every turn (an off-hand attack takes that bonus action)
    if (s.traits.savage && s.cls !== 'wizard') a.extraCritDice += 1;
    if (s.heavyDisadv) adv -= 1;                          // small creature with a heavy weapon
    a.adv = Math.max(-1, Math.min(1, adv));
    return a;
  };
  R.monsterAttack = (m, adv) => ({ toHit: m.toHit, dice: m.dice, dmgBonus: m.dmgBonus, critMin: 20, adv: adv || 0 });

  // ---------- gear ----------
  R.RARITIES = [
    { key: 'common', name: 'Common', color: '#c8c3b8', points: 0 },
    { key: 'uncommon', name: 'Uncommon', color: '#5fd35f', points: 1 },
    { key: 'rare', name: 'Rare', color: '#4f9dff', points: 2 },
    { key: 'epic', name: 'Epic', color: '#c065ff', points: 3 },
    { key: 'legendary', name: 'Legendary', color: '#ffa62b', points: 4 },
  ];
  // R.SLOTS: the places on the body gear is worn (S.equip keys). R.ITEM_KINDS: what an item is (item.slot).
  // Two rings and two earrings share a kind; the off-hand takes a shield or, 5e two-weapon fighting, a light weapon.
  R.SLOTS = ['weapon', 'offhand', 'ranged', 'helm', 'earring1', 'earring2', 'amulet', 'armor', 'shirt', 'gloves', 'ring1', 'ring2', 'legs', 'pants', 'boots'];
  R.ITEM_KINDS = ['weapon', 'offhand', 'helm', 'armor', 'boots', 'ring', 'amulet', 'gloves', 'legs', 'earring', 'shirt', 'pants'];
  R.POS_KIND = { ring1: 'ring', ring2: 'ring', earring1: 'earring', earring2: 'earring' };
  R.POS_NAMES = { weapon: 'Main hand', offhand: 'Off-hand', ranged: 'Ranged', helm: 'Helm', earring1: 'Earring', earring2: 'Earring', amulet: 'Amulet', armor: 'Armor', shirt: 'Shirt',
    gloves: 'Gauntlets', ring1: 'Ring', ring2: 'Ring', legs: 'Leggings', pants: 'Pants', boots: 'Boots' };
  R.SLOT_NAMES = { weapon: 'Weapon', offhand: 'Shield', helm: 'Helm', armor: 'Armor', boots: 'Boots', ring: 'Ring', amulet: 'Amulet',
    gloves: 'Gauntlets', legs: 'Leggings', earring: 'Earring', shirt: 'Shirt', pants: 'Pants' };
  // where an item can be worn
  // weapons: a bow, crossbow, sling or darts only in the Ranged slot; a thrown weapon (dagger, handaxe, spear, javelin) in
  // the hands or the Ranged slot
  R.posFor = (it) => {
    if (it.slot === 'ring') return ['ring1', 'ring2'];
    if (it.slot === 'earring') return ['earring1', 'earring2'];
    if (it.slot !== 'weapon' || !R.WEAPONS[it.base]) return [it.slot];
    if (R.isRanged(it.base)) return ['ranged'];
    const out = R.wHas(R.WEAPONS[it.base], 'l') ? ['weapon', 'offhand'] : ['weapon'];
    if (R.canThrow(it.base)) out.push('ranged');
    return out;
  };
  // a weapon in the off-hand: 5e two-weapon fighting wants both weapons Light
  R.offhandWhy = (main, it) => {
    if (it.slot !== 'weapon') return '';                       // a shield: always fits
    if (!R.WEAPONS[it.base] || !R.wHas(R.WEAPONS[it.base], 'l')) return 'Only a light weapon fits the off-hand';
    if (main && R.WEAPONS[main.base] && !R.wHas(R.WEAPONS[main.base], 'l')) return 'Your main weapon must be light too (dagger, shortsword, handaxe, scimitar, light hammer) to fight with two';
    return '';
  };
  R.SLOT_POOL = {
    weapon: { magic: 5, fire: 2 },
    offhand: { ac: 4, con: 1 },
    helm: { int: 2, wis: 2, con: 2, str: 1, dex: 1, ac: 1 },
    armor: { ac: 5, con: 1 },
    boots: { dex: 3, ac: 2 },
    ring: { ac: 3, str: 1, dex: 1, int: 1, con: 1, wis: 1, cha: 1 },
    amulet: { con: 3, wis: 1, cha: 1, str: 1, dex: 1, int: 1 },
    // magic gauntlets and leggings: no armor of their own (5e: the suit sets AC), only what they are enchanted with
    gloves: { str: 3, dex: 2, ac: 1 },
    legs: { dex: 2, con: 2, ac: 1 },
    // the ring's pool, leaning to the mind, plus gold and XP find
    earring: { wis: 3, int: 3, cha: 3, ac: 1, str: 1, dex: 1, con: 1, gold: 1, xp: 1 },
    // under clothes: the ring's pool, leaning to CON (hit points), plus gold and XP find
    shirt: { con: 3, ac: 1, str: 1, dex: 1, int: 1, wis: 1, cha: 1, gold: 1, xp: 1 },
    pants: { con: 3, ac: 1, str: 1, dex: 1, int: 1, wis: 1, cha: 1, gold: 1, xp: 1 },
  };
  const PROP_STEP = { gold: 5, xp: 5 };   // a point of gold or XP find is +5%
  R.PROP_CAP = { magic: 3, ac: 3, fire: 2, gold: 15, xp: 15 };
  R.PROP_TEXT = {
    magic: (v) => '+' + v + ' to hit and damage', fire: (v) => '+' + v + 'd6 fire damage', ac: (v) => '+' + v + ' AC',
    str: (v) => '+' + v + ' STR', dex: (v) => '+' + v + ' DEX', con: (v) => '+' + v + ' CON', int: (v) => '+' + v + ' INT',
    wis: (v) => '+' + v + ' WIS', cha: (v) => '+' + v + ' CHA', gold: (v) => '+' + v + '% gold', xp: (v) => '+' + v + '% XP',
  };
  const NAMES = {
    boots: ['Boots', 'Treads', 'Striders'], gloves: ['Gauntlets', 'Gloves', 'Grips'], legs: ['Leggings', 'Greaves', 'Legguards'],
    earring: ['Earring', 'Stud', 'Hoop'], shirt: ['Shirt', 'Tunic', 'Undershirt'], pants: ['Pants', 'Breeches', 'Trousers'], ring: ['Ring', 'Band', 'Signet'], amulet: ['Amulet', 'Pendant', 'Talisman'], offhand: ['Shield', 'Buckler', 'Aegis'],
  };
  const PREFIX = [['Plain', 'Worn', 'Sturdy'], ['Keen', 'Ember', 'Ashen'], ['Cinder', 'Gleaming', 'Runed'], ['Phoenix', 'Starforged', 'Dragonbone'], ['Emberking\'s', 'Sunfall', 'Worldflame']];
  const pick = (arr) => arr[Math.floor(R.rng() * arr.length)];
  const pickWeighted = (obj) => {
    const keys = Object.keys(obj); let t = keys.reduce((a, k) => a + obj[k], 0); let r = R.rng() * t;
    for (const k of keys) { r -= obj[k]; if (r < 0) return k; } return keys[keys.length - 1];
  };
  // armor drops get better kinds as the game goes on (crIndex)
  const armorFor = (crIndex) => {
    const all = Object.keys(R.ARMOR);
    const top = Math.min(all.length, 4 + Math.floor(crIndex / 2));
    return all[Math.floor(R.rng() * top)];
  };
  R.makeItem = (rarity, slot, base, crIndex) => {
    slot = slot || pick(R.ITEM_KINDS);
    const rar = R.RARITIES[rarity];
    const props = {};
    for (let i = 0; i < rar.points; i++) {
      for (let tries = 0; tries < 10; tries++) {
        const k = pickWeighted(R.SLOT_POOL[slot]);
        if ((props[k] || 0) >= (R.PROP_CAP[k] || 4)) continue;
        props[k] = (props[k] || 0) + (PROP_STEP[k] || 1); break;
      }
    }
    if (rarity === 0 && !base) { const k = R.rng() < 0.5 ? 'gold' : 'xp'; props[k] = Math.max(props[k] || 0, 5); }
    if (rarity === 4) { const k = R.rng() < 0.5 ? 'gold' : 'xp'; props[k] = Math.max(props[k] || 0, 15); }
    let baseName;
    if (slot === 'weapon') { base = base || pick(Object.keys(R.WEAPONS)); baseName = R.WEAPONS[base].name; }
    else if (slot === 'armor') { base = base || armorFor(crIndex || 0); baseName = R.ARMOR[base].name; }
    else if (slot === 'helm') { base = base || pick(Object.keys(R.HELMS)); baseName = R.HELMS[base]; }
    else { base = base || slot; baseName = pick(NAMES[slot]); }
    const pre = PREFIX[rarity][Math.floor(R.rng() * 3)];
    return { slot, base, rarity, name: pre + ' ' + baseName, props, value: R.SELL_PRICE[rarity] };
  };
  // ---------- crafting (DESIGN-CRAFTING.md step 3) ----------
  // one bonus point from the slot's pool, as a drop gets them; false if every bonus is capped
  R.addPropPoint = (it) => {
    const pool = R.SLOT_POOL[it.slot]; if (!pool) return false;
    for (let tries = 0; tries < 20; tries++) {
      const k = pickWeighted(pool);
      if ((it.props[k] || 0) >= (R.PROP_CAP[k] || 4)) continue;
      it.props[k] = (it.props[k] || 0) + (PROP_STEP[k] || 1); return true;
    }
    return false;
  };
  // a reroll: the bonus's points are taken off and dealt again from the pool (they may land on the same bonus)
  R.rerollProp = (it, k) => {
    const n = Math.max(1, Math.round((it.props[k] || 0) / (PROP_STEP[k] || 1)));
    delete it.props[k];
    let left = 0;
    for (let i = 0; i < n; i++) if (!R.addPropPoint(it)) left++;
    if (left) it.props[k] = (it.props[k] || 0) + left * (PROP_STEP[k] || 1);   // points with nowhere to go stay where they were
  };
  // a bonus a rework may change: one from the slot's pool (not the gold or XP find every Common or Legendary is born with,
  // unless the slot's pool has it)
  R.canRework = (it, k) => !!(R.SLOT_POOL[it.slot] && R.SLOT_POOL[it.slot][k]);
  // a new rarity: its name prefix and sell value follow
  R.setRarity = (it, r) => {
    const old = PREFIX[it.rarity] || [];
    for (const w of old) if (it.name.indexOf(w + ' ') === 0) { it.name = pick(PREFIX[r]) + it.name.slice(w.length); break; }
    it.rarity = r; it.value = R.SELL_PRICE[r];
  };
  // the user's picks 2026-12-22: the check total sets the rarity (DC per rarity); the tier caps it; tool abilities
  R.CRAFT_DC = [0, 10, 15, 20, 25];
  R.TIER_CAP = [2, 3, 3, 4];                       // iron Rare, silver Epic, mithral Epic, star-iron Legendary
  R.TOOL_ABILITY = { smith: 'str', leather: 'dex', wood: 'dex', jeweler: 'dex', weaver: 'dex', alchemist: 'int', herbalism: 'wis', cook: 'wis' };
  // the user's pick 2026-12-22: DCs scale by zone, +2 per material tier (the amount is tuning)
  R.CRAFT_DC_TIER = 2;
  R.craftDC = (rarity, tier) => R.CRAFT_DC[rarity] + (rarity > 0 ? R.CRAFT_DC_TIER * (tier || 0) : 0);
  R.craftRarity = (total, tier) => { let r = 0; for (let i = 0; i < 5; i++) if (total >= R.craftDC(i, tier)) r = i; return Math.min(r, R.TIER_CAP[tier] || 0); };
  // tuning (listed in DESIGN-CRAFTING.md): time per rarity, materials and gold to make a piece of a tier
  R.CRAFT_MS = [5, 15, 60, 240, 720].map((m) => m * 60000);
  R.CRAFT_MATS = 5;
  R.CRAFT_GOLD = [50, 250, 2500, 25000];           // half the shop's price of the tier's matching rarity
  R.CRAFT_SLOT_PRICE = [{ gold: 5000, tokens: 30 }, { gold: 25000, tokens: 60 }];   // a second and a third slot

  // the plain gear a class starts with
  R.startGear = (cls, race) => {
    const st = Object.assign({}, R.CLASSES[cls].start);
    if (R.RACES[race].size === 'small' && st.weapon && R.wHas(R.WEAPONS[st.weapon], 'h')) st.weapon = 'battleaxe';
    return st;
  };
  R.starterItem = (slot, base) => {
    const name = slot === 'weapon' ? R.WEAPONS[base].name : slot === 'armor' ? R.ARMOR[base].name : 'Wooden Shield';
    return { slot, base, rarity: 0, name, props: {}, value: R.SELL_PRICE[0], starter: true };
  };
  R.SELL_PRICE = [5, 25, 250, 2500, 10000];
  R.gearBonuses = (equip) => {
    const b = {};
    for (const slot of R.SLOTS) {
      const it = equip && equip[slot]; if (!it) continue;
      for (const k in it.props) if (k !== 'magic' && k !== 'fire') b[k] = (b[k] || 0) + it.props[k];
    }
    return b;
  };
  R.lootRarity = (crIndex, boss) => {
    const cr = crIndex - 2;
    let w = cr <= 4 ? [70, 26, 4, 0, 0] : cr <= 10 ? [40, 38, 18, 4, 0] : cr <= 16 ? [20, 35, 30, 13, 2] : [10, 25, 35, 22, 8];
    if (boss) w = [0, w[1] * 0.5 + 10, w[2] + 50, w[3] + 15, w[4] + 3];
    let t = w.reduce((a, b) => a + b, 0), r = R.rng() * t;
    for (let i = 0; i < 5; i++) { r -= w[i]; if (r < 0) return i; }
    return 0;
  };
  R.DROP_CHANCE = 0.12;

  // ---------- tools (DESIGN-CRAFTING.md step 2) ----------
  // 5e artisan's tools: proficiency adds the proficiency bonus to a tool check; a better kit adds its quality bonus.
  // makes: what the tool will craft (step 3). Gathering tools need no proficiency (gathering uses skills, step 4).
  R.TOOLS = {
    smith: { name: "Smith's tools", makes: 'metal weapons and armor, helms, gauntlets, leggings, shields' },
    leather: { name: "Leatherworker's tools", makes: 'light armor, boots, gloves' },
    wood: { name: "Woodcarver's tools", makes: 'bows, crossbows, staffs, wooden shields, arrows and bolts' },
    jeweler: { name: "Jeweler's tools", makes: 'rings, amulets, earrings' },
    weaver: { name: "Weaver's tools", makes: 'shirts and pants' },
    alchemist: { name: "Alchemist's supplies", makes: 'potions' },
    herbalism: { name: 'Herbalism kit', makes: 'potions' },
    cook: { name: "Cook's utensils", makes: 'food' },
  };
  R.GATHER_TOOLS = {
    pickaxe: { name: 'Pickaxe', for: 'mining' }, woodaxe: { name: 'Woodaxe', for: 'wood cutting' },
    knife: { name: 'Skinning knife', for: 'skinning and hunting' }, sickle: { name: 'Sickle', for: 'herbs and foraging' },
    rod: { name: 'Fishing rod', for: 'fishing' },
  };
  // the user's picks 2026-12-22: plain / fine / masterwork, +0 / +1 / +2. Prices and the zone each is sold from: tuning
  R.TOOL_QUALITY = [
    { name: 'Plain', bonus: 0, price: 100, gatherPrice: 50, zone: 0 },
    { name: 'Fine', bonus: 1, price: 2000, gatherPrice: 1000, zone: 1 },
    { name: 'Masterwork', bonus: 2, price: 20000, gatherPrice: 10000, zone: 2 },
  ];
  R.CLASS_TOOL = { fighter: 'smith', rogue: 'leather', barbarian: 'wood', wizard: 'jeweler' };   // the user's pick 2026-12-22
  R.TRAIN_PRICE = 1000; R.TRAIN_MS = 60 * 60 * 1000;   // tuning: learning a tool at a Smithy
  // what a tool adds to a check (the ability modifier is added by the check itself, step 3/4)
  R.toolBonus = (prof, profs, kits, key) => (profs && profs[key] ? prof : 0) + (kits && kits[key] != null ? R.TOOL_QUALITY[kits[key]].bonus : 0);

  R.POTIONS = [
    { key: 'healing', name: 'Potion of Healing', dice: [[2, 4]], bonus: 2, price: 50 },
    { key: 'greater', name: 'Greater Healing', dice: [[4, 4]], bonus: 4, price: 150 },
    { key: 'superior', name: 'Superior Healing', dice: [[8, 4]], bonus: 8, price: 500 },
    { key: 'supreme', name: 'Supreme Healing', dice: [[10, 4]], bonus: 20, price: 5000 },
  ];
  R.SHOP_PRICE = [100, 500, 5000, 50000, 200000];

  root.EFR = R;
  if (typeof module !== 'undefined') module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
