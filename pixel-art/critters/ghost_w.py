# Wraith (ghost), game view (W), on ghost_rig.py. Charcoal robe, pale white eyes; specter (blood red) and
# banshee (sickly green) are recolours. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *
from mbrig import *
from ghost_rig import ghost_rig, TAIL, RAGS, SHREDS

rig = ghost_rig()
V = 'W'
B = rig.bones
CLOTH = 'sdmlh'
WHOLE = ('torn',)
rad = lambda n: B[n].r[0] if isinstance(B[n].r, tuple) else B[n].r

def put(name, bone, rows, x0, y0, **kw):
    return rig.place(name, bone, V, rows, x0, y0, ox=28, ground=48, **kw)   # the canvas the parts were drawn on

# robe and tail: round cloth along the bones
rig.piece('t_robe', 'robe', {}, {}, tube={'r': (7.2, 5.0), 'tones': CLOTH}, group='robe', edge='s', unless=WHOLE)
tl = ['t%d' % i for i in range(len(TAIL))]
for i, n in enumerate(tl):
    r1 = rad(tl[i + 1]) if i + 1 < len(tl) else 0.6
    rig.piece('t_' + n, n, {}, {}, tube={'r': (rad(n) if i else 7.0, r1), 'tones': CLOTH}, group='robe', edge='s', unless=WHOLE)
# rags hanging off the hem and the tail (they swing with their bones)
RAG = [["md", "dd", "d.", "s.", "s."], ["dm", "dd", ".s", ".s"], ["md", "ds", "s.", "s."], ["m", "d", "s"], ["d", "s"]]
for i, (par, at, bend) in enumerate(RAGS):
    t = rig.where({}, V)['rag%d' % i][1]
    put('rag%d' % i, 'rag%d' % i, RAG[i], round(28 + t[0]) - 1, round(48 - t[1]) - 3, at='tail', group='robe', unless=WHOLE,
        z=0.3 if i != 1 else -0.3)
# arms: cloth sleeves, bony forearms and clawed hands
for s in 'LR':
    zf = 0.5 if s == 'L' else -0.6
    rig.piece('t_arm' + s, 'arm' + s, {}, {}, tube={'r': (2.6, 3.8), 'tones': CLOTH}, group='arm' + s, edge='s', unless=WHOLE, z=zf)
    rig.piece('t_fore' + s, 'forearm' + s, {}, {}, tube={'r': (1.1, 0.9), 'tones': 'abB'}, group='arm' + s, edge='s',
              unless=WHOLE, z=zf - 0.1)
    rig.piece('hand' + s, 'hand' + s, {V: ["..b..b",
                                           ".bBbB.",
                                           "bBBBbb",
                                           ".abb.a",
                                           "..a..."]}, {V: (2, 2)}, at='mid', rotate=False, group='arm' + s,
              unless=WHOLE, z=zf + 0.1)
# claw swipe: three pale streaks
rig.piece('swipe', 'handL', {V: ["....EE", "..EE..", "EE....", "...EE.", ".EE...", "......", "..EE..", "EE...."]}, {V: (1, 1)},
          at='tail', rotate=False, group='fx', when='swipe', z=3, edge=None)

# the hood: a dark face with pale eyes; faces for anger, the wail, a flinch
HOOD = ["....mmmmm..",
        "..mmllllmmd",
        ".mllhhllmmd",
        "mllhlmmmmdd",
        "mlkkkkkmmdd",
        "lkkkkkkkmdd",
        "lkEkkEkkmdd",
        "lkkkkkkkmdd",
        "mkkkkkkmmdd",
        ".mkkkkmmmdd",
        "..mmmmmmdd.",
        "...ds.sdd.."]
def face(rows):
    return HOOD[:5] + rows + HOOD[5 + len(rows):]
FACES = {'mad':   face(["lkkkkkkkmdd", "lEkkkEkkmdd", "lkEkEkkkmdd"]),
         'wail':  face(["lkEkkEkkmdd", "lkEkkEkkmdd", "lkkkkkkkmdd", "mkkEEkkmmdd", ".mkEEkmmmdd"]),
         'flinch': face(["lkkkkkkkmdd", "lEEkEEkkmdd"])}
