# Snake, game view (W), on the snake skeleton (snake_rig.py). Owner's picks 2026-12-22: coiled, head raised,
# green with a pale belly; attacks: tongue flick (idle), strike-bite (the attack the game plays), spit venom
# (drawn, not played yet); death: uncoils and goes limp. Size OK'd at SCALE 1.4.
# The body is "tube" pieces (round, lit in bands, belly underneath) so it bends with the bones; the head,
# jaw and eye are hand-drawn. Every number is a pick: change freely.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *
from mbrig import *
from snake_rig import snake_rig, N, NECK, RISE

rig = snake_rig()
V = 'W'
B = rig.bones
chain = ['c%d' % i for i in range(N)] + ['n%d' % i for i in range(len(NECK))]
rad = lambda n: B[n].r if not isinstance(B[n].r, tuple) else B[n].r[0]
TONES, BELLY = 'sdmlh', 'abc'
GAP = 5.0          # depth gap before a loop in front gets a dark line on the one behind
for i, n in enumerate(chain):
    nxt = chain[i + 1] if i + 1 < len(chain) else None
    r1 = rad(nxt) if nxt else rad(n) * 0.95
    rig.piece('body_' + n, n, {}, {}, tube={'r': (rad(n), r1), 'tones': TONES, 'belly': BELLY, 'belly_at': 0.32},
              group='up' if n.startswith('n') else None, edge='s', gap=GAP)

W_, H_, OX, GROUND = 120, 56, 60, 52
k = 1.4
rig.bone('venom', 'head', at=(9 * k, -1.5 * k, 0), vec=(1, 0, 0), rest=(0, 0, 0), r=1)

def put(name, bone, rows, x0, y0, **kw):
    return rig.place(name, bone, V, rows, x0, y0, ox=52, ground=51, **kw)   # the canvas the parts were drawn on

# head, drawn on the rest canvas (snout left; the gold eye has a slit pupil)
put('head', 'head', [
    "......lllllll....",
    "....llhhhhllllm..",
    "..lllhhhhhhhlllm.",
    ".lhhlhykyhllllmmd",
    "lhhlllYkYlllllmmd",
    "llllllykylllmmmmd",
    "lmmmmmmmmmmmmmddd",
    ".kkkkkkkkkmmmmdds"], 24, 20, at='joint', z=0.6, group='up', edge='d')
put('jaw', 'jaw', [
    "..cccccccbbmmdds.",
    "...bbbbbbbaadds..",
    ".....aaaaaasss..."], 24, 28, at='joint', z=0.5, group='up', edge='a')
# inside of the open mouth, with fangs (only while the jaw is open)
put('mouth', 'head', [
    ".wkrrrrrrrk",
    "..wkrrrrrk.",
    "...kkrrrk..",
    ".....kk...."], 25, 27, at='joint', z=0.4, group='up', when='mouth_open', edge=None)
put('tongue_tip', 'tongue', [
    "t.",
    ".t",
    "t."], 25, 29, at='tail', z=0.7, group='tongue', when='tongue', rotate=False)
rig.piece('tongue', 'tongue', {}, {}, strip=['t'], z=0.7, group='tongue', when='tongue')
put('venom_glob', 'venom', [
    ".VV.",
    "VVvv",
    "vvvv",
    ".vv."], 20, 28, at='tail', z=1.0, group='venom', when='spit', rotate=False, edge=None)

SKINS = {          # name: (skin hue, belly ramp); owner 2026-12-22: constrictor = a recolour of the snake
    'snake': (128, (52, 14, [.42, .30, .16], [.72, .86, .97])),
    'constrictor': (28, (44, 14, [.40, .32, .20], [.62, .78, .90])),     # brown, like the old constrictor
}

def pal(kind='snake'):
    hue, bel = SKINS[kind]
    # brown is an orange with less colour: look B's steps with lower saturation
    R = ramp(hue, 30, [.62, .64, .62, .56, .46, .2], LOOKS['B']['bris']) if kind == 'constrictor' else look_ramp(hue)
    belly = ramp(*bel)
    eye = look_ramp(44)
    tongue = look_ramp(345, shift=16)
    venom = look_ramp(80, shift=20)
    return sprite_pal(R, extra={'a': belly[0], 'b': belly[1], 'c': belly[2], 'y': eye[3], 'Y': eye[4],
                                'r': tongue[0], 't': tongue[3], 'T': tongue[2], 'v': venom[2], 'V': venom[4], 'w': belly[2]})


# dead: the same head with an X for the eye
HEAD = rig.pieces[[p.name for p in rig.pieces].index('head')].views[V]
DEAD = [r[:6] + x + r[9:] for r, x in zip(HEAD, ["lll", "hhh", "hhh", "kyk", "lkl", "klk", "mmm", "kkk"])]
put('head_dead', 'head', DEAD, 24, 20, at='joint', z=0.6, group='up', edge='d', when='dead')
rig.pieces[[p.name for p in rig.pieces].index('head')].unless = ('dead',)

