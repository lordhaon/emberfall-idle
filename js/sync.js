// Emberfall Idle — the Midnight Bitworks account in the Android app: sign in with Google and keep the save in step
// with the account at midnightbitworks.com (the same save the website's Play page uses).
// The app does the network calls (window.EmberfallApp.accountApi); the sign-in token never reaches this page.
// Like the website: every upload says which account save it last saw (ifUpdated), so a save made on another device
// is never overwritten; when the two differ the player sees both and picks.
// window.EFSync(api) returns the helpers game.js uses. In a browser (no app bridge) it does nothing:
// the website's Play page syncs there.
(function (root) {
  'use strict';
  const GAME = 'emberfall', SAVE_KEY = 'emberfall.save.v1';
  const AT_KEY = 'mb.at.' + GAME;            // updatedAt of the account save this phone last matched
  const OWNER_KEY = 'mb.owner.' + GAME;      // the account that save belongs to
  const EVERY_MS = 2 * 60 * 1000;            // upload at most this often while playing, and when the app is hidden

  root.EFSync = function (api) {
    const app = root.EmberfallApp;
    const on = !!(app && app.accountApi);
    let calls = 0, lastUpload = 0, lastSent = null, busy = false, blocked = false, note = '';
    const waiting = {};

    root.mbApiDone = (id, status, text) => {
      const f = waiting[id]; delete waiting[id];
      let body = null; try { body = text ? JSON.parse(text) : null; } catch (e) { /* not JSON */ }
      if (f) f({ status, ok: status >= 200 && status < 300, body });
    };
    root.mbAccountEvent = (ev) => {
      if (ev && ev.ok) { note = ''; check(true); } else { note = ev && ev.error ? ev.error : ''; }
      api.refresh();
    };
    const call = (method, path, body) => new Promise((res) => {
      const id = ++calls; waiting[id] = res;
      app.accountApi(id, method, path, body == null ? '' : JSON.stringify(body));
    });

    const account = () => { if (!on) return null; try { const a = JSON.parse(app.account() || '{}'); return a.signedIn ? a : null; } catch (e) { return null; } };
    const summary = (raw) => { try { const s = JSON.parse(raw); return { name: s.name, level: s.level, cls: s.cls }; } catch (e) { return null; } };
    const sumText = (s) => (s ? (s.name || 'Hero') + ', level ' + (s.level || 1) + ' ' + (s.cls ? s.cls[0].toUpperCase() + s.cls.slice(1) : '') : 'no hero');
    const when = (t) => (t ? new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
    const localAt = () => Number(localStorage.getItem(AT_KEY)) || 0;
    const matched = (at, data) => { localStorage.setItem(AT_KEY, String(at)); lastSent = data; lastUpload = Date.now(); };

    // the account save wins: write it in and restart the game on it (no save on the way out)
    function useAccount(server) {
      blocked = true; root.EFSyncBlocked = true;
      localStorage.setItem(SAVE_KEY, server.data);
      localStorage.setItem(AT_KEY, String(server.updatedAt));
      location.reload();
    }
    async function upload(data, ifUpdated) {
      const r = await call('PUT', '/api/saves/' + GAME, { data, summary: summary(data), ifUpdated });
      if (r.ok) { matched(r.body.updatedAt, data); note = 'Saved to account ' + when(r.body.updatedAt); }
      return r;
    }

    // on start, on sign-in, and when another device's save turns up: compare and settle
    async function check(fromSignIn) {
      const acc = account(); if (!acc || busy) return;
      busy = true;
      try {
        api.save();
        const local = localStorage.getItem(SAVE_KEY);
        // a different account signed in on this phone: its save isn't this one's
        if (localStorage.getItem(OWNER_KEY) !== acc.id) { localStorage.removeItem(AT_KEY); localStorage.setItem(OWNER_KEY, acc.id); }
        const g = await call('GET', '/api/saves/' + GAME);
        if (g.status === 401) { note = 'Signed out: sign in again to sync.'; return; }
        if (g.status === 404) { if (local) await upload(local, null); return; }
        if (!g.ok) { note = 'Could not reach the account (' + g.status + ').'; return; }
        const server = g.body;
        if (!local) return useAccount(server);
        if (server.data === local) { matched(server.updatedAt, local); note = 'In step with your account.'; return; }
        // this phone played on from the account's save: just upload
        if (localAt() === server.updatedAt) { await upload(local, server.updatedAt); return; }
        choose(local, server, fromSignIn);
      } finally { busy = false; api.refresh(); }
    }
    function choose(local, server) {
      const loc = summary(local);
      api.modal('<h3>Which save?</h3><p>This phone and your Midnight Bitworks account have different saves.</p>' +
        '<div class="row"><span class="muted">On this phone</span><span>' + api.esc(sumText(loc)) + '</span></div>' +
        '<div class="row"><span class="muted">In your account</span><span>' + api.esc(sumText(server.summary)) + '<br><span class="muted">saved ' + api.esc(when(server.updatedAt)) + '</span></span></div>' +
        '<p class="muted">The one you don\'t keep is replaced.</p>', [
        { text: 'Keep this phone\'s', fn: async () => { const r = await upload(localStorage.getItem(SAVE_KEY), server.updatedAt); if (!r.ok) check(); api.refresh(); } },
        { text: 'Load the account\'s', primary: true, fn: () => useAccount(server) },
      ]);
    }

    // while playing: upload now and then, and when the app is hidden
    async function tick(force) {
      if (!account() || busy || blocked) return;
      if (!force && Date.now() - lastUpload < EVERY_MS) return;
      api.save();
      const data = localStorage.getItem(SAVE_KEY);
      if (!data || data === lastSent) return;
      busy = true;
      try {
        const r = await upload(data, localAt() || null);
        if (r.status === 409) { busy = false; return check(); }
        if (!r.ok && r.status !== 0) note = 'Account sync failed (' + r.status + ').';
      } finally { busy = false; }
    }

    function html() {
      if (!on) return '';
      const acc = account();
      let h = '<h3 style="margin-top:14px">Midnight Bitworks account</h3>';
      if (!acc) {
        h += '<p class="muted">Sign in with Google to keep your hero in your account: play on another phone or at midnightbitworks.com and carry on where you left off.</p>';
        h += '<button class="btn primary" data-mbin>Sign in with Google</button>';
      } else {
        h += '<div class="row"><span class="muted">Signed in</span><span>' + api.esc(acc.name || acc.email || 'yes') + '</span></div>';
        h += '<div class="row"><button class="btn" data-mbsync>Sync now</button><button class="btn" data-mbout>Sign out</button></div>';
        h += '<button class="btn" data-mbdel style="margin-top:8px;border-color:#7a2a2a">Delete my account…</button>';
      }
      if (note) h += '<p class="muted">' + api.esc(note) + '</p>';
      return h;
    }
    function bind(p) {
      const q = (s) => p.querySelector(s);
      if (q('[data-mbin]')) q('[data-mbin]').onclick = () => { note = 'Opening Google sign-in…'; api.refresh(); app.signIn(); };
      if (q('[data-mbsync]')) q('[data-mbsync]').onclick = () => { note = 'Syncing…'; api.refresh(); lastSent = null; tick(true).then(() => check()); };
      if (q('[data-mbout]')) q('[data-mbout]').onclick = () => { tick(true).then(() => { app.signOut(); note = 'Signed out. Your hero stays on this phone.'; api.refresh(); }); };
      if (q('[data-mbdel]')) q('[data-mbdel]').onclick = () => api.modal('<h3>Delete your account?</h3><p>This deletes your Midnight Bitworks account and every save in it, for all our games. Your hero stays on this phone. This can\'t be undone.</p>', [
        { text: 'Cancel' },
        { text: 'Delete account', fn: async () => {
          const r = await call('DELETE', '/api/account');
          if (r.ok) { localStorage.removeItem(AT_KEY); localStorage.removeItem(OWNER_KEY); app.signOut(); note = 'Account deleted.'; }
          else note = 'Could not delete the account (' + r.status + ').';
          api.refresh();
        } },
      ]);
    }

    if (on) {
      setTimeout(() => check(), 1500);
      setInterval(() => { if (!document.hidden) tick(false); }, 30000);
      document.addEventListener('visibilitychange', () => { if (document.hidden) tick(true); else check(); });
    }
    // the online features' calls (js/online.js): through the app on a phone, straight to the site on the website
    // (the game runs at midnightbitworks.com/g/emberfall/, so the sign-in cookie comes along). Anywhere else: none.
    let web = null;   // null: not checked yet; false: no site here; true: on the site
    async function api2(method, path, body) {
      if (on) return call(method, path, body);
      try {
        const r = await fetch(path, { method, credentials: 'same-origin', headers: Object.assign({ Accept: 'application/json' }, method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-MB': '1' }), body: body == null ? undefined : JSON.stringify(body) });
        let b = null; try { b = await r.json(); } catch (e) { /* not JSON */ }
        return { status: r.status, ok: r.ok, body: b };
      } catch (e) { return { status: 0, ok: false, body: null }; }
    }
    // 'app' (signed in on the phone), 'web' (signed in on the website), 'out' (could sign in), 'none' (no site here)
    async function where() {
      if (on) return account() ? 'app' : 'out';
      if (web === false) return 'none';
      const r = await api2('GET', '/api/me?soft=1');
      if (!r.body || typeof r.body !== 'object') { web = false; return 'none'; }
      web = true;
      return r.body.signedIn === false ? 'out' : 'web';
    }
    return { on, html, bind, blocked: () => blocked, signedIn: () => !!account(), signIn: () => on && app.signIn(), api: api2, where };
  };
})(window);
