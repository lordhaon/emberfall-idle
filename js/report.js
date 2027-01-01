// Emberfall Idle: bug reports and requests from inside the app (the user's design 2027-01-01).
// Sent to the Midnight Bitworks account server (PUT /api/reports; contract in the site's notes, bug-reports.md)
// and read on the admin page. Signed-in players only, 5 a day (the server counts). The version and phone go
// along automatically; no screenshot or save. On the website the site's own Report button does this, so the
// button here only shows in the Android app.
(function (root) {
  root.EFReport = function (api) {
    const { esc, modal, toast, Sy } = api;
    const app = root.EmberfallApp;
    const show = () => !!Sy.on;   // the app only
    const version = () => (app && app.appVersion ? app.appVersion() : '') || root.MB_GAME_VERSION || '';
    const device = () => (app && app.device ? app.device() : '') || navigator.userAgent.slice(0, 120);
    const STATUS = { new: 'Sent', seen: 'Seen', fixed: 'Fixed', wontfix: "Won't do" };   // the server's statuses (reports.js)
    const when = (t) => (t ? new Date(t).toLocaleDateString([], { dateStyle: 'medium' }) : '');

    const buttonHtml = () => (show() ? '<button class="btn" data-report style="margin-top:8px">🐞 Report a bug or request<small>sent to Midnight Bitworks</small></button>' : '');
    function bind(p) { const b = p.querySelector('[data-report]'); if (b) b.onclick = open; }

    function open() {
      if (!Sy.signedIn()) {
        modal('<h3>🐞 Report a bug or request</h3><p>Sign in to your Midnight Bitworks account to send a report. You can follow its status and our reply on your Account page.</p>',
          [{ text: 'Cancel' }, { text: 'Sign in', primary: true, fn: () => Sy.signIn() }]);
        return;
      }
      modal('<h3>🐞 Report a bug or request</h3>' +
        '<div class="row"><label class="tog"><input type="radio" name="rpkind" value="bug" checked> Bug</label> <label class="tog"><input type="radio" name="rpkind" value="request"> Request</label></div>' +
        '<textarea data-rptext maxlength="2000" rows="6" style="width:100%;box-sizing:border-box" placeholder="What happened, or what would you like? (5 to 2000 characters)"></textarea>' +
        '<p class="muted">Sent with the game version (' + esc(version() || 'unknown') + ') and your phone model. Up to 5 a day.</p><p class="muted" data-rperr></p>',
        [{ text: 'My reports', fn: mine }, { text: 'Cancel' }, { text: 'Send', primary: true, keep: true, fn: send }]);
    }
    let sending = false;
    async function send() {
      const box = document.getElementById('modalBox'), err = box.querySelector('[data-rperr]');
      const text = (box.querySelector('[data-rptext]').value || '').trim(), kind = (box.querySelector('input[name=rpkind]:checked') || {}).value || 'bug';
      if (text.length < 5) { err.textContent = 'Please write at least 5 characters.'; return; }
      if (sending) return; sending = true; err.textContent = 'Sending…';
      const r = await Sy.api('PUT', '/api/reports', { game: 'emberfall', kind, text: text.slice(0, 2000), version: version(), platform: 'app', device: device(), screen: screen.width + 'x' + screen.height });
      sending = false;
      if (r.ok) { document.getElementById('modal').classList.remove('on'); toast('Thanks! Your ' + (kind === 'bug' ? 'bug report' : 'request') + ' was sent.'); return; }
      err.textContent = (r.body && r.body.error) || (r.status ? 'It could not be sent (error ' + r.status + ').' : 'No connection. Try again later.');
    }
    async function mine() {
      modal('<h3>My reports</h3><p class="muted">Loading…</p>', [{ text: 'Close' }]);
      const r = await Sy.api('GET', '/api/reports');
      const list = r.ok && r.body && Array.isArray(r.body.reports) ? r.body.reports : null;
      const mineHere = list && list.filter((x) => !x.game || x.game === 'emberfall');
      let h = '<h3>My reports</h3>';
      if (!list) h += '<p class="muted">' + esc((r.body && r.body.error) || 'They could not be loaded.') + '</p>';
      else if (!mineHere.length) h += '<p class="muted">None yet.</p>';
      else h += mineHere.map((x) => '<div class="quest"><div class="qt"><b>' + (x.kind === 'request' ? 'Request' : 'Bug') + '</b> <span class="muted">' + esc(when(x.createdAt)) + ' · ' + esc(STATUS[x.status] || x.status || 'Sent') + '</span></div>' +
        '<div class="qd">' + esc(x.text || '') + '</div>' + (x.reply ? '<div class="qd"><b>Reply:</b> ' + esc(x.reply) + '</div>' : '') + '</div>').join('');
      modal(h, [{ text: 'Close' }]);
    }

    return { buttonHtml, bind, open };
  };
})(window);
