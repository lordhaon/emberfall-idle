// Emberfall Idle — sound: chiptune effects and music, synthesized live with Web Audio (no audio files).
// window.EFA.play('hit'), EFA.music('meadows' | 'cinder' | 'crypt' | 'peak' | 'boss' | 'town'), EFA.setMusic(on), EFA.setSfx(on).
// Browsers only allow sound after a tap, so the first tap anywhere unlocks it.
(function (root) {
  'use strict';
  let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  let musicOn = true, sfxOn = true, unlocked = false;
  const MUSIC_VOL = 0.16, SFX_VOL = 0.32;

  function init() {
    if (ctx) return true;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? MUSIC_VOL : 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? SFX_VOL : 0; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function unlock() {
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume();
    unlocked = true;
    if (want && !cur) startTrack(want);
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => root.addEventListener(ev, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume();
  });

  // ---------- building blocks ----------
  const live = () => ctx && unlocked && ctx.state === 'running';
  // a tone: freq Hz for dur s; o: type, vol, to (slide to Hz), at (delay s), attack, dest, t0 (absolute start)
  function tone(freq, dur, o) {
    o = o || {};
    const t = o.t0 !== undefined ? o.t0 : ctx.currentTime + (o.at || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    const v = o.vol === undefined ? 0.5 : o.vol, a = o.attack || 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || sfxBus);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  // a burst of noise through a filter
  function noise(dur, o) {
    o = o || {};
    const t = o.t0 !== undefined ? o.t0 : ctx.currentTime + (o.at || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = o.filter || 'lowpass'; f.frequency.setValueAtTime(o.freq || 2000, t);
    if (o.toFreq) f.frequency.exponentialRampToValueAtTime(o.toFreq, t + dur);
    const g = ctx.createGain(), v = o.vol === undefined ? 0.4 : o.vol;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.dest || sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }
  const arp = (notes, step, o) => notes.forEach((n, i) => tone(n, (o && o.len) || step * 1.6, Object.assign({}, o, { at: ((o && o.at) || 0) + i * step })));

  // ---------- sound effects ----------
  const SFX = {
    click: () => tone(1400, 0.035, { vol: 0.15 }),
    dice: () => { for (let i = 0; i < 4; i++) noise(0.03, { filter: 'bandpass', freq: 2500 + Math.random() * 2000, vol: 0.35, at: i * 0.05 + Math.random() * 0.02 }); },
    hit: () => { noise(0.12, { freq: 1800, toFreq: 300, vol: 0.5 }); tone(220, 0.12, { to: 70, vol: 0.35 }); },
    crit: () => { SFX.hit(); tone(880, 0.25, { type: 'triangle', to: 1760, vol: 0.35, at: 0.04 }); },
    miss: () => noise(0.18, { filter: 'bandpass', freq: 600, toFreq: 3000, vol: 0.18 }),
    hurt: () => { noise(0.14, { freq: 1200, toFreq: 200, vol: 0.45 }); tone(160, 0.18, { type: 'sawtooth', to: 60, vol: 0.3 }); },
    spell: () => { arp([660, 880, 1175, 1568], 0.045, { type: 'triangle', vol: 0.28, len: 0.18 }); tone(2093, 0.35, { type: 'sine', vol: 0.12, at: 0.15 }); },
    fire: () => { noise(0.5, { freq: 900, toFreq: 150, vol: 0.5 }); tone(110, 0.45, { type: 'sawtooth', to: 50, vol: 0.2 }); },
    special: () => { tone(140, 0.4, { type: 'sawtooth', to: 55, vol: 0.35 }); noise(0.35, { freq: 500, vol: 0.25, at: 0.05 }); },
    heal: () => { for (let i = 0; i < 3; i++) tone(300 + i * 60, 0.07, { type: 'sine', to: 520 + i * 60, vol: 0.3, at: i * 0.08 }); arp([784, 988, 1319], 0.06, { type: 'triangle', vol: 0.2, at: 0.25 }); },
    buff: () => { tone(110, 0.35, { type: 'sawtooth', to: 220, vol: 0.3 }); tone(165, 0.35, { type: 'square', to: 330, vol: 0.12 }); },
    shield: () => tone(1200, 0.25, { type: 'triangle', to: 600, vol: 0.25 }),
    kill: () => { tone(523, 0.3, { to: 98, vol: 0.3 }); noise(0.3, { freq: 2500, toFreq: 200, vol: 0.3, at: 0.05 }); },
    down: () => arp([392, 330, 262, 196], 0.18, { type: 'triangle', vol: 0.35, len: 0.3 }),
    coin: () => { tone(988, 0.07, { vol: 0.2 }); tone(1319, 0.2, { vol: 0.2, at: 0.07 }); },
    item: () => arp([523, 659, 784, 1047], 0.06, { type: 'triangle', vol: 0.3, len: 0.15 }),
    levelup: () => { arp([523, 659, 784], 0.1, { vol: 0.25, len: 0.12 }); tone(1047, 0.6, { vol: 0.28, at: 0.3 }); tone(1319, 0.6, { type: 'triangle', vol: 0.2, at: 0.3 }); },
    quest: () => { arp([659, 784, 988], 0.08, { vol: 0.22, len: 0.1 }); tone(1319, 0.45, { vol: 0.25, at: 0.24 }); },
    chest: () => { tone(110, 0.25, { type: 'sawtooth', to: 190, vol: 0.18 }); setTimeout(SFX.coin, 260); },
    locked: () => { noise(0.05, { filter: 'highpass', freq: 3000, vol: 0.3 }); noise(0.05, { filter: 'highpass', freq: 2500, vol: 0.3, at: 0.1 }); },
    mimic: () => { tone(90, 0.4, { type: 'sawtooth', to: 140, vol: 0.4 }); noise(0.08, { freq: 1500, vol: 0.5, at: 0.35 }); noise(0.08, { freq: 1500, vol: 0.5, at: 0.5 }); },
    step: () => noise(0.04, { freq: 400, vol: 0.12 }),
    npc: () => { tone(784, 0.08, { type: 'sine', vol: 0.25 }); tone(988, 0.15, { type: 'sine', vol: 0.25, at: 0.09 }); },
    rare: () => { tone(220, 0.6, { type: 'sawtooth', vol: 0.18 }); tone(233, 0.6, { type: 'sawtooth', vol: 0.18 }); arp([330, 311, 294], 0.15, { vol: 0.2, at: 0.3, len: 0.2 }); },
    town: () => { tone(880, 1.2, { type: 'sine', vol: 0.25 }); tone(1760, 0.8, { type: 'sine', vol: 0.08 }); tone(660, 1.2, { type: 'sine', vol: 0.18, at: 0.35 }); },
    crackle: () => { for (let i = 0; i < 3; i++) if (Math.random() < 0.7) noise(0.02, { filter: 'highpass', freq: 2000 + Math.random() * 3000, vol: 0.08 + Math.random() * 0.08, at: Math.random() * 0.4 }); },
    buy: () => SFX.coin(),
    equip: () => { noise(0.06, { filter: 'highpass', freq: 3000, vol: 0.3 }); tone(330, 0.12, { vol: 0.2 }); },
    deny: () => tone(150, 0.15, { vol: 0.2 }),
  };
  let lastAt = {};
  function play(name) {
    if (!sfxOn || !live() || !SFX[name]) return;
    const now = ctx.currentTime;
    if (lastAt[name] && now - lastAt[name] < 0.04) return;   // don't stack the same sound
    lastAt[name] = now;
    try { SFX[name](); } catch (e) { /* ignore */ }
  }

  // ---------- music: original chiptune loops, 8 bars each ----------
  // lead: one token per eighth note: a note (A4, F#5, Bb4), '-' holds, '.' rests. chords: one per bar.
  // bass: pulse (root/octave eighths), walk (root, fifth, octave, fifth), drone (held root). drums per bar: k kick, s snare, h hat.
  const TRACKS = {
    meadows: { bpm: 100, lead: 'triangle', bass: 'pulse', drums: 'k.h.s.h.', chords: 'Am F C G Am F C G',
      notes: 'A4 - C5 - E5 - D5 C5 | A4 - - . F4 - A4 - | G4 - E4 - G4 - C5 - | B4 - - - D5 - B4 . | E5 - D5 C5 D5 - E5 - | F5 - E5 - C5 - A4 - | G4 - C5 - E5 - G5 - | F5 - D5 - B4 - G4 -' },
    cinder: { bpm: 112, lead: 'square', bass: 'walk', drums: 'khshkksh', chords: 'Dm Bb C Am Dm Bb C Am',
      notes: 'D5 . A4 . D5 E5 F5 . | F5 - E5 D5 - . Bb4 - | C5 - E5 - G5 - E5 C5 | A4 - - - E5 - . . | F5 . E5 . D5 . A4 . | D5 - F5 - Bb5 - A5 - | G5 - E5 - C5 - E5 G5 | A5 - - - - - . .' },
    crypt: { bpm: 84, lead: 'sine', bass: 'drone', drums: 'k.....h.', chords: 'Em F Em D Em F Em D',
      notes: 'E4 - - - G4 - - - | F4 - - - A4 - G4 F4 | E4 - B4 - - - G4 - | F#4 - - - D4 - - - | B4 - - - C5 - B4 - | A4 - - - F4 - - - | G4 - E4 - B4 - - - | A4 - F#4 - D4 - - -' },
    peak: { bpm: 132, lead: 'square', bass: 'pulse', drums: 'khshkhss', chords: 'Cm Ab Bb G Cm Ab Bb G',
      notes: 'C5 C5 . G4 C5 . Eb5 . | Eb5 - C5 - Ab4 - . . | Bb4 Bb4 . F4 Bb4 . D5 . | D5 - B4 - G4 - . . | G5 - F5 Eb5 D5 - Eb5 - | C5 - Eb5 - Ab5 - G5 - | F5 - D5 - Bb4 - D5 F5 | G5 - - - B4 - D5 -' },
    boss: { bpm: 150, lead: 'square', bass: 'pulse', drums: 'khshkksh', chords: 'Em C D B Em C D B',
      notes: 'E5 E5 G5 E5 B5 - A5 G5 | E5 - G5 - C6 - B5 A5 | F#5 - A5 - D6 - C6 B5 | B5 - - - D#5 - F#5 - | E6 - D6 B5 G5 - E5 - | G5 - E5 - C5 - E5 G5 | A5 - F#5 - D5 - F#5 A5 | B5 - A5 - F#5 - D#5 -' },
    town: { bpm: 90, lead: 'triangle', bass: 'walk', drums: 'h...h...', chords: 'C Am F G C Am F G',
      notes: 'E5 - D5 C5 G4 - C5 - | E5 - - - A4 - C5 - | F5 - E5 D5 C5 - A4 - | B4 - - - G4 - - - | G5 - E5 - C5 - E5 - | A5 - G5 - E5 - C5 - | D5 - F5 - A5 - G5 F5 | E5 - D5 - - - . .' },
  };
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (n) => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return (+m[3] + 1) * 12 + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function compile(t) {
    if (t.steps) return t;
    const toks = t.notes.replace(/\|/g, ' ').trim().split(/\s+/);
    t.steps = [];
    for (let i = 0; i < toks.length; i++) {
      const k = toks[i];
      if (k === '-' || k === '.') { t.steps.push(null); continue; }
      let len = 1; while (toks[i + len] === '-') len++;
      t.steps.push({ m: midi(k), len });
    }
    t.chordRoots = t.chords.split(' ').map((c) => { const m = /^([A-G])(#|b)?(m?)$/.exec(c); let r = 36 + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); if (r > 43) r -= 12; return { r, minor: !!m[3] }; });
    return t;
  }
  let cur = null, want = null, step = 0, nextT = 0, timer = null, trackGain = null;
  function drum(k, t, g) {
    if (k === 'k') { tone(150, 0.12, { type: 'sine', to: 40, vol: 0.9, t0: t, dest: g }); }
    else if (k === 's') noise(0.12, { filter: 'bandpass', freq: 1800, vol: 0.45, t0: t, dest: g });
    else if (k === 'h') noise(0.03, { filter: 'highpass', freq: 7000, vol: 0.25, t0: t, dest: g });
  }
  function schedule() {
    if (!cur || !live()) return;
    const t = TRACKS[cur], dt = 60 / t.bpm / 2;
    while (nextT < ctx.currentTime + 0.25) {
      const i = step % t.steps.length, bar = Math.floor(i / 8), pos = i % 8, ch = t.chordRoots[bar % t.chordRoots.length];
      const s = t.steps[i];
      if (s) tone(hz(s.m), s.len * dt * 0.95, { type: t.lead, vol: t.lead === 'square' ? 0.22 : 0.4, t0: nextT, dest: trackGain, attack: 0.01 });
      // bass
      if (t.bass === 'drone') { if (pos === 0) tone(hz(ch.r), dt * 8 * 0.95, { type: 'triangle', vol: 0.5, t0: nextT, dest: trackGain, attack: 0.05 }); }
      else if (t.bass === 'walk') { if (pos % 2 === 0) tone(hz(ch.r + [0, 7, 12, 7][pos / 2]), dt * 1.8, { type: 'triangle', vol: 0.55, t0: nextT, dest: trackGain }); }
      else tone(hz(ch.r + (pos % 2 ? 12 : 0)), dt * 0.9, { type: 'triangle', vol: 0.5, t0: nextT, dest: trackGain });
      // drums
      drum(t.drums[pos], nextT, trackGain);
      nextT += dt; step++;
    }
  }
  function startTrack(name) {
    if (!live() || !TRACKS[name]) return;
    if (trackGain) { const old = trackGain; old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15); setTimeout(() => old.disconnect(), 1200); }
    compile(TRACKS[name]);
    cur = name; step = 0; nextT = ctx.currentTime + 0.1;
    trackGain = ctx.createGain(); trackGain.gain.value = 0.0001; trackGain.gain.setTargetAtTime(1, ctx.currentTime, 0.3); trackGain.connect(musicBus);
    if (!timer) timer = setInterval(schedule, 90);
  }
  function music(name) {
    if (name === want && (cur === name || !live())) return;
    want = name;
    if (live()) startTrack(name);
  }

  root.EFA = {
    play, music,
    setMusic(on) { musicOn = !!on; if (musicBus) musicBus.gain.setTargetAtTime(musicOn ? MUSIC_VOL : 0, ctx.currentTime, 0.1); },
    setSfx(on) { sfxOn = !!on; if (sfxBus) sfxBus.gain.setTargetAtTime(sfxOn ? SFX_VOL : 0, ctx.currentTime, 0.05); },
    get unlocked() { return unlocked; }, get track() { return cur; },
  };
})(window);
