// Emberfall Idle — start-up: load the pixelfx scene (an ES module), then the game (a classic script).
import './scene.js';
// world.js (maps and quests) first, then game.js, which uses it
const w = document.createElement('script');
w.src = 'js/world.js';
w.onload = () => { const s = document.createElement('script'); s.src = 'js/game.js'; document.body.appendChild(s); };
document.body.appendChild(w);
