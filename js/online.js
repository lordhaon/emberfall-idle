// Emberfall Idle — the Online tab (DESIGN-ONLINE.md). Your hero tag (Name#1234) and profile card, friends, chat
// (friends' messages, a party room with each friend whose hero you borrow or who borrows yours, a global room and
// one per zone), and borrowing up to 3 friends' heroes into your party (party.js joinFriend).
// Everything goes through the Midnight Bitworks account (js/sync.js: Sy.api / Sy.where); other players never see
// the Google name, only the tag and the card the server builds from the synced save.
// window.EFOnline(api) returns { html, bind, open, friendGone } for game.js.
(function (root) {
  'use strict';
  const RAR = ['#c8c3b8', '#5fd35f', '#4f9dff', '#c065ff', '#ffa62b'];
  const SLOT_ORDER = ['weapon', 'offhand', 'armor', 'helm', 'amulet', 'ring1', 'ring2', 'gloves', 'boots', 'legs', 'pants', 'shirt', 'earring1', 'earring2'];
  const ZONE_ROOMS = [['z0', 'Greenmarch'], ['z1', 'Drowned Fen'], ['z2', 'Frostfell'], ['z3', 'Starfall']];
  const SOCIAL_EVERY = 30000, CHAT_EVERY = 4000;
  const slug = (tag) => String(tag).replace('#', '-').toLowerCase();
  const hhmm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  root.EFOnline = function (api) {
    const esc = api.esc;
    let state = 'loading';     // loading | none | out | in
    let hero = null, check = null, look = null, lookTag = '', msg = '', busy = false, loaded = 0;
    let sub = 'me', social = null, socialAt = 0, socialBusy = false;
    let room = 'global';       // global | z0..z3 | dm:<tag> | party:<tag>
    const rooms = {};          // room -> { list, last, canPost, why }
    let draft = '', chatFocus = false, chatNote = '', chatBusy = false, sendBusy = false;
    let goneByServer = false;

    const S = () => api.S();
    const Pt = () => api.party();
    const chatOff = () => !!(S() && S().settings && S().settings.chatOff);
    const roomPath = (r) => r.startsWith('dm:') ? 'dm/' + slug(r.slice(3)) : r.startsWith('party:') ? 'party/' + slug(r.slice(6)) : r;
    const roomName = (r) => r === 'global' ? 'Global' : r.startsWith('z') ? (ZONE_ROOMS.find((z) => z[0] === r) || [0, r])[1] : r.startsWith('dm:') ? r.slice(3) : 'Party: ' + r.slice(6);
    const borrowing = () => (social && social.borrowing) || [];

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
        if (hero) loadSocial(true);
      } finally { busy = false; api.refresh(); }
    }

    // ---------- friends, requests, borrowing, gold waiting for you ----------
    async function loadSocial(force) {
      if (socialBusy || !hero || (!force && Date.now() - socialAt < SOCIAL_EVERY)) return;
      socialBusy = true;
      try {
        const r = await api.Sy.api('GET', '/api/emberfall/social');
        if (!r.ok) return;
        social = r.body; socialAt = Date.now();
        await collectMail(social.mail || []);
        // a friend took their hero home (or unfriended you)
        if (S() && Pt()) for (const f of Pt().friends().slice()) {
          if (!borrowing().some((b) => b.id === f.bid) && Date.now() - (f.bornAt || 0) > 20000) Pt().sendHome(f, 'called home by ' + f.terms.tag, false, true);
        }
        badge();
      } finally { socialBusy = false; api.refresh(); }
    }
    async function collectMail(mail) {
      const s = S(); if (!s || !mail.length) return;
      s.online = s.online || { claimed: [] };
      for (const m of mail) {
        if (s.online.claimed.indexOf(m.id) < 0) {
          if (m.gold) api.addGold(m.gold);
          if (m.xp) api.addXp(m.xp);
          const from = (/with (.+)$/.exec(m.note || '') || [])[1] || '';
          const towns = api.addTowns(m.towns || [], from);
          s.online.claimed.push(m.id); s.online.claimed = s.online.claimed.slice(-50);
          const parts = [m.gold ? '💰 +' + api.fmt(m.gold) + 'g' : '', m.xp ? '✨ +' + api.fmt(m.xp) + ' XP' : '', towns.length ? '🗺 ' + towns.length + ' town' + (towns.length > 1 ? 's' : '') : ''].filter(Boolean);
          if (parts.length) api.toast(parts.join(' · ') + ': ' + esc(m.note || 'from a friend'));
          api.save();
          try { if (towns.length) api.say('Your hero came back with directions to ' + towns.join(', ') + ' (on your Map).'); } catch { /* the journal isn't ready: the towns are on the map anyway */ }
        }
        await api.Sy.api('DELETE', '/api/emberfall/mail/' + m.id);
      }
    }
    // unread messages and friend requests, on the Online tab's button
    function badge() {
      const b = document.querySelector('[data-tab="online"]'); if (!b || !social) return;
      let n = (social.incoming || []).length;
      if (!chatOff()) {
        n += (social.friends || []).reduce((a, f) => a + (f.unread || 0), 0);
        n += borrowing().reduce((a, b) => a + (b.unread || 0), 0);
        n += (social.lentTo || []).reduce((a, l) => a + (l.unread || 0), 0);
      }
      let i = b.querySelector('.obadge');
      if (!n) { if (i) i.remove(); return; }
      if (!i) { i = document.createElement('i'); i.className = 'obadge'; b.appendChild(i); }
      i.textContent = n > 99 ? '99+' : String(n);
    }

    // ---------- chat ----------
    function roomData(r) { return rooms[r] || (rooms[r] = { list: [], last: 0, canPost: true, why: null }); }
    async function pollRoom() {
      if (chatBusy || chatOff()) return;
      const r = room, d = roomData(r);
      chatBusy = true;
      try {
        const res = await api.Sy.api('GET', '/api/emberfall/chat/' + roomPath(r) + '/' + d.last);
        if (r !== room) return;
        if (!res.ok) { chatNote = (res.body && res.body.error) || 'Could not load messages (' + res.status + ').'; drawLog(); return; }
        const could = d.canPost;
        d.canPost = res.body.canPost !== false; d.why = res.body.why || null;
        const add = (res.body.msgs || []).filter((m) => !d.list.some((x) => x.id === m.id));
        if (add.length) { d.list = d.list.concat(add).slice(-150); d.last = d.list[d.list.length - 1].id; }
        if (chatNote && chatNote.startsWith('Could not load')) chatNote = '';
        if (could !== d.canPost) api.refresh(); else drawLog();
        // reading a friend's or the party room clears its unread count
        if (social) {
          const f = r.startsWith('dm:') && (social.friends || []).find((x) => x.tag === r.slice(3));
          if (f && f.unread) { f.unread = 0; badge(); }
          if (r.startsWith('party:')) { for (const l of [...borrowing(), ...(social.lentTo || [])]) if (l.tag === r.slice(6)) l.unread = 0; badge(); }
        }
      } finally { chatBusy = false; }
    }
    function logHtml() {
      const d = roomData(room);
      if (!d.list.length) return '<p class="muted">No messages yet.</p>';
      return d.list.map((m) => '<div class="omsg' + (m.mine ? ' me' : '') + '" data-omsg="' + m.id + '"><span class="muted">' + hhmm(m.at) + '</span> <b>' + esc(m.from) + '</b> ' + esc(m.text) + '</div>').join('');
    }
    // new messages go straight into the log, so typing isn't interrupted by a redraw of the tab
    function drawLog() {
      const el = document.getElementById('onLog');
      if (!el) return;
      const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
      el.innerHTML = logHtml();
      if (atEnd) el.scrollTop = el.scrollHeight;
      bindLog(el);
      const n = document.getElementById('onChatNote'); if (n) n.textContent = chatNote;
    }
    function bindLog(el) {
      el.querySelectorAll('[data-omsg]').forEach((row) => row.onclick = () => {
        const m = roomData(room).list.find((x) => String(x.id) === row.dataset.omsg);
        if (!m || m.mine) return;
        const isFriend = social && (social.friends || []).some((f) => f.tag === m.from);
        const btns = [
          { text: 'Report message', fn: () => report(m) },
          { text: 'Block ' + m.from, fn: () => block(m.from) },
        ];
        if (!isFriend && m.from.indexOf('#') > 0) btns.push({ text: 'Add friend', fn: () => addFriend(m.from) });
        btns.push({ text: 'Close', primary: true });
        api.modal('<h3>' + esc(m.from) + '</h3><p>' + esc(m.text) + '</p><p class="muted">Report sends this message and the 10 before it for review. Block hides them from you everywhere.</p>', btns);
      });
    }
    async function send() {
      const text = draft.trim();
      if (!text || sendBusy) return;
      sendBusy = true;
      const r = room;
      try {
        const res = await api.Sy.api('PUT', '/api/emberfall/chat/' + roomPath(r), { text });
        if (res.ok) {
          draft = ''; chatNote = '';
          const d = roomData(r), m = res.body.msg;
          if (m && !d.list.some((x) => x.id === m.id)) d.list.push(m);
          const inp = document.getElementById('onSay'); if (inp) inp.value = '';
          drawLog();
          const el = document.getElementById('onLog'); if (el) el.scrollTop = el.scrollHeight;
        } else { chatNote = (res.body && res.body.error) || 'Could not send (' + res.status + ').'; drawLog(); }
      } finally { sendBusy = false; }
    }
    async function report(m) {
      const r = await api.Sy.api('PUT', '/api/emberfall/report/' + m.id, {});
      api.toast(r.ok ? 'Reported. Thank you.' : 'Could not report (' + r.status + ')');
    }

    // ---------- friends ----------
    async function act(method, path, okText, body) {
      msg = '…'; api.refresh();
      const r = await api.Sy.api(method, path, body || {});
      msg = r.ok ? (okText || '') : ((r.body && r.body.error) || 'Something went wrong (' + r.status + ').');
      await loadSocial(true);
      return r;
    }
    const addFriend = (tag) => act('PUT', '/api/emberfall/friends/' + slug(tag), 'Friend request sent to ' + tag + '.').then((r) => { if (r.ok && r.body.state === 'friends') msg = 'You and ' + tag + ' are friends now.'; api.refresh(); });
    const block = (tag) => act('PUT', '/api/emberfall/block/' + slug(tag), tag + ' is blocked.');
    async function borrow(f) {
      if (!S()) return;
      const p = Pt();
      if (p.friends().length >= p.MAX_FRIENDS && !p.friends().some((x) => x.terms.tag === f.tag)) { msg = 'Your party has ' + p.MAX_FRIENDS + ' friends\' heroes already. Send one home first (Party tab).'; api.refresh(); return; }
      const r = await api.Sy.api('PUT', '/api/emberfall/borrow/' + slug(f.tag), {});
      if (!r.ok) { msg = (r.body && r.body.error) || 'Could not borrow (' + r.status + ').'; api.refresh(); return; }
      if (p.joinFriend(r.body.hero, r.body.borrow, r.body.sharePct)) {
        const nf = p.friends().find((x) => x.bid === r.body.borrow.id); if (nf) nf.bornAt = Date.now();
        msg = r.body.hero.name + ' joins your party. ' + f.tag + ' gets ' + r.body.sharePct + '% of the gold you earn together.';
      } else msg = 'That hero could not join.';
      loadSocial(true);
    }
    // a rest started: fetch each borrowed hero as its owner has it now; party.js applies it when the rest is over
    function refreshBorrowed() {
      const p = Pt(); if (!S() || !p || !p.friends().length) return;
      for (const f of p.friends()) {
        api.Sy.api('GET', '/api/emberfall/borrow/' + slug(f.terms.tag)).then((r) => {
          if (r.ok && r.body && r.body.hero && p.friends().indexOf(f) >= 0) { f.next = r.body.hero; api.save(); }
        }).catch(() => {});
      }
    }
    // party.js: a friend's hero left the party; tell the server unless the server sent it home
    function friendGone(c, byServer) {
      if (c && room === 'party:' + c.terms.tag) room = 'global';
      if (byServer || goneByServer || !c) return;
      api.Sy.api('DELETE', '/api/emberfall/borrow/' + slug(c.terms.tag)).then(() => loadSocial(true));
    }

    // ---------- the tab ----------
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
    const dot = (on) => '<i class="odot' + (on ? ' on' : '') + '" title="' + (on ? 'playing now' : 'away') + '"></i>';
    const unreadTag = (n) => (n && !chatOff() ? ' <i class="obadge in">' + n + '</i>' : '');

    function meHtml() {
      let h = '';
      if (check && check.flagged) h += '<p style="color:var(--bad)">Your save failed a check' + (check.reason ? ' (' + esc(check.reason) + ')' : '') + '. You can keep playing, but you\'re left off leaderboards, the market and world-boss rewards ' + (check.kind === 'growth' ? 'until it\'s cleared by hand.' : 'until a later save passes.') + '</p>';
      h += card(hero, true);
      if (social) {
        h += '<label class="row" style="justify-content:flex-start;gap:8px"><input type="checkbox" data-onlend' + (social.me.lend ? ' checked' : '') + '> Let friends borrow my hero <span class="muted">(you get ' + social.sharePct + '% of the gold they earn with it, 5% of their battle XP, and the towns they find)</span></label>';
        if ((social.lentTo || []).length) {
          h += '<h4>Your hero is adventuring with</h4>' + social.lentTo.map((l) => '<div class="row"><span>' + esc(l.tag) + ' <span class="muted">' + esc(l.hero) + ' · level ' + l.level + '</span>' + unreadTag(l.unread) + '</span><span><button class="btn small" data-onroom="party:' + esc(l.tag) + '">Chat</button> <button class="btn small" data-oncall="' + esc(l.tag) + '">Call home</button></span></div>').join('');
        }
      }
      h += '<details style="margin-top:6px"><summary class="muted">Change your tag\'s name</summary><input type="text" id="onName" maxlength="16" value="' + esc(hero.name) + '"><button class="btn" data-onclaim style="margin-top:6px">Change name</button></details>';
      return h;
    }
    function friendsHtml() {
      let h = '<div class="row"><input type="text" id="onLook" placeholder="Hero tag, like Bane#4821" value="' + esc(lookTag) + '"><button class="btn" data-onlook>Find</button></div>';
      if (look) {
        h += card(look, false);
        const known = social && [...social.friends, ...social.outgoing, ...social.incoming].some((f) => f.tag === look.tag);
        if (!known && social && look.tag !== social.me.tag) h += '<button class="btn primary" data-onadd="' + esc(look.tag) + '">Add friend</button>';
      }
      if (!social) return h + '<p class="muted">Loading friends…</p>';
      if (social.incoming.length) h += '<h4>Friend requests</h4>' + social.incoming.map((f) => '<div class="row"><span>' + esc(f.tag) + ' <span class="muted">' + esc(f.hero) + ' · level ' + f.level + '</span></span><span><button class="btn small primary" data-onadd="' + esc(f.tag) + '">Accept</button> <button class="btn small" data-onremove="' + esc(f.tag) + '">Decline</button></span></div>').join('');
      const bs = borrowing(), full = bs.length >= social.maxBorrows;
      if (bs.length) {
        h += '<h4>In your party (' + bs.length + ' / ' + social.maxBorrows + ')</h4>' + bs.map((b) => '<div class="quest bonus"><div class="qr"><span><b>' + esc(b.hero) + '</b> <span class="muted">' + esc(b.tag) + '\'s hero</span>' + unreadTag(b.unread) + '</span></div>' +
          '<div class="npcacts"><button class="btn small" data-onroom="party:' + esc(b.tag) + '">Chat with ' + esc(b.tag) + '</button><button class="btn small" data-onsendhome="' + esc(b.tag) + '">Send home</button></div></div>').join('');
      }
      h += '<h4>Friends (' + social.friends.length + ')</h4>';
      if (!social.friends.length) h += '<p class="muted">No friends yet. Find a hero by tag and add them, or tap a name in chat.</p>';
      h += social.friends.map((f) => '<div class="quest"><div class="qr"><span>' + dot(f.online) + ' <b>' + esc(f.tag) + '</b>' + unreadTag(f.unread) + '<br><span class="muted">' + esc(f.hero) + ' · ' + esc(api.heroLine(f)) + ' · ' + esc(f.zoneName) + '</span></span></div>' +
        '<div class="npcacts"><button class="btn small" data-onroom="dm:' + esc(f.tag) + '">Message</button>' +
        (!f.lend ? '<button class="btn small" disabled>Not lending</button>' : bs.some((b) => b.tag === f.tag) ? '<button class="btn small" disabled>In your party</button>' : '<button class="btn small" data-onborrow="' + esc(f.tag) + '"' + (full ? ' disabled' : '') + '>Borrow hero<small>' + (full ? 'party full' : social.sharePct + '% of gold to them') + '</small></button>') +
        '<button class="btn small" data-onprofile="' + esc(f.tag) + '">Profile</button><button class="btn small" data-onmore="' + esc(f.tag) + '">More</button></div></div>').join('');
      if (social.outgoing.length) h += '<h4>Waiting for them</h4>' + social.outgoing.map((f) => '<div class="row"><span>' + esc(f.tag) + '</span><button class="btn small" data-onremove="' + esc(f.tag) + '">Cancel</button></div>').join('');
      if (social.blocked.length) h += '<details><summary class="muted">Blocked (' + social.blocked.length + ')</summary>' + social.blocked.map((f) => '<div class="row"><span>' + esc(f.tag) + '</span><button class="btn small" data-onunblock="' + esc(f.tag) + '">Unblock</button></div>').join('') + '</details>';
      return h;
    }
    function chatHtml() {
      if (chatOff()) return '<p class="muted">Chat is off: no messages are shown, from anyone.</p><button class="btn" data-onchaton>Turn chat on</button>';
      let h = '<div class="subtabs orooms"><button data-onroom="global"' + (room === 'global' ? ' class="on"' : '') + '>Global</button>' +
        ZONE_ROOMS.map(([k, n]) => '<button data-onroom="' + k + '"' + (room === k ? ' class="on"' : '') + '>' + n + '</button>').join('');
      for (const b of borrowing()) h += '<button data-onroom="party:' + esc(b.tag) + '"' + (room === 'party:' + b.tag ? ' class="on"' : '') + '>Party: ' + esc(b.hero) + (b.unread ? ' <i class="sdot"></i>' : '') + '</button>';
      if (room.startsWith('dm:') || (room.startsWith('party:') && !borrowing().some((b) => room === 'party:' + b.tag))) h += '<button class="on">' + esc(roomName(room)) + '</button>';
      h += '</div>';
      const d = roomData(room);
      if (room.startsWith('dm:')) h += '<p class="muted">Only you and ' + esc(room.slice(3)) + ' see these messages.</p>';
      else if (room.startsWith('party:')) h += '<p class="muted">The party room: you and ' + esc(room.slice(6)) + ', while one of you has the other\'s hero.</p>';
      h += '<div class="olog" id="onLog">' + logHtml() + '</div>';
      if (d.canPost) h += '<div class="row osay"><input type="text" id="onSay" maxlength="200" placeholder="Message ' + esc(roomName(room)) + '" autocomplete="off"><button class="btn primary" data-onsend>Send</button></div>';
      else h += '<p class="muted">' + esc(d.why || 'You can read this room but not write in it yet.') + '</p>';
      h += '<p class="muted" id="onChatNote">' + esc(chatNote) + '</p>';
      h += '<p class="muted">Tap a message to report or block. Links are removed; up to 200 letters, one message every 3 seconds; kept 7 days. <a href="#" data-onchatoff>Turn chat off</a></p>';
      return h;
    }

    function html() {
      if (state === 'loading') { load(); return '<h3>Online</h3><p class="muted">Connecting…</p>'; }
      load();
      let h = '<h3>Online</h3>';
      if (state === 'none') return h + '<p class="muted">Online play uses your Midnight Bitworks account. Play in the Android app (sign in from the Menu) or at midnightbitworks.com.</p>';
      if (state === 'out') {
        h += '<p class="muted">Sign in to your Midnight Bitworks account to play online: hero tags, friends, chat and borrowing a friend\'s hero.</p>';
        if (api.Sy.on) h += '<button class="btn primary" data-onsignin>Sign in with Google</button>';
        else h += '<p class="muted">On the website: sign in at the top of the page, then reload.</p>';
        return h;
      }
      if (!hero) {
        h += '<p>Pick a name for your <b>hero tag</b>. Other players see this, never your Google name. The server adds 4 numbers (like <b>Bane#4821</b>), so names can repeat.</p>';
        h += '<input type="text" id="onName" maxlength="16" placeholder="3 to 16 letters or numbers" value="' + esc(api.heroName()) + '">';
        h += '<button class="btn primary" data-onclaim style="margin-top:8px">Take this name</button>';
        if (msg) h += '<p class="muted">' + esc(msg) + '</p>';
        return h;
      }
      const reqs = social ? social.incoming.length : 0;
      const unread = social && !chatOff() ? social.friends.reduce((a, f) => a + (f.unread || 0), 0) + borrowing().reduce((a, b) => a + (b.unread || 0), 0) : 0;
      h += '<div class="subtabs"><button data-onsub="me"' + (sub === 'me' ? ' class="on"' : '') + '>' + esc(hero.tag) + '</button>' +
        '<button data-onsub="friends"' + (sub === 'friends' ? ' class="on"' : '') + '>Friends' + (reqs || unread ? ' <i class="sdot"></i>' : '') + '</button>' +
        '<button data-onsub="chat"' + (sub === 'chat' ? ' class="on"' : '') + '>Chat</button></div>';
      if (msg) h += '<p class="muted">' + esc(msg) + '</p>';
      h += sub === 'me' ? meHtml() : sub === 'friends' ? friendsHtml() : chatHtml();
      return h;
    }

    function bind(p) {
      const q = (s) => p.querySelector(s), all = (s, f) => p.querySelectorAll(s).forEach((b) => { b.onclick = (e) => { e.preventDefault(); f(b); }; });
      if (q('[data-onsignin]')) q('[data-onsignin]').onclick = () => { api.Sy.signIn(); state = 'loading'; loaded = 0; };
      if (q('[data-onclaim]')) q('[data-onclaim]').onclick = async () => {
        const name = (q('#onName').value || '').trim();
        msg = 'Saving…'; api.refresh();
        const r = await api.Sy.api('PUT', '/api/emberfall/me', { name });
        if (r.ok) { hero = r.body.hero; check = r.body.check || null; msg = 'Your hero tag is ' + hero.tag + '.'; loadSocial(true); }
        else msg = (r.body && r.body.error) || ('Could not save the name (' + r.status + ').');
        api.refresh();
      };
      if (q('[data-onlook]')) q('[data-onlook]').onclick = () => lookUp((q('#onLook').value || '').trim());
      all('[data-onsub]', (b) => { sub = b.dataset.onsub; msg = ''; if (sub === 'chat') pollRoom(); else loadSocial(true); api.refresh(); });
      all('[data-onroom]', (b) => { room = b.dataset.onroom; sub = 'chat'; chatNote = ''; msg = ''; pollRoom(); api.refresh(); });
      all('[data-onadd]', (b) => addFriend(b.dataset.onadd));
      all('[data-onremove]', (b) => act('DELETE', '/api/emberfall/friends/' + slug(b.dataset.onremove), ''));
      all('[data-onunblock]', (b) => act('DELETE', '/api/emberfall/block/' + slug(b.dataset.onunblock), b.dataset.onunblock + ' is unblocked.'));
      all('[data-onprofile]', (b) => lookUp(b.dataset.onprofile));
      all('[data-onborrow]', (b) => { const f = social.friends.find((x) => x.tag === b.dataset.onborrow); if (f) borrow(f); });
      all('[data-onsendhome]', (b) => { const f = Pt().friends().find((x) => x.terms.tag === b.dataset.onsendhome); if (f) Pt().sendHome(f, 'you sent them home'); else act('DELETE', '/api/emberfall/borrow/' + slug(b.dataset.onsendhome), ''); });
      all('[data-oncall]', (b) => act('DELETE', '/api/emberfall/lend/' + slug(b.dataset.oncall), 'Your hero is heading home from ' + b.dataset.oncall + '.'));
      all('[data-onmore]', (b) => {
        const tag = b.dataset.onmore;
        api.modal('<h3>' + esc(tag) + '</h3>', [
          { text: 'Remove friend', fn: () => act('DELETE', '/api/emberfall/friends/' + slug(tag), tag + ' is no longer your friend.') },
          { text: 'Block', fn: () => block(tag) },
          { text: 'Close', primary: true },
        ]);
      });
      const lend = q('[data-onlend]'); if (lend) lend.onchange = () => act('PUT', '/api/emberfall/settings', lend.checked ? 'Friends can borrow your hero.' : 'Your hero is not lent out any more.', { lend: lend.checked });
      all('[data-onchatoff]', () => { S().settings.chatOff = true; api.save(); badge(); api.refresh(); });
      all('[data-onchaton]', () => { S().settings.chatOff = false; api.save(); pollRoom(); badge(); api.refresh(); });
      const say = q('#onSay');
      if (say) {
        say.value = draft;
        say.oninput = () => { draft = say.value; };
        say.onfocus = () => { chatFocus = true; };
        say.onblur = () => { chatFocus = false; };
        say.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
        if (chatFocus) { say.focus(); say.setSelectionRange(say.value.length, say.value.length); }
      }
      if (q('[data-onsend]')) q('[data-onsend]').onclick = () => send();
      const log = q('#onLog'); if (log) { log.scrollTop = log.scrollHeight; bindLog(log); }
    }
    async function lookUp(t) {
      lookTag = t;
      const m = lookTag.match(/^([A-Za-z0-9]{3,16})\s*#\s*(\d{4})$/);
      if (!m) { msg = 'Type a tag like Bane#4821.'; look = null; api.refresh(); return; }
      sub = 'friends'; msg = 'Looking…'; api.refresh();
      const r = await api.Sy.api('GET', '/api/emberfall/hero/' + m[1].toLowerCase() + '-' + m[2]);
      look = r.ok ? r.body.hero : null;
      msg = r.ok ? '' : r.status === 404 ? 'No hero with that tag.' : 'Could not look that up (' + r.status + ').';
      api.refresh();
    }

    // the tab opened: fetch fresh
    function open() { loaded = 0; load(true); if (sub === 'chat') pollRoom(); }
    // in the background: friends and gold every 30 s, the open chat room every 4 s
    setTimeout(() => load(true), 3000);
    setInterval(() => {
      if (document.visibilityState !== 'visible' || state !== 'in' || !hero) return;
      loadSocial(false);
      if (api.tab() === 'online' && sub === 'chat') pollRoom();
    }, CHAT_EVERY);
    return { html, bind, open, friendGone, refreshBorrowed };
  };
})(window);
