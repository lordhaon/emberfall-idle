// Emberfall Idle — the campaign: "The Ember Ward", four acts, one per zone, each with a guide in the zone's base town.
// Each step is a story quest in the quest log; when it is done you go back to the guide, who talks (dialogue with
// choices) and gives the next step. Finishing an act opens the next zone (with its level). The user approved the
// story and the choices in DESIGN-WORLD.md (2026-12-21).
// window.EFStory(api, Wd) returns { actDone, actName, step, onEvent, kill, arrive, talk, button, html, tick }.
(function (root) {
  'use strict';

  const GUIDES = [
    { name: 'Maera Thornwick', first: 'Maera', who: 'halfling innkeeper' },
    { name: 'Brother Oswin', first: 'Oswin', who: 'monk of the Ward shrine' },
    { name: 'Sister Ilyse', first: 'Ilyse', who: 'elf keeper of the barrow-yard' },
    { name: 'Durgan Ashbeard', first: 'Durgan', who: 'dwarf miner' },
  ];
  const ACT_TITLE = ['Ash on the Greenmarch', 'Lights in the Fen', 'The Restless North', 'The Fallen Star'];
  // the steps, in order; act = the zone it happens in
  const STEPS = [
    { act: 0, title: 'Ash on the Wind', kind: 'hunt', target: 'slime', need: 5, text: 'Slay 5 oozes on the Greenmarch roads.' },
    { act: 0, title: 'The Cracked Stone', kind: 'stone', need: 1, text: 'Find the Ward-stone on the Greenmarch roads and study it (INT check, DC 12).' },
    { act: 0, title: "Gorrak's Toll", kind: 'boss', target: 0, need: 1, text: 'Find Gorrak the Ogre on the Greenmarch roads and beat him.' },
    { act: 1, title: 'Marsh Lights', kind: 'collect', target: 'wisp', need: 4, text: "Bring 4 Wisp Motes from the Fen's will-o'-wisps (or found on the road)." },
    { act: 1, title: 'The Bullywug Raiders', kind: 'hunt', target: 'bullywug', need: 6, text: 'Drive off the raiders: slay 6 bullywugs in the Drowned Fen.' },
    { act: 1, title: 'The Fen Serpent', kind: 'boss', target: 1, need: 1, text: 'Find the Fen Serpent on the Fen roads and beat it.' },
    { act: 2, title: 'The Restless Dead', kind: 'hunt', target: 'skeleton', group: true, need: 8, text: 'Lay 8 of the walking dead to rest in the Frostfell (skeletons, zombies, ghouls).' },
    { act: 2, title: 'Old Bones, Old Names', kind: 'collect', target: 'skeleton', need: 5, text: 'Bring 5 Old Bones from the Frostfell dead (or found on the road).' },
    { act: 2, title: 'The Keeper Who Fell', kind: 'sboss', target: 'shade', need: 1, text: "Meet the Bone King's shade on the Frostfell roads." },
    { act: 3, title: 'Into the Heat', kind: 'events', need: 3, text: "Get through 3 of the Crater's troubles (events on the Crater roads: win the check)." },
    { act: 3, title: 'The Last Stone', kind: 'collect', target: 'skull', need: 4, text: 'Bring 4 Charred Bones from flameskulls in the Crater (or found on the road).' },
    { act: 3, title: 'Fire Beneath', kind: 'boss', target: 3, need: 1, text: 'Find the Star Wyrm on the Crater roads and beat it.' },
    { act: 3, title: "The Star's Keeper", kind: 'sboss', target: 'aldric', need: 1, text: 'Face Aldric Vane, the Bone King, at the heart of the Crater.' },
  ];
  const STONE_DC = 12;
  const STEP_MULT = 6, STEP_TOKENS = 2;          // a story step pays like a big quest (tuning values)

  root.EFStory = function (api, Wd) {
    const { R, ZONES } = api;
    const S = () => api.S(), esc = api.esc, fmt = api.fmt;
    const say = (t, c) => Wd.say(t, c || 'n', 'npc');
    const sfx = (n) => api.sfx && api.sfx(n);

    function data() {
      const s = S();
      if (!s.story) s.story = { step: 0, met: [false, false, false, false], acts: [false, false, false, false], choices: {}, rel: [0, 0, 0, 0], pending: null, ended: false };
      return s.story;
    }
    const actDone = (a) => a < 0 || !!data().acts[a];
    const actName = (a) => 'Act ' + (a + 1) + ' (' + GUIDES[a].first + '\'s story)';
    const cur = () => (data().ended ? null : STEPS[data().step]);
    const questOf = (i) => S().quests.log.find((q) => q.id === 'story:' + i);
    const hero = () => S().name;
    const baseOf = (a) => Wd.townById('b' + a);

    // ---------- story quests ----------
    function addStep(i) {
      const st = STEPS[i]; if (!st || questOf(i)) return;
      const z = st.act, ref = R.makeMonster(R.stageCrIndex(Wd.zoneTop(z)), {});
      S().quests.log.push({ id: 'story:' + i, story: true, kind: st.kind, target: st.target, group: !!st.group, need: st.need, have: 0, z,
        title: '📜 ' + st.title, text: st.text, giver: GUIDES[st.act].first + ' in ' + baseOf(st.act).name, bonus: false, accepted: true, done: false, claimed: false,
        reward: { xp: Math.round(ref.xp * STEP_MULT * st.need), gold: Math.round(ref.gold * STEP_MULT * st.need), tokens: STEP_TOKENS } });
      say('📜 New story quest: ' + st.title + '. ' + st.text, 'h');
      api.toast('📜 Story quest: ' + esc(st.title));
    }
    function payStep(i) {
      const q = questOf(i), s = S(); if (!q) return '';
      api.gainXp(q.reward.xp); api.gainGold(q.reward.gold); s.tokens += q.reward.tokens;
      s.quests.log = s.quests.log.filter((x) => x !== q);
      return '+' + fmt(q.reward.xp) + ' XP · +' + fmt(q.reward.gold) + ' gold · +' + q.reward.tokens + ' quest tokens';
    }
    // a road step for a story quest; undefined: the world handles it like any quest
    function step(q, z, sim) {
      if (q.kind === 'stone') {
        const st = api.stats(), mod = st.mods.int, r = R.d20(st.checkAdv || 0, st.traits.lucky), total = r.natural + mod;
        const roll = 'INT check: d20 ' + r.natural + (mod >= 0 ? ' +' : ' ') + mod + ' = ' + total + ' vs DC ' + STONE_DC + '.';
        if (total >= STONE_DC) {
          q.have = 1; Wd.checkDone(q, sim);
          if (!sim) say('The Ward-stone: a tall grey standing stone carved with worn runes. ' + roll + ' It is cracked, and not by the weather: a great blow split it from the outside, and a faint heat still leaks from the crack. (Go back to Maera.)', 'g');
        } else if (!sim) say('The Ward-stone: a tall grey standing stone carved with worn runes. ' + roll + ' You can\'t make sense of it today; you will pass it again.', 'n');
        return null;
      }
      if (q.kind === 'events') return Wd.event(z, sim);
      if (q.kind === 'sboss') {
        const m = storyBoss(q.target);
        if (!sim) say(BOSS_LINE[q.target], 'r');
        return Wd.holdFor(m, 'boss');
      }
      return undefined;
    }
    const BOSS_LINE = {
      shade: "A figure of bone in a rotted crown waits in the falling snow: the Bone King's shade.",
      aldric: 'At the heart of the Crater, where the star still burns, a crowned figure turns to face you: Aldric Vane, the Bone King.',
      chief: 'Reeds part ahead. Grukk, the bullywug chief, waits with his spear and his last guards.',
    };
    function storyBoss(key) {
      let m;
      if (key === 'shade') m = api.makeBoss(2, 'boneking', "The Bone King's Shade", 2);
      else if (key === 'aldric') m = api.makeBoss(3, 'boneking', 'Aldric Vane, the Bone King', 0, 2);
      else { m = api.makeMonster('bullywug', 1, Wd.zoneTop(1), { crUp: 2, reward: 3 }); m.name = 'Grukk, Bullywug Chief'; m.rare = true; }
      m.storyKey = key;
      return m;
    }
    // an event won on the road counts for "Into the Heat"
    function onEvent(z, ok, sim) {
      const q = S().quests.log.find((x) => x.story && x.kind === 'events' && !x.done);
      if (q && ok && z === q.z) { q.have++; if (!sim) api.toast('📜 ' + esc(q.title) + ' ' + Math.min(q.have, q.need) + ' / ' + q.need); Wd.checkDone(q, sim); }
    }
    // a story monster died
    function kill(m, sim) {
      const d = data();
      if (m.storyKey === 'shade' && !sim) say('As it falls, the shade laughs: "You mend stones. I break worlds." It scatters on the wind, north toward the Crater.', 'r');
      if (m.storyKey === 'aldric' && !sim) say(d.choices.promise ? 'Aldric Vane falls to his knees as the fire drains from his bones. You bind him in chains of ward-mortar, as you promised Ilyse.' : 'Aldric Vane crumbles into ash, and the star\'s fire sinks back into the earth.', 'r');
      if (m.storyKey === 'chief') {
        const s = S(), cr = R.stageCrIndex(Wd.zoneTop(1)), ref = R.makeMonster(cr, {}), g = Math.round(ref.gold * 8);
        api.gainGold(g);
        const it = R.makeItem(2, null, null, cr), kept = api.addItem(it, true);
        s.quests.log = s.quests.log.filter((q) => q.id !== 'story:chief');
        say('Grukk falls. In his hut of reeds you find his hoard: +' + fmt(g) + ' gold and ' + it.name + (kept === 'sold' ? ' (bag full, sold)' : '') + '.', 'g');
        if (!sim) api.toast('🧰 Grukk\'s hoard: ' + api.rarSpan(it));
      }
      // the raiders broken: the chief's scene, the next time you can see it
      const raid = questOf(4);
      if (raid && raid.done && !d.choices.chief && !d.pending) d.pending = 'chief';
    }

    // ---------- dialogue: a line at a time; a choice can add lines and change things ----------
    let playing = false;
    function play(nodes, done) {
      const queue = nodes.slice();
      playing = true;
      const next = () => {
        const n = queue.shift();
        if (!n) { playing = false; if (done) done(); api.save(); api.dirty(); return; }
        if (typeof n === 'function') { let more = null; try { more = n(); } catch (e) { console.error(e); } if (more) queue.unshift(...more); return next(); }
        const head = n.who ? '<div class="spk">' + esc(n.who) + (n.role ? ' <span class="muted">· ' + esc(n.role) + '</span>' : '') + '</div>' : '';
        const text = n.text.replace(/\{hero\}/g, esc(hero()));
        const btns = n.choices
          ? n.choices.map((c) => ({ text: c.t.replace(/\{hero\}/g, hero()), primary: !!c.main, fn: () => { let more = null; try { more = c.fn ? c.fn() : null; } catch (e) { console.error(e); } if (c.then) queue.unshift(...c.then); if (more) queue.unshift(...more); next(); } }))
          : [{ text: queue.length ? 'Continue' : 'OK', primary: true, fn: next }];
        api.modal('<div class="dlg">' + head + '<p' + (n.who ? '' : ' class="narr"') + '>' + text + '</p></div>', btns);
      };
      next();
    }
    const G = (a, text, choices) => ({ who: GUIDES[a].name, role: GUIDES[a].who, text, choices });
    const N = (text, choices) => ({ text, choices });

    // ---------- the acts ----------
    const INTRO = [
      () => [
        G(0, 'Another traveller! Come in out of the ash. Forgive me, I\'m Maera Thornwick. I keep the inn here in Millbrook.', [
          { t: '"I\'m {hero}. What\'s wrong here?"', main: true },
          { t: '"Just passing through."', then: [G(0, 'Then pass through the fields on your way, please. You\'ll see what I mean.')] },
        ]),
        G(0, 'Grey ash has been falling on the Greenmarch for weeks. There\'s no fire anywhere. And where it falls, the oozes grow fat and bold. They\'ve eaten half the turnips and a goat.'),
        G(0, 'Clear the fields of them, five of the big ones, and I\'ll pay you well.'),
      ],
      () => [
        G(1, 'Maera sent you? Then the Greenmarch stone is broken too. Sit, and mind the damp. Everything in Reedhollow is damp.', [
          { t: '"What are the Ward-stones?"', main: true, then: [G(1, 'Long ago a star fell in the far north, where the Crater is now. Its fire never went out. Four stones were raised, one in each land, to hold that fire in, and a keeper tended them.')] },
          { t: '"Where is this land\'s stone?"', then: [G(1, 'That is the trouble. It sank into the marsh long before I was born.')] },
        ]),
        G(1, 'I can find our stone, but I need the marsh lights, the wisps. Their motes remember where old magic lies. Bring me four.'),
      ],
      () => [
        G(2, 'Oswin\'s letter came before you did. Sit by the fire. In the Frostfell, nobody refuses a fire.'),
        G(2, 'I keep the barrow-yard here. Lately my dead won\'t stay in it. They walk out into the snow.', [
          { t: '"How can I help?"', main: true },
          { t: '"That sounds like your problem."', then: [G(2, 'It will be everyone\'s problem soon enough.')] },
        ]),
        G(2, 'Lay them back to rest. Eight of the restless ones, and the rest will settle.'),
      ],
      () => [
        G(3, 'Hmph. Another one sent by the monks.', [
          { t: '"I\'m here to help."', main: true, then: [G(3, 'Everyone says that. Few mean it.')] },
          { t: '"I\'m here for Aldric Vane."', then: [G(3, 'Then you\'re mad, or brave. Same thing, up here.')] },
        ]),
        G(3, 'The last Ward-stone is in the Crater, and the Crater\'s gone wild: ropes cut, runes burning, traps everywhere. Get through three of its troubles and I\'ll know you can reach the stone.'),
      ],
    ];
    // what the guide says when a step is done (before the next step is given)
    const DONE = [
      () => [G(0, 'Five oozes! The fields are quiet for the first time in weeks.'), G(0, 'But the ash still falls. My gran said the old Ward-stone kept the valley safe, back when stones did such things. Would you look at it? It stands somewhere along the Greenmarch roads.')],
      () => [
        G(0, 'Well? Is the stone all right?', [
          { t: '"Someone broke it. On purpose."', main: true, fn: () => { const s = S(); data().choices.truth = true; s.res.potions.healing = (s.res.potions.healing || 0) + 2; return null; },
            then: [G(0, 'Then whoever did it will come back. Take these: my Tam\'s healing draughts, from before he passed. You\'ll need them more than me.'), N('+2 Potions of Healing.')] },
          { t: '"It\'s old. Stones crack. Don\'t worry."', fn: () => { data().choices.truth = false; data().rel[0] += 15; return null; },
            then: [G(0, 'Oh, thank goodness. You\'re kind to say so.'), N('You keep what you saw to yourself. Maera warms to you.')] },
        ]),
        G(0, 'There\'s an ogre on the roads. Gorrak, the farmers call him: smashing fences, scaring the sheep. If anything is hitting stones, it\'s him. Will you see him off?'),
      ],
      () => [
        G(0, 'Gorrak, beaten! The whole of Millbrook will drink to you tonight.'),
        G(0, 'The farmers heard what he said as he fell: a crown of fire, promised him by "the king under the hill". That\'s no ogre\'s idea.'),
        G(0, 'Brother Oswin at Reedhollow, in the Drowned Fen, knows the old stories of the Ward. Go to him. And take this. It was my family\'s, and it should be with someone who\'ll use it.'),
      ],
      () => [G(1, 'Four motes. Yes, they pull east, toward the deep water.'), G(1, 'But there\'s trouble between here and there. Bullywugs, the frog-folk, have been raiding the fishers. They wear chips of grey stone as charms. Our stone. Drive them off; six of them should break the raid.')],
      () => [
        () => [data().choices.chief === 'spare'
          ? G(1, 'Grukk told me everything. A "bone-man" handing out pieces of a Ward-stone to frog-folk. I don\'t like it.')
          : G(1, 'Look at this charm the raiders carried. Cut from our stone, and burned with a mark.')],
        G(1, 'The serpent of the deep water has woken and coils around the stone itself. It won\'t let me near. Beat it, and I can read the stone.'),
      ],
      () => [
        G(1, 'The serpent is dead, and the stone... someone has burned a sigil into it. A crowned skull.'),
        G(1, 'That is the mark of the Ward\'s last keeper, Aldric Vane. He has been dead a hundred years.', [
          { t: '"Dead men don\'t break stones."', main: true, then: [G(1, 'No. They do not. Which is what frightens me.')] },
          { t: '"Who was he?"', then: [G(1, 'Ask Sister Ilyse in Hearthold. She knew him. Elves live long.')] },
        ]),
        G(1, 'Go north to the Frostfell and find Sister Ilyse. Take this, with my blessing.'),
      ],
      () => [G(2, 'Thank you. They sleep again, for now.'), G(2, 'The bones they left behind: bring me five. I want to read the names carved on them.')],
      () => [G(2, 'These names... every one of them a Ward-keeper. Someone is raising the old keepers from their graves.'), G(2, 'There is a shade on the roads, wearing a crown. Go and meet it. I think you know whose it is.')],
      () => [
        G(2, 'So it is him. Aldric Vane. He was my friend once, the last keeper of the Ward. He tended the stones for sixty years, and every year he was more afraid of dying.'),
        G(2, 'He found a way not to. Now he wants the star\'s fire to raise an army that never dies, with himself at its head.'),
        G(2, '{hero}... when you find him, will you bring him back to me alive? Whatever is left of him. I would like to try to reach him.', [
          { t: '"I promise."', main: true, fn: () => { data().choices.promise = true; return null; }, then: [G(2, 'Thank you. Truly.')] },
          { t: '"I can\'t promise that."', fn: () => { data().choices.promise = false; return null; }, then: [G(2, 'No. I suppose you can\'t. Do what you must.')] },
        ]),
        G(2, 'Go to Ashgate, below the Crater. Durgan Ashbeard guards the last stone. And take this; it kept me warm for a long time.'),
      ],
      () => [G(3, 'You made it back. I\'ll admit it, I\'m impressed.'), G(3, 'The stone\'s cracked but standing. To seal it I need ward-mortar, and the only thing that makes it is flameskull ash. Bring me four of their charred bones.')],
      () => [G(3, 'Good. I\'ll mix the mortar. But the Star Wyrm sleeps on the stone. It has guarded the star since it fell, and something has driven it mad. Put it down.')],
      () => [G(3, 'The Wyrm\'s dead and the stone\'s sealed. Four of four. But the star still burns hot, and someone stands at the heart of the Crater.'), G(3, 'Aldric Vane. He\'s waiting for you.')],
      () => data().choices.promise
        ? [G(3, 'You brought him back. Alive, if you can call it that.'), N('Weeks later a letter comes from Hearthold. Ilyse writes that Aldric sits by her fire and says nothing, but he has stopped trying to leave.'), G(3, 'The Ward will hold now. The four lands owe you, {hero}.')]
        : [G(3, 'It\'s done, then. The fire\'s quiet. First time in a hundred years.'), N('In Hearthold, Ilyse lights a candle for the friend she once had.'), G(3, 'The Ward will hold now. The four lands owe you, {hero}.')],
    ];
    // the gift at the end of each act
    function actReward(a) {
      const d = data(), cr = R.stageCrIndex(Wd.zoneTop(a));
      let it;
      if (a === 0) { it = R.makeItem(d.rel[0] >= 15 ? 2 : 1, 'offhand', 'shield', cr); it.name = 'Thornwick Family Shield'; }
      else if (a === 1) { it = R.makeItem(2, 'amulet', null, cr); it.name = "Oswin's Prayer Beads"; }
      else if (a === 2) { it = R.makeItem(2, 'ring', null, cr); it.name = "Ilyse's Frostwood Ring"; }
      else { it = R.makeItem(3, 'weapon', null, cr); it.name = 'Star-Forged ' + it.name.split(' ').slice(1).join(' '); }
      S().bag.push(it);
      return it;
    }
    // the chief's scene on the road, when the raiders break
    function chiefScene() {
      play([
        N('The last bullywug throws down his spear and croaks for mercy. Bigger than the rest, with a crown of reeds: their chief, Grukk.'),
        { who: 'Grukk', role: 'bullywug chief', text: 'Stones! Stones was gift! Bone-man give stones, say Grukk raid, say Grukk be warm forever!', choices: [
          { t: '"Spare him. He\'ll tell Oswin what he knows."', main: true, fn: () => { data().choices.chief = 'spare'; return null; },
            then: [() => {
              if (S().travel.town === 'b1') return [N('Grukk hops along behind you to Brother Oswin.')];
              api.escort('Grukk the bullywug chief', 'b1', 'Grukk will tell Brother Oswin what he knows, if you keep him alive on the way to Reedhollow.');
              return null;
            }] },
          { t: '"No mercy for raiders."', fn: () => {
            data().choices.chief = 'fight';
            S().quests.log.push({ id: 'story:chief', story: true, side: true, kind: 'sboss', target: 'chief', need: 1, have: 0, z: 1, title: '📜 Grukk, Bullywug Chief', text: 'Grukk fled into the reeds. Find him on the Fen roads and beat him for his hoard.', giver: 'nobody', accepted: true, done: false, claimed: false, reward: { xp: 0, gold: 0, tokens: 0 } });
            return null;
          }, then: [N('Grukk grabs his spear and hops off into the reeds, croaking for his guards. You will meet him again on the Fen roads.')] },
        ] },
      ]);
    }

    // ---------- talking to the guide ----------
    const atGuide = () => { const c = cur(), t = S().travel; return !!(c && t.at != null && t.town === 'b' + c.act); };
    function talk() {
      const d = data(), c = cur(); if (!c || playing) return;
      const i = d.step, a = c.act;
      if (!d.met[a]) { play(INTRO[a](), () => { d.met[a] = true; addStep(i); }); return; }
      const q = questOf(i);
      if (!q) { addStep(i); return; }
      if (!q.done) { play([G(a, 'How goes it? ' + c.text + ' (' + Math.min(q.have, q.need) + ' / ' + q.need + ')')]); return; }
      if (i === 4 && !d.choices.chief) { chiefScene(); return; }   // the raiders broke while you were away: the chief first
      play(DONE[i](), () => finish(i));
    }
    function finish(i) {
      const d = data(), st = STEPS[i], paid = payStep(i), next = STEPS[i + 1];
      d.step = i + 1;
      sfx('quest');
      if (next && next.act === st.act) { addStep(i + 1); api.toast('📜 ' + esc(st.title) + ' done: ' + paid); return; }
      // the act is over
      d.acts[st.act] = true;
      const it = actReward(st.act);
      if (!next) {
        d.ended = true;
        api.modal('<h3>The Ember Ward holds</h3><p>' + esc(hero()) + '\'s story is told, for now.</p><p>' + paid + '<br>' + api.rarSpan(it) + '</p><p class="muted">The roads, towns and bosses of all four lands are still yours to walk.</p>', [{ text: 'Keep playing', primary: true }]);
        return;
      }
      const nz = next.act, open = Wd.allowed(nz);
      api.modal('<h3>' + esc(actName(st.act)) + ' complete</h3><p>' + paid + '<br>' + api.rarSpan(it) + '</p><p>' + (open
        ? '<b>' + esc(ZONES[nz].name) + '</b> is open. ' + esc(GUIDES[nz].name) + ' waits in ' + esc(baseOf(nz).name) + '. Find it under Heard of on the Map.'
        : '<b>' + esc(ZONES[nz].name) + '</b> opens at level ' + Wd.ZONE_LEVEL[nz] + '. Then go to ' + esc(baseOf(nz).name) + ' to find ' + esc(GUIDES[nz].name) + '.') + '</p>', [{ text: 'OK', primary: true }]);
    }
    // arriving in a town: the guide speaks up if there is something to say
    function arrive(id) {
      const c = cur(); if (!c || id !== 'b' + c.act) return;
      const q = questOf(data().step);
      if (!data().met[c.act] || (q && q.done)) setTimeout(() => { if (!api.modalOpen() && !api.busy()) talk(); }, 700);
    }
    function button() {
      if (!atGuide()) return '';
      const d = data(), c = cur(), q = questOf(d.step), g = GUIDES[c.act];
      const sub = !d.met[c.act] ? 'the story begins here' : q && q.done ? 'your task is done: talk' : 'story: ' + c.title;
      return '<button class="btn primary" data-story>💬 ' + esc(g.name) + '<small>' + esc(sub) + '</small></button>';
    }
    // the story box at the top of the quest window's Story tab
    function html() {
      const d = data(), c = cur();
      let h = '<div class="quest bonus story"><div class="qt"><b>📜 The Ember Ward</b>';
      if (!c) return h + ' <span class="muted">· told</span></div><div class="qd">The four stones hold. ' + (d.choices.promise ? 'Aldric Vane sits by Ilyse\'s fire.' : 'Aldric Vane is ash.') + '</div></div>';
      const a = c.act, g = GUIDES[a], town = baseOf(a), open = Wd.allowed(a), q = questOf(d.step);
      h += ' <span class="muted">· ' + esc(actName(a)) + ': ' + esc(ACT_TITLE[a]) + '</span></div><div class="qd">';
      if (!open) h += esc(ZONES[a].name) + ' opens at level ' + Wd.ZONE_LEVEL[a] + '. Then go to ' + esc(town.name) + ' to meet ' + esc(g.name) + '.';
      else if (!d.met[a]) h += 'Go to ' + esc(town.name) + ' in ' + esc(ZONES[a].name) + ' and talk to ' + esc(g.name) + ', ' + esc(g.who) + '.';
      else if (q && q.done) h += 'Done: ' + esc(c.title) + '. Go back to ' + esc(g.name) + ' in ' + esc(town.name) + '.';
      else h += esc(c.title) + ': ' + esc(c.text);
      return h + '</div></div>';
    }
    // every few seconds: scenes waiting to be shown
    function tick() {
      const d = data();
      if (d.pending && !playing && !api.modalOpen() && !api.busy()) {
        const p = d.pending; d.pending = null;
        if (p === 'chief') chiefScene();
      }
    }

    return { actDone, actName, step, onEvent, kill, arrive, talk, button, html, tick, data };
  };
})(window);
