// Emberfall Idle: the guild bank (the user's design 2026-12-22).
// Members only, at the guild hall in any town; one bank shared by every hall. No limit for now.
// Holds gold, gear, crafting materials, potions, food and monster parts. What is in the bank does not count for quests:
// hand-ins count only what you carry.
(function (root) {
  root.EFBank = function (api) {
    const { R, esc, fmt, toast, sfx } = api, S = api.S;

    function ensure() {
      const g = S().guild;
      if (!g.bank) g.bank = { gold: 0, items: [], mats: {}, potions: {}, food: {}, parts: {} };
      const b = g.bank;
      for (const k of ['mats', 'potions', 'food', 'parts']) if (!b[k]) b[k] = {};
      if (!b.items) b.items = [];
      return b;
    }
    // the stacks you carry, by kind: where each lives on you, and its name
    const KINDS = {
      mats: { mine: () => S().mats || (S().mats = {}), name: (k) => api.matName(k), title: 'Materials' },
      potions: { mine: () => S().res.potions, name: (k) => (R.POTIONS.find((p) => p.key === k) || { name: k }).name, title: 'Potions' },
      food: { mine: () => S().food, name: (k) => api.foodName(k), title: 'Food' },
    };
    const room = () => api.bagMax() - api.bagUsed();

    // ---------- moving things ----------
    function gold(dir, n) {
      const b = ensure(), s = S();
      n = Math.floor(n); if (!(n > 0)) return;
      if (dir === 'in') { n = Math.min(n, s.gold); s.gold -= n; b.gold += n; }
      else { n = Math.min(n, b.gold); b.gold -= n; s.gold += n; }
      if (n) { sfx('coin'); done((dir === 'in' ? 'Banked ' : 'Took out ') + fmt(n) + 'g'); }
    }
    function item(dir, i) {
      const b = ensure(), s = S();
      if (dir === 'in') {
        const it = s.bag[i]; if (!it) return;
        s.bag.splice(i, 1); b.items.push(it); done('Banked ' + it.name);
      } else {
        const it = b.items[i]; if (!it) return;
        if (room() < 1) { toast('Your bag is full.'); return; }
        b.items.splice(i, 1); s.bag.push(it); done('Took out ' + it.name);
      }
    }
    function stack(dir, kind, key) {
      const b = ensure(), mine = KINDS[kind].mine(), bank = b[kind];
      if (dir === 'in') {
        const n = mine[key] || 0; if (!n) return;
        bank[key] = (bank[key] || 0) + n; clear(kind, mine, key);
        done('Banked ' + n + ' × ' + KINDS[kind].name(key));
      } else {
        let n = bank[key] || 0; if (!n) return;
        mine[key] = (mine[key] || 0) + n;
        while (n > 0 && api.bagUsed() > api.bagMax()) { mine[key]--; n--; }   // take only what fits
        if (!mine[key]) clear(kind, mine, key);
        if (!n) { toast('Your bag is full.'); return; }
        bank[key] -= n; if (bank[key] <= 0) delete bank[key];
        done('Took out ' + n + ' × ' + KINDS[kind].name(key) + (bank[key] ? ' (bag full, ' + bank[key] + ' left in the bank)' : ''));
      }
    }
    // materials drop the key; potions and food keep it at 0, as the rest of the game expects
    const clear = (kind, mine, key) => { if (kind === 'mats') delete mine[key]; else mine[key] = 0; };
    // monster parts: { n, v } per monster, v the best price seen; they keep it in the bank
    function parts(dir, key) {
      const b = ensure(), mine = S().guild.parts, from = dir === 'in' ? mine : b.parts, to = dir === 'in' ? b.parts : mine;
      const p = from[key]; if (!p || !p.n) return;
      let n = p.n;
      const t = to[key] || (to[key] = { n: 0, v: 0 }), v0 = t.v;
      t.n += n; t.v = Math.max(t.v, p.v);
      if (dir === 'out') while (n > 0 && api.bagUsed() > api.bagMax()) { t.n--; n--; }   // take only what fits
      if (!n) { if (!t.n) delete to[key]; else t.v = v0; toast('Your bag is full.'); return; }
      p.n -= n; if (p.n <= 0) delete from[key];
      done((dir === 'in' ? 'Banked ' : 'Took out ') + n + ' × ' + key + ' parts' + (dir === 'out' && from[key] ? ' (bag full, ' + from[key].n + ' left in the bank)' : ''));
    }
    function done(text) { toast(esc(text)); api.dirty(); api.save(); }

    // ---------- the bank page, inside the guild hall ----------
    const itemRow = (it, btn) => '<div class="row"><span><b style="color:' + R.RARITIES[it.rarity].color + '">' + esc(it.name) + '</b><br><span class="muted">' + R.RARITIES[it.rarity].name + ' ' + esc(R.SLOT_NAMES[it.slot] || it.slot) + '</span></span>' + btn + '</div>';
    function html() {
      const s = S(), b = ensure();
      let h = '<h4>🏦 Guild bank</h4><p class="muted">One bank for every guild hall. It holds anything, with no limit. What is in the bank does not count for quests.</p>';
      h += '<div class="restbox">In the bank: <b>' + fmt(b.gold) + 'g</b> · on you: ' + fmt(s.gold) + 'g<br>' +
        '<input type="number" min="1" inputmode="numeric" placeholder="amount" data-bkamt style="width:7em"> ' +
        '<button class="btn small" data-bkgold="in">Deposit</button> <button class="btn small" data-bkgold="out">Withdraw</button> ' +
        '<button class="btn small" data-bkgold="inall"' + (s.gold ? '' : ' disabled') + '>Deposit all</button> <button class="btn small" data-bkgold="outall"' + (b.gold ? '' : ' disabled') + '>Withdraw all</button></div>';
      // gear
      h += '<h4>Gear in the bank (' + b.items.length + ')</h4>';
      h += b.items.length ? b.items.map((it, i) => itemRow(it, '<button class="btn small" data-bkitem="out" data-i="' + i + '">Take</button>')).join('') : '<p class="muted">None.</p>';
      const mine = s.bag.map((it, i) => [it, i]);   // worn gear isn't in the bag
      h += '<h4>Gear in your bag (' + mine.length + ')</h4>';
      h += mine.length ? mine.map(([it, i]) => itemRow(it, '<button class="btn small" data-bkitem="in" data-i="' + i + '">Bank</button>')).join('') : '<p class="muted">None.</p>';
      // stacks
      for (const kind of Object.keys(KINDS)) {
        const K = KINDS[kind], m = K.mine(), bk = b[kind];
        const keys = [...new Set(Object.keys(m).filter((k) => m[k] > 0).concat(Object.keys(bk).filter((k) => bk[k] > 0)))];
        if (!keys.length) continue;
        h += '<h4>' + K.title + '</h4>';
        h += keys.map((k) => '<div class="row"><span>' + esc(K.name(k)) + '<br><span class="muted">on you ' + (m[k] || 0) + ' · in the bank ' + (bk[k] || 0) + '</span></span><span>' +
          '<button class="btn small" data-bkstack="in" data-kind="' + kind + '" data-key="' + esc(k) + '"' + (m[k] ? '' : ' disabled') + '>Bank all</button> ' +
          '<button class="btn small" data-bkstack="out" data-kind="' + kind + '" data-key="' + esc(k) + '"' + (bk[k] ? '' : ' disabled') + '>Take all</button></span></div>').join('');
      }
      const pm = S().guild.parts, pb = b.parts;
      const pk = [...new Set(Object.keys(pm).filter((k) => pm[k].n > 0).concat(Object.keys(pb).filter((k) => pb[k].n > 0)))];
      if (pk.length) {
        h += '<h4>Monster parts</h4><p class="muted">Only parts you carry can be sold at the hall.</p>';
        h += pk.map((k) => '<div class="row"><span>🦴 ' + esc(k) + ' parts<br><span class="muted">on you ' + ((pm[k] || {}).n || 0) + ' · in the bank ' + ((pb[k] || {}).n || 0) + '</span></span><span>' +
          '<button class="btn small" data-bkpart="in" data-key="' + esc(k) + '"' + ((pm[k] || {}).n ? '' : ' disabled') + '>Bank all</button> ' +
          '<button class="btn small" data-bkpart="out" data-key="' + esc(k) + '"' + ((pb[k] || {}).n ? '' : ' disabled') + '>Take all</button></span></div>').join('');
      }
      return h;
    }
    function bind(p) {
      p.querySelectorAll('[data-bkpart]').forEach((btn) => btn.onclick = () => parts(btn.dataset.bkpart, btn.dataset.key));
      const amt = () => +((p.querySelector('[data-bkamt]') || {}).value || 0);
      p.querySelectorAll('[data-bkgold]').forEach((btn) => btn.onclick = () => {
        const d = btn.dataset.bkgold, b = ensure();
        if (d === 'inall') gold('in', S().gold); else if (d === 'outall') gold('out', b.gold); else gold(d, amt());
      });
      p.querySelectorAll('[data-bkitem]').forEach((btn) => btn.onclick = () => item(btn.dataset.bkitem, +btn.dataset.i));
      p.querySelectorAll('[data-bkstack]').forEach((btn) => btn.onclick = () => stack(btn.dataset.bkstack, btn.dataset.kind, btn.dataset.key));
    }

    return { ensure, html, bind };
  };
})(window);
