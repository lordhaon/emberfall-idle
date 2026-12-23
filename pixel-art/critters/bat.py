# Bat: a furry little body with big ears and red eyes, facing left, on leathery wings. Idle: it flaps.
# Attack: wings swept back, it dives in fangs first, then flares. Hurt: wings crumple. Death: it drops.
from kit import *
import math

INK = "#0b0a10"
FUR = ["#1f1629", "#382645", "#5b3f66", "#866089", "#b88fb0"]
WING, WING_D, BONE = "#5a4272", "#3a2a4e", "#8a72a4"
EYE, FANG = "#ff3a4a", "#f4f0e8"

def wing(a, sx, sy, ang, span, fold=1.0, near=True):
    """A wing from the shoulder: ang (radians, 0 = pointing right/back, negative = up), scalloped edge."""
    c = WING if near else WING_D
    tip = (sx + math.cos(ang) * span, sy + math.sin(ang) * span)
    # three fingers fan from the wrist toward the trailing edge, membrane between
    wrist = (sx + math.cos(ang) * span * 0.45, sy + math.sin(ang) * span * 0.45)
    back = ang + 0.9 * fold
    f2 = (sx + math.cos(back) * span * 0.8, sy + math.sin(back) * span * 0.8)
    f3 = (sx + math.cos(ang + 1.5 * fold) * span * 0.55, sy + math.sin(ang + 1.5 * fold) * span * 0.55)
    tri(a, (sx, sy), wrist, tip, c); tri(a, (sx, sy), tip, f2, c); tri(a, (sx, sy), f2, f3, c)
    for f in (tip, f2, f3):
        a.line(int(wrist[0]), int(wrist[1]), int(f[0]), int(f[1]), BONE if near else WING)
    a.line(sx, sy, int(wrist[0]), int(wrist[1]), BONE if near else WING)

def bat(a, S, flap=0.0, dx=0, dy=0, mouth=False, eye='open', fold=1.2, span=17, crumple=False):
    bx, by = S.ox + dx, S.oy - 8 + dy
    # far wing first (behind), then body, then near wing
    up = -0.9 - flap
    wing(a, bx, by - 2, up - 0.55, span * 0.9, fold * 1.1, near=False)
    blob(a, bx, by, 4.2, 4.8, FUR)                         # the body
    blob(a, bx - 3, by - 3, 3.2, 3.0, FUR, bias=0.1)       # the head
    for ex in (-5, -2):                                    # ears: short and pointed
        a.px(bx + ex, by - 6, FUR[3]); a.px(bx + ex + 1, by - 6, FUR[2]); a.px(bx + ex, by - 7, FUR[3])
    # feet tucked under
    a.px(bx + 1, by + 5, FUR[1]); a.px(bx + 2, by + 5, FUR[1])
    if eye == 'open':
        a.px(bx - 5, by - 3, EYE); a.px(bx - 3, by - 3, EYE)
    elif eye == 'shut':
        a.px(bx - 5, by - 3, FUR[1]); a.px(bx - 3, by - 3, FUR[1])
    elif eye == 'x':
        a.px(bx - 5, by - 3, INK); a.px(bx - 3, by - 3, INK); a.px(bx - 4, by - 2, INK)
    if mouth:
        a.px(bx - 5, by - 1, "#3a0c14"); a.px(bx - 4, by - 1, "#3a0c14"); a.px(bx - 5, by, FANG); a.px(bx - 3, by, FANG)
    else:
        a.px(bx - 5, by - 1, FANG)
    if crumple:
        wing(a, bx + 1, by - 1, 0.6, span * 0.55, 0.6)
    else:
        wing(a, bx + 1, by - 1, up, span, fold)

def build():
    S = Sheet('bat', 48, 70, 24, 30)
    for fl, dy in [(0.0, 0), (0.9, 1), (1.7, 2), (0.9, 1)]:
        a = S.frame(); bat(a, S, flap=-fl + 0.6, dy=dy); S.add('idle', a, 110)
    for kw, ms, hit in [(dict(flap=-0.4, dy=-3, fold=0.5), 130, False), (dict(flap=-2.0, dx=-6, dy=2, fold=0.5, span=14, mouth=True), 70, False),
                        (dict(flap=-2.2, dx=-10, dy=3, fold=0.5, span=14, mouth=True), 150, True), (dict(flap=0.4, dx=-4, dy=-1), 120, False)]:
        a = S.frame(); bat(a, S, **kw); S.add('attack', a, ms, hit=hit)
    a = S.frame(); bat(a, S, dx=3, dy=2, eye='shut', crumple=True); S.add('hurt', a, 200)
    for dy, ms in [(4, 100), (14, 90), (24, 90)]:
        a = S.frame(); bat(a, S, dy=dy, eye='x', crumple=True); S.add('death', a, ms)
    a = S.frame()   # on the ground: wings flat out
    bx, by = S.ox, S.oy + 28
    tri(a, (bx - 1, by - 2), (bx - 12, by), (bx - 3, by), WING); tri(a, (bx + 1, by - 2), (bx + 12, by), (bx + 3, by), WING_D)
    blob(a, bx, by - 2, 4, 2.6, FUR); a.px(bx - 3, by - 3, INK); a.px(bx - 2, by - 2, INK)
    S.add('death', a, 300)
    return S

if __name__ == '__main__':
    S = build(); S.preview('bat.png')
    out, _ = S.export(); json.dump({'bat': out}, open('bat.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in out['anims'].items()}, 'colours', len(out['pal']))
