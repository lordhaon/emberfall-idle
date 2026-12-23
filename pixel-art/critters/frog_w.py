# Giant Frog on its skeleton (frog_rig.py): the W view (Emberfall's battle view) drawn piece by piece, posed,
# baked into frames. Pieces are drawn where they sit on the rest-pose canvas (frog_rig_W.txt: ox 32,
# ground row 40); the rig works out their pins. Letters: s d m l h w skin, a b c belly, y Y k w eye,
# r mouth, t T tongue. Writes frog_w.json (game format) + previews; not exported to the game.
import sys, json
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *
from mbsprite import Sheet, sprite_pal, look_ramp, ramp, stage_compare, load_frame
from frog_rig import frog_rig

V = 'W'
rig = frog_rig()
rig.bone('tongue', 'head', at=(9, -2.5, 0), vec=(1, 0, 0), r=1)

def put(name, bone, rows, x0, y0, **kw):
    return rig.place(name, bone, V, rows, x0, y0, **kw)

# ---- far side (behind the body): darker copies of the near legs
ARM = ["...lll",
       "..lhlm",
       "..lhlm",
       "..llmd",
       "..llmd",
       "..lmd."]
FOREARM = ["lhm",
           "lhm",
           "lmd",
           "lmd",
           "lmd"]
HAND = ["....lmm.",
        "hlhllmmd"]
THIGH = ["........hhhl......",
         ".....lhhhhllll....",
         "...lhhhllllllllm..",
         "..lhhllllllllllmm.",
         ".lhllllllllllllmmd",
         "lhlllllllllllllmmd",
         "llllllllllllllmmdd",
         "lllllllllllmmmmdd.",
         ".mmlllmmmmmmmddd..",
         "..ddmmmmmmmddds...",
         "....ddddddds......"]
SHIN = ["lmmmmmmmmmd..",
        "mmmmmmmmmmmdd"]
FOOT = ["..hl.hllllllllllmmmmdd",
        "lhmlhmmmmmmmmmmmmdddds"]
# softer inner rims on the legs (owner, 2026-12-22: "clean up leg outline, make them fade a little")
THIGH = darken(THIGH, 1, {'s': 'd'})
FOOT = darken(FOOT, 1, {'s': 'd'})
ARM = darken(ARM, 1, {'d': 'm'})
FOREARM = darken(FOREARM, 1, {'d': 'm'})
HAND = darken(HAND, 1, {'d': 'm'})
for side, dk, z in (('R', 1, -0.5), ('L', 0, 0.5)):
    d = (lambda r: darken(r, dk)) if dk else (lambda r: r)
    U = dict(unless='on_back', soft='s')         # legs: outline fades to the deepest skin shade
    put('thigh' + side, 'thigh' + side, d(THIGH), 31, 29, z=z, **U)
    put('shin' + side, 'shin' + side, d(SHIN), 33, 37, z=z - 0.4, **U)
    put('foot' + side, 'foot' + side, d(FOOT), 26, 39, z=z, rotate=True, **U)
    put('arm' + side, 'arm' + side, d(ARM), 26, 29, z=z, at='joint', **U)
    put('forearm' + side, 'forearm' + side, d(FOREARM), 28, 35, z=z, at='joint', **U)
    put('hand' + side, 'hand' + side, d(HAND), 23, 39, z=z, at='joint', **U)

# ---- the torso: body, head, jaw, eye (one group: no inner lines between them)
put('body', 'body', [
    "....hhhlll",
    "..lhhhhllllll",
    ".lhhhhllllllllm",
    "lhhhllllllllllllmm",
    "lhllllllllllllllllmm",
    "llllllllllllllllllllmd",
    "lllllllllllllllllllmmmd",
    "llllllllllllllllllmmmmdd",
    "lllllllllllllllllmmmmmdd",
    "llllllllllllllllmmmmmmdd",
    "bllllllllllllllmmmmmmdds",
    "bblllllllllllmmmmmmmddds",
    "cbbllllllllmmmmmmmmddds",
    "ccbbmlllllmmmmmmmmdddss",
    "cccbbmmmmmmmmmmmmddddss",
    "cccbbbmmmmmmmmmmdddsss",
    ".ccbbbbdmmmmmmmdddsss",
    "..cbbbbaddddddddsss",
    "...abbbaasssssss",
    "....aaaa"], 29, 19, z=-0.3, group='torso', unless='on_back', edge='d')
put('head', 'head', [
    "....lhhhllllllllll",
    "..llhhhllllllllllll",
    ".lhhhllllllllllllll",
    "lhhlllllllllllllllll",
    "llllllllllllllllllll",
    "lllllllllllllllllll",
    "dddddddddddddddds"], 17, 21, group='torso', unless='on_back', edge='d')
put('jaw', 'jaw', [
    "bbbbbbbbbbbbbbm",
    ".cccccccccccbbm",
    "..cccccccccbbbm",
    "....cccccbbbb.."], 18, 28, at='joint', z=0.1, group='torso', unless='on_back', edge='b')
