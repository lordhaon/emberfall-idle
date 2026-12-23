# Flameskull, game view (W), on skull_rig.py. Horned demon skull in a wreath of fire; orange, with green and
# purple recolours. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *
from mbrig import *
from skull_rig import skull_rig, FLAMES, SEG, EMBERS

rig = skull_rig()
V = 'W'
B = rig.bones
FIRE = 'sdmlhw'
CUT = [-0.45, -0.1, 0.2, 0.45, 0.7]

def put(name, bone, rows, x0, y0, **kw):
    return rig.place(name, bone, V, rows, x0, y0, ox=30, ground=52, **kw)   # the canvas the parts were drawn on

# the skull, facing left: bone (a dark .. c light), sockets k with a fire eye F, nose hole, upper teeth
SKULL = ["......aabbbbaa....",
         "....abBBBBBBbbaa..",
         "...abBccBBBBBbbba.",
         "..abBcBBBBBBBbbbba",
         "..bBBBBBBBBBbbbbba",
         ".abkkkBBkkkbbbbbaa",
         ".bkkFkkbkFkkbbbba.",
         ".bkkkkbBkkkkbbbaa.",
         ".abkkbBBbkkbbbba..",
         "..abBBkkBbbbbaa...",
         "...bBBkbBbbaa.....",
         "...abBBBBbba......",
         "...BaBaBaBa......."]
EYES_OUT = {6: ".bkkkkkbkkkkbbbba."}
put('skull', 'head', SKULL, 16, 23, at='mid', z=10, group='head', unless=('out',))
put('skull_out', 'head', [EYES_OUT.get(i, r) for i, r in enumerate(SKULL)], 16, 23, at='mid', z=10, group='head', when='out')
JAW = ["...BaBaBa.",
       "..abbbbbba",
       "..abBbbbaa",
       "...abbaa.."]
put('jaw', 'jaw', JAW, 17, 35, at='mid', z=9, group='head')
# no horns (owner, 2026-12-22: "scrap the horns"); the horn bones stay in the rig, unused

# the fire is particles, not bones (owner: "more like a fire ball, a bunch of pixel particles"): each one is born
# round the skull, drifts up and back, and cools from white to yellow, orange, red and smoke as it ages.
import random
FIRE_AGE = 'whlmds'          # its colour by age
def make_sparks(n=190, seed=7):
    R = random.Random(seed)
    out = []
    for i in range(n):
        a = R.uniform(0, 6.283)
        rr = R.uniform(0, 1) ** 0.6 * 12
        out.append({'x': rr * __import__('math').cos(a) * 1.0, 'y': rr * __import__('math').sin(a) * 0.8 - 2,
                    'vx': R.uniform(0.0, 0.7), 'vy': -R.uniform(2.4, 4.4), 'life': 6, 'off': R.randrange(6),
                    'big': R.random() < 0.7, 'wob': R.uniform(-0.6, 0.6)})
    return out
SPARKS = make_sparks()

BANDS = [(1.6, 'w'), (1.05, 'h'), (0.7, 'l'), (0.45, 'm'), (0.3, 'd'), (0.2, 's')]   # heat -> colour

def fire(F, cx, cy, k, heat=1.0, wind=(1.0, 1.0), sparks=None):
    """Draw the particle fire onto frame F round (cx, cy) at idle step k. Each particle adds heat in a small
    soft blob that shrinks and cools as it ages; the summed heat is cut into hard colour bands, so the particles
    clump into one ball and the old ones break off as loose pixels. heat scales the ball; wind scales the drift
    (x back, y up). Fire goes only where nothing is drawn, so the skull sits in front of it."""
    import math
    H = [[0.0] * F.w for _ in range(F.h)]
    for p in (sparks or SPARKS):
        t = (k + p['off']) % p['life']
        age = t / (p['life'] - 1)
        x = cx + p['x'] * heat + (p['vx'] * 1.3 + p['wob']) * t * wind[0]
        y = cy + p['y'] * heat + p['vy'] * t * wind[1]
        r = (2.6 if p['big'] else 1.6) * (1 - 0.6 * age) * max(0.5, heat)
        amp = 1.0 - 0.75 * age
        for Y in range(int(y - r - 1), int(y + r + 2)):
            for X in range(int(x - r - 1), int(x + r + 2)):
                if 0 <= X < F.w and 0 <= Y < F.h:
                    d2 = ((X - x) ** 2 + (Y - y) ** 2) / (r * r)
                    if d2 < 1:
                        H[Y][X] += amp * (1 - d2)
    for Y in range(F.h):
        for X in range(F.w):
            v = H[Y][X]
            if v <= 0.2 or F.get(X, Y) != '.':
                continue
            for lim, ch in BANDS:
                if v > lim:
                    F.put(X, Y, ch)
                    break
    return F

SKINS = {'skull': 22, 'skull_green': 105, 'skull_purple': 285}
def pal(kind='skull'):
    R = ramp(SKINS[kind], 30, [.95, .95, .9, .85, .7, .3], [.2, .36, .55, .72, .86, .97])
    bone = ramp(42, 14, [.3, .28, .25, .2], [.42, .6, .76, .9])
    horn = ramp(20, 14, [.25, .22, .18], [.2, .34, .5])
    return sprite_pal(R, extra={'a': bone[0], 'b': bone[1], 'B': bone[2], 'c': bone[3], 'n': horn[0], 'o': horn[1],
                                'p': horn[2], 'k': '#100608', 'F': R[4]})

W_, H_, OX, GROUND = 70, 66, 36, 62

