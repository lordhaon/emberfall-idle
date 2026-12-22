// Emberfall Idle — the Online tab (DESIGN-ONLINE.md). Step 1: your hero tag (Name#1234) and profile cards.
// Everything goes through the Midnight Bitworks account (js/sync.js: Sy.api / Sy.where); other players never see
// the Google name, only the tag and the card the server builds from the synced save.
// window.EFOnline(api) returns { html, bind, open } for game.js.
(function (root) {
  'use strict';
  const RAR = ['#c8c3b8', '#5fd35f', '#4f9dff', '#c065ff', '#ffa62b'];
  const SLOT_ORDER = ['weapon', 'offhand', 'armor', 'helm', 'amulet', 'ring1', 'ring2', 'gloves', 'boots', 'legs', 'pants', 'shirt', 'earring1', 'earring2'];

  root.EFOnline = function (api) {
    const esc = api.esc;
    let state = 'loading';     // loading | none | out | in
    let hero = null, check = null, look = null, lookTag = '', msg = '', busy = false, loaded = 0;

    async function load(force) {
      if (busy || (!force && Date.now() - loaded < 30000)) return;
      busy = true;
      try {
        const w = await api.Sy.where();
        if (w === 'none' || w === 'out') { state = w; return; }
        const r = await api.Sy.api('GET', '/api/emberfall/me');
        if (r.status === 401) { state = 'out'; return; }
        if (!r.ok) { state = 'in'; msg = 'Could not reach the server (' + r.status + ').'; return; }
        state = 'in'; hero = r.body.hero; check = r.body.check || null; loaded = Date.now();
      } finally { busy = false; api.refresh(); }
    }

    function card(h, mine) {
      const c = h.card;
      let s = '<div class="ocard">';
      s += '<div class="otag">' + esc(h.tag) + (mine ? ' <span class="muted">(you)</span>' : '') + '</div>';
      if (!c) return s + '<p class="muted">No hero synced yet.</p></div>';
      const pic = api.portrait(c);
      s += '<div class="ohead">' + (pic ? '<img src="' + pic + '" alt="">' : '') + '<div><b>' + esc(c.hero) + '</b><br><span class="muted">' + esc(api.heroLine(c)) + '</span>' +
        '<br><span class="muted">' + esc(c.zoneName) + ' · campaign act ' + Math.min(4, c.acts + 1) + (c.acts >= 4 ? ' (done)' : '') + '</span></div></div>';
      s += '<div class="row"><span class="muted">Record</span><span>' + api.fmt(c.kills) + (c.kills === 1 ? ' kill · ' : ' kills · ') + api.fmt(c.bosses) + (c.bosses === 1 ? ' boss' : ' bosses') + '</span></div>';
      const gear = (c.gear || []).slice().sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
      if (gear.length) s += '<div class="ogear">' + gear.map((g) => '<span style="color:' + (RAR[g.rarity] || RAR[0]) + '">' + esc(g.name) + '</span>').join('') + '</div>';
      return s + '</div>';
    }

    function html() {
      if (state === 'loading') { load(); return '<h3>Online</h3><p class="muted">Connecting…</p>'; }
      load();
      let h = '<h3>Online</h3>';
      if (state === 'none') return h + '<p class="muted">Online play uses your Midnight Bitworks account. Play in the Android app (sign in from the Menu) or at midnightbitworks.com.</p>';
      if (state === 'out') {
        h += '<p class="muted">Sign in to your Midnight Bitworks account to play online: hero tags, and soon leaderboards, friends, chat, guilds, the market and world bosses.</p>';
        if (api.Sy.on) h += '<button class="btn primary" data-onsignin>Sign in with Google</button>';
        else h += '<p class="muted">On the website: sign in at the top of the page, then reload.</p>';
        return h;
      }
      if (!hero) {
        h += '<p>Pick a name for your <b>hero tag</b>. Other players see this, never your Google name. The server adds 4 numbers (like <b>Bane#4821</b>), so names can repeat.</p>';
        h += '<input type="text" id="onName" maxlength="16" placeholder="3 to 16 letters or numbers" value="' + esc(api.heroName()) + '">';
        h += '<button class="btn primary" data-onclaim style="margin-top:8px">Take this name</button>';
      } else {
        if (check && check.flagged) h += '<p style="color:var(--bad)">Your save failed a check' + (check.reason ? ' (' + esc(check.reason) + ')' : '') + '. You can keep playing, but you\'re left off leaderboards, the market and world-boss rewards ' + (check.kind === 'growth' ? 'until it\'s cleared by hand.' : 'until a later save passes.') + '</p>';
        h += card(hero, true);
        h += '<details style="margin-top:6px"><summary class="muted">Change your tag\'s name</summary><input type="text" id="onName" maxlength="16" value="' + esc(hero.name) + '"><button class="btn" data-onclaim style="margin-top:6px">Change name</button></details>';
        h += '<h4>Look up a hero</h4><div class="row"><input type="text" id="onLook" placeholder="Name#1234" value="' + esc(lookTag) + '"><button class="btn" data-onlook>Find</button></div>';
        if (look) h += card(look, false);
        h += '<p class="muted" style="margin-top:12px">Coming next: leaderboards, friends and chat, guilds, the market and world bosses.</p>';
      }
      if (msg) h += '<p class="muted">' + esc(msg) + '</p>';
      return h;
    }

    function bind(p) {
      const q = (s) => p.querySelector(s);
      if (q('[data-onsignin]')) q('[data-onsignin]').onclick = () => { api.Sy.signIn(); state = 'loading'; loaded = 0; };
      if (q('[data-onclaim]')) q('[data-onclaim]').onclick = async () => {
        const name = (q('#onName').value || '').trim();
        msg = 'Saving…'; api.refresh();
        const r = await api.Sy.api('PUT', '/api/emberfall/me', { name });
        if (r.ok) { hero = r.body.hero; check = r.body.check || null; msg = 'Your hero tag is ' + hero.tag + '.'; }
        else msg = (r.body && r.body.error) || ('Could not save the name (' + r.status + ').');
        api.refresh();
      };
      if (q('[data-onlook]')) q('[data-onlook]').onclick = async () => {
        lookTag = (q('#onLook').value || '').trim();
        const m = lookTag.match(/^([A-Za-z0-9]{3,16})\s*#\s*(\d{4})$/);
        if (!m) { msg = 'Type a tag like Bane#4821.'; look = null; api.refresh(); return; }
        msg = 'Looking…'; api.refresh();
        const r = await api.Sy.api('GET', '/api/emberfall/hero/' + m[1].toLowerCase() + '-' + m[2]);
        look = r.ok ? r.body.hero : null;
        msg = r.ok ? '' : r.status === 404 ? 'No hero with that tag.' : 'Could not look that up (' + r.status + ').';
        api.refresh();
      };
    }
    // the tab opened: fetch fresh
    function open() { loaded = 0; load(true); }
    return { html, bind, open };
  };
})(window);