put('mouth', 'head', [
    "rrrrrrrrrrrrrrr",
    "rrrrrrrrrrrrrr",
    "rrrrrrrrrrrr",
    "rrrrrrrrr",
    "rrrrrr"], 18, 27, z=-0.2, group='torso', when='mouth_open', edge=None)
put('eye', 'eyeL', [
    "..hhl..",
    ".lYYyl.",
    "lYwkkym",
    "lykkkym",
    ".lyyydm",
    "..lmmd."], 24, 17, z=0.2, group='torso', unless=('blink', 'dead'))
put('eye_shut', 'eyeL', [
    "..hhl..",
    ".lhhll.",
    "lllllmm",
    "ddddddm",
    ".lmmmdm",
    "..lmmd."], 24, 17, z=0.2, group='torso', when='blink')
put('eye_x', 'eyeL', [
    "..hhl..",
    ".lhhll.",
    "lk.k.lm",
    "l.k..lm",
    "lk.k.dm",
    "..lmmd."], 24, 17, z=0.2, group='torso', when='dead', unless='on_back')
put('throat1', 'throat', [
    ".cccccc.",
    "cccccccc",
    ".ccccbb."], 21, 30, z=0.3, group='torso', when='throat1')
put('throat2', 'throat', [
    "..cccccc..",
    ".cccccccc.",
    "ccccccccbb",
    ".cccccbbb.",
    "..bbbb...."], 20, 30, z=0.3, group='torso', when='throat2')
# on its back: hand-drawn (big turns of a shaded drawing don't read), pinned to the body bone
BELLY = ["........cccccccccccccccc......",
         ".....cccccccccccccccccccbbb....",
         "...ccccccccccccccccccccbbbbbb..",
         "..ccccccccccccccbbbbbbbbbbbbbb.",
         "lhcccccccbbbbbbbbbbbbbbbbbbaaaa",
         "lllbbbbbbbbbbbbbbbbbbbbbaaaaaad",
         "lkmkaaaaaaaaaaaaaaaaaaaaaaaaadd",
         "lmkmlmmmmmmmmmmmmmmmmmmmmmmmmd.",
         "lkmkllmmmmmmmmmmmmmmmmmmmmdddd.",
         ".lldddmmmmmmmmmmmmmmmmmmdddd...",
         "...ssssddddddddddddddddsss....."]
LEGS = {
 'kick':  ["..................hl.......hl.",
           ".................lhm......lhm.",
           ".................lm.......lm..",
           ".................lm......lm...",
           "................lm......lmd...",
           "...............lmd.....lmd....",
           "..............llmd....llmd....",
           ".....h.h......lllmd..lllmd....",
           ".....lml......llllmd.llllmd...",
           "......lm.......lllmmdlllmmd...",
           "......lm.......llllmmllllmd..."],
 'bent':  ["..............................",
           "..............................",
           "..............................",
           ".............hl.........hl....",
           "............lhmm.......lhmm...",
           "...........lmd.lm.....lmd.lm..",
           "..........llmd..lm...llmd..lm.",
           "....h.h...lllmd.lmd.lllmd.lmd.",
           "....lmlm..llllmdlmd.llllmdlmd.",
           ".....lm....lllmmmd...lllmmmd..",
           ".....lm....llllmmd...llllmmd.."],
 'still': ["..............................",
           "..............................",
           "..............................",
           "..............................",
           "..............................",
           "..............................",
           "...........hll..........hll...",
           "..........lhmmd........lhmmd..",
           ".....hl...llmdlmmd.....llmdlmd",
           ".....lmm..lllmmd.ldd...lllmmd.",
           "......lm...lllmmd......llllmd."],
}
for k, legs_ in LEGS.items():
    rig.piece('back_' + k, 'body', {V: legs_ + BELLY}, {V: (14, 15)}, at='mid', rotate=False, flip=False,
              z=-0.3, group='torso', when=k)
rig.piece('tongue', 'tongue', None, None, strip=['t', 'T'], z=0.4, group='tongue', when='tongue', edge=None)
rig.piece('tongue_tip', 'tongue', {V: [".tt..", "tttt.", "ttttT", ".ttTT", "..TT."]}, {V: (4, 2)}, at='tail',
          rotate=False, z=0.5, group='tongue', when='tongue')

# ---- poses
legs = lambda t, s, f: {k + side: v for side in 'LR' for k, v in (('thigh', t), ('shin', s), ('foot', f))}
REST = {}
BREATHE = {'body': (0, 1.5, 0)}
CROUCH = plant(rig, {'body': (0, -8, 0), 'head': (0, 4, 0), '_move': (-2, 0, 0), **legs((0, 6, 0), (0, -6, 0), (0, 0, 0))})
def lash(n, jaw=-16):
    return plant(rig, {'body': (0, 3, 0), 'head': (0, -3, 0), 'jaw': (0, jaw, 0), 'tongue': (0, 2, 0), '_len': {'tongue': n}, '_move': (1, 0, 0)})
