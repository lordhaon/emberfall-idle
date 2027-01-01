// Emberfall Idle — start-up: load the pixelfx scene (an ES module), then the game (a classic script).
import './scene.js';
// world.js (maps and quests) first, then game.js, which uses it
// audio.js (sound) and world.js (travel and quests) first, then game.js, which uses them
const a = document.createElement('script');
a.src = 'js/audio.js';
document.body.appendChild(a);
const w = document.createElement('script');
w.src = 'js/world.js';
// then tavern.js (the town tavern), then game.js
w.onload = () => {
  const t = document.createElement('script'); t.src = 'js/tavern.js';
  t.onload = () => {   // then bag.js (bag space, food, exhaustion)
    const b = document.createElement('script'); b.src = 'js/bag.js';
    b.onload = () => {   // then party.js (companions, escorts, guild)
      const pt = document.createElement('script'); pt.src = 'js/party.js';
      pt.onload = () => {   // then story.js (the campaign), then game.js
        const st = document.createElement('script'); st.src = 'js/story.js';
        st.onload = () => {   // then sync.js (the account in the Android app), then game.js
          const sy = document.createElement('script'); sy.src = 'js/sync.js';
          sy.onload = () => {   // then online.js (the Online tab), then game.js
            const on = document.createElement('script'); on.src = 'js/online.js';
            on.onload = () => {   // then smithy.js (materials and salvage), then game.js
              const sm = document.createElement('script'); sm.src = 'js/smithy.js';
              sm.onload = () => {   // then gather.js (gathering trips), then game.js
                const gt = document.createElement('script'); gt.src = 'js/gather.js';
                gt.onload = () => {   // then bank.js (the guild bank), then game.js
                  const bk = document.createElement('script'); bk.src = 'js/bank.js';
                  bk.onload = () => {   // then report.js (bug reports and requests), then game.js
                    const rp = document.createElement('script'); rp.src = 'js/report.js';
                    rp.onload = () => { const s = document.createElement('script'); s.src = 'js/game.js'; document.body.appendChild(s); };
                    document.body.appendChild(rp);
                  };
                  document.body.appendChild(bk);
                };
                document.body.appendChild(gt);
              };
              document.body.appendChild(sm);
            };
            document.body.appendChild(on);
          };
          document.body.appendChild(sy);
        };
        document.body.appendChild(st);
      };
      document.body.appendChild(pt);
    };
    document.body.appendChild(b);
  };
  document.body.appendChild(t);
};
document.body.appendChild(w);