put('hood', 'hood', HOOD, 22, 14, at='mid', z=2, group='robe', edge='s', unless=WHOLE + tuple(FACES), rotate=False)
for st, rows in FACES.items():
    put('hood_' + st, 'hood', rows, 22, 14, at='mid', z=2, group='robe', edge='s', when=st, unless=WHOLE, rotate=False)
# the wail: rings of sound going out toward the hero
rig.piece('ring', 'wail', {V: ["..E", ".E.", "E..", "E..", "E..", ".E.", "..E"]}, {V: (1, 3)}, at='tail', rotate=False,
          group='fx', when='ring1', z=3, edge=None)
rig.piece('ring2', 'wail', {V: ["...E", "..E.", ".E..", ".E..", "E...", "E...", "E...", ".E..", ".E..", "..E.", "...E"]},
          {V: (-5, 5)}, at='tail', rotate=False, group='fx', when='wail2', z=3, edge=None)
# the death: the robe tears into strips that blow away; the eyes hang a moment
SHRED = [["ml", "lm", "md", "dm", "d."], ["lh", "ml", "dm", "d."], ["ml", "lm", "mm", "dm", ".d"], ["hl", "ml", "md"],
         ["lm", "ml", "dm", "d."], ["hl", "lm", "md", "dd"], ["ml", "md", "d."], ["lhl", "mlm", "dmd"], ["lm", "ml", "dd"]]
for i in range(SHREDS):
    rig.piece('shred%d' % i, 'sh%d' % i, {V: SHRED[i]}, {V: (1, 1)}, at='tail', group='shred%d' % i, when='torn',
              unless=('fewer',) if i % 2 else (), edge='s')
rig.piece('eyes', 'hood', {V: ["E..E"]}, {V: (2, 0)}, at='mid', rotate=False, group='fx', when='eyes', z=4, edge=None)

def pal(kind='ghost'):
    hue, sat, eye = {'ghost': (250, 0.12, '#e8eef8'), 'specter': (356, 0.55, '#ff9a40'), 'banshee': (95, 0.45, '#f4fff0')}[kind]
    R = ramp(hue, 14, [sat * 1.2, sat * 1.1, sat, sat * .9, sat * .7, sat * .4], [.10, .17, .26, .37, .5, .7])
    bone = ramp(40, 10, [.12, .1, .08], [.42, .62, .8])
    return sprite_pal(R, extra={'E': eye, 'a': bone[0], 'b': bone[1], 'B': bone[2], 'k': '#07060c'})

W_, H_, OX, GROUND = 84, 64, 44, 60

def frame(pose, state=()):
    return rig.render(pose, V, W_, H_, OX, GROUND - 1, state=set(state))

def drift(k, **o):
    """k 0..5: the wraith bobs, the tail and rags sway, the reaching arm hovers."""
    w = [0, 1, 2, 1, 0, -1][k % 6]
    p = {'_move': (0, [0, 1, 1, 0, -1, -1][k % 6] + o.get('up', 0), 0)}
    for i, n in enumerate(tl):
        p[n] = (0, w * (2 + 3 * i), 0)
    for i in range(len(RAGS)):
        p['rag%d' % i] = (0, ((-1) ** i) * w * 8 + o.get('flare', 0) * (1 if i else -1), 0)
    p['armL'] = (0, -w * 3, 0); p['armR'] = (0, w * 3, 0)
    p['forearmL'] = (0, w * 4, 0)
    return p

def pose(k, move=(0, 0, 0), lean=0, arm=(0, 0, 0), **o):
    p = drift(k, **o)
    mv = p['_move']; p['_move'] = tuple(a + b for a, b in zip(mv, move))
    p['robe'] = (0, lean, 0)
    a0, a1, a2 = (-v for v in arm)              # arm=(-) raises the arm, (+) lowers it
    p['armL'] = (0, p['armL'][1] + a0, 0); p['forearmL'] = (0, p['forearmL'][1] + a1, 0); p['handL'] = (0, a2, 0)
    p['armR'] = (0, p['armR'][1] + a0 * 0.8 - 10, 0); p['forearmR'] = (0, a1 * 0.8, 0)   # the far arm follows
    return p

