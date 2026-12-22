# Study: pixelfx spell effects (what the game uses today)

Recorded with `record.mjs` + `sheets.py` (8 frames each, over the battle scene's dark). Studied 2026-12-22.
Effects: fireball, ice lance, ice shatter, magic missile, heal, zap hit, spark arc, life steal, explosion, flame pillar.

## What makes the look
- Two layers: hard-edged pixel shapes (puffs, sparks, shards) + a smooth additive glow halo. The glow is not
  pixel art: one frame has 900-1100 colours because of it.
- Heat ramps: fire white > yellow > orange > red > purple-grey smoke; ice white > cyan > blue; holy white > gold.
- Shapes: many small round puffs that cool and drift apart; 1-2 px sparks and streaks; crystal shards for ice/holy.
- No outlines on effects. No dithering (0%).
- Thin 1 px rings / dotted ellipses mark a cast, a shockwave or a halo.
- Motion: one-shots 0.6-1.2 s; smoke lingers long after the bright part is gone.

## What we keep, what we change (decided with the samples)
- see samples/ and the chosen direction.
