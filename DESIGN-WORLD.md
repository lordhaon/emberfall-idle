# Emberfall Idle: the new world (proposal for review)

**Built as written (2026-12-21), for version 0.1.11.** Numbers and names here are what the game uses; change any of them and I'll update the game.

**Where your answers settled it:**
- Zones unlock every 5 levels and after the campaign act before them.
- Each zone has one fixed base town that every player shares. Random towns branch off it in a web, with no map.
- Towns vary by size. Rumors give a distance, and better rumors make the route roll easier.
- Story campaigns use dialogue with choices.
- The zones get new names and new themes, and the story is built from the old draft.

---

## 1. The four zones

Each zone has its own landscape colours, weather, monsters (stronger in each new zone) and a boss.

I've used only creatures the game can already draw. New kinds are recolours or new versions of existing art, so no new art packs are needed.

| Zone | Opens | Look and weather | Monsters | Boss |
|---|---|---|---|---|
| **The Greenmarch** | Level 1 | Green hills and farm woods at dusk, fireflies, falling leaves | Slime, giant bat, snake, giant frog, myconid, goblin | **Gorrak the Ogre** |
| **The Drowned Fen** | Level 5 + Act 1 done | Grey-green swamp, fog, rain | Giant constrictor, ochre jelly, stirge, will-o'-wisp, gas spore, bullywug (frog-folk, a goblin recolour) | **The Fen Serpent** (the serpent beast) |
| **The Frostfell** | Level 10 + Act 2 done | White peaks and blue night, snow, blizzards, aurora | Ice mephit, frozen dead (skeleton, zombie, ghoul in frost colours), specter, banshee, winter wolf-rider (hobgoblin) | **Rimefang** (a white drake, the wyvern art in frost colours) |
| **Starfall Crater** | Level 15 + Act 3 done | Black glass and red sky, storm, shooting stars | Magma mephit, flameskull, gazer, bugbear warband, crawling claw, mimic | **The Star Wyrm**, then the final villain (see the story) |

The current zones' monsters spread across these four. Each zone's strength follows the stage system the game already uses, so every zone is harder than the one before.

## 2. Towns

### Base towns (fixed, the same for every player)

| Zone | Base town | Campaign guide |
|---|---|---|
| The Greenmarch | **Millbrook** | Maera Thornwick, a halfling innkeeper |
| The Drowned Fen | **Reedhollow** | Brother Oswin, a human monk |
| The Frostfell | **Hearthold** | Sister Ilyse, an elf gravekeeper |
| Starfall Crater | **Ashgate** | Durgan Ashbeard, a dwarf miner |

Base towns always have everything: inn, shop, tavern, guild hall and quest board.

### Random towns (unlimited)

You hear about these. Each one is generated with a name (for example Thornby, Kettle Cross, Frostwick or Emberhollow) and a size:

| Size | How often | What it has |
|---|---|---|
| Hamlet | 50% | Inn only |
| Village | 35% | Inn, shop and tavern |
| Town | 15% | Inn, shop, tavern, guild hall and quest board |

Each random town gets its own tavern regulars (generated) and its own monsters from its zone.

### The town web (no map)

- Every random town hangs off the town where you heard about it. That parent is the base town or another random town.
- Each link has a distance in steps.
- From any town you can travel to:
  - the towns linked to it;
  - your zone's base town;
  - the next zone's base town, once that zone is open.
- A town further away is reached through the web, for example "Frostwick, 130 steps, via Hearthold". The steps along the way add up.
- Known routes keep the current rule: half the steps, never under 25.
- **Saved towns** lists every town you've been to, grouped by zone, with a ⭐ Favourites group at the top. You can star any town.
- **Heard of** lists towns you've been told about but haven't reached yet.

### Hearing about a town

| Source | What you hear | Route roll |
|---|---|---|
| A traveller on the road | "A village 80 steps to the north" | Survival (WIS), DC 15 |
| Tavern: Listen in (success) | Same | DC 13 |
| Tavern friend (Friend or better) | Same | DC 11 |
| Tavern Trusted or Sworn | Same | DC 11, with advantage |
| Guild hall map (bought for gold) | Same | Always succeeds |

The direction ("to the north") is only for flavour.

- **On a success** the road is the distance you heard, for example 80 steps.
- **On a failure** you get lost and it takes the longest way, about 1.6 × the distance (80 becomes 128).

After that first trip the town is saved and its route is known.

## 3. The campaign

This is the old story draft, adjusted to the new world. Story quests stay in your Quests until done; they don't reset daily.

**Premise (from the draft):**
- Long ago a star fell where Starfall Crater is now.
- Four Ward-stones, one in each zone, held its fire in.
- The stones are cracking. Someone is breaking them: **the Bone King**, once the Ward's keeper Aldric Vane, who wants the star's fire for an undying army.

**Dialogue:** when you meet the guide, or finish a step, a dialogue box opens with the NPC's name and words.
- Sometimes your hero picks a reply.
- Some choices change a reward, a relationship, or how a fight starts. The story still goes on either way.

| Act | Zone | Steps (each one a quest) | Ends with |
|---|---|---|---|
| 1 | Greenmarch | Clear the oozes in the ash-sick fields. Inspect the cracked Ward-stone (INT check). Beat Gorrak, who mutters about "the king under the hill". | Maera's family shield. The Fen opens (with level 5). |
| 2 | Drowned Fen | Bring wisp motes so Oswin can find the stone. Drive off the bullywug raiders carrying stone chips. Beat the Fen Serpent guarding the broken stone. | The Bone King's sigil is found. The Frostfell opens (with level 10). |
| 3 | Frostfell | Lay the frozen dead to rest. Bring the old keepers' bones so Ilyse can read their names. Face the Bone King's shade, who flees: "You mend stones. I break worlds." | Ilyse tells who he was. The Crater opens (with level 15). |
| 4 | Starfall Crater | Cross the crater (events). Make the ward-mortar from flameskull ash. Beat the Star Wyrm. Final fight: Aldric Vane at the star. | The ending. |

**Example choices:**
- Act 1: tell Maera the truth about the cracked stone, or comfort her. The truth gets her help sooner; comfort raises her relationship.
- Act 2: spare the bullywug chief (an escort quest follows) or fight him (a loot chest).
- Act 3: Ilyse asks you to bring the Bone King back alive. Promise, or refuse; this changes Act 4's last scene.

## 4. Old saves

- The old zones carry over: Ashen Meadows becomes the Greenmarch, Cinderwood the Fen, Bone Crypt the Frostfell, Emberpeak the Crater.
- Your current town becomes that zone's base town.
- Zones you've already reached stay open even if their act isn't done, so nobody gets locked out. Your campaign starts at Act 1.

## 5. Online (later, not built now)

- The base towns are the same for everyone.
- Random towns are generated per player. When a party travels together, anyone who hasn't been to a town gets its route recorded on arrival (the rule you gave).

---

## Questions for you

1. Are the zone names, base town names, themes and bosses good? Change any.
2. Unlock levels 1, 5, 10, 15: right? (At level 20 the game's top level, nothing new opens.)
3. Town sizes 50 / 35 / 15%: right?
4. The roll DCs, the 1.6× "lost" distance, and the guild map that always succeeds: right?
5. The campaign: keep the four acts and the villain, and change anything you want. Do you have other choices you want in the dialogue?
6. When the campaign ends: an ending screen, then keep playing? Or more acts later?
