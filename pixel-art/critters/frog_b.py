# Giant Frog, look B, drawn with the house sprite toolkit (mbsprite). Owner's calls (2026-12-22): a bit
# smaller than the slime (about 36 x 24), green with a pale belly and a gold eye, tongue lash as its attack,
# a leaping gulp drawn for a Swallow special later ('swallow', not played by the game yet), flips onto its
# back to die. Side view facing left (the hero), light from the upper left.
# Letters: s d m l h w skin ramp; a b c belly (dark..light); y Y gold eye; k pupil/ink; r mouth; t T tongue.
import sys, json
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *

W = 34
def rows(*rs):
    for r in rs: assert len(r) <= W, (len(r), r)
    return [r.ljust(W, ".") for r in rs]

# sitting, 34 x 22 (row numbers on the right; the eye bump on top, the big thigh at the back)
SIT = Body(rows(
    "........hhll",                              # 0  eye bump (the eye is a part)
    "......llhhlllm",                            # 1
    ".....llhhllllmm",                           # 2
    "....llhhlllllmmll",                         # 3  top of the head
    "..lllhhhlllllllllll",                       # 4
    ".llhhhhhlllllllllllllmm",                   # 5  the back slopes down
    "llhhhhlllllllllllllllllllm",                # 6
    "lhhllllllllllllllllllllllmmm",              # 7
    "llllllllllllllllllldhhhllllmmd",            # 8  thigh starts (d = the crease)
    "ddddddddddddddsslldhhlllllllmmd",           # 9  the mouth line
    "bbbbbbbbbbbbbbmmldhlllllllllllmmd",         # 10 shadow under the jaw
    ".ccccccbbbbbbbbmmdhllllllllllllmmd",        # 11
    ".cccclllbbbbbbbmmdllllllllllllmmmd",        # 12 front leg
    "..cccllmdbbbbbbbmdlllllllllllmmmdd",        # 13
    "..cccllmdbbbbbbbmmdllllllllllmmmdd",        # 14
    "...ccllmdbbbbbbbbmdmlllllllllmmmdd",        # 15
    "....cllmdbbbbbbbbmmdmllllllllmmmdd",        # 16
    "....clmmdabbbbbbbbmdmmllllllmmmdds",        # 17
    ".....lmmd.aabbbbbbmmddmmmmmmmmddss",        # 18
    ".....lmmd..aaaaaaaddmmmmmmmmmmmdss",        # 19
    "...lllmmmd....ddllmmmmmmmmmmmmmdds",        # 20 front foot / back foot
    "..lhlmlmmd...sdllhlmlmmlmmmmmdddss",        # 21 toes on the ground
))

# belly up, 30 x 10, head at the left
BACK = Body(rows(
    "........cccccccccccccc",
    ".....cccccccccccccccccccbb",
    "...cccccccccccccccccccccbbbb",
    "..cccccccccccccccccccbbbbbbbb",
    ".ccccccccccbbbbbbbbbbbbbbbbbba",
    "lbbbbbbbbbbbbbbbbbbbbbbbbbaaaa",
    "llmmaaaaaaaaaaaaaaaaaaaaaaaadd",
    ".lmmmmmmmmmmmmmmmmmmmmmmmmmmd",
    "..ddmmmmmmmmmmmmmmmmmmmmmmdd",
    "....ssddddddddddddddddddss",
))

EYE = {
    'open':  Part.rows([".YY.",
                        "Ywky",
                        "ykky",
                        ".yd."], 7, 0, anchor=2),
    'shut':  Part.rows(["llll",
                        "dddd",
                        "mmmm"], 7, 1, anchor=2),
    'x':     Part.rows(["k..k",
                        ".kk.",
                        "k..k"], 7, 1, anchor=2),
}
# the throat swells under the chin (idle)
THROAT = {
    1: Part.rows([".cc",
                  "cccc",
                  ".cc"], -1, 11, anchor=11),
    2: Part.rows(["..cc",
                  ".cccc",
                  "ccccc",
                  ".ccc"], -2, 10, anchor=11),
}
def mouth(open_rows, tongue=0, gulp=False):
    """The mouth opened open_rows deep (rows 9..), with the tongue out `tongue` px past the snout."""
    px = []
    for j in range(open_rows):
        for x in range(1, 14 - j * 2):
            px.append((x, 9 + j, 'r'))
    if gulp:
        for x in range(0, 15):
            px.append((x, 8, 'd'))
    if tongue:
        for x in range(-tongue, 8):
            px.append((x, 9, 't'))
            if x < 6: px.append((x, 10, 'T'))
        tip = -tongue          # a sticky round tip, 5 x 5: lit top-left, darker bottom-right
        for j, r in enumerate([".tt..", "tttt.", "ttttT", ".ttTT", "..TT."]):
            for i, ch in enumerate(r):
                if ch != ".": px.append((tip - 5 + i, 7 + j, ch))
    return Part(px, anchor=9, follow=1)

