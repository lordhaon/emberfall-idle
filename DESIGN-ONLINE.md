# Emberfall Idle: online features (proposal for review)

**Not built yet.** This is a proposal. Every number and name here is my suggestion, so change anything. The questions at the end are things I won't guess.

**Your answers so far:**
- Emberfall only for now.
- Wanted: leaderboards, trading and a market, player guilds, world bosses and co-op, friends, and chat.
- From the world design: when a party travels together, anyone who hasn't been to a town gets its route on arrival.

**How it runs:** everything goes on the Midnight Bitworks server (midnightbitworks.com) behind the account you already sign in with. Online features need sign-in; offline play stays as it is. Live chat and the world boss's running health use Cloudflare's Durable Objects, which keep a live connection per chat room. Everything else goes in the same database as the saves.

---

## 1. Player names and profiles

- **Your Google name is never shown to other players.** Each player picks a hero tag, e.g. `Bane#4821`.
  - The name is 3 to 16 letters; the server adds 4 digits so names can repeat.
  - Names go through a word filter, and other players can report them. A reported name can be reset.
- **Profile card:** hero name, race and class, level, zone, campaign act, guild, and equipped gear (picture and names). Friends and guildmates can open it. Others see it from leaderboards and chat.

## 2. Keeping it fair

The save lives on the phone and can be edited. So a cheater can't be stopped outright; the server can only make cheating pointless. Here's what it checks:

- **Every synced save is checked for plausibility.** Examples:
  - Can XP have been earned in the time since the account and hero were made, at the game's best possible rate?
  - Does the gold make sense?
  - Is the gear legal for the zone (no very rare items before the zones that drop them)?
- **A save that fails a check is flagged, not deleted.** The player can keep playing, but is left off leaderboards, the market and world-boss rewards until a check passes or I clear it by hand.
- **As built (step 1, `src/emberfall-checks.js` on the site):**
  - *Rules checks* (clear on their own when a later save passes): level matches XP; ability scores 3-20, no more than 4d6 rolls plus the ASIs reached; ASIs waiting no more than reached; gold not negative; bosses not more than kills; every item (hero and companion) within its rarity: property caps, power points, sell price.
  - *Growth checks* (stay until cleared by hand): XP, gold and kills gained between synced saves, timed by the server's clock, against an hourly ceiling in plain monsters of the hero's zone: XP 60, gold 150, kills 800 an hour. Measured best hour in the offline sim (Frostfell, 1.5x boosts): 14 monsters' XP, 38 monsters' gold, 12 kills. Unused allowance carries over: gold a week, XP a day, kills 2 hours. A hero seen for the first time (or a restart) is only rules-checked, with 2 hours' allowance to start.
- **Market items have to come from somewhere** (section 5).
- **Server limits:** how often you can post, list or join, so no one can flood it.

## 3. Leaderboards

Boards are rebuilt from synced saves every 10 minutes, with a weekly and an all-time view.

| Board | Ranked by |
|---|---|
| Highest level | Level, then XP |
| Monster slayer | Total kills |
| Boss hunter | Bosses defeated |
| Campaign | Furthest act, then time taken |
| Richest | Gold held |
| World boss | Damage this week (section 7) |
| Guilds | Guild points this week |

Each board shows the top 100 and your own place. Flagged saves don't count.

## 4. Friends and chat

**Friends**
- Add someone by hero tag, accept or decline requests, and remove or block anyone.
- Up to 100 friends.
- A friends list in a new **Online** tab shows each friend's level, zone and whether they're playing now.

**Chat channels**
- **Global:** one room per zone, so Frostfell players talk with Frostfell players.
- **Guild:** your guild's room.
- **Whisper:** one to one, friends only.

**Moderation** (Google Play requires reporting and blocking when players can talk):
- A word filter on every message, which hides slurs and links.
- **Block:** you never see that player again, anywhere.
- **Report:** a message is saved with its context for me to review. Three reports from different players in a day hide the player from global chat until I look.
- **Limits:** messages up to 200 characters, and 1 message every 3 seconds.
- **Who can chat:** accounts must be 24 hours old, and global chat opens at level 3, to slow down throwaway spam accounts.
- **Storage:** chat history is kept for 7 days.
- **Under 13:** the Terms say players are 13 or over. A chat-off switch in the Menu hides all chat.

