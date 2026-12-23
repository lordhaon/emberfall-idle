# Lantern wisp, game view (W), on wisp_rig.py. Cyan-blue fire in a dark iron lantern. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *
from mbrig import *
from wisp_rig import wisp_rig, FLAME, SPARKS, EMBERS, MOTES, LANTERN, BASE

rig = wisp_rig()
V = 'W'
B = rig.bones
FIRE = 'sdmlhw'
CUT = [-0.45, -0.1, 0.2, 0.45, 0.7]

def put(name, bone, rows, x0, y0, **kw):
    return rig.place(name, bone, V, rows, x0, y0, ox=30, ground=50, **kw)   # the canvas the parts were drawn on

# the lantern: iron frame (i dark, j mid, g light), blue fire behind the glass, two dark eyes
LAMP = ["....ijgji....",
        "...ijgggji...",
        "..iijjgjjii..",
        ".ijjgggggjji.",
        ".gj.lhwhl.ji.",
        ".gjlhwwwhlji.",
        ".gjhwwwwwhji.",
        ".gjhwkwkwhji.",
        ".gjhwkwkwhji.",
        ".gjhwwwwwhji.",
        ".gjlhwwwhlji.",
        ".gjmlhhhlmji.",
        ".gjdmlllmdji.",
        ".ijjgggggjji.",
        "..iijjjjjii..",
        "...iijjjii...",
        ".....iji.....",
        "......i......"]
EYES_SHUT = [".gjhwwwwwhji.", ".gjhkkwkkhji."]
EYES_X = [".gjhkwwkwhji.", ".gjhwkwwkhji."]
EYES_MAD = [".gjhkwwwkhji.", ".gjhwkwkwhji."]
put('lamp', 'lantern', LAMP, 24, 27, at='mid', z=10, group='lamp', unless=('blink', 'dead', 'mad', 'gone'))
# the burst: a white-hot star where the lantern was
rig.piece('burst', 'lantern', {V: ["....w....",
                                   ".w..w..w.",
                                   "..whhhw..",
                                   "..hwwwh..",
                                   "wwhwwwhww",
                                   "..hwwwh..",
                                   "..whhhw..",
                                   ".w..w..w.",
                                   "....w...."]}, {V: (4, 4)}, at='mid', rotate=False, group='burst', edge=None, z=20, when='burst')
for st, eyes in (('blink', EYES_SHUT), ('dead', EYES_X), ('mad', EYES_MAD)):
    put('lamp_' + st, 'lantern', LAMP[:7] + eyes + LAMP[9:], 24, 27, at='mid', z=10, group='lamp', when=st,
        unless=('dead', 'gone') if st != 'dead' else ('gone',))

# flames off the top: tubes along the flame bones (the fire glows: brightest in the middle)
fl = ['f%d' % i for i in range(len(FLAME))]
for i, n in enumerate(fl):
    r1 = B[fl[i + 1]].r if i + 1 < len(fl) else 0.4
    rig.piece('t_' + n, n, {}, {}, tube={'r': (B[n].r, r1), 'tones': FIRE, 'cut': CUT}, group='fire', edge=None, z=-0.5 - 0.1 * i,
              unless=('gone',))
for n in ('lickF', 'lickB'):
    rig.piece('t_' + n, n, {}, {}, tube={'r': (B[n].r, 0.4), 'tones': FIRE, 'cut': CUT}, group='fire', edge=None, z=-0.6,
              unless=('gone',))
for i in range(MOTES):
    rig.piece('mote%d' % i, 'm%d' % i, {V: [["w"], ["h"], ["hl"], ["l"], ["h"]][i]}, {V: (0, 0)}, at='tail', rotate=False,
              group='mote%d' % i, edge=None, z=1, unless=('gone',))
# sparks circling (they pass in front of and behind the lantern) and embers drifting off behind
for i in range(SPARKS):
    rig.piece('spark%d' % i, 's%d' % i, {V: [".h.", "hwh", ".h."]}, {V: (1, 1)}, at='tail', rotate=False, group='spark%d' % i, edge=None)
for i in range(EMBERS):
    rig.piece('ember%d' % i, 'e%d' % i, {V: ["l"] if i else ["h"]}, {V: (0, 0)}, at='tail', rotate=False, group='ember%d' % i, edge=None)
rig.piece('zap', 'bolt', {V: ["...w.", "..ww.", ".wwhw", "whh..", ".w..."]}, {V: (2, 2)}, at='tail', rotate=False, group='zap', when='zap', edge=None)

def pal():
    R = ramp(190, 24, [.85, .8, .75, .6, .4, .15], [.22, .38, .58, .78, .92, 1.0])   # cyan-blue fire
    iron = ramp(230, 10, [.25, .22, .18], [.16, .3, .46])                          # dark blue-grey iron
    return sprite_pal(R, extra={'k': '#0a1626', 'i': iron[0], 'j': iron[1], 'g': iron[2]})

W_, H_, OX, GROUND = 70, 64, 35, 58
GLOW = ['#06222a', '#0b3640']           # the game's glow bands (added light): outer, inner

PITCH = 20         # looking down a little, so the sparks' circle reads as a ring

def frame(pose, state=()):
    return rig.render(pose, V, W_, H_, OX, GROUND - 1, pitch=PITCH, state=set(state))

