// Emberfall Idle — the Bag of Holding: how much the hero can carry, food, and 5e exhaustion.
// Gear takes a slot each; potions and food stack, 20 to a slot. The bag grows with gold, tokens, levels and a rare drop.
// Rations go one per 50 road steps; with none left the hero gains exhaustion (5e levels 1-4, never death).
// window.EFBag(api) returns the helpers game.js, world.js and tavern.js use.
(function (root) {
  'use strict';
  const STACK = 20, BASE = 40;
  const GOLD_UP = [500, 2000, 8000, 30000, 100000];   // five upgrades of +5 slots
  const MILESTONES = [5, 10, 15, 20];                  // +5 slots each
  const TOKEN_SLOTS = 3, HOLDING_SLOTS = 20;
  const STEPS_PER_RATION = 50, FED_MS = 30 * 60 * 1000;
  // foods: where they are sold, and prices by area
  const FOODS = {
    rations: { name: 'Rations', icon: '🍞', where: 'shop', price: [5, 20, 60, 200], text: 'One is eaten every ' + STEPS_PER_RATION + ' road steps. With none left you tire (exhaustion). A long rest with a ration removes a level.' },
    stew: { name: 'Camp Stew', icon: '🍲', where: 'shop', price: [25, 100, 300, 1000], text: 'Eaten when a rest starts: a short rest heals 2d8 more, a long rest takes 25% less time.' },
    sausage: { name: 'Spiced Sausage', icon: '🥓', where: 'tavern', price: [40, 150, 500, 1500], text: 'Well fed for 30 minutes: +1 to hit.' },
    boar: { name: 'Roast Boar', icon: '🍖', where: 'tavern', price: [60, 250, 800, 2500], text: 'Temporary hit points: 5 + 2 × your level.' },
    cake: { name: 'Honey Cake', icon: '🍯', where: 'tavern', price: [50, 200, 600, 2000], text: 'Well fed for 30 minutes: +10% XP.' },
  };
  const EXH = ['', 'Disadvantage on ability checks', 'Walking takes twice as long', 'Disadvantage on attack rolls and saving throws', 'Hit point maximum halved'];

  root.EFBag = function (api) {
    const { R } = api;
    const S = () => api.S();
    const esc = api.esc, fmt = api.fmt;
    const sfx = (n) => api.sfx && api.sfx(n);

    function ensure() {
      const s = S();
      if (!s.food) s.food = { rations: 10, stew: 2, sausage: 0, boar: 0, cake: 0 };   // a new pack: ten days of rations and two stews
      if (!s.bagUp) s.bagUp = { gold: 0, tokens: 0, holding: false };
      if (!s.fed) s.fed = {};
      if (s.exhaust == null) s.exhaust = 0;
    }
    // ---------- space ----------
    const stacks = (obj) => Object.values(obj || {}).reduce((a, n) => a + Math.ceil((n || 0) / STACK), 0);
    function max() {
      const s = S(), u = s.bagUp || {};
      return BASE + 5 * MILESTONES.filter((l) => s.level >= l).length + 5 * (u.gold || 0) + TOKEN_SLOTS * (u.tokens || 0) + (u.holding ? HOLDING_SLOTS : 0);
    }
    const used = () => S().bag.length + stacks(S().res.potions) + stacks(S().res.ammo) + stacks(S().food) + (api.partsStacks ? api.partsStacks() : 0);
    const full = () => used() >= max();
    const nextGold = () => GOLD_UP[(S().bagUp || {}).gold || 0];
    function buyUpgrade() {
      const s = S(), cost = nextGold();
      if (!cost || s.gold < cost || s.travel.at == null) return;
      s.gold -= cost; s.bagUp.gold++; sfx('buy');
      api.toast('🎒 Bigger bag: ' + max() + ' slots'); api.dirty(); api.save();
    }
    function tokenUpgrade() { S().bagUp.tokens++; }
    // a real Bag of Holding: 10% from a boss, 5% from a rare, once
    function holdingDrop(m) {
      const s = S();
      if (s.bagUp.holding || !(m.boss || m.rare) || Math.random() >= (m.boss ? 0.10 : 0.05)) return false;
      s.bagUp.holding = true; sfx('rare');
      api.say('Among the remains of ' + m.name + ': a Bag of Holding! Your pack holds ' + HOLDING_SLOTS + ' more.', 'h', 'loot');
      api.toast('🎒 Bag of Holding! +' + HOLDING_SLOTS + ' slots');
      return true;
    }

    // ---------- food ----------
    function addFood(k, n) { const f = S().food; f[k] = (f[k] || 0) + n; api.dirty(); }
    function buyFood(k, n) {
      const s = S(), price = FOODS[k].price[s.travel.at != null ? s.travel.at : 0] * n;
      if (s.gold < price) return false;
      s.gold -= price; addFood(k, n); sfx('buy'); api.save();
      return true;
    }
    const priceOf = (k) => FOODS[k].price[S().travel.at != null ? S().travel.at : 0];
    // one road step: every 50, a ration, or a level of exhaustion
    function roadStep(sim) {
      const s = S(), t = s.travel;
      t.fedSteps = (t.fedSteps || 0) + 1;
      if (t.fedSteps < STEPS_PER_RATION) return;
      t.fedSteps = 0;
      if (s.food.rations > 0) {
        s.food.rations--;
        if (!sim && s.food.rations <= 3) api.say('You eat a ration. ' + (s.food.rations ? 'Only ' + s.food.rations + ' left.' : 'That was the last one.'), 'm', 'road');
      } else if (s.exhaust < 4) {
        s.exhaust++;
        if (!sim) { api.say('No rations left. Hunger wears at you: exhaustion ' + s.exhaust + ' (' + EXH[s.exhaust].toLowerCase() + ').', 'r', 'road'); sfx('deny'); }
        api.recalc();
      }
    }
    // a rest starts: a Camp Stew is eaten if you have one
    function restStart() {
      const f = S().food;
      if (f.stew > 0) { f.stew--; return true; }
      return false;
    }
    // a rest ends: the stew's extra healing; a long rest with a ration lifts one level of exhaustion (5e)
    function restEnd(kind, stew, sim) {
      const s = S();
      if (kind === 'short' && stew) {
        const r = R.roll(2, 8).total, mx = api.maxHp();
        s.res.hp = Math.min(mx, s.res.hp + r);
        if (!sim) api.say('The camp stew warms you: +' + r + ' HP.', 'g', 'road');
      }
      if (kind === 'long' && s.exhaust > 0) {
        if (s.food.rations > 0) { s.food.rations--; s.exhaust--; api.recalc(); if (!sim) api.say('Fed and rested, you feel better: exhaustion ' + s.exhaust + '.', 'g', 'road'); }
        else if (!sim) api.say('Without food, the rest does not ease your exhaustion.', 'm', 'road');
      }
    }
    function eat(k) {
      const s = S(), f = s.food;
      if (!(f[k] > 0) || api.inFight()) return;
      if (k === 'boar') { f[k]--; const t = 5 + 2 * s.level; s.res.tempHp = Math.max(s.res.tempHp || 0, t); api.toast('🍖 +' + t + ' temporary HP'); }
      else if (k === 'sausage' || k === 'cake') { f[k]--; s.fed[k] = Math.max(Date.now(), s.fed[k] || 0) + FED_MS; api.toast(FOODS[k].icon + ' Well fed: ' + FOODS[k].text.replace('Well fed for 30 minutes: ', '')); api.recalc(); }
      else return;
      sfx('heal'); api.dirty(); api.save();
    }
    const fed = (k) => (S().fed && S().fed[k] > Date.now());
    // exhaustion and meals, laid over the hero's numbers (called from recalc)
    function applyTo(st) {
      const ex = S().exhaust || 0;
      st.exhaust = ex;
      st.checkAdv = ex >= 1 ? -1 : 0;
      st.slow = ex >= 2;
      st.exhausted3 = ex >= 3;
      if (ex >= 4) st.maxHp = Math.max(1, Math.floor(st.maxHp / 2));
      if (fed('sausage')) { st.toHit += 1; if (st.offhand) st.offhand.toHit += 1; st.fedHit = true; }
      return st;
    }
    const xpMult = () => (fed('cake') ? 1.1 : 1);
    // when a meal runs out the numbers change: this key tells game.js to recalc
    const buffKey = () => (fed('sausage') ? 's' : '') + (fed('cake') ? 'c' : '');

    // ---------- the Bag tab's own parts (game.js adds the gear grid) ----------
    function headHtml() {
      const s = S(), u = used(), m = max();
      let h = '<div class="qhead"><b>🎒 Bag of Holding</b><span class="muted">' + u + ' / ' + m + ' slots</span></div>';
      h += '<div class="bar bagbar"><i style="width:' + Math.min(100, u / m * 100) + '%"></i></div>';
      const parts = ['base ' + BASE], ms = MILESTONES.filter((l) => s.level >= l).length;
      if (ms) parts.push('levels +' + 5 * ms); if (s.bagUp.gold) parts.push('bought +' + 5 * s.bagUp.gold);
      if (s.bagUp.tokens) parts.push('tokens +' + TOKEN_SLOTS * s.bagUp.tokens); if (s.bagUp.holding) parts.push('Bag of Holding +' + HOLDING_SLOTS);
      h += '<p class="muted">' + parts.join(' · ') + '. Grows with levels 5/10/15/20, upgrades at any town Shop, token shop offers, and a Bag of Holding a boss or rare may drop. Potions and food stack ' + STACK + ' to a slot.</p>';
      return h;
    }
    function statusHtml() {
      const s = S(), out = [];
      if (s.exhaust) out.push('<div class="restbox" style="color:#ff9a7a">😫 Exhaustion ' + s.exhaust + ': ' + EXH.slice(1, s.exhaust + 1).join('; ') + '. A long rest with a ration lifts one level.</div>');
      const now = Date.now();
      for (const k of ['sausage', 'cake']) if (fed(k)) out.push('<div class="restbox">' + FOODS[k].icon + ' Well fed (' + FOODS[k].name + '): ' + FOODS[k].text.split(': ')[1] + ' · ' + Math.ceil((s.fed[k] - now) / 60000) + 'm</div>');
      return out.join('');
    }
    function consumablesHtml(potionRow) {
      const s = S(), f = s.food;
      const have = Object.keys(FOODS).filter((k) => f[k] > 0);   // empty food is hidden
      let h = statusHtml() + (have.length ? '<h4>Food</h4>' : '');
      h += have.map((k) => {
        const F = FOODS[k], n = f[k] || 0, eatable = k === 'sausage' || k === 'cake' || k === 'boar';
        return '<div class="row"><span>' + F.icon + ' <b>' + F.name + '</b> ×' + n + '<br><span class="muted">' + F.text + '</span></span>' +
          (eatable ? '<button class="btn small" data-eat="' + k + '"' + (n && !api.inFight() ? '' : ' disabled') + '>Eat</button>' : '<span class="muted">auto</span>') + '</div>';
      }).join('');
      if (!f.rations) h += '<p class="lock">No rations! Buy some at a town Shop before the road.</p>';
      h += '<h4>Potions</h4>' + potionRow;
      return h;
    }
    function questItemsHtml(items) {
      return items.length ? '<h4>Quest items</h4>' + items.map(([n, have, need]) => '<div class="row"><span>📦 ' + esc(n) + '</span><span class="muted">' + have + ' / ' + need + '</span></div>').join('') : '';
    }
    // the town Shop's provisions and bag upgrade
    function shopHtml() {
      const s = S(), town = s.travel.at != null;
      let h = '<h3>Provisions</h3>';
      if (!town) h += '<p class="muted">Provisions and bag upgrades are sold in town.</p>';
      for (const k of ['rations', 'stew']) {
        const F = FOODS[k], p = priceOf(k);
        h += '<div class="row"><span>' + F.icon + ' ' + F.name + ' <span class="muted">have ' + (s.food[k] || 0) + '</span></span><span style="display:flex;gap:4px">' +
          '<button class="btn small" data-food="' + k + '" data-n="1"' + (!town || s.gold < p ? ' disabled' : '') + '>' + fmt(p) + 'g</button>' +
          '<button class="btn small" data-food="' + k + '" data-n="10"' + (!town || s.gold < p * 10 ? ' disabled' : '') + '>×10</button></span></div>';
      }
      const c = nextGold();
      h += '<h3>Bigger bag</h3><div class="row"><span>🎒 +5 slots <span class="muted">(now ' + max() + ', ' + (s.bagUp.gold || 0) + ' / ' + GOLD_UP.length + ' bought)</span></span>' +
        (c ? '<button class="btn small" data-bagup' + (!town || s.gold < c ? ' disabled' : '') + '>' + fmt(c) + 'g</button>' : '<span class="muted">all bought</span>') + '</div>';
      return h;
    }
    function bind(p) {
      p.querySelectorAll('[data-eat]').forEach((b) => b.onclick = () => eat(b.dataset.eat));
      p.querySelectorAll('[data-food]').forEach((b) => b.onclick = () => { if (S().travel.at != null && buyFood(b.dataset.food, +b.dataset.n)) api.dirty(); });
      const u = p.querySelector('[data-bagup]'); if (u) u.onclick = buyUpgrade;
    }
    return { nextGold, ensure, max, used, full, buyUpgrade, tokenUpgrade, holdingDrop, addFood, buyFood, priceOf, roadStep, restStart, restEnd, eat, applyTo, xpMult, buffKey,
      headHtml, consumablesHtml, questItemsHtml, shopHtml, bind, FOODS, TOKEN_SLOTS };
  };
})(window);
