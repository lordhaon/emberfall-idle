# Emberfall Idle

A hybrid idle / turn-based pixel-fantasy RPG for Android, on D&D 5e-style dice rules.

## Files
- `index.html` — layout and styles.
- `js/rules.js` — dice, six ability scores, races and subraces, the four classes, 5e weapons and armor, monsters by challenge rating, gear, potions. Balance knobs are near the top of the monster section: `SOLO_HP`, `SOLO_DMG`, `XP_MULT`, `GOLD_MULT`, `BOSS_STEP`, `BOSS_HP`, `stageCrIndex`.
- `js/world.js` — travel and quests: the town web (a base town per zone, random towns you hear of, route rolls, favourites), zone unlocks, what each step rolls (odds in `ODDS`), chests and the Mimic, NPCs, rares and bosses, narration lines, and the daily quest board.
- `js/audio.js` — sound: chiptune effects and one music loop per area (plus boss and town/rest), all synthesized with Web Audio; no audio files.
- `js/tavern.js` — the tavern in each town: five named regulars and daily visitors; talk, listen in, drinks, gifts, Knucklebones, contests, trade; relationships (Unfriendly to Sworn) that unlock discounts, personal quests, better rumors and perks.
- `js/bag.js` — the Bag of Holding: bag space (gear one slot each, potions and food 20 to a slot), bag upgrades (levels, gold, tokens, the Bag of Holding drop), food and 5e exhaustion from going without rations.
- `js/party.js` — the party: one NPC companion (full 5e class at your level, own gear, bag and turns, joins on their own terms with a three-strike rule), escorts, and the Wayfarers' Guild (hall in every town: ranks, contracts, hirelings, monster parts).
- `js/story.js` — the campaign, "The Ember Ward": four acts (one per zone, a guide in each base town), story quests, dialogue with choices, act rewards; finishing an act opens the next zone.
- `js/sync.js` — the Midnight Bitworks account in the Android app: Google sign-in (done by `MainActivity`, which keeps the token) and save sync with midnightbitworks.com; the player picks when saves differ. Does nothing in a browser.
- `js/combat.js` — turns, rests, the idle hero's choices. Shared by idle fights, the boss fight and offline progress.
- `js/main.js` — start-up: loads the pixelfx scene (ES module), then `game.js`.
- `js/scene.js` — the battle scene drawn with pixelfx: zone backdrop, hero, monsters, and every hit, spell and number as a pixelfx effect. `window.EFX`.
- `js/avatar.js` — the hero and humanoid monsters on pixelfx's 3D skeleton (forked from `pixelfx/core/rig.js`): race bodies and features, gear on every slot, the 5e weapon set and shields, weapon icons.
- `js/monsters.js` — the mushroom and the wyrm, made in pixelfx's critter style.
- `js/sprites.js` — the remaining small icons (helm, armor, boots, ring, amulet, potion, coin) as palette-letter rows.
- `js/game.js` — save (with migration), idle loop, boss fight screen, gear, shop, offline progress, character creation.
- `pixelfx/` — a copy of pixelfx (https://github.com/patch-gg/pixelfx, MIT; see `pixelfx/LICENSE.txt`, `NOTICE.md`, `VERSION.txt` for the commit).
- `android/` — the WebView app. `sh build.sh` makes `EmberfallIdle.apk`.

## Run in a browser
Use the `emberfall` entry in `.claude/launch.json` (port 8840). On localhost the "watch an ad" button gives a fake test ad.

## Android
- Package `com.midnightbitworks.emberfall`, version in `android/build.gradle`.
- Signing key: `android/emberfall.keystore` + `android/keystore.properties` (backup in `../emberfall-data/`). Never lose or replace it: a new key means the update won't install over the old app, and the save is lost.
- AdMob uses Google's test IDs. Real IDs go in `keystore.properties` as `admobApp=` and `admobRewarded=`.
- Install on a phone: `adb install -r android/EmberfallIdle.apk`.
