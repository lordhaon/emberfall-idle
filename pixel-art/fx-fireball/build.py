"""Emberfall fireball (prototype), house style B Banded Glow. 8-frame loop flying right.
Run: python build.py -> preview.png, fireball.gif"""
import sys, os
sys.path.insert(0, os.path.expanduser("~/.claude/skills/midnight-bitworks-art/scripts"))
from mbart import Art, palette, rng

P = palette("emberfall")
SMOKE, EMBER, RED, ORANGE, YELLOW, WHITE = P.ramps["fire"]
W, H, N = 72, 32, 8
HX, HY = 56, 16

def puffs(f, count=13, seed=5, speed=4.2, life=7):
    """Tail puffs, spawned by phase so the loop is seamless."""
    r = rng(seed); out = []
    for _ in range(count):
        born, vy, r0, jy = r.uniform(0, N), r.uniform(-0.5, 0.35), r.uniform(2.2, 3.6), r.uniform(-2, 2)
        age = (f - born) % N
        if age < life:
            out.append((HX - 4 - age * speed, HY + jy * 0.6 + vy * age * 2, r0 * (1 - age / life * 0.55) + 0.8, age / life))
    return out

heat = [YELLOW, ORANGE, RED, EMBER, SMOKE]
a = Art(W, H, frames=N)
for f in range(N):
    a.frame(f)
    a.glow(HX, HY, [11, 8], P.ramps["fire_glow"])
    for x, y, r, t in sorted(puffs(f), key=lambda p: -p[3]):
        a.disc(x, y, r, heat[min(4, int(t * 5))])
    rr = 4 + (0.5 if f % 2 else 0)
    a.disc(HX, HY, rr + 1, ORANGE).disc(HX + 0.5, HY, rr - 0.5, YELLOW).disc(HX + 1, HY - 0.5, max(1, rr - 2.2), WHITE)
    e = rng(9)
    for _ in range(6):
        born, vy = e.uniform(0, N), e.uniform(-1.2, 1.2)
        age = (f - born) % N
        if age <= 5:
            a.px(HX - 6 - age * 5.5, HY + vy * age * 1.6, [WHITE, YELLOW][int(age) % 2])
a.preview("preview.png", scale=4, bg=P["scene"], cols=4)
a.gif("fireball.gif", scale=6, bg=P["scene"])
a.check(P, budget=10)
