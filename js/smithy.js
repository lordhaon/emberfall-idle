// Emberfall Idle — the Smithy (DESIGN-CRAFTING.md, steps 1-2): crafting materials, salvage, auto-salvage, and tools
// (proficiency, buying kits and gathering tools, training).
// Town and base towns have one. Salvaging a piece gives materials of the zone it dropped in, more for a higher rarity,
// a chance of a rare essence from Epic and Legendary, and half its sell value in gold.
// Which material a piece gives follows the tool that makes it (the user OK'd the mapping, 2026-12-22).
// window.EFSmithy(api) returns the helpers game.js uses.
(function (root) {
  'use strict';
  const STACK = 20;
  // the tiers: one per zone (the user OK'd iron, silver, mithral, star-iron); the other kinds use the zone's name for
  // now (placeholders, the user may name them)
  const TIER = ['Greenmarch', 'Fen', 'Frostfell', 'Starfall'];
  const KINDS = {
    metal: { icon: '⛓', tool: "Smith's tools", names: ['Iron', 'Silver', 'Mithral', 'Star-iron'] },
    leather: { icon: '🟫', tool: "Leatherworker's tools", names: TIER.map((t) => t + ' Leather') },
    wood: { icon: '🪵', tool: "Woodcarver's tools", names: TIER.map((t) => t + ' Timber') },
    gem: { icon: '💎', tool: "Jeweler's tools", names: TIER.map((t) => t + ' Gems') },
    cloth: { icon: '🧵', tool: "Weaver's tools", names: TIER.map((t) => t + ' Cloth') },
    // gathered (step 4): herbs and fish wait for potion and food crafting; flax is woven into cloth at a Smithy
    herb: { icon: '🌿', tool: 'potions (later)', names: TIER.map((t) => t + ' Herbs') },
    fish: { icon: '🐟', tool: 'food (later)', names: TIER.map((t) => t + ' Fish') },
    flax: { icon: '🌾', tool: 'woven into cloth here', names: TIER.map((t) => t + ' Flax') },
  };
  const ESSENCE = 'essence';
  // (tuning) materials per rarity, the essence chance per rarity, and the share of the sell value paid in gold
  const YIELD = [1, 2, 4, 6, 10];
  const ESSENCE_CHANCE = [0, 0, 0, 0.25, 1];
  const GOLD_SHARE = 0.5;
  const WOOD_WEAPONS = ['quarterstaff', 'shortbow', 'longbow', 'handxbow', 'lightxbow', 'heavyxbow'];

  root.EFSmithy = function (api) {
    const { R } = api;
    const S = () => api.S();
    const esc = api.esc, fmt = api.fmt;
    const sfx = (n) => api.sfx && api.sfx(n);

    function ensure() {
      const s = S();
      if (!s.mats) s.mats = {};
      if (s.settings.autoSalvage == null) s.settings.autoSalvage = -1;
      // tools (step 2): each class starts proficient with one tool and owns a plain kit of it
      if (!s.tools) { const k = R.CLASS_TOOL[s.cls]; s.tools = { prof: {}, kits: {}, gear: {}, train: null }; if (k) { s.tools.prof[k] = true; s.tools.kits[k] = 0; } }
      tick();
    }
    // ---------- tools: buying and training ----------
    const T = () => S().tools;
    const prof = () => R.prof(S().level);
    const bonusOf = (key) => R.toolBonus(prof(), T().prof, T().kits, key);
    // a training that finished (also while the app was closed)
    function tick() {
      const t = S().tools && S().tools.train;
      if (!t || Date.now() < t.until) return;
      S().tools.prof[t.key] = true; S().tools.train = null;
      api.toast('⚒ You learned ' + esc(R.TOOLS[t.key].name) + '!'); sfx('quest');
      if (api.say) api.say('Your training is done: you are now proficient with ' + R.TOOLS[t.key].name + '.', 'g');
      api.dirty(); api.save();
    }
    const zoneHere = () => S().travel.at || 0;
    // buy a kit (tools) or a gathering tool (gear) of quality q; a better one replaces the old
    function buy(group, key, q) {
      const s = S(), Q = R.TOOL_QUALITY[q], price = group === 'gear' ? Q.gatherPrice : Q.price, have = T()[group][key];
      if (!atSmithy() || zoneHere() < Q.zone || s.gold < price || (have != null && have >= q)) return;
      s.gold -= price; T()[group][key] = q; sfx('buy');
      api.toast('Bought ' + Q.name + ' ' + esc((group === 'gear' ? R.GATHER_TOOLS : R.TOOLS)[key].name));
      api.dirty(); api.save();
    }
    function train(key) {
      const s = S();
      if (!atSmithy() || T().prof[key] || T().train || s.gold < R.TRAIN_PRICE) return;
      s.gold -= R.TRAIN_PRICE; T().train = { key, until: Date.now() + R.TRAIN_MS }; sfx('buy');
      api.toast('Training started: ' + esc(R.TOOLS[key].name)); api.dirty(); api.save();
    }
    const clock = (ms) => { const m = Math.max(0, Math.ceil(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'; };
    // the hero's tool proficiencies, for the Hero tab
    const profText = () => { ensure(); const k = Object.keys(T().prof); return k.length ? k.map((x) => R.TOOLS[x].name).join(', ') : 'none'; };
    function toolsHtml() {
      const s = S(), t = T(), z = zoneHere();
      const btn = (group, key, have) => R.TOOL_QUALITY.map((Q, q) => {
        if (have != null && have >= q) return '';
        const price = group === 'gear' ? Q.gatherPrice : Q.price;
        if (z < Q.zone) return '';
        return '<button class="btn small" data-smbuy="' + group + ':' + key + ':' + q + '"' + (s.gold < price ? ' disabled' : '') + '>Buy ' + Q.name + ' ' + fmt(price) + 'g</button>';
      }).join(' ');
      const later = R.TOOL_QUALITY.filter((Q) => Q.zone > z).map((Q) => Q.name + ' from ' + api.zoneName(Q.zone));
      const row = (top, sub, btns) => '<div class="toolrow"><div>' + top + '<br><span class="muted">' + sub + '</span></div>' + (btns.trim() ? '<div class="toolbtns">' + btns + '</div>' : '') + '</div>';
      const owned = (have) => have == null ? '<span class="muted">not owned</span>' : R.TOOL_QUALITY[have].name + (R.TOOL_QUALITY[have].bonus ? ' (+' + R.TOOL_QUALITY[have].bonus + ')' : '');
      let h = '<h4>Tools</h4><p class="muted">A tool check adds your proficiency bonus (+' + prof() + ') if you are proficient, and +1 for fine or +2 for masterwork tools. ' + (later.length ? ' Sold in later zones: ' + esc(later.join(', ')) + '.' : '') + '</p>';
      if (t.train) h += '<div class="restbox">📖 Training: ' + esc(R.TOOLS[t.train.key].name) + ' · ' + clock(t.train.until - Date.now()) + ' left</div>';
      for (const key in R.TOOLS) {
        const p = t.prof[key], tr = t.train && t.train.key === key;
        h += row(toolIcon(key, t.kits[key]) + (p ? '✔ ' : '') + '<b>' + esc(R.TOOLS[key].name) + '</b> · ' + owned(t.kits[key]) + (p || t.kits[key] != null ? ' · <b>+' + bonusOf(key) + '</b>' : ''),
          'makes ' + esc(R.TOOLS[key].makes) + (p ? ' · proficient' : ''),
          btn('kits', key, t.kits[key]) + (!p && !tr ? ' <button class="btn small" data-smtrain="' + key + '"' + (t.train || s.gold < R.TRAIN_PRICE ? ' disabled' : '') + '>Learn ' + fmt(R.TRAIN_PRICE) + 'g, ' + clock(R.TRAIN_MS) + '</button>' : ''));
      }
      h += '<h4>Gathering tools</h4><p class="muted">For gathering trips (coming later).</p>';
      for (const key in R.GATHER_TOOLS) {
        const g = R.GATHER_TOOLS[key];
        h += row(toolIcon(key, t.gear[key]) + '<b>' + esc(g.name) + '</b> · ' + owned(t.gear[key]), esc(g.for), btn('gear', key, t.gear[key]));
      }
      return h;
    }
    // ---------- what a piece is made of ----------
    function kindOf(it) {
      if (it.slot === 'weapon') return WOOD_WEAPONS.indexOf(it.base) >= 0 ? 'wood' : it.base === 'sling' ? 'leather' : 'metal';
      if (it.slot === 'armor') { const a = R.ARMOR[it.base]; return a && a.kind === 'light' ? 'leather' : 'metal'; }
      if (it.slot === 'offhand') return it.starter || /wooden/i.test(it.name) ? 'wood' : 'metal';
      if (it.slot === 'gloves') return /gloves/i.test(it.name) ? 'leather' : 'metal';
      if (it.slot === 'boots') return 'leather';
      if (it.slot === 'ring' || it.slot === 'amulet' || it.slot === 'earring') return 'gem';
      if (it.slot === 'shirt' || it.slot === 'pants') return 'cloth';
      return 'metal';   // helm, leggings
    }
    const tierOf = (it) => Math.max(0, Math.min(3, it.z || 0));   // gear from before step 1 has no zone: the first tier
    const matKey = (kind, tier) => kind + tier;
    const matName = (key) => {
      if (key === ESSENCE) return 'Rare Essence';
      const k = KINDS[key.slice(0, -1)]; return k ? k.names[+key.slice(-1)] : key;
    };
    // pixel icons (js/sprites.js, pixel-art/crafting); the emoji stay as a fallback
    const img = (name, cls) => window.EFS && window.EFS.DEFS[name] ? '<img class="' + (cls || 'mi') + '" src="' + window.EFS.url(name, 2) + '" alt="">' : '';
    const matIcon = (key) => img(key === ESSENCE ? 'm_essence' : 'm_' + key) || (key === ESSENCE ? '✨' : (KINDS[key.slice(0, -1)] || {}).icon || '•');
    const TOOL_ICON = { smith: 't_smith', leather: 't_leather', wood: 't_wood', jeweler: 't_jewel', weaver: 't_weave', alchemist: 't_alch', herbalism: 't_herb', cook: 't_cook',
      pickaxe: 't_pick', woodaxe: 't_axe', knife: 't_knife', sickle: 't_sickle', rod: 't_rod' };
    // a tool's icon, framed by the quality owned (none: dimmed)
    const toolIcon = (key, have) => img(TOOL_ICON[key], 'mi tq' + (have == null ? 'n' : have));
    // what salvaging this piece gives (the essence is a chance, shown but not rolled)
    function yieldOf(it) {
      return { key: matKey(kindOf(it), tierOf(it)), n: YIELD[it.rarity] || 1, essence: ESSENCE_CHANCE[it.rarity] || 0, gold: Math.floor((it.value || 0) * GOLD_SHARE) };
    }
    const yieldText = (it) => {
      const y = yieldOf(it);
      return y.n + ' × ' + matName(y.key) + (y.essence >= 1 ? ' + Rare Essence' : y.essence ? ' + ' + Math.round(y.essence * 100) + '% Rare Essence' : '') + ' + ' + fmt(y.gold) + 'g';
    };
    // ---------- bag space: materials stack 20 to a slot ----------
    const stacks = () => Object.values(S().mats || {}).reduce((a, n) => a + Math.ceil((n || 0) / STACK), 0);
    function addMat(key, n) { const m = S().mats; m[key] = (m[key] || 0) + n; }

    // ---------- salvage ----------
    const here = () => api.town();
    const atSmithy = () => S().travel.at != null && api.hasSmithy(here());
    // salvage the hero's bag item at idx; returns the line that says what came of it
    function salvageAt(idx, quiet) {
      const s = S(), it = s.bag[idx]; if (!it) return '';
      const y = yieldOf(it);
      s.bag.splice(idx, 1);
      addMat(y.key, y.n); s.gold += y.gold;
      const ess = y.essence && Math.random() < y.essence;
      if (ess) addMat(ESSENCE, 1);
      const line = esc(it.name) + ': ' + y.n + ' × ' + matName(y.key) + (ess ? ', Rare Essence' : '') + ', +' + fmt(y.gold) + 'g';
      if (!quiet) { api.toast('⚒ ' + line); sfx('buy'); }
      api.dirty(); return line;
    }
    function salvageWhere(test, why) {
      const s = S(), lines = [];
      for (let i = s.bag.length - 1; i >= 0; i--) if (test(s.bag[i])) lines.push(salvageAt(i, true));
      if (!lines.length) return 0;
      sfx('buy'); api.toast('⚒ Salvaged ' + lines.length + (why ? ' ' + why : '') + ' piece' + (lines.length > 1 ? 's' : ''));
      api.say('At the Smithy you break down ' + lines.length + ' piece' + (lines.length > 1 ? 's' : '') + ' of gear.', 'g', 'loot');
      api.save(); return lines.length;
    }
    // a new drop: marked for salvage if auto-salvage says so (it waits in the bag for a Smithy); returns true if marked
    function markDrop(it) {
      ensure();
      if (it.rarity > S().settings.autoSalvage) return false;
      it.salv = true; return true;
    }
    // arriving in a town with a Smithy: marked gear is salvaged at once
    function onTown() {
      ensure();
      if (atSmithy()) salvageWhere((it) => it.salv, 'marked');
    }

    // ---------- crafting (step 3): make, upgrade and reroll, as timed jobs collected at a Smithy ----------
    const TOOL_OF = { metal: 'smith', leather: 'leather', wood: 'wood', gem: 'jeweler', cloth: 'weaver' };
    const KIND_OF_TOOL = { smith: 'metal', leather: 'leather', wood: 'wood', jeweler: 'gem', weaver: 'cloth' };
    // what each gear tool can make: [label, slot, base] (the user OK'd the tool list; arrows and bolts come later)
    function pieces(tool) {
      const out = [];
      if (tool === 'smith' || tool === 'wood' || tool === 'leather') {
        for (const k in R.WEAPONS) if (kindOf({ slot: 'weapon', base: k }) === KIND_OF_TOOL[tool]) out.push([R.WEAPONS[k].name, 'weapon', k]);
      }
      if (tool === 'smith') {
        for (const k in R.ARMOR) if (R.ARMOR[k].kind !== 'light') out.push([R.ARMOR[k].name, 'armor', k]);
        for (const k in R.HELMS) out.push([R.HELMS[k], 'helm', k]);
        out.push(['Shield', 'offhand', null], ['Gauntlets', 'gloves', null], ['Leggings', 'legs', null]);
      }
      if (tool === 'leather') {
        for (const k in R.ARMOR) if (R.ARMOR[k].kind === 'light') out.push([R.ARMOR[k].name, 'armor', k]);
        out.push(['Boots', 'boots', null], ['Gloves', 'gloves', null]);
      }
      if (tool === 'wood') out.push(['Wooden Shield', 'offhand', null]);
      if (tool === 'jeweler') out.push(['Ring', 'ring', null], ['Amulet', 'amulet', null], ['Earring', 'earring', null]);
      if (tool === 'weaver') out.push(['Shirt', 'shirt', null], ['Pants', 'pants', null]);
      return out;
    }
    const C = () => S().craft;
    const ensureCraft = () => { const s = S(); if (!s.craft) s.craft = { slots: 1, jobs: [] }; };
    const ab = (tool) => R.TOOL_ABILITY[tool];
    const checkBonus = (tool) => ((api.stats().mods || {})[ab(tool)] || 0) + bonusOf(tool);
    const rollCheck = (tool) => { const st = api.stats(), r = R.d20(0, !!(st.traits && st.traits.lucky)).natural; return { roll: r, total: r + checkBonus(tool) }; };
    const have = (key) => (S().mats[key] || 0);
    const take = (key, n) => { S().mats[key] -= n; if (S().mats[key] <= 0) delete S().mats[key]; };
    const freeSlot = () => C().jobs.length < C().slots;
    // costs: making a piece; an upgrade is half, a reroll a quarter (tuning)
    const cost = (kind, tier) => {
      const f = kind === 'make' ? 1 : kind === 'upgrade' ? 0.5 : 0.25;
      return { n: Math.ceil(R.CRAFT_MATS * f), gold: Math.round(R.CRAFT_GOLD[tier] * f) };
    };
    const costText = (key, c) => c.n + ' × ' + esc(matName(key)) + ' + ' + fmt(c.gold) + 'g';
    let pick = { tool: '', piece: 0, tier: 0 };
    function startMake() {
      const s = S(), tool = pick.tool, pc = pieces(tool)[pick.piece], tier = pick.tier, key = matKey(KIND_OF_TOOL[tool], tier), c = cost('make', tier);
      if (!pc || !atSmithy() || !freeSlot() || T().kits[tool] == null || have(key) < c.n || s.gold < c.gold) return;
      take(key, c.n); s.gold -= c.gold;
      const chk = rollCheck(tool), r = R.craftRarity(chk.total, tier);
      const it = R.makeItem(r, pc[1], pc[2], 0);
      if (pc[1] === 'gloves' || pc[1] === 'offhand') it.name = it.name.split(' ')[0] + ' ' + pc[0];
      it.z = tier; it.crafted = true;
      C().jobs.push({ kind: 'make', item: it, roll: chk.roll, total: chk.total, tool, until: Date.now() + R.CRAFT_MS[r] });
      sfx('buy'); api.toast('⚒ Crafting ' + esc(pc[0]) + ': ready in ' + clock(R.CRAFT_MS[r]));
      api.dirty(); api.save();
    }
    // upgrade: +1 rarity, keeps its bonuses and adds one; a check at the new rarity's DC; a failure loses half the materials
    function startUpgrade(it) {
      const s = S(), tier = tierOf(it), tool = TOOL_OF[kindOf(it)], key = matKey(kindOf(it), tier), c = cost('upgrade', tier), to = it.rarity + 1;
      if (!atSmithy() || !freeSlot() || T().kits[tool] == null || to > R.TIER_CAP[tier] || have(key) < c.n || s.gold < c.gold) return;
      const idx = s.bag.indexOf(it); if (idx < 0) return;
      s.bag.splice(idx, 1); take(key, c.n); s.gold -= c.gold;
      const chk = rollCheck(tool), ok = chk.total >= R.craftDC(to, tier);
      C().jobs.push({ kind: 'upgrade', item: it, to, ok, roll: chk.roll, total: chk.total, dc: R.craftDC(to, tier), tool, refund: ok ? 0 : c.n - Math.ceil(c.n / 2), key, until: Date.now() + R.CRAFT_MS[to] });
      sfx('buy'); api.toast('⚒ Upgrading ' + esc(it.name) + ': ready in ' + clock(R.CRAFT_MS[to]));
      api.dirty(); api.save();
    }
    function startReroll(it, prop) {
      const s = S(), tier = tierOf(it), tool = TOOL_OF[kindOf(it)], key = matKey(kindOf(it), tier), c = cost('reroll', tier);
      if (!atSmithy() || !freeSlot() || T().kits[tool] == null || !(prop in it.props) || !R.canRework(it, prop) || have(key) < c.n || s.gold < c.gold) return;
      const idx = s.bag.indexOf(it); if (idx < 0) return;
      s.bag.splice(idx, 1); take(key, c.n); s.gold -= c.gold;
      C().jobs.push({ kind: 'reroll', item: it, prop, tool, until: Date.now() + R.CRAFT_MS[it.rarity] });
      sfx('buy'); api.toast('⚒ Reworking ' + esc(it.name) + ': ready in ' + clock(R.CRAFT_MS[it.rarity]));
      api.dirty(); api.save();
    }
    // collect a finished job (at a Smithy, with room in the bag)
    function collect(i) {
      const s = S(), j = C().jobs[i];
      if (!j || Date.now() < j.until || !atSmithy() || (j.kind !== 'weave' && api.bagFull())) return;
      if (j.kind === 'weave') { C().jobs.splice(i, 1); addMat(j.out, 1); sfx('item'); api.toast('🧵 Woven: 1 × ' + esc(matName(j.out))); api.dirty(); api.save(); return; }
      C().jobs.splice(i, 1);
      const it = j.item; let msg;
      if (j.kind === 'make') msg = 'Crafted ' + rarSpan(it) + ' (rolled ' + j.roll + ', total ' + j.total + ')';
      else if (j.kind === 'upgrade') {
        if (j.ok) { R.setRarity(it, j.to); R.addPropPoint(it); msg = 'Upgraded to ' + rarSpan(it) + ' (total ' + j.total + ' vs DC ' + j.dc + ')'; }
        else { if (j.refund) S().mats[j.key] = (S().mats[j.key] || 0) + j.refund; msg = 'The upgrade failed (total ' + j.total + ' vs DC ' + j.dc + '). ' + esc(it.name) + ' is unharmed' + (j.refund ? '; ' + j.refund + ' × ' + esc(matName(j.key)) + ' saved' : '') + '.'; }
      } else { R.rerollProp(it, j.prop); msg = 'Reworked ' + rarSpan(it) + ': ' + esc(propsLine(it)); }
      s.bag.push(it); sfx('item'); api.toast('⚒ ' + msg);
      if (api.say) api.say(msg.replace(/<[^>]+>/g, ''), 'g', 'loot');
      api.dirty(); api.save();
    }
    const rarSpan = (it) => '<b style="color:' + R.RARITIES[it.rarity].color + '">' + esc(it.name) + '</b>';
    const propsLine = (it) => Object.keys(it.props).map((k) => (R.PROP_TEXT[k] ? R.PROP_TEXT[k](it.props[k]) : k)).join(', ') || 'no bonuses';
    // a finished job says so once, wherever the hero is
    function tickJobs() {
      const c = S().craft; if (!c) return;
      for (const j of c.jobs) if (!j.told && Date.now() >= j.until) { j.told = true; api.toast('⚒ ' + esc(j.item.name) + ' is ready at the Smithy'); }
    }
    // weaving: 3 flax into 1 cloth of its tier, a short job (tuning)
    const WEAVE_FLAX = 3, WEAVE_MS = 5 * 60000;
    function startWeave(tier) {
      const key = 'flax' + tier;
      if (!atSmithy() || !freeSlot() || have(key) < WEAVE_FLAX) return;
      take(key, WEAVE_FLAX);
      C().jobs.push({ kind: 'weave', item: { name: matName('cloth' + tier) }, out: 'cloth' + tier, tool: 'weaver', until: Date.now() + WEAVE_MS });
      sfx('buy'); api.toast('🧵 Weaving ' + esc(matName('cloth' + tier)) + ': ready in ' + clock(WEAVE_MS)); api.dirty(); api.save();
    }
    function buySlot(withTokens) {
      const s = S(), p = R.CRAFT_SLOT_PRICE[C().slots - 1]; if (!p || !atSmithy()) return;
      if (withTokens) { if ((s.tokens || 0) < p.tokens) return; s.tokens -= p.tokens; } else { if (s.gold < p.gold) return; s.gold -= p.gold; }
      C().slots++; sfx('buy'); api.toast('⚒ Workbench slot ' + C().slots + ' ready'); api.dirty(); api.save();
    }
    function benchHtml() {
      const s = S(), c = C();
      let h = '<h4>Workbench (' + c.jobs.length + ' / ' + c.slots + ')</h4>';
      c.jobs.forEach((j, i) => {
        const done = Date.now() >= j.until, what = j.kind === 'weave' ? 'Weaving ' + esc(j.item.name) : j.kind === 'make' ? 'Crafting a ' + esc(j.item.base && R.WEAPONS[j.item.base] ? R.WEAPONS[j.item.base].name : R.SLOT_NAMES[j.item.slot]) : (j.kind === 'upgrade' ? 'Upgrading ' : 'Reworking ') + esc(j.item.name);
        h += '<div class="toolrow"><div>' + what + '<br><span class="muted">' + (done ? 'ready' : clock(j.until - Date.now()) + ' left') + ' · ' + esc(R.TOOLS[j.tool].name) + '</span></div>' +
          (done ? '<div class="toolbtns"><button class="btn small primary" data-smcollect="' + i + '"' + (api.bagFull() && j.kind !== 'weave' ? ' disabled' : '') + '>' + (api.bagFull() && j.kind !== 'weave' ? 'Bag full' : 'Collect') + '</button></div>' : '') + '</div>';
      });
      const flax = [0, 1, 2, 3].filter((t) => have('flax' + t) >= WEAVE_FLAX);
      if (flax.length) h += '<div class="toolbtns">' + flax.map((t) => '<button class="btn small" data-smweave="' + t + '"' + (freeSlot() ? '' : ' disabled') + '>Weave ' + WEAVE_FLAX + ' ' + esc(matName('flax' + t)) + ' → 1 cloth</button>').join('') + '</div>';
      const p = R.CRAFT_SLOT_PRICE[c.slots - 1];
      if (p) h += '<div class="toolbtns"><button class="btn small" data-smslot="g"' + (s.gold < p.gold ? ' disabled' : '') + '>Another slot ' + fmt(p.gold) + 'g</button><button class="btn small" data-smslot="t"' + ((s.tokens || 0) < p.tokens ? ' disabled' : '') + '>or 🎟 ' + p.tokens + '</button></div>';
      // make a new piece
      const owned = Object.keys(KIND_OF_TOOL).filter((t) => T().kits[t] != null);
      h += '<h4>Craft new gear</h4>';
      if (!owned.length) return h + '<p class="muted">You need a gear tool kit (smith\'s, leatherworker\'s, woodcarver\'s, jeweler\'s or weaver\'s tools). Buy one below.</p>';
      if (owned.indexOf(pick.tool) < 0) pick = { tool: owned[0], piece: 0, tier: 0 };
      const ps = pieces(pick.tool); if (pick.piece >= ps.length) pick.piece = 0;
      const kind = KIND_OF_TOOL[pick.tool], key = matKey(kind, pick.tier), co = cost('make', pick.tier), b = checkBonus(pick.tool);
      const sel = (name, opts, v) => '<select data-smpick="' + name + '">' + opts.map(([val, label]) => '<option value="' + val + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + label + '</option>').join('') + '</select>';
      h += '<div class="toolrow"><div class="toolbtns">' + sel('tool', owned.map((t) => [t, R.TOOLS[t].name]), pick.tool) + sel('piece', ps.map((p, i) => [i, p[0]]), pick.piece) +
        sel('tier', [0, 1, 2, 3].map((t) => [t, KINDS[kind].names[t] + ' (' + have(matKey(kind, t)) + ')']), pick.tier) + '</div>';
      h += '<p class="muted">Costs ' + costText(key, co) + ' · check d20 ' + (b >= 0 ? '+' : '') + b + ' (' + ab(pick.tool).toUpperCase() + (T().prof[pick.tool] ? ' + proficiency' : '') + (T().kits[pick.tool] ? ' + tools' : '') + ') · up to ' + R.RARITIES[R.TIER_CAP[pick.tier]].name + ' with ' + esc(KINDS[kind].names[pick.tier]) + '<br>' +
        'Rarity by total with ' + esc(KINDS[kind].names[pick.tier]) + ': ' + [1, 2, 3, 4].filter((r) => r <= R.TIER_CAP[pick.tier]).map((r) => R.RARITIES[r].name + ' ' + R.craftDC(r, pick.tier) + '+').join(', ') + '. Takes 5m (Common) to 12h (Legendary).</p>';
      const why = !freeSlot() ? 'Workbench full' : have(key) < co.n ? 'Not enough ' + matName(key) : s.gold < co.gold ? 'Not enough gold' : '';
      h += '<button class="btn primary" data-smmake' + (why ? ' disabled' : '') + '>' + (why ? esc(why) : 'Craft') + '</button></div>';
      return h;
    }
    // a piece's card at the Smithy: salvage, upgrade, reroll
    function itemCard(idx) {
      const s = S(), it = s.bag[idx]; if (!it) return;
      ensureCraft();
      const tier = tierOf(it), kind = kindOf(it), tool = TOOL_OF[kind], key = matKey(kind, tier), hasKit = T().kits[tool] != null;
      let h = '<h3 style="color:' + R.RARITIES[it.rarity].color + '">' + esc(it.name) + '</h3><p class="muted">' + R.RARITIES[it.rarity].name + ' ' + R.SLOT_NAMES[it.slot] + ' · ' + esc(matName(key)) + ' tier · sells for ' + fmt(it.value) + 'g</p><p>' + esc(propsLine(it)) + '</p>';
      h += '<p><b>Salvage:</b> ' + yieldText(it) + '</p>';
      const up = cost('upgrade', tier), rr = cost('reroll', tier), to = it.rarity + 1;
      const upWhy = !hasKit ? 'needs ' + R.TOOLS[tool].name : to > R.TIER_CAP[tier] ? esc(matName(key)) + ' gear tops out at ' + R.RARITIES[R.TIER_CAP[tier]].name : !freeSlot() ? 'workbench full' : have(key) < up.n ? 'not enough ' + matName(key) : s.gold < up.gold ? 'not enough gold' : '';
      if (to <= 4) h += '<p><b>Upgrade to ' + R.RARITIES[Math.min(to, 4)].name + ':</b> ' + costText(key, up) + ', check d20 +' + (hasKit ? checkBonus(tool) : '?') + ' vs DC ' + R.craftDC(to, tier) + '. It keeps its bonuses and gains one; a failure loses half the materials. ' + clock(R.CRAFT_MS[to]) + '.' + (upWhy ? ' <span style="color:var(--bad)">(' + upWhy + ')</span>' : '') + '</p>';
      const props = Object.keys(it.props).filter((k) => R.canRework(it, k)), rrWhy = !hasKit ? 'needs ' + R.TOOLS[tool].name : !props.length ? 'no bonuses that can be reworked' : !freeSlot() ? 'workbench full' : have(key) < rr.n ? 'not enough ' + matName(key) : s.gold < rr.gold ? 'not enough gold' : '';
      h += '<p><b>Rework a bonus:</b> ' + costText(key, rr) + ', ' + clock(R.CRAFT_MS[it.rarity]) + '. Its points are dealt again.' + (rrWhy ? ' <span style="color:var(--bad)">(' + rrWhy + ')</span>' : '') + '</p>';
      if (it.claimed) h += '<p style="color:var(--bad)">A companion claimed this.</p>';
      const btns = [{ text: 'Salvage', fn: () => { if (it.claimed && api.strike) api.strike('you salvaged gear they claimed'); salvageAt(S().bag.indexOf(it)); api.save(); } }];
      if (to <= 4 && !upWhy) btns.push({ text: 'Upgrade', primary: true, fn: () => startUpgrade(it) });
      if (!rrWhy) for (const k of props) btns.push({ text: 'Rework ' + (R.PROP_TEXT[k] ? R.PROP_TEXT[k](it.props[k]) : k), fn: () => startReroll(it, k) });
      btns.push({ text: 'Close' });
      api.modal(h, btns);
    }

    // ---------- quests (step 6): hand-ins, the Smithy board, and the masters' tool lessons ----------
    const gearTools = () => Object.keys(KIND_OF_TOOL).filter((t) => S().tools && S().tools.kits[t] != null);
    const madeWith = (it, q) => it.crafted && TOOL_OF[kindOf(it)] === q.target.tool && it.rarity >= q.target.min;
    function questHave(q) {
      if (q.kind === 'gather') return have(q.target);
      if (q.kind === 'craft') return S().bag.filter((it) => madeWith(it, q)).length;
      return 0;
    }
    function questTake(q) {
      if (q.kind === 'gather') take(q.target, q.need);
      else if (q.kind === 'craft') {   // the lowest piece that will do
        const list = S().bag.filter((it) => madeWith(it, q)).sort((a, b) => a.rarity - b.rarity);
        if (list[0]) S().bag.splice(S().bag.indexOf(list[0]), 1);
      }
    }
    const today = () => new Date().toDateString();
    function board() {
      const s = S();
      if (s.smithyBoard && s.smithyBoard.day === today()) return s.smithyBoard;
      const z = s.travel.at || 0, orders = [];
      for (let i = 0; i < 3; i++) {   // two gathering orders and a crafting one (tuning)
        const q = api.makeQuest(i < 2 || !gearTools().length ? 'gather' : 'craft', z, false, Math.random, 300 + i, 'sm:' + today());
        q.id = 'sm:' + today() + ':' + i; q.smithy = true; q.title = 'Smithy: ' + q.title.replace(/^(Gather|Craft): /, '');
        orders.push({ q, taken: false });
      }
      s.smithyBoard = { day: today(), orders };
      return s.smithyBoard;
    }
    function takeOrder(i) {
      const o = board().orders[i]; if (!o || o.taken) return;
      o.taken = true; o.q.accepted = true; S().quests.log.push(o.q);
      api.toast('Order taken: ' + esc(o.q.title)); sfx('quest'); api.dirty(); api.save();
    }
    // a master's lessons: gather the tool's material, make a piece, make a better one; then the proficiency, free
    const LINE = 3;
    function lineQuest(tool, stage) {
      const z = S().travel.at || 0, kind = KIND_OF_TOOL[tool];
      let q;
      if (stage === 1) {
        q = api.makeQuest('gather', z, false, Math.random, 400, 'tl');
        q.target = matKey(kind, z); q.need = 10; q.text = 'Bring 10 × ' + matName(q.target) + ' to a Smithy. They are handed over.';
      } else {
        q = api.makeQuest('craft', z, false, Math.random, 400 + stage, 'tl');
        q.target = { tool, min: stage === 2 ? 0 : 1 };
        q.text = 'Bring a piece you made with ' + R.TOOLS[tool].name + (stage === 3 ? ', Uncommon or better' : '') + ' to a Smithy. It is handed over.';
      }
      q.id = 'tl:' + tool + ':' + stage + ':' + Date.now(); q.toolLine = tool; q.stage = stage; q.accepted = true;
      q.title = R.TOOLS[tool].name + ' lessons ' + stage + '/' + LINE;
      return q;
    }
    const lineOf = (tool) => S().quests.log.find((q) => q.toolLine === tool && !q.claimed);
    function startLine(tool) {
      if (!atSmithy() || T().prof[tool] || lineOf(tool)) return;
      S().quests.log.push(lineQuest(tool, 1));
      api.say('The Smithy\'s master agrees to teach you ' + R.TOOLS[tool].name + '. First, bring the right materials.', 'g');
      api.toast('📜 ' + esc(R.TOOLS[tool].name) + ' lessons started'); sfx('quest'); api.dirty(); api.save();
    }
    // called when any quest is claimed
    function onQuestClaimed(q) {
      if (!q.toolLine) return;
      if (q.stage < LINE) { S().quests.log.push(lineQuest(q.toolLine, q.stage + 1)); api.toast('📜 Next lesson: ' + esc(R.TOOLS[q.toolLine].name) + ' ' + (q.stage + 1) + '/' + LINE); }
      else {
        T().prof[q.toolLine] = true;
        if (T().train && T().train.key === q.toolLine) T().train = null;
        api.say('The master nods: you are now proficient with ' + R.TOOLS[q.toolLine].name + '.', 'g');
        api.toast('⚒ You learned ' + esc(R.TOOLS[q.toolLine].name) + '!');
      }
      api.save();
    }
    function questsHtml() {
      const s = S(), b = board();
      let h = '<h4>Orders</h4><p class="muted">The Smithy\'s orders for today. Handed in at any Smithy; they stay until done.</p>';
      b.orders.forEach((o, i) => {
        h += '<div class="toolrow"><div><b>' + esc(o.q.title) + '</b><br><span class="muted">' + esc(o.q.text) + ' · ' + fmt(o.q.reward.gold) + 'g, ' + fmt(o.q.reward.xp) + ' XP</span></div>' +
          '<div class="toolbtns">' + (o.taken ? '<span class="muted">taken</span>' : '<button class="btn small" data-smorder="' + i + '">Take</button>') + '</div></div>';
      });
      const ready = s.quests.log.filter((q) => (q.smithy || q.toolLine) && !q.claimed && (q.kind === 'gather' || q.kind === 'craft' ? questHave(q) >= q.need : q.done));
      if (ready.length) h += '<h4>Hand in</h4>' + ready.map((q) => '<div class="toolrow"><div><b>' + esc(q.title) + '</b></div><div class="toolbtns"><button class="btn small primary" data-smclaim="' + esc(q.id) + '">Hand in</button></div></div>').join('');
      h += '<h4>Lessons</h4><p class="muted">The master teaches a tool for free: three tasks, then you are proficient with it.</p>';
      for (const tool of Object.keys(KIND_OF_TOOL)) {
        if (T().prof[tool]) continue;
        const l = lineOf(tool);
        h += '<div class="toolrow"><div><b>' + esc(R.TOOLS[tool].name) + '</b><br><span class="muted">' + (l ? esc(l.title) + ': ' + esc(l.text) + ' (' + Math.min(questHave(l), l.need) + ' / ' + l.need + ')' : 'makes ' + esc(R.TOOLS[tool].makes)) + '</span></div>' +
          (l ? '' : '<div class="toolbtns"><button class="btn small" data-smline="' + tool + '">Start lessons</button></div>') + '</div>';
      }
      return h;
    }

    // ---------- the Smithy page (Map tab, in town) ----------
    function html() {
      ensure();
      const s = S();
      let h = '<div class="qhead"><b>' + (img('s_smithy') || '⚒') + ' Smithy · ' + esc(here().name) + '</b><button class="btn small" data-smleave>Back to town</button></div>';
      h += '<p class="muted">Craft new gear from materials, or tap a piece of yours to salvage, upgrade or rework it. Materials come from salvage: what a piece gives depends on what it is made of and where it was found.</p>';
      tick(); ensureCraft(); tickJobs();
      h += benchHtml();
      const marked = s.bag.filter((it) => it.salv).length, commons = s.bag.filter((it) => it.rarity === 0 && !it.starter).length;
      h += '<div class="mapbtns">' +
        '<button class="btn" data-smmarked' + (marked ? '' : ' disabled') + '>Salvage marked<small>' + marked + ' marked for salvage</small></button>' +
        '<button class="btn" data-smcommon' + (commons ? '' : ' disabled') + '>Salvage all Common<small>' + commons + ' in your bag</small></button></div>';
      const sorted = s.bag.map((it, i) => [it, i]).sort((a, b) => b[0].rarity - a[0].rarity);
      h += '<h4>Your gear (tap for salvage, upgrade, rework)</h4><div class="bag">' + (sorted.length ? sorted.map(([it, i]) => api.cellHtml(it, 'data-smitem="' + i + '"')).join('') : '<p class="muted" style="grid-column:1/-1">No gear in your bag.</p>') + '</div>';
      h += questsHtml() + matsHtml(true) + toolsHtml();
      return h;
    }
    function matsHtml(always) {
      const m = S().mats || {}, keys = Object.keys(m).filter((k) => m[k] > 0);
      const order = (k) => (k === ESSENCE ? 99 : Object.keys(KINDS).indexOf(k.slice(0, -1)) * 10 + +k.slice(-1));
      keys.sort((a, b) => order(a) - order(b));
      if (!keys.length) return always ? '<h4>Materials</h4><p class="muted">None yet. Salvage gear to get some.</p>' : '';
      return '<h4>Materials</h4>' + keys.map((k) => '<div class="row"><span>' + matIcon(k) + ' ' + esc(matName(k)) + ' ×' + m[k] + '</span>' +
        (k === ESSENCE ? '<span class="muted">from Epic and Legendary gear</span>' : '<span class="muted">' + esc(KINDS[k.slice(0, -1)].tool) + '</span>') + '</div>').join('');
    }
    function bind(p) {
      const lv = p.querySelector('[data-smleave]'); if (lv) lv.onclick = () => api.close();
      const mk = p.querySelector('[data-smmarked]'); if (mk) mk.onclick = () => { salvageWhere((it) => it.salv, 'marked'); api.dirty(); };
      const cm = p.querySelector('[data-smcommon]'); if (cm) cm.onclick = () => {
        const n = S().bag.filter((it) => it.rarity === 0 && !it.starter).length;
        api.modal('<h3>Salvage all Common?</h3><p>' + n + ' Common piece' + (n > 1 ? 's' : '') + ' in your bag will be broken down. Starting gear is kept.</p>',
          [{ text: 'Cancel' }, { text: 'Salvage', primary: true, fn: () => { salvageWhere((it) => it.rarity === 0 && !it.starter, 'Common'); api.dirty(); } }]);
      };
      p.querySelectorAll('[data-smitem]').forEach((c) => c.onclick = () => itemCard(+c.dataset.smitem));
      p.querySelectorAll('[data-smcollect]').forEach((b) => b.onclick = () => collect(+b.dataset.smcollect));
      p.querySelectorAll('[data-smorder]').forEach((b) => b.onclick = () => takeOrder(+b.dataset.smorder));
      p.querySelectorAll('[data-smline]').forEach((b) => b.onclick = () => startLine(b.dataset.smline));
      p.querySelectorAll('[data-smclaim]').forEach((b) => b.onclick = () => api.claim(b.dataset.smclaim));
      p.querySelectorAll('[data-smweave]').forEach((b) => b.onclick = () => startWeave(+b.dataset.smweave));
      p.querySelectorAll('[data-smslot]').forEach((b) => b.onclick = () => buySlot(b.dataset.smslot === 't'));
      p.querySelectorAll('[data-smpick]').forEach((sl) => sl.onchange = () => { pick[sl.dataset.smpick] = sl.dataset.smpick === 'tool' ? sl.value : +sl.value; if (sl.dataset.smpick === 'tool') pick.piece = 0; api.dirty(); });
      const mm = p.querySelector('[data-smmake]'); if (mm) mm.onclick = startMake;
      p.querySelectorAll('[data-smbuy]').forEach((b) => b.onclick = () => { const [g, k, q] = b.dataset.smbuy.split(':'); buy(g, k, +q); });
      p.querySelectorAll('[data-smtrain]').forEach((b) => b.onclick = () => { const k = b.dataset.smtrain;
        api.modal('<h3>Learn ' + esc(R.TOOLS[k].name) + '?</h3><p>' + fmt(R.TRAIN_PRICE) + 'g. The training takes ' + clock(R.TRAIN_MS) + ' of real time and goes on while you travel or the app is closed. One training at a time.</p>',
          [{ text: 'Cancel' }, { text: 'Learn', primary: true, fn: () => train(k) }]); });
    }
    // the auto-salvage setting (Menu tab), next to auto-sell
    function settingHtml() {
      ensure();
      const v = S().settings.autoSalvage;
      return '<div class="row"><span>Auto-salvage new drops<br><span class="muted">kept and marked ⚒, broken down at the next Smithy</span></span><select data-autosalvage>' +
        '<option value="-1"' + (v === -1 ? ' selected' : '') + '>Off</option>' +
        R.RARITIES.slice(0, 4).map((r, i) => '<option value="' + i + '"' + (v === i ? ' selected' : '') + '>' + r.name + (i ? ' and below' : '') + '</option>').join('') + '</select></div>';
    }
    function bindSetting(p) {
      const sel = p.querySelector('[data-autosalvage]'); if (sel) sel.onchange = () => { S().settings.autoSalvage = +sel.value; api.save(); };
    }

    return { gearTools, questHave, questTake, onQuestClaimed, tickJobs, tick, profText, bonusOf, ensure, kindOf, tierOf, yieldOf, yieldText, matName, stacks, markDrop, onTown, atSmithy, html, bind, matsHtml, settingHtml, bindSetting, salvageAt };
  };
})(window);
