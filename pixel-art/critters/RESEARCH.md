# Pixel-art research for a sprite-making skill (2026-12-22)

Gathered while redrawing Emberfall's critters. The owner wants this turned into a pixel-art generating skill.

## Why the first critter pass failed (owner's verdict: "ours dont look good")
- Shapes looked generated: bodies built from code primitives (blobs, triangles, tubes): bat wings like folded
  paper, snake like a striped pipe.
- Too flat, no detail: own-colour outline blended into the dark night background; weak highlights.
- Too small vs the old pixelfx critters.
- Animation felt off.
- What worked better (slime v2, `slime.py`): a resting body drawn pixel by pixel as letter rows; frames made
  like a pixel artist edits: drop/repeat rows (squash/stretch), slide rows (lean), face as a stamp that rides
  along. Kept as the model. The old generated version is `slime_v1_generated.py`.

## Techniques the sources agree on
- Silhouette first: must read as a solid black shape at game size. Then big simple light/shadow clusters
  (avoid scattered single pixels and smooth gradients), then details, then cleanup. Shading revised many times.
- One light source for the whole game (top-left or top-right). Shadow side keeps some bounce light, never pure black.
- Hue-shifted ramps (SLYNYRD Pixelblog 1): HSB; start from the most vivid middle swatch; brightness rises
  steadily (smaller steps near 100%); saturation peaks mid-ramp, never 0 or 100; hue shifts up to ~20 deg per
  step, darker toward violet/blue, lighter toward yellow; tune by eye, not even steps. Avoid bright+saturated
  ("burns eyeballs") and very dark+saturated. 3-5 steps for small sprites (NeverSight guide); 8-16 colours per sprite.
- Outlines: never pure #000. Dark navy/brown, or selective outline (lighter on lit edges, darkest on shadow
  side); outline only on exterior edges, interior uses shade colours. Pick one rule and never mix.
- Dithering only where two colours meet, never on tiny or animated sprites. Hand anti-aliasing, sparingly.
- Variants: hue-shift a copy, then hand-fix each colour group; add a theme element (ice crystals, bone shards,
  magma) so a variant reads as different, not just recoloured.
- Animation: an idle "home" pose every animation starts and returns to; keep an anchor point fixed; 1 px of
  motion per frame is enough on tiny sprites.
  - Attack (SLYNYRD 56/9): anticipation (1 frame, held), smear (few, fast, 50 ms), follow-through (1 px
    further, held), recover. Sword 100/50/50/50/100/50 ms; heavy 250/50/50/50/300/100. No smear on
    anticipation/recover frames. 1 px overshoot on recovery. The wind-up doubles as a gameplay cue.
  - Hurt: 2-3 frames at ~12 fps, usually with a colour flash (palette swap).
  - Death: 4-6 frames for normal enemies, 10+ for bosses.
  - Pixel art commonly ~10-12 fps; idle frames can be slow (one dev: 750 ms idle, 75 ms action).
- Write a style guide before the second asset: resolution, palette, outline rule, light, shading, timing, proportions.

## Three candidate house looks (drawn in `style_board.py` -> `style_board.png`; owner has not chosen yet)
- A  Cute + dark outline: bright greens, navy #17122b outline all round, light hue shift (12 deg).
- B  Classic RPG, selective outline: strong hue shift (34 deg total feel: teal shadows, yellow lights),
     outline lighter on lit side, darkest on shadow side, see-through glow in the lower back.
- C  Dark fantasy, muted: desaturated ramp, deep shadows, glowing yellow eyes.

## Skills/tools looked at (none worth installing)
- cloveric/claude-drawing-skill (MIT): code-painted scenes in 83 styles; pixelart.py = primitives + dither;
  no sprites, frames or sprite shading. Same "built from code shapes" approach that failed.
- aicodedecode color-theory: UI colour/WCAG text advice, nothing for pixel art.
- SpriteCook/skills (MIT): calls a paid hosted AI image service (account + credits). Not our own art.
- mankidev/codixel (MIT): converts reference images to pixels + spine rigging; code not read.
- NeverSight/AbsolutelySkilled pixel-art-sprites (MIT): text guide only; its numbers are folded in above.
- omer-metin pixel-art-sprites (Apache-2.0): body could not be read.
- Not readable (403): LPC style guide (lpc.opengameart.org), ModDB "Eight ways to improve your pixel art characters".

## Sources
- https://www.slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes
- https://www.slynyrd.com/blog/2018/6/15/pixelblog-6-light-and-shadow
- https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks
- https://www.slynyrd.com/blog/2025/5/23/pixelblog-56-top-down-character-attack-animation
- https://www.slynyrd.com/blog/2025/7/28/pixelblog-57-knights-monsters-amp-castles
- https://www.slynyrd.com/blog/2022/5/24/pixelblog-38-metroid-study
- https://www.slynyrd.com/blog/2023/11/26/pixelblog-47-tiny-pixels
- https://itch.io/t/2614553/pixel-tutorial-slime-monster-design
- https://itch.io/t/2487721/pixel-tutorial-how-i-shade-my-characters
- https://www.doomworld.com/forum/topic/111631-how-to-start-spriting-monsters/
- https://dev.to/nitin_808a59e08de0d0385ab/how-many-frames-does-a-sprite-animation-need-24k9
- https://www.sprite-ai.art/blog/2d-pixel-art-style-guide
