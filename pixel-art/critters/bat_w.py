# Vampire bat, game view (W), on bat_rig.py. Purple-grey, red eyes. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *
from mbrig import *
from bat_rig import bat_rig, wings

rig = bat_rig()
V = 'W'
wings(rig, tones='pqu')
B = rig.bones

def pal():
    R = ramp(275, 30, [.30, .30, .28, .24, .18, .10], LOOKS['B']['bris'])     # purple-grey fur
    wing = ramp(285, 30, [.34, .34, .32, .3, .2, .1], [.14, .24, .36, .5, .7, .9])   # darker wing skin
    eye = look_ramp(356, shift=10)
    ear = ramp(330, 20, [.3, .3, .3, .3, .2, .1], LOOKS['B']['bris'])
    return sprite_pal(R, extra={'p': wing[0], 'q': wing[1], 'u': wing[2], 'r': eye[3], 'R': eye[5],
                                'e': ear[2], 'f': '#efe6d0'})

W_, H_, OX, HOVER = 96, 82, 48, 40         # HOVER: the hover point's row; the floor is 30 rows below

def put(name, bone, rows, x0, y0, **kw):
    return rig.place(name, bone, V, rows, x0, y0, ox=48, ground=30, **kw)

# the head, seen mostly from the front: tall ears, red eyes, fangs
TOP = [".h........h..",
       ".lm......lmd.",
       ".lem....lemd.",
       ".leem..leemd.",
       ".leemmmmeemd.",
       "..lmllllmmmd.",
       ".ldkllmlkdmdd"]
EYES = [".lkRrlmRrkmdd",
        ".lmrrmmrrmmdd"]
SHUT = [".lmkklmkkmmdd",
        ".lmmmmmmmmmdd"]
XS = [".lkmklmkmkmdd",
      ".lmkmmmmkmmdd"]
MOUTH = ["..lmmssmmmdd.",
         "..lkkkkkkdd..",
         "...fk..kfd...",
         "....f..f....."]
OPEN = ["..lmkkkkmmdd.",
        "..fkrrrrkfd..",
        "..fkrrrrkd...",
        "...kkkkk....."]
for name, eyes, mouth, kw in [('head', EYES, MOUTH, dict(unless=('open', 'dead', 'blink'))),
                              ('head_open', EYES, OPEN, dict(when='open', unless=('dead',))),
                              ('head_blink', SHUT, MOUTH, dict(when='blink', unless=('dead',))),
                              ('head_dead', XS, OPEN, dict(when='dead'))]:
    put(name, 'head', TOP + eyes + mouth, 42, 19, at='mid', z=50, group='fur', edge='d', turn_with='earL', **kw)
# the furry body behind the head, with its feet
put('torso', 'body', ["...dmmmd...",
                      ".dmllllmmd.",
                      "dmlhhllmmdd",
                      "mlhllllmmdd",
                      "mllllllmmds",
                      "mlllllmmmds",
                      "dmllllmmdds",
                      ".dmmmmmdds.",
                      "..dmmmdds..",
                      "...dddss...",
                      "....s.s...."], 45, 28, at='mid', z=40, group='fur', edge='d', turn_with='earL')         # HOVER: the hover point's row; the floor is 30 rows below
PITCH = 20
def frame(pose, state=(), floor=False):
    """floor=True: moved down so its lowest pixel lies on the floor (30 rows under the hover point)."""
    f = rig.render(pose, V, W_, H_, OX, HOVER, pitch=PITCH, state=set(state))
    if not floor:
        return f
    rows = f.rows()
    low = max(y for y, r in enumerate(rows) if r.strip('.'))
    sh = HOVER + 29 - low
    g = Frame(W_, H_)
    for y in range(H_):
        if 0 <= y - sh < H_:
            g.g[y] = list(rows[y - sh])
    return g

# sound rings for the screech, pinned in front of the face
k_ = 1
rig.bone('ring', 'head', at=(4, 0, 0), vec=(1, 0, 0), r=1)
put('ring1', 'ring', ["..w",
                      ".w.",
                      "w..",
                      "w..",
                      ".w.",
                      "..w"], 36, 26, at='tail', z=60, rotate=False, group='ring1', when='ring1', edge=None)