def frame(pose, state=(), k=0, heat=1.0, wind=(1.0, 1.0), lit=True):
    F = rig.render(pose, V, W_, H_, OX, GROUND - 1, state=set(state))
    if lit:
        mx, my, _ = pose.get('_move', (0, 0, 0))
        hx, hy = OX - (5 + mx), GROUND - 1 - (22 + my)        # the middle of the skull on the canvas
        fire(F, hx + 2, hy - 2, k, heat, wind)
    return F

def blob(F, x, y, r, k=0):
    """A small fireball of the same banded heat (for the spit), centred at (x, y)."""
    import math
    for Y in range(int(y - r - 2), int(y + r + 3)):
        for X in range(int(x - r - 2), int(x + r + 3)):
            if 0 <= X < F.w and 0 <= Y < F.h:
                d = math.hypot(X - x, Y - y) / r
                v = 2.2 * (1 - d) + 0.25 * math.sin(X * 1.7 + Y * 2.3 + k)
                if v > 0.2:
                    F.put(X, Y, next(ch for lim, ch in BANDS + [(0, 's')] if v > lim))
    return F

def mouth(pose):
    """Where the mouth is on the canvas for this pose (the front of the jaw)."""
    mx, my, _ = pose.get('_move', (0, 0, 0))
    return OX - (13 + mx), GROUND - 1 - (18 + my)

def drop_to_floor(F):
    """Move a frame's drawing down so its lowest pixel sits on the floor row (for the death)."""
    low = max(y for y in range(F.h) for x in range(F.w) if F.get(x, y) != '.')
    d = (GROUND - 1) - low
    G = Frame(F.w, F.h)
    for y in range(F.h):
        for x in range(F.w):
            c = F.get(x, y)
            if c != '.' and 0 <= y + d < F.h:
                G.put(x, y + d, c)
    return G

BOB = [0, 1, 1, 0, -1, -1]
CHAT = [0, -5, 0, -3, 0, -6]        # the jaw's idle chatter

def idle(k, **o):
    return {'_move': (o.get('x', 0), BOB[k % 6] + o.get('y', 0), 0), 'jaw': (0, o.get('jaw', CHAT[k % 6]), 0),
            'head': (0, o.get('tilt', 0), 0)}

def build():
    S = Sheet('skull', W_, H_, ox=OX, oy=GROUND)
    for k in range(6):
        S.add('idle', frame(idle(k), k=k), 100)
    # bite (played): pull back with the jaw wide, dart in trailing fire, snap shut on the hit
    S.add('attack', frame(idle(0, x=-3, y=1, jaw=-16, tilt=10), k=0, heat=1.1), 200)
    S.add('attack', frame(idle(1, x=7, jaw=-18, tilt=-8), k=1, wind=(2.2, 0.6)), 60)
    S.add('attack', frame(idle(2, x=14, y=-1, jaw=2, tilt=-12), k=2, wind=(2.8, 0.5)), 80, hit=True)
    S.add('attack', frame(idle(3, x=10, jaw=0, tilt=-6), k=3, wind=(1.8, 0.8)), 100)
    S.add('attack', frame(idle(4, x=4, jaw=-4), k=4), 100)
    S.add('attack', frame(idle(5), k=5), 100)
    # fire spit (drawn, not played yet): rear up, jaw open with fire in the mouth, spit a fireball forward
    def spit(k, ball, r, **o):
        p = idle(k, **o)
        F = frame(p, k=k, heat=o.get('heat', 1.0))
        mx, my = mouth(p)
        blob(F, mx - ball, my, r, k)
        return F
    S.add('spit', frame(idle(0, y=2, jaw=-8, tilt=14), k=0, heat=1.25), 200)
    S.add('spit', spit(1, 0, 2.2, y=1, jaw=-16, tilt=6, heat=1.1), 80)
    S.add('spit', spit(2, 8, 3.2, jaw=-18, tilt=-8, heat=0.9), 70, hit=True)
    S.add('spit', spit(3, 20, 3.0, jaw=-10, tilt=-4, heat=0.9), 70)
    S.add('spit', frame(idle(4, jaw=-3), k=4), 110)
    S.add('spit', frame(idle(5), k=5), 100)
    # hurt: knocked back, the fire gutters
    S.add('hurt', frame(idle(1, x=-4, y=1, jaw=-6, tilt=18), k=1, heat=0.7, wind=(-0.6, 0.6)), 110)
    S.add('hurt', frame(idle(2, x=-2, jaw=-2, tilt=8), k=2, heat=0.85), 110)
    # death: the fire goes out, it drops to the floor, rolls a little back and lies still, eyes dark
    S.add('death', frame(idle(0, y=1, jaw=-14, tilt=10), ('out',), k=0, heat=0.7), 140)
    S.add('death', frame(idle(1, y=-6, jaw=-10, tilt=20), ('out',), k=1, heat=0.4, wind=(0.3, 0.4)), 90)
    S.add('death', drop_to_floor(frame(idle(2, jaw=-4, tilt=30), ('out',), lit=False)), 90)
    S.add('death', drop_to_floor(frame(idle(2, jaw=-10, tilt=55), ('out',), lit=False)), 110)   # rolls on
    S.add('death', drop_to_floor(frame(idle(2, jaw=-8, tilt=35), ('out',), lit=False)), 120)    # rocks back
    S.add('death', drop_to_floor(frame(idle(2, jaw=-9, tilt=25), ('out',), lit=False)), 200)    # and lies still
    return S

if __name__ == '__main__':
    import json
    S, P = build(), pal()
    S.preview('skull_w.png', P)
    S.game_view('skull_w_game.png', P, old_size=(22, 24))
    S.gifs('gif', P)
    S.check(P, old_size=(22, 24))
    json.dump({'skull': S.export(P), 'skull_green': S.tint('skull', pal('skull_green')),
               'skull_purple': S.tint('skull', pal('skull_purple'))}, open('skull_w.json', 'w'))
    print('ok')