PITCH = 20         # the camera looks down this much, so the coil reads as loops (0 = flat side view)
def frame(pose, state=()):
    """Render, then move it up or down so its lowest pixel stands on the ground row (with the camera
    looking down, parts nearer the camera sit lower on screen)."""
    f = rig.render(pose, V, W_, H_ + 30, OX, GROUND - 1, pitch=PITCH, state=set(state))
    rows = f.rows()
    low = max(y for y, r in enumerate(rows) if r.strip('.'))
    shift = low - (GROUND - 1)
    g = Frame(W_, H_)
    for y in range(H_):
        if 0 <= y + shift < len(rows):
            g.g[y] = list(rows[y + shift])
    return g

# ---- poses (bone: (turn, bend, roll) added to rest)
REST = {}
def sway(a):                       # idle: the neck sways a little, the head stays level
    return {'n0': (0, a, 0), 'n1': (0, -a, 0), 'head': (0, a * 0.5, 0)}
def flick(n):
    return dict(sway(0), _len={'tongue': n})
COIL_BACK = {'n0': (0, 14, 0), 'n1': (0, 16, 0), 'n2': (0, 6, 0), 'head': (0, -30, 0), 'c13': (0, 4, 0)}
STRIKE = {'n0': (0, -38, 0), 'n1': (0, -22, 0), 'n2': (0, 8, 0), 'head': (0, 46, 0), 'jaw': (0, -38, 0)}
BITE = dict(STRIKE, jaw=(0, -6, 0))
REAR = {'n0': (0, 10, 0), 'n1': (0, 8, 0), 'head': (0, -12, 0), 'jaw': (0, -30, 0)}
SPIT = {'n0': (0, -12, 0), 'n1': (0, -6, 0), 'head': (0, 14, 0), 'jaw': (0, -34, 0)}
HURT = {'n0': (0, 16, 0), 'n1': (0, 10, 0), 'head': (0, -26, 0), '_move': (-2, 0, 0)}
def uncoil(u, drop):
    """u 0..1: the coil opens out; drop 0..1: the neck lies down."""
    p = {'c%d' % i: (-14 * u, 0, 0) for i in range(1, N)}
    p['c0'] = (14 * u * (N - 1), 0, 0)          # turn the tail end so the head still ends up facing the hero
    for i, b in RISE.items():
        p['c%d' % i] = (-14 * u, -b * u, 0)
    p['n0'] = (0, -75 * drop, 0)
    p['n1'] = (0, -10 * drop, 0)
    p['n2'] = (0, 10 * drop, 0)
    p['head'] = (0, 58 * drop, 0)
    return p

def build():
    S = Sheet('snake', W_, H_, ox=OX, oy=GROUND)
    for pose, st, ms in [(sway(0), (), 240), (sway(2), (), 220), (sway(3), (), 200),
                         (flick(5), ('tongue',), 70), (flick(9), ('tongue',), 70), (flick(5), ('tongue',), 70),
                         (sway(2), (), 220), (sway(0), (), 240)]:
        S.add('idle', frame(pose, st), ms)
    S.add('attack', frame(COIL_BACK), 250)
    S.add('attack', frame(tween(COIL_BACK, STRIKE, 0.5), ('mouth_open',)), 50)
    S.add('attack', frame(STRIKE, ('mouth_open',)), 50, hit=True)
    S.add('attack', frame(BITE, ('mouth_open',)), 120)
    S.add('attack', frame(tween(BITE, REST, 0.5)), 100)
    S.add('attack', frame(REST), 100)
    S.add('spit', frame(REAR, ('mouth_open',)), 250)
    S.add('spit', frame(SPIT, ('mouth_open', 'spit'), ), 60)
    S.add('spit', frame(dict(SPIT, _len={'venom': 16}), ('mouth_open', 'spit')), 60, hit=True)
    S.add('spit', frame(dict(SPIT, _len={'venom': 34}), ('spit',)), 60)
    S.add('spit', frame(tween(SPIT, REST, 0.5)), 120)
    S.add('spit', frame(REST), 100)
    S.add('hurt', frame(HURT), 110)
    S.add('hurt', frame(tween(HURT, REST, 0.5)), 110)
    S.add('death', frame(HURT, ('dead',)), 140)
    S.add('death', frame(uncoil(0, 0.4), ('dead',)), 120)
    S.add('death', frame(uncoil(0.2, 0.8), ('dead',)), 120)
    S.add('death', frame(uncoil(0.4, 1), ('dead',)), 120)
    S.add('death', frame(uncoil(0.55, 1), ('dead',)), 160)
    S.add('death', frame(uncoil(0.55, 1), ('dead',)), 300)
    return S

if __name__ == '__main__':
    import json
    S, P = build(), pal()
    S.preview('snake_w.png', P)
    S.game_view('snake_w_game.png', P, old_size=(85, 22))
    S.gifs('gif', P)
    S.check(P, old_size=(85, 22))
    json.dump({'snake': S.export(P), 'constrictor': S.tint('snake', pal('constrictor'))}, open('snake_w.json', 'w'))
    stage_compare('snake_w_tints.png', [(k, S.anims['idle']['frames'][0], pal(k), S.ox, S.oy) for k in SKINS],
                  scale=4, w=80, h=50)
    print('ok')
