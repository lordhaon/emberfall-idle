# Emberfall Idle — Crafting and gathering (plan, not built)

The user's answers, 2026-12-22. Nothing here is built yet. Items marked **OPEN** need the user's answer before they are
built; numbers marked **(tuning)** are placeholders for the user to change.

## What the user decided

- **Crafting does four things:** make new gear, upgrade a piece's rarity, reroll a bonus, and salvage gear into
  materials.
- **Where:** a new town building, the **Smithy** (workshop). Only towns of size *town* and *base* have one, the same as
  the guild hall.
- **How a craft works:** it is **timed** (real time, like a rest), and a **5e tool check** decides the quality.
- **Crafted gear can reach Legendary.**
- **Skill:** **5e proficiency only**, with no separate crafting levels. A proficient hero adds the proficiency bonus to
  the tool check.
- **Getting a tool proficiency:** three ways:
  - pay a trainer in town;
  - start with it from class or race;
  - a quest reward.
- **Equipment:** tools are bought. Gathering needs a pickaxe, woodaxe, skinning knife, fishing rod or sickle; crafting
  needs the 5e tool kit. Better tools help the roll.
- **Materials come from five places:**
  - monster parts (they already drop);
  - salvaged gear;
  - bought in town;
  - gathered on the road;
  - **gathering trips**.
- **Five kinds of gathering:** mining, wood cutting, skinning and hunting, herbs and foraging, and fishing. All of them
  can be quests too ("all questable").
- **Gathering trips:** from a town, the player goes out on a trip that works like travelling. Each step rolls for an
  event, like the road does, but a monster is less likely. Each find is a **5e dice check**, rolled for you idle-style.
  There is no tap game.