def legs(kind):
    """Legs in the air when it lies on its back (parts above BACK row 0)."""
    if kind == 'up':
        return [Part.rows(["hl........lh",
                           "llm......mll",
                           ".lm......ml.",
                           ".lm......ml.",
                           "lm........ml",
                           "lmd......dml",
                           ".lmd....dml.",
                           "..lmd..dml..",
                           "...md..dm..."], 14, -9, anchor=0),
                Part.rows(["hl..hl",
                           "lm..lm",
                           ".m...m"], 4, -3, anchor=0)]
    if kind == 'bent':
        return [Part.rows(["hl........lh",
                           "llm......mll",
                           "lmd......dml",
                           ".lmd....dml.",
                           "..lmd..dml..",
                           "...md..dm..."], 14, -6, anchor=0),
                Part.rows(["hl.hl",
                           "lm.lm"], 4, -2, anchor=0)]
    return [Part.rows(["hll......llh",
                       ".lmd....dml.",
                       "..mdd..ddm.."], 14, -3, anchor=0)]
BACK_EYE = Part.rows(["k.k",
                      ".k.",
                      "k.k"], 2, 5, anchor=5)

def pal():
    R = look_ramp(118)
    belly = ramp(52, 14, [.42, .30, .16], [.72, .86, .97])
    eye = look_ramp(44)
    tongue = look_ramp(345, shift=16)
    return sprite_pal(R, extra={'a': belly[0], 'b': belly[1], 'c': belly[2], 'y': eye[3], 'Y': eye[4],
                                'r': tongue[0], 't': tongue[3], 'T': tongue[2]})

def build():
    S = Sheet('frog', 80, 34, ox=50, oy=32)
    P = SIT.pose
    rest, sit_lo, sit_hi = P(), P().drop(14).widen(1, from_row=8), P().dup(14)
    E, T = EYE, THROAT
    # idle: the throat swells and sinks; blink once a loop
    for p, parts, ms in [(rest, [E['open']], 260), (rest, [E['open'], T[1]], 180), (sit_hi, [E['open'], T[2]], 240),
                         (rest, [E['open'], T[1]], 180), (rest, [E['open']], 260), (rest, [E['shut']], 140)]:
        S.add('idle', S.frame(p, parts), ms)
    # attack, tongue lash (light timing): crouch, mouth opens, tongue out (hit), 1px further held, snaps back, recover
    crouch = P().drop(5, 13, 16).widen(1, from_row=8).lean(2)
    S.add('attack', S.frame(crouch, [E['open']], dx=1), 100)
    S.add('attack', S.frame(P().dup(9).drop(13, 16).lean(-1), [E['open'], mouth(2, 10)]), 50)
    S.add('attack', S.frame(P().dup(9).drop(16).lean(-2), [E['open'], mouth(2, 22)], dx=-1), 50, hit=True)
    S.add('attack', S.frame(P().dup(9).drop(16).lean(-2), [E['open'], mouth(2, 23)], dx=-1), 100)
    S.add('attack', S.frame(P().lean(-1), [E['open'], mouth(1, 6)]), 50)
    S.add('attack', S.frame(sit_hi, [E['open']]), 100)
    # swallow (special, heavy timing): crouch, leap with the mouth wide, gulp (hit), land squashed, recover
    S.add('swallow', S.frame(P().drop(5, 12, 13, 16).widen(2, from_row=8).lean(2), [E['open']], dx=1), 250)
    S.add('swallow', S.frame(P().dup(9, 10).widen(-1, from_row=8).lean(-4), [E['open'], mouth(3)], dx=-2, dy=-5), 50)
    S.add('swallow', S.frame(P().dup(9, 10, 11).drop(16).lean(-5), [E['open'], mouth(4)], dx=-6, dy=-4), 50)
    S.add('swallow', S.frame(P().drop(13).lean(-2), [E['shut'], mouth(0, gulp=True)], dx=-8, dy=-1), 50, hit=True)
    S.add('swallow', S.frame(P().drop(12, 14, 16).widen(1, from_row=8), [E['shut'], T[2]], dx=-8), 300)
    S.add('swallow', S.frame(sit_hi, [E['open'], T[1]], dx=-2), 100)
    # hurt: flinches back, eye squeezed shut
    S.add('hurt', S.frame(P().drop(6, 13, 16).widen(1, from_row=8).lean(3), [E['shut']], dx=1), 110)
    S.add('hurt', S.frame(P().drop(14).lean(1), [E['shut']]), 110)
    # death: X eye jolts, tips back, flips belly-up, legs kick, go still
    S.add('death', S.frame(sit_hi, [E['x']], dy=-1), 140)
    S.add('death', S.frame(P().drop(4, 6, 9, 12, 15).lean(5), [E['x']], dx=2), 100)
    S.add('death', S.frame(BACK.pose(), legs('up') + [BACK_EYE], dx=1), 120)
    S.add('death', S.frame(BACK.pose(), legs('bent') + [BACK_EYE], dx=1), 120)
    S.add('death', S.frame(BACK.pose(), legs('up') + [BACK_EYE], dx=1), 140)
    S.add('death', S.frame(BACK.pose(), legs('still') + [BACK_EYE], dx=1), 300)
    return S

if __name__ == '__main__':
    S, Pl = build(), pal()
    S.preview('frog_b.png', Pl)
    S.game_view('frog_b_game.png', Pl, old_size=(27, 17))
    S.gifs('gif', Pl)
    S.check(Pl, old_size=(27, 17))
    json.dump({'frog': S.export(Pl)}, open('frog_b.json', 'w'))
    print('ok')
