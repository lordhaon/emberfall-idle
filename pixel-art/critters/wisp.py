# Wisp: a bright little soul-flame, an orb with a flickering tail and a small face, facing left.
# Idle: it bobs and its tail flickers. Attack: it draws in, then bursts forward in a streak of sparks.
# Hurt: it gutters dim. Death: it shrinks to an ember and puffs out.
from kit import *
import math

INK = "#0a1f2e"
TEAL = ["#0f3d52", "#14707e", "#1fa8a8", "#4fe0c8", "#a8fff0", "#ffffff"]
SMOKE = ["#3a4048", "#5a6068"]

def tail(a, x, y, r, phase, length=10, R=TEAL):
    # tongues of flame streaming back (right) and up, three flickering points
    for i in range(3):
        ang = -0.35 - i * 0.45 + 0.12 * math.sin(phase + i * 2)
        ln = length * (1 - i * 0.18) + 1.5 * math.sin(phase * 1.7 + i)
        tip = (x + math.cos(ang) * ln, y + math.sin(ang) * ln)
        base = ang + math.pi / 2
        p1 = (x + math.cos(base) * r * 0.8, y + math.sin(base) * r * 0.8)
        p2 = (x - math.cos(base) * r * 0.8, y - math.sin(base) * r * 0.8)
        tri(a, p1, p2, tip, R[2 + (i == 0)])
        mid = (x + math.cos(ang) * ln * 0.5, y + math.sin(ang) * ln * 0.5)
        a.line(int(x), int(y), int(mid[0]), int(mid[1]), R[4])

def wisp(a, S, dx=0, dy=0, r=5.0, phase=0.0, eye='open', length=10, R=TEAL, streak=0):
    x, y = S.ox + dx, S.oy - 10 + dy
    tail(a, x + 1, y, r, phase, length, R)
    blob(a, x, y, r, r, R[1:], bias=0.25)
    flat(a, x - 1, y - 1.5, r * 0.36, r * 0.36, R[5])
    if streak:
        for k, yy in enumerate((y - 3, y, y + 3)):
            a.line(int(x + r + 2), int(yy), int(x + r + 2 + streak - k * 2), int(yy), R[4 - k % 2])
    if r >= 4:
        ex, ey = int(x - r * 0.55), int(y)
        if eye == 'open': a.px(ex, ey, INK); a.px(ex + 3, ey, INK); a.px(ex, ey - 1, INK); a.px(ex + 3, ey - 1, INK)
        elif eye == 'shut': a.px(ex, ey, INK); a.px(ex + 3, ey, INK)
        elif eye == 'fierce': a.px(ex, ey, INK); a.px(ex + 3, ey, INK); a.px(ex + 1, ey - 1, INK); a.px(ex + 2, ey - 1, INK)

def build():
    S = Sheet('wisp', 54, 36, 30, 30)
    G = lambda dx=0, dy=0, k=1.0: [S.ox - S.ox + dx, -10 + dy, [7 * k, 4 * k], ['#082222', '#0e3636']]
    for i, (ph, dy) in enumerate([(0, 0), (1.6, -1), (3.2, -1), (4.8, 0)]):
        a = S.frame(); wisp(a, S, dy=dy, phase=ph); S.add('idle', a, 120, glow=G(0, dy))
    for kw, ms, hit, gk in [(dict(r=4, phase=1, eye='fierce', length=6), 160, False, 0.7),
                            (dict(r=5.5, dx=-8, phase=2, eye='fierce', length=14, streak=6), 60, False, 1.2),
                            (dict(r=6, dx=-14, phase=3, eye='fierce', length=16, streak=10), 150, True, 1.4),
                            (dict(r=5, dx=-5, phase=4), 120, False, 1.0)]:
        a = S.frame(); wisp(a, S, **kw); S.add('attack', a, ms, hit=hit, glow=G(kw.get('dx', 0), 0, gk))
    DIM = ["#0a2a36", "#0f4450", "#147070", "#2aa090", "#70c8b8", "#c8f0e8"]
    a = S.frame(); wisp(a, S, dx=3, r=4.5, eye='shut', length=6, R=DIM); S.add('hurt', a, 200, glow=G(3, 0, 0.6))
    for r, ln in [(4, 7), (3, 4), (2, 2)]:
        a = S.frame(); wisp(a, S, r=r, length=ln, eye='shut', phase=r); S.add('death', a, 110, glow=G(0, 0, r / 5))
    for k in range(2):
        a = S.frame(); x, y = S.ox, S.oy - 12 - k * 4
        flat(a, x - 1, y, 2.5 + k, 2 + k, SMOKE[k]); flat(a, x + 2, y - 2, 1.8 + k, 1.6 + k, SMOKE[k]); a.px(x, y + 3, TEAL[3])
        S.add('death', a, 140)
    return S

if __name__ == '__main__':
    S = build(); S.preview('wisp.png', scale=5)
    out, _ = S.export(); json.dump({'wisp': out}, open('wisp.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in out['anims'].items()}, 'colours', len(out['pal']))
