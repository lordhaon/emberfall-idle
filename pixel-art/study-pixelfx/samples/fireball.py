"""Three sample styles for an Emberfall fireball (8-frame loop, flying right). Run: python fireball.py
A = Ember Pixel (pure pixels: no soft glow, glow is a dithered ring)
B = Banded Glow (glow kept, but in 2 hard bands instead of a smooth blur; fewer, bigger puffs)
C = Inked Flame (dark outline round the fire, flat 3 tones: matches our item icons)"""
import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", ".claude", "skills", "pixel-art-studio", "scripts"))
from pixelstudio import Sprite, mix

W, H, N = 72, 32, 8
BG = "#1a1416"                     # the battle scene's dark
HX, HY = 56, 16                    # where the head sits
WHITE, YEL, ORA, RED, EMB, SMK = "#fff4c8", "#ffd24a", "#ff8a2a", "#d8432c", "#7a2a3a", "#4a3e52"

def puffs(frame, count=14, seed=3, speed=4.2, life=7):
    """The tail: puffs born at the head, drifting back and up a little, growing then shrinking.
    Loops cleanly: a puff born at frame f is at the same place every N frames."""
    rng = random.Random(seed)
    out = []
    for k in range(count):
        born = rng.uniform(0, N)          # phase in the loop
        vy = rng.uniform(-0.5, 0.35)
        r0 = rng.uniform(2.2, 3.6)
        jy = rng.uniform(-2, 2)
        for wrap in (0, N):
            age = (frame - born + wrap) % (N * 2)
            if age >= life: continue
            x = HX - 4 - age * speed
            y = HY + jy * 0.6 + vy * age * 2
            r = r0 * (1 - age / life * 0.55)
            out.append((x, y, r, age / life))
    return out

def heat(t, ramp):          # 0 = fresh (hot), 1 = old (cool)
    return ramp[min(len(ramp) - 1, int(t * len(ramp)))]

def disc(s, cx, cy, r, c):
    s.circle(int(round(cx)), int(round(cy)), max(0, int(round(r))), c, fill=True)

def embers(s, frame, cols, seed=9):
    rng = random.Random(seed)
    for k in range(6):
        born = rng.uniform(0, N); vy = rng.uniform(-1.2, 1.2)
        age = (frame - born) % N
        if age > 5: continue
        x, y = HX - 6 - age * 5.5, HY + vy * age * 1.6
        s.px(int(x), int(y), cols[int(age) % len(cols)])

def head(s, frame, ramp_in, wob=True):
    r = 4 + (1 if wob and frame % 2 else 0) * 0.5
    disc(s, HX, HY, r + 1, ramp_in[2])
    disc(s, HX + 0.5, HY, r - 0.5, ramp_in[1])
    disc(s, HX + 1, HY - 0.5, max(1, r - 2.2), ramp_in[0])

def style_a():
    s = Sprite(W, H)
    for f in range(N):
        if f: s.add_frame(copy=False)
        s.clear(BG)
        # glow as a dithered ring: every other pixel in a band round the head
        for y in range(H):
            for x in range(W):
                d = math.hypot(x - HX, y - HY)
                if 6.5 <= d < 9 and (x + y + f) % 2 == 0: s.px(x, y, "#3a1c1c")
        for x, y, r, t in sorted(puffs(f, count=20), key=lambda p: -p[3]):
            disc(s, x, y, r, heat(t, [YEL, ORA, RED, EMB, SMK]))
        head(s, f, [WHITE, YEL, ORA])
        embers(s, f, [YEL, ORA])
    return s

def style_b():
    s = Sprite(W, H)
    for f in range(N):
        if f: s.add_frame(copy=False)
        s.clear(BG)
        # glow in two hard bands (posterised), not a smooth blur
        disc(s, HX, HY, 11, "#2a1a1a"); disc(s, HX, HY, 8, "#3c2020")
        for x, y, r, t in sorted(puffs(f, count=13, seed=5), key=lambda p: -p[3]):
            disc(s, x, y, r + 0.8, heat(t, [YEL, ORA, RED, EMB, SMK]))
        head(s, f, [WHITE, YEL, ORA])
        embers(s, f, [WHITE, YEL])
    return s

def style_c():
    s = Sprite(W, H)
    for f in range(N):
        if f: s.add_frame(copy=False)
        s.use(layer="main"); s.clear(BG)
        s.layer("fire"); s.clear(None)
        for x, y, r, t in sorted(puffs(f, count=16, seed=7), key=lambda p: -p[3]):
            if t < 0.75: disc(s, x, y, r + 0.6, heat(t, [YEL, ORA, RED]))
        head(s, f, [WHITE, YEL, ORA])
        s.outline("#6a1c14", where="outside")
        s.layer("smoke", above="main"); s.clear(None)
        for x, y, r, t in puffs(f, count=16, seed=7):
            if t >= 0.75: disc(s, x, y - 1, r, SMK)
        s.layer("main")
        embers(s, f, [YEL, ORA])
    return s

for name, fn in (("A_ember_pixel", style_a), ("B_banded_glow", style_b), ("C_inked_flame", style_c)):
    s = fn(); s.set_duration(90, "all")
    s.save_gif(name + ".gif", scale=6)
    s.preview(name + "_preview.png", scale=4, labels=False, cols=4)
    print(name, "colours", len(s.used_colors(all_frames=True)))