def idle(k, flare=1.0):
    """k 0..5: the flame flickers, the sparks go round, the embers drift, the motes rise, the lantern bobs.
    flare: the flame's size (1 = rest; >1 flares up, <1 dies down)."""
    a = [-10, 4, 12, -4, -12, 6][k % 6]
    p = {'f1': (0, a, 0), 'f2': (0, -a, 0), 'f3': (0, a * 1.4, 0), 'f4': (0, -a, 0),
         'lickF': (0, -a * 0.6, 0), 'lickB': (0, a * 0.6, 0), '_move': (0, [0, 1, 1, 0, -1, -1][k % 6], 0)}
    for i in range(SPARKS):
        p['s%d' % i] = (0, 0, 20 * k)
    L = {'e%d' % i: (8 + 3 * i) * (0.4 + 0.12 * ((k + 2 * i) % 6)) for i in range(EMBERS)}
    L.update({'m%d' % i: 22 * flare * (0.55 + 0.09 * ((k + 2 * i) % 6)) for i in range(MOTES)})
    L.update({'f%d' % i: FLAME[i][0] * flare for i in range(len(FLAME))})
    p['_len'] = L
    return p

def lean(p, bend=0.0, move=(0, 0, 0), stream=0.0):
    """Tilt the lantern (bend: + leans back), move it, and stream the flame back (as when it rams)."""
    q = dict(p)
    q['lantern'] = (0, bend, 0)
    mv = q.get('_move', (0, 0, 0))
    q['_move'] = tuple(a + b for a, b in zip(mv, move))
    for n in ('f0', 'f1', 'f2', 'f3'):
        t, b, r = q.get(n, (0, 0, 0))
        q[n] = (t, b + stream, r)
    return q

def burst(k):
    """The burst: no lantern; the sparks fly out along their spokes, the embers scatter."""
    p = idle(k)
    for i in range(SPARKS):
        p['s%d' % i] = (0, 25 + 20 * i, 20 * k)
    p['_len'].update({'s%d' % i: 11 + 5 * k for i in range(SPARKS)})
    p['_len'].update({'e%d' % i: (8 + 3 * i) * (1 + 0.8 * k) for i in range(EMBERS)})
    return p

def glow(scale=1.0, dy=-18, dx=0):
    """The game's glow for a frame; dx follows the wisp when it moves (forward = screen left)."""
    return [dx, dy, [round(14 * scale, 1), round(9 * scale, 1)], GLOW]

def build():
    S = Sheet('wisp', W_, H_, ox=OX, oy=GROUND)
    for k in range(6):
        S.add('idle', frame(idle(k), ('blink',) if k == 4 else ()), 110, glow=glow(1 + 0.06 * (k % 2)))
    S.add('attack', frame(lean(idle(0, 1.3), 15, (-2, 1, 0), 0), ('mad',)), 200, glow=glow(1.15, dx=2))
    S.add('attack', frame(lean(idle(1, 1.1), -18, (6, 0, 0), 14), ('mad',)), 50, glow=glow(1.1, dx=-6))
    S.add('attack', frame(lean(idle(2, 1.0), -25, (14, -1, 0), 20), ('mad',)), 60, hit=True, glow=glow(1.2, dx=-14))
    S.add('attack', frame(lean(idle(3, 1.0), -10, (8, 0, 0), 10), ('mad',)), 100, glow=glow(1.0, dx=-8))
    S.add('attack', frame(lean(idle(4), 5, (2, 0, 0), 0)), 100, glow=glow(1.0, dx=-2))
    S.add('attack', frame(idle(5)), 100, glow=glow(1.0))
    S.add('zap', frame(lean(idle(0, 1.5), 12), ('mad',)), 220, glow=glow(1.3))
    z = lambda k, n: dict(idle(k, 1.3), _len=dict(idle(k, 1.3)['_len'], bolt=n))
    S.add('zap', frame(z(1, 2), ('mad', 'zap')), 60, glow=glow(1.35))
    S.add('zap', frame(z(2, 16), ('mad', 'zap')), 60, hit=True, glow=glow(1.2))
    S.add('zap', frame(z(3, 32), ('mad', 'zap')), 60, glow=glow(1.1))
    S.add('zap', frame(idle(4, 1.1)), 120, glow=glow(1.0))
    S.add('zap', frame(idle(5)), 100, glow=glow(1.0))
    S.add('hurt', frame(lean(idle(1, 0.6), 18, (-3, 1, 0), -8), ('blink',)), 110, glow=glow(0.8, dx=3))
    S.add('hurt', frame(lean(idle(2, 0.8), 8, (-1, 0, 0), -3), ('blink',)), 110, glow=glow(0.9, dx=1))
    S.add('death', frame(idle(0, 1.4), ('dead',)), 140, glow=glow(1.3))
    S.add('death', frame(lean(idle(1, 1.7), 8), ('dead',)), 90, glow=glow(1.5))
    S.add('death', frame(lean(idle(2, 1.9), -8), ('dead',)), 90, glow=glow(1.7))
    S.add('death', frame(burst(0), ('gone', 'burst')), 80, glow=glow(2.0, -15))
    S.add('death', frame(burst(1), ('gone',)), 90, glow=glow(1.2, -15))
    S.add('death', frame(burst(2), ('gone',)), 120, glow=None)
    return S

if __name__ == '__main__':
    import json
    S, P = build(), pal()
    S.preview('wisp_w.png', P)
    S.game_view('wisp_w_game.png', P, old_size=(33, 19))
    S.gifs('gif', P)
    S.check(P, old_size=(33, 19))
    json.dump({'wisp': S.export(P)}, open('wisp_w.json', 'w'))
    print('ok')