LEAP = {'body': (0, 10, 0), 'head': (0, -5, 0), 'jaw': (0, -30, 0), '_move': (8, 9, 0),
        **legs((-12, -153, 0), (0, 145, 0), (12, -160, 0)), 'armL': (0, -40, 0), 'armR': (0, -40, 0),
        'forearmL': (0, 20, 0), 'forearmR': (0, 20, 0)}
TAKEOFF = plant(rig, {'body': (0, 14, 0), 'head': (0, -8, 0), 'jaw': (0, -20, 0), '_move': (3, 0, 0),
                      **legs((0, -40, 0), (0, 50, 0), (0, -10, 0))})
LAND = plant(rig, {'body': (0, -10, 0), 'head': (0, 6, 0), '_move': (14, 0, 0), **legs((0, 6, 0), (0, -6, 0), (0, 0, 0))})
HURT = plant(rig, {'body': (0, -6, 0), 'head': (0, 8, 0), '_move': (-3, 0, 0), **legs((0, 4, 0), (0, -4, 0), (0, 0, 0))})
TIP = {'body': (0, 25, 0), 'head': (0, 10, 0), '_move': (-3, 2, 0), **legs((0, 25, 0), (0, -10, 0), (0, -10, 0))}
def back(k):
    t, s_, f = [((0, -40, 0), (0, 90, 0), (0, 0, 0)), ((0, 0, 0), (0, 40, 0), (0, 0, 0)), ((0, 40, 0), (0, 40, 0), (0, 0, 0))][k]
    return {'body': (0, -28, 180), 'head': (0, 20, 0), '_move': (0, -2, 0), **legs(t, s_, f),
            'armL': (0, 60, 0), 'armR': (0, 60, 0)}

def pal():
    R = look_ramp(118)
    belly = ramp(52, 14, [.42, .30, .16], [.72, .86, .97])
    eye = look_ramp(44)
    tongue = look_ramp(345, shift=16)
    return sprite_pal(R, extra={'a': belly[0], 'b': belly[1], 'c': belly[2], 'y': eye[3], 'Y': eye[4],
                                'r': tongue[0], 't': tongue[3], 'T': tongue[2]})

W_, H_, OX, GROUND = 100, 46, 52, 43          # canvas; ground: the row the feet stand on
def frame(pose, state=()):
    miss = []
    f = rig.render(pose, V, W_, H_, OX, GROUND - 1, state=set(state), missing=miss)
    return f

def build():
    S = Sheet('frog', W_, H_, ox=OX, oy=GROUND)
    for pose, st, ms in [(REST, (), 260), (REST, ('throat1',), 180), (BREATHE, ('throat2',), 240),
                         (REST, ('throat1',), 180), (REST, (), 260), (REST, ('blink',), 140)]:
        S.add('idle', frame(pose, st), ms)
    S.add('attack', frame(CROUCH), 100)
    S.add('attack', frame(lash(9), ('mouth_open', 'tongue')), 50)
    S.add('attack', frame(lash(26), ('mouth_open', 'tongue')), 50, hit=True)
    S.add('attack', frame(lash(27), ('mouth_open', 'tongue')), 100)
    S.add('attack', frame(lash(8, -8), ('mouth_open', 'tongue')), 50)
    S.add('attack', frame(BREATHE), 100)
    S.add('swallow', frame(CROUCH), 250)
    S.add('swallow', frame(TAKEOFF, ('mouth_open',)), 50)
    S.add('swallow', frame(LEAP, ('mouth_open',)), 50)
    S.add('swallow', frame(plant(rig, dict(LAND, body=(0, -4, 0), head=(0, 2, 0))), ('blink',)), 50, hit=True)
    S.add('swallow', frame(LAND, ('blink', 'throat2')), 300)
    S.add('swallow', frame(tween(LAND, {'_move': (14, 0, 0)}, 0.8), ('throat1',)), 100)
    S.add('hurt', frame(HURT, ('blink',)), 110)
    S.add('hurt', frame(tween(HURT, REST, 0.5), ('blink',)), 110)
    S.add('death', frame({'_move': (0, 1, 0)}, ('dead',)), 140)
    S.add('death', frame(TIP, ('dead',)), 100)
    S.add('death', frame(back(0), ('dead', 'on_back', 'kick')), 120)
    S.add('death', frame(back(1), ('dead', 'on_back', 'bent')), 120)
    S.add('death', frame(back(0), ('dead', 'on_back', 'kick')), 140)
    S.add('death', frame(back(2), ('dead', 'on_back', 'still')), 300)
    return S

if __name__ == '__main__':
    S, P = build(), pal()
    S.preview('frog_w.png', P)
    S.game_view('frog_w_game.png', P, old_size=(27, 17))
    S.gifs('gif', P)
    S.check(P, old_size=(27, 17))
    json.dump({'frog': S.export(P)}, open('frog_w.json', 'w'))
    print('ok')