- **Which tool makes which gear (user OK'd the proposal, 2026-12-22):**
  - **Smith's tools:** metal weapons, medium and heavy armor, helms, gauntlets, leggings, metal shields.
  - **Leatherworker's tools:** light armor, boots, and the gloves version of gauntlets.
  - **Woodcarver's tools:** bows, crossbows, staffs, clubs, wooden shields, arrows and bolts.
  - **Jeweler's tools:** rings, amulets, earrings.
  - **Weaver's tools:** shirts and pants.
- **Material tiers, one per zone (user OK'd, 2026-12-22):** Greenmarch iron, Drowned Fen silver, Frostfell mithral,
  Starfall Crater star-iron.
- **Herbs and fish make potions and food too (2026-12-22):** alchemist's supplies or the herbalism kit make potions;
  cook's utensils make the five foods.
- **Cloth:** bought in town, or flax from foraging that is woven into cloth.
- **Salvage:** done at a Smithy. Auto-sell gets a salvage option; marked drops stay in the bag until you reach a Smithy.
- **A salvaged piece gives:** materials of its zone tier (more for higher rarity), a chance of a rare essence from Epic
  and Legendary, and some of its sell value in gold (share is **(tuning)**, e.g. half).
- **Starting tool, one per class (2026-12-22):** fighter smith's tools, rogue leatherworker's tools, barbarian
  woodcarver's tools, wizard jeweler's tools. Race gives none.
- **Trainer:** gold plus real time (a timed training, like a rest; 5e's 250 days are shortened).
- **Tool quality:** plain / fine / masterwork give +0 / +1 / +2 to the check (+3 possible later), pricier in later zones.
- **How rarity is decided (user OK'd the proposal, 2026-12-22):** the tool check's total sets the rarity: under 10
  Common, 10-14 Uncommon, 15-19 Rare, 20-24 Epic, 25+ Legendary but only with top-tier (star-iron tier) materials;
  otherwise it stops at Epic. Better materials raise the highest rarity you can reach.
- **Highest rarity by material tier (2026-12-22):** iron Rare, silver Epic, mithral Epic, star-iron Legendary.
- **Abilities for tool checks:** smith STR; leatherworker, woodcarver, jeweler and weaver DEX; alchemist INT;
  herbalism and cook WIS.
- **Upgrade and reroll keep the bonuses:** an upgrade is +1 rarity, keeps the bonuses and adds one, and needs a check
  at the new rarity's DC. A reroll changes one bonus you pick. Both cost materials and gold.
- **Queue:** one craft at a time, with more slots bought with gold or tokens. Times **(tuning)**: Common 5m,
  Uncommon 15m, Rare 1h, Epic 4h, Legendary 12h.
- **Gathering checks (user OK'd the proposal, 2026-12-22):** mining and wood cutting use Athletics (STR); skinning
  and fishing use Survival (WIS); herbs use Nature (INT).
- **Trips:** you pick the length: 10, 25 or 50 steps (25 steps = 1 game day); longer trips find rarer things. You
  also pick one kind (mining, wood cutting, skinning, herbs, fishing), which needs that gathering tool; now and then
  you find something of another kind. Party members and hirelings come along, fight, and make their own gathering
  checks.
- **Gathered materials are ready to use (2026-12-22):** mining gives Iron/Silver/…, wood cutting Timber, skinning
  Leather, the same materials salvage gives. Mining sometimes finds gems; foraging sometimes finds flax, which is
  woven into cloth at the Smithy.
- **Monsters on a trip:** 12% a step, about a third of the road's 35%.
- **Mini-games:** the trip itself is the mini-game; there's no tap game.
- **Quests (user's picks 2026-12-22):** gathering and crafting quests on all four boards: daily (town board), guild
  contracts, a new Smithy board, and tavern friends (Misc). A crafting quest asks you to hand in a made piece (it
  leaves your bag); a gathering quest asks you to hand in materials. Each Smithy's master offers one short 3-quest
  line per tool (gather, craft, hand in) that ends with that tool's proficiency for free.

## How it fits the code now

| Piece | Today | Crafting adds |
|---|---|---|
| Gear | `R.makeItem(rarity, slot, base, crIndex)` rolls random props from `R.SLOT_POOL` | a crafted path: the materials decide the base and the check decides the rarity |
| Monster parts | `S.guild.parts`, stacked in the bag, sold only at a guild hall (`party.js` `onKillParts`) | they become a crafting material as well; selling at the hall stays |
| Towns | `world.js` `SIZE_HAS`: hamlet / village / town / base | a `smithy` for town and base |
| Travel | `S.travel` steps with an event roll per step | a gathering trip: the same loop, out from a town and back, with its own event table |
| Quests | daily, guild and misc boards in `world.js` | "gather N of X" and "craft an X" quests |
| Bag | gear takes 1 slot; potions, food and ammo stack 20 to a slot | materials stack 20 to a slot, the same as parts |
| 5e checks | `rules.js` abilities, proficiency, saves | tool checks (ability + proficiency if proficient + tool bonus) and gathering checks |

## Build order (proposed)

1. **Materials and the Smithy:**
   - material data: kinds and a tier per zone;
   - the bag stacks materials;
   - the Smithy building in town and base towns;
   - salvage first, because it is the simplest loop.
2. **Tools and proficiency:**
   - tool kits and gathering tools sold at the Smithy;
   - the trainer;
   - starting proficiencies by class and race;
   - the tool check in `rules.js`.
3. **Crafting:**
   - timed jobs: one at a time, they keep running offline, and you collect them at the Smithy;
   - make new gear;
   - upgrade rarity;
   - reroll a bonus.
4. **Gathering trips:**
   - a "Go gathering" button in town;
   - the trip loop with its event table and fewer monsters;
   - five gathering checks;
   - the haul is brought back to town.
5. **Road gathering:** an event on normal travel that finds a node.
6. **Quests:** gather and craft quests on the boards, and a quest line that teaches a tool proficiency.
7. **Art:**
   - material and tool icons;
   - the Smithy;
   - gathering-trip scenes (a node, the hero mining or chopping), drawn in the house style with the
     midnight-bitworks-art skill.

## Step 1: built 2026-12-22 (not shipped)

`js/smithy.js`, wired in `game.js`, `world.js`, `main.js` and `index.html`. Tested in the browser.
- **The Smithy:** a ⚒ Smithy button in town and base towns opens a page where you can salvage one piece (it shows what
  you'll get first), salvage all marked pieces, or salvage all Common pieces (starting gear is kept). It also lists your
  materials.
- **Materials:** kept in `S.mats`. They stack 20 to a bag slot, and the Bag tab lists them.
- **Zone:** each new drop or shop item remembers the zone it came from (`it.z`). Gear from before this change counts
  as the first tier.
- **Auto-salvage:** a Menu setting (Off / Common / … / Epic and below). Drops at or below it are kept and marked ⚒,
  and they're salvaged automatically when you arrive in a town with a Smithy. If the bag is full, a drop is sold as
  before. A bag item's card has Mark / Unmark ⚒.
- **Placeholders for the user to change:**
  - the names of the non-metal materials: Greenmarch / Fen / Frostfell / Starfall Leather, Timber, Gems, Cloth;
  - "Rare Essence";
  - materials per rarity: 1 / 2 / 4 / 6 / 10;
  - the essence chance: 25% for Epic, 100% for Legendary;
  - the gold paid: half the sell value.
- **Mapping calls made under the agreed tool list (check them):**
  - Hide armor is medium, so it gives metal;
  - the sling gives leather;
  - spears, javelins and darts give metal;
  - the starting Wooden Shield gives wood;
  - dropped shields give metal;
  - gauntlets named "Gloves" give leather;
  - all helms give metal, including the hood and the circlet.

## Step 2: built 2026-12-22 (not shipped)

Tool data is in `rules.js` (`R.TOOLS`, `R.GATHER_TOOLS`, `R.TOOL_QUALITY`, `R.CLASS_TOOL`, `R.toolBonus`). The Smithy
page in `smithy.js` has Tools and Gathering tools sections. Tested in the browser.
- **Save data:** `S.tools = { prof, kits, gear, train }`. A new or existing hero gets its class tool's proficiency.
- **Training:** one at a time. It runs in the background while you travel or the app is closed; it doesn't block the
  hero like a rest does. When it ends you get a toast and a journal line.
- **Hero tab:** a new "Tools" row lists your proficiencies.
- **Tool bonus:** the proficiency bonus (if proficient) plus the quality bonus. The ability modifier is added by each
  check in step 3 (crafting) or step 4 (gathering); which ability each tool uses is still OPEN.
- **Calls I made, for the user to check:**
  - each class also starts owning a Plain kit of its tool;
  - tools and gathering tools take no bag space;
  - both alchemist's supplies and the herbalism kit are in, because the plan says "or"; which one makes potions is
    OPEN;
  - a better kit replaces the old one, which is not sold back.
- **(tuning):**
  - kits: Plain 100g, Fine 2,000g, Masterwork 20,000g;
  - gathering tools: 50g / 1,000g / 10,000g;
  - Fine is sold from the Drowned Fen on, Masterwork from the Frostfell on;
  - learning a tool: 1,000g and 1 hour of real time.

## Step 3: built 2026-12-22 (not shipped)

The Smithy page has a Workbench section. Tapping a piece in the Smithy gives Salvage / Upgrade / Rework. Rules
helpers are in `rules.js` (`R.addPropPoint`, `R.rerollProp`, `R.canRework`, `R.setRarity`, `R.craftRarity`,
`R.CRAFT_*`, `R.TIER_CAP`, `R.TOOL_ABILITY`). Save data: `S.craft = { slots, jobs }`. Tested in the browser:
crafting, collecting, upgrading (success and failure), reworking, and buying a slot.
- **Make:** pick a tool you own a kit of, a piece and a material tier. The check (d20 + ability + tool bonus; Halfling
  Lucky counts) is rolled at the start. The rarity it lands on (capped by the tier) sets the time; the result shows
  when you collect it.
- **Collect:** finished jobs are collected at a Smithy, with room in the bag. A toast says when one is ready.
- **Upgrade:** check against the new rarity's DC. On a failure the item comes back unharmed and half the materials
  (rounded up) are lost.
- **Rework:** pick one bonus; its points are dealt again from the slot's pool. The gold or XP find that Commons and
  Legendaries are born with can't be reworked unless the slot's pool has it. Points with nowhere to go stay put.
- **Calls I made, for the user to check:**
  - crafting needs a kit of that tool, but not the proficiency (5e lets anyone use tools; proficiency adds the bonus);
  - an item being upgraded or reworked leaves the bag until it is collected;
  - the rework time is the item's rarity's time (12h for a Legendary);
  - arrows and bolts aren't craftable yet;
  - the gold cost per tier is 50 / 250 / 2,500 / 25,000, half the shop price of the matching rarity. The "Common sell
    value of the tier" in the proposal doesn't exist, because sell value goes by rarity, not tier.
- **(tuning):**
  - 5 materials to make a piece (upgrade 3, rework 2);
  - upgrade costs half the gold of making a piece, rework a quarter;
  - slots: a second for 5,000g or 30 tokens, a third for 25,000g or 60 tokens;
  - times: 5m / 15m / 1h / 4h / 12h.
- **DCs scale by zone (user's pick 2026-12-22):** +2 per material tier, a **(tuning)** amount (`R.CRAFT_DC_TIER`),
  added to every DC above Common, for both crafting and upgrades:
  - iron: 10 / 15 (capped at Rare)
  - silver: 12 / 17 / 22
  - mithral: 14 / 19 / 24
  - star-iron: 16 / 21 / 26 / 31

  A level-14 fighter at +11 with star-iron now needs a 20 for Legendary (5%) and a 15 for Epic (30%). At level 17+
  with masterwork tools (+14) that becomes 17+ (20%) and 12+ (45%).

## Step 4: built 2026-12-22 (not shipped)

`js/gather.js` (loaded before `game.js`). Save data: `S.trip = { kind, len, step, z, haul, finds, fails, fights }`.
Tested in the browser: a mining trip run to the end, a fishing trip cut short, a herbs trip run through offline
progress, and flax weaving.
- **Starting a trip:** a 🌲 Go gathering button in any town (not while resting or held), then pick the kind and the
  length. While you're out, the Map tab shows only the trip: step bar, haul, and a "Head back now" button. Trips run
  offline too.
- **A find:** the hero rolls d20 + the skill's ability + the tool's quality (the game has no skill proficiencies)
  against the zone's crafting Uncommon DC (10 / 12 / 14 / 16). Each party member and hireling also rolls, without a
  tool bonus.
- **Rations, the game clock and rests** work as on the road. A fight that drops the party makes camp, and the trip
  goes on after.
- **A full bag:** finds are left behind, and the trip summary says how many.
- **New materials:** Greenmarch / Fen / Frostfell / Starfall Herbs, Fish and Flax (placeholder names). Herbs and fish
  wait for potion and food crafting.
- **Weaving:** 3 flax into 1 cloth of its tier, a 5-minute Smithy job that uses a workbench slot. It needs no kit and
  no check.
- **(tuning):**
  - per step: 12% a monster, 60% a find, 28% nothing;
  - 10% of finds are of another kind;
  - 15% of mining and herbs finds also give a gem or flax;
  - Rare Essence on 2% (25 steps) or 4% (50 steps) of finds;
  - a success gives 1-2, and beating the DC by 5 gives 3.
- **Calls I made, for the user to check:**
  - only the hero carries the gathering tool;
  - kills on trips count for quests and drops like road kills;
  - a full bag doesn't end the trip by itself.

## Step 5: built 2026-12-22 (not shipped)

`world.js` has a new step kind, `gather`, handled by `Gt.roadFind` in `gather.js`. Tested in the browser (forced
steps): herbs, game tracks and a fallen tree.
- **On the road:** a gathering spot is one of the five kinds at random: an outcrop of ore, a fallen tree, fresh game
  tracks, a patch of herbs, or a quiet pool.
- **The find:** with that kind's gathering tool it is one find, the same as on a trip: the hero and party roll, and
  materials of the zone go to the bag. Without the tool, a journal line says you have no pickaxe (etc.).
- **(tuning):** a gathering spot has weight 4 in the road's step odds, taken from "quiet" (32 to 28), so the other
  odds the user approved are unchanged and quiet steps drop from about 31% to about 27% of steps.

## Step 6: built 2026-12-22 (not shipped)

New quest kinds in `world.js`: `gather` (target: a material key, need N) and `craft` (target: `{ tool, min }`), plus
`handin`, which picks one of them. They count what you hold right now; handing one in takes the materials, or the
lowest crafted piece that qualifies. Smithy orders and lessons are handed in at a Smithy. The Smithy page has
Orders, Hand in and Lessons sections. Tested in the browser: the whole leatherworker's lesson line (bring 10 leather,
a crafted sling, Uncommon boots, then the proficiency), the Smithy board, the quest window, and quests generated for
all four zones.
- **Where they appear:**
  - **daily board:** the collect slot is a hand-in half the time;
  - **guild:** half the collect contracts;
  - **tavern friends:** a quarter of their jobs;
  - **Smithy board:** 3 orders a day (2 gathering, 1 crafting). An order is taken by hand like a guild contract and
    stays until done.
- **What they ask for:**
  - gathering: 8-15 of a zone material (metal, timber, leather, herbs or fish);
  - crafting: a piece made with a gear tool you own a kit for, Uncommon+ (Greenmarch, Fen) or Rare+ (Frostfell,
    Starfall). If you own no kit, it's a gathering quest instead.
- **Pay:** gathering = need × 0.8 of the zone's quest value (about a collect quest); crafting = 14 (about 1.5×).
- **Lessons:** one line per gear tool (smith's, leatherworker's, woodcarver's, jeweler's, weaver's), shown only for
  tools you aren't proficient with:
  1. bring 10 of the tool's material, of the zone you start in;
  2. bring any piece made with it;
  3. bring an Uncommon+ piece made with it.

  Each lesson pays like a quest; the last one grants the proficiency, and cancels a paid training for that tool if one
  is running.
- **Bugs found and fixed while testing:** hand-ins that had just become ready couldn't be handed in (the claim checked
  the old "done" flag), and the Smithy's hand-in list didn't show them.
- **A side effect to know about:** the quest-claimed hook now runs for every quest, not only tavern ones. So guild
  contracts now give the guild points the hall promises (+2, or +4 at the top rank); before, handing one in gave none.
- **Calls I made, for the user to check:**
  - a crafted piece counts for a crafting quest only if you made it (the `crafted` flag); drops don't count;
  - the material in lesson 1 is from the zone where you start the lessons.

## OPEN: questions for the user

1. *(decided: the trip is the mini-game)*
2. *(decided: cloth bought or woven from flax)*
3. *(decided: potions and food too)*
4. *(decided: iron, silver, mithral, star-iron; see above)*
5. *(decided: the check total sets the rarity; see above)*
6. *(decided: keep the bonuses; see above)*
7. *(decided: one tool per class; see above)*
8. *(decided; see above)*
9. *(decided; see above)*
10. *(decided: one slot, buy more; see above)*
11. *(decided: Smithy, materials + gold)*
12. *(decided: yes, auto-salvage)*