def shreds(k, n):
    p = drift(k)
    for i in range(SHREDS):
        p['sh%d' % i] = (0, 25 * n * ((-1) ** i) + 20 * n, 0)     # spin, and blown back
    p['_len'] = {'sh%d' % i: 4 + n * (5 + i % 3) for i in range(SHREDS)}
    p['_move'] = (-2 * n, n, 0)
    return p

def build():
    S = Sheet('ghost', W_, H_, ox=OX, oy=GROUND)
    for k in range(6):
        S.add('idle', frame(drift(k)), 150)
    # lunge and claw (played): rear back with the arm raised, rush in, rake down
    S.add('attack', frame(pose(0, (-3, 2, 0), 12, (-35, -15, -20), flare=10), ('mad',)), 200)
    S.add('attack', frame(pose(1, (8, 1, 0), -15, (-40, -10, -10), flare=-20), ('mad',)), 60)
    S.add('attack', frame(pose(2, (14, 0, 0), -20, (-5, 10, 15), flare=-25), ('mad', 'swipe')), 70, hit=True)
    S.add('attack', frame(pose(3, (10, 0, 0), -10, (25, 20, 25), flare=-10), ('mad',)), 110)
    S.add('attack', frame(pose(4, (3, 0, 0), 0, (10, 0, 0))), 110)
    S.add('attack', frame(drift(5)), 100)
    # wail (drawn, not played yet): rise, throw the head back, scream rings out
    S.add('wail', frame(pose(0, (0, 2, 0), 10, (-20, -10, 0), flare=15), ('mad',)), 220)
    W = lambda k, n, st: S.add('wail', frame(dict(pose(k, (2, 1, 0), -8, (-30, 25, 0), flare=20), _len={'wail': n}), st), 80,
                               hit=(n == 16))
    W(1, 7, ('wail', 'ring1'))
    W(2, 16, ('wail', 'ring1', 'wail2'))
    W(3, 26, ('wail', 'wail2'))
    S.add('wail', frame(pose(4, (1, 0, 0), 0, (-10, 0, 0))), 120)
    S.add('wail', frame(drift(5)), 100)
    # hurt: knocked back, flinch
    S.add('hurt', frame(pose(1, (-3, 2, 0), 8, (30, 30, 0), flare=25), ('flinch',)), 110)
    S.add('hurt', frame(pose(2, (-1, 0, 0), 6, (10, 10, 0), flare=10), ('flinch',)), 110)
    # death: rears up, tears into strips that blow away, the eyes linger then go
    S.add('death', frame(pose(0, (-2, 2, 0), 18, (-25, 20, 0), flare=30), ('wail',)), 160)
    S.add('death', frame(pose(1, (-2, 3, 0), 22, (-35, 30, 0), flare=45), ('wail',)), 90)
    S.add('death', frame(shreds(2, 0.5), ('torn', 'eyes')), 90)
    S.add('death', frame(shreds(3, 1.2), ('torn', 'eyes')), 100)
    S.add('death', frame(shreds(4, 2.2), ('torn',)), 110)
    S.add('death', frame(shreds(5, 3.2), ('torn', 'fewer')), 130)
    return S

if __name__ == '__main__':
    import json
    S, P = build(), pal()
    S.preview('ghost_w.png', P)
    S.game_view('ghost_w_game.png', P, old_size=(28, 26))
    S.gifs('gif', P)
    S.check(P, old_size=(28, 26))
    from PIL import Image
    ims = [S.anims['idle']['frames'][0].image(pal(k), bg='#1c1e3e', scale=5) for k in ('ghost', 'specter', 'banshee')]
    o = Image.new('RGB', (sum(i.width for i in ims), ims[0].height)); x = 0
    for i in ims: o.paste(i, (x, 0)); x += i.width
    o.save('ghost_shape.png')
    json.dump({'ghost': S.export(P), 'specter': S.tint('ghost', pal('specter')), 'banshee': S.tint('ghost', pal('banshee'))},
              open('ghost_w.json', 'w'))
    print('ok')