**As built (2026-12-21, the user's choices):** friends (add by tag or from chat, accept/decline, remove, block, 100 max, online dot); chat rooms: friend messages, a party room (you and the friend whose hero you borrow, or who borrows yours), one global room and one per zone; guild chat waits for player guilds. Word filter masks swearing and slurs and removes links; 200 letters, 1 message per 3 s, 7 days kept; public rooms need a 24-hour-old account and level 3; 3 reports in a day hide a player from public rooms until reviewed; a chat-off switch in the Chat tab.

## 5. Trading and the market

**Market (gold)**
- List gear for a price. Anyone signed in can buy it.
- The listing fee is 5% of the price, kept even if the item doesn't sell. It stops spam listings.
- Listings last 3 days, and you can have up to 10 at once.
- **Where the item is while listed:** a listed item leaves your save and is held by the server. A sold item's gold, or an unsold item, waits in a market mailbox until your next sync.
- Search by slot, rarity, zone and price.

**Direct trade (friends and guildmates)**
- Both players put in items and gold, both press Accept, and the server swaps them.
- A 2-hour wait applies before traded items can be listed on the market, to slow gold-selling rings.

**Where items come from:** an item only becomes tradeable after the server has seen it in two of your synced saves at least 1 hour apart, and the saves around it passed the checks. A legendary typed into the save from nowhere fails the check.

**Why only gear:** potions and food stay out of trade because the shops sell them.

## 6. Player guilds

These are separate from the in-game Guild Hall, which stays as it is.

| | |
|---|---|
| Founding | 5,000 gold, level 5 or higher |
| Size | Up to 30 members |
| Ranks | Leader, officer, member. Officers invite and remove members and manage the bank |
| Guild bank | Gold and gear deposits, with a log of every deposit and withdrawal. Members can withdraw up to a daily limit the leader sets |
| Guild points | Members earn them through kills, bosses and world-boss damage. They rank guilds on the board |
| Guild chat | Its own room (section 4) |

Guild perks bought with guild points are left out of this first version, because they would change the game's balance. See the questions below.

## 7. World bosses and co-op

**World boss**
- One boss per zone, every week from Monday to Sunday. Everyone in that zone fights the same boss with a huge shared HP pool.
- **Your share:** your hero fights it in short turns, like a normal boss fight. You can enter once per game day, and your damage goes to the shared pool. Offline idle play doesn't hit it, so you have to show up.
- **Rewards when it dies,** by your share of the damage:
  - Top 10%: a very rare item from that zone.
  - Anyone who dealt any damage: a rare item, gold and guild points.
- **If it survives** to Sunday, everyone gets a smaller reward.
- The bosses are new versions of the existing art, just as the zone bosses are.

**Co-op: borrowing a friend's hero**
- The game already has one companion slot (party.js). A friend's hero can fill it.
- You borrow a snapshot of their hero at its current gear, scaled to your level. It fights with its own class's actions.
- The friend gets 10% of the gold your pair earns, paid at their next sync.
- **Shared routes:** while you travel with a friend's hero, you also gain any town routes they know when you arrive (the rule from the world design).
- **Live co-op** (both playing at the same moment in the same fight) is a bigger job. I'd leave it for later; see the questions.
- **As built (2026-12-21):** borrowing is in, ahead of world bosses. The borrowed hero joins at your level with its owner's class, race, scores and gear (locked: it can't be unequipped, and you can't give it gear). 10% of the gold you earn goes into its purse; the server sends that to the owner's mail at your next sync, unless your save is flagged. Owners can switch lending off or call their hero home. Shared routes are not in yet.

## 8. Build order

1. **Foundations:** hero tags, profile cards, the save checks, and the Online tab.
2. **Leaderboards.**
3. **Friends and chat,** with moderation.
4. **Player guilds:** guild bank and guild chat.
5. **Market and direct trade.**
6. **World bosses,** and borrowing a friend's hero.

Each step can be released and tested before the next one starts.

---

## Questions for you

1. **Hero tags:** are `Name#1234` tags right, or do you want one-of-a-kind names?
2. **Fairness:** is "flagged, not deleted" right for saves that fail checks? Do you want a page where you review flagged saves and reports?
3. **Leaderboards:** are those 7 boards right? Is weekly plus all-time right?
4. **Chat:** a global room per zone, or one room for everyone? Is the 7-day history right?
5. **Market:** are the 5% fee, 3-day listings and 10 listings right? Should rare drops be tradeable at all, or only up to rare?
6. **Guilds:** are 5,000 gold to found and 30 members right? Do you want guild perks (for example +5% gold for members) or not?
7. **World bosses:** is weekly per zone, and once per game day per player, right? What should the top reward be?
8. **Co-op:** is borrowing a friend's hero (offline) enough for now, or do you want live co-op fights?
9. **Who moderates:** you, through an admin page on the website? Or should I add a "moderator" role you can give to people?

### As built: party of 5 (after 0.1.15)
- Party: you, one NPC companion (tavern, road, guild hire) and up to 3 borrowed friends' heroes (`party.friends`).
  A 0.1.15 save with a friend's hero in the companion slot moves it to a friend slot (at 5%).
- Each friend's owner gets 5% of the gold you earn with their hero (15% with all 3); the server pays each borrow on its own.
- Monsters grow with the party (companion and friends, not escorts): +100% HP and +50% damage per member beside you
  (`PARTY_HP`, `PARTY_DMG` in game.js). A full party meets 5x HP and 3x damage. These numbers are mine; change them freely.
- Under the scene: the top bar is the whole party's HP added up, then one bar per member (you red, the others green).
- The party room is now per friend: `party/<tag>` works from either side while one of you has the other's hero.
- A lent hero also earns its owner 5% of the battle XP the party gets (a bonus: the borrower keeps all theirs; `XP_SHARE_PCT`
  in party.js) and the towns the party hears of or first reaches while it is with them (up to 50 a borrow). Both come
  by mail with the gold. The server caps an owner's XP at 5% of all the XP the borrower gained since the borrow began.
- A shared town joins the owner's map as a known town (name and size shown), off their base town of that land, at the
  borrower's walking distance from it. Its route roll is DC 11 with advantage, like a trusted friend's map (my choice).
  A town whose name the owner already knows is skipped.

### As built: borrowed heroes keep up with their owner (2026-12-22, the user's choices)
- When a rest starts, the game fetches each borrowed hero as its owner has it now (GET /api/emberfall/borrow/<tag>); the change takes effect when the rest ends (breaking camp early keeps it waiting for the next rest that finishes). A new hero under the same tag replaces the old one.
- A borrowed hero fights at the lower of its owner's level and yours.
- The game now records each ability score improvement with the level it came at (S.asi). A borrowed hero counts only those up to the level it fights at. Improvements spent before 0.1.20 can't be told apart, so they stay.
- Gear is held back by the level it fights at: one item brings at most 1 / 2 / 3 / 4 enchantment points at levels 1-4 / 5-10 / 11-16 / 17-20 (GEAR_POINTS in party.js; gold and XP find don't count). Extra points come off the biggest bonus first. The owner's items themselves don't change.