put('ring2', 'ring', ["....ww",
                      "..ww..",
                      ".w....",
                      "w.....",
                      "w.....",
                      "w.....",
                      ".w....",
                      "..ww..",
                      "....ww"], 31, 24, at='tail', z=60, rotate=False, group='ring2', when='ring2', edge=None)

def flap(a):
    return {'armL': (0, a, 0), 'armR': (0, a, 0), 'forearmL': (0, -a * 0.3, 0), 'forearmR': (0, -a * 0.3, 0)}

# ---- poses
def flap(a, y=0.0, **extra):
    p = {'armL': (0, a, 0), 'armR': (0, a, 0), 'forearmL': (0, -a * 0.3, 0), 'forearmR': (0, -a * 0.3, 0),
         'f1L': (0, -a * 0.2, 0), 'f1R': (0, -a * 0.2, 0), '_move': (0, y, 0)}
    p.update(extra)
    return p
FLAP = [(40, 1), (15, 0), (-20, -1), (-35, -2), (-10, -1), (25, 0)]
def fold(y, x=0.0, **extra):            # wings tucked back for the dive
    p = {'armL': (40, 30, 0), 'armR': (-40, 30, 0), 'forearmL': (60, -20, 0), 'forearmR': (-60, -20, 0),
         'f1L': (30, 0, 0), 'f1R': (-30, 0, 0), 'f2L': (30, 0, 0), 'f2R': (-30, 0, 0),
         'f3L': (20, 0, 0), 'f3R': (-20, 0, 0), 'body': (0, -25, 0), '_move': (x, y, 0)}
    p.update(extra)
    return p

def build():
    S = Sheet('bat', W_, H_, ox=OX, oy=HOVER)
    for i, (a, y) in enumerate(FLAP):
        S.add('idle', frame(flap(a, y), ('blink',) if i == 5 else ()), 90)
    S.add('attack', frame(flap(55, 3, body=(0, 15, 0))), 200)
    S.add('attack', frame(fold(1, 4)), 60)
    S.add('attack', frame(fold(-4, 9), ('open',)), 50)
    S.add('attack', frame(flap(-30, -5, body=(0, -15, 0), _move=(10, -5, 0)), ('open',)), 60, hit=True)
    S.add('attack', frame(flap(30, -2, _move=(5, -2, 0))), 100)
    S.add('attack', frame(flap(15, 0)), 100)
    S.add('screech', frame(flap(50, 2, body=(0, 18, 0))), 220)
    S.add('screech', frame(flap(-15, 0, body=(0, -8, 0)), ('open', 'ring1')), 80)
    S.add('screech', frame(flap(25, 1, body=(0, -8, 0)), ('open', 'ring2')), 80, hit=True)
    S.add('screech', frame(flap(-15, 0, body=(0, -8, 0)), ('open', 'ring1', 'ring2')), 80)
    S.add('screech', frame(flap(25, 1, body=(0, -8, 0)), ('open', 'ring2')), 80)
    S.add('screech', frame(flap(15, 0)), 120)
    S.add('hurt', frame(flap(55, 2, body=(0, 20, 0), _move=(-3, 2, 0)), ('blink',)), 110)
    S.add('hurt', frame(flap(30, 1, body=(0, 8, 0), _move=(-1, 1, 0)), ('blink',)), 110)
    S.add('death', frame(flap(60, 2, body=(0, 20, 0)), ('dead',)), 120)
    for i, (rl, y) in enumerate([(120, -6), (240, -12), (350, -24)]):
        S.add('death', frame(flap(10 + 20 * (i % 2), y, body=(0, 5, rl)), ('dead',)), 80)
    # on the floor, wings spread out flat and drooping
    S.add('death', frame(flap(-45, -30, body=(0, -10, 0)), ('dead',), floor=True), 120)
    S.add('death', frame(flap(-60, -30, body=(0, -15, 0)), ('dead',), floor=True), 300)
    return S

if __name__ == '__main__':
    import json
    S, P = build(), pal()
    S.preview('bat_w.png', P)
    S.game_view('bat_w_game.png', P, old_size=(36, 30))
    S.gifs('gif', P)
    S.check(P, old_size=(36, 30))
    json.dump({'bat': S.export(P)}, open('bat_w.json', 'w'))
    print('ok')
