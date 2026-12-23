# Slime, look B (classic RPG, selective outline), drawn with the house sprite toolkit (mbsprite).
# The resting body is hand-placed letter rows (s d m l h w = ramp dark..light; light from the upper left;
# a patch of light glows through the lower back, look B). No outline here: the toolkit adds it per frame.
# Every other frame is an edit of this body: drop/repeat rows, widen, lean, and the face rides along.
# Writes slime_b.json (game format) and previews; does NOT touch js/critters.js (export.py does that).
import sys, json
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *

W = 38
def row(pad, s):
    r = "." * pad + s
    assert len(r) <= W, (len(r), r)
    return r.ljust(W, ".")

BODY = Body([          # row: 38 wide x 26 tall
    row(13, "hhhhhhllllmm"),                              # 0
    row(10, "llhhhhhhhllllllmmm"),                        # 1
    row(8,  "llhwwwhhhhhllllllllmmm"),                    # 2
    row(6,  "lllhwwhhhhhhllllllllllmmmm"),                # 3
    row(5,  "lllhwhhhhhhhlllllllllllmmmdd"),              # 4
    row(4,  "llllhhhhhhhllllllllllllllmmmdd"),            # 5
    row(3,  "lllllhhhhhlllllllllllllllllmmmmd"),          # 6
    row(3,  "llllllhhhllllllllllllllllllmmmmd"),          # 7
    row(2,  "mllllllllllllllllllllllllllllmmmdd"),        # 8
    row(2,  "mllllllllllllllllllllllllllllmmmdd"),        # 9
    row(2,  "mlllllllllllllllllllllllllllmmmmdd"),        # 10
    row(1,  "mmllllllllllllllllllllllllllllmmmmdd"),      # 11
    row(1,  "mmlllllllllllllllllllllllllllmmmmmdd"),      # 12
    row(1,  "mmllllllllllllllllllllllllllmmmmmmdd"),      # 13
    row(1,  "mmmllllllllllllllllllllllllmmmmmmddd"),      # 14
    row(1,  "mmmllllllllllllllllllllllmmmmmmmmddd"),      # 15
    row(1,  "dmmm" + "l" * 20 + "mmmmmmmml" + "ddd"),            # 16  light shining through the lower back:
    row(1,  "dmmmm" + "l" * 16 + "mmmmmmmmmmll" + "ddd"),        # 17  a thin crescent inside the shadow rim
    row(1,  "ddmmmmm" + "l" * 10 + "mmmmmmmmmmmmmmll" + "ddd"),  # 18
    row(1,  "dd" + "m" * 28 + "ll" + "ddds"),                     # 19
    row(1,  "ddd" + "m" * 26 + "ll" + "dddss"),                   # 20
    row(1,  "ddd" + "m" * 26 + "l" + "ddddss"),                   # 21
    row(1,  "dllll" + "dd" + "m" * 22 + "ddddd" + "ss"),          # 22  bounce light low on the left
    row(0,  "sddddddddmmmmmmmmmmmmmmmmmmmmddddddsss"),    # 23  the foot spreads
    row(0,  "ssdddddddddddddddddddddddddddddddsssss"),    # 24
    row(1,  "ssssssssssssssssssssssssssssssssssss"),      # 25  on the ground
])

# faces (body columns/rows); eyes left of centre: it faces the hero on the left
FACE = {
    'open':  Part.rows(["wk......wk",
                        "kk......kk",
                        "kk......kk",
                        "kk......kk",
                        "..........",
                        "....kk...."], 10, 10, anchor=12),
    'blink': Part.rows(["kk......kk",
                        "..........",
                        "..........",
                        "....kk...."], 10, 12, anchor=12),
    'angry': Part.rows(["k..........k",
                        ".kk......kk.",
                        ".kk......kk.",
                        ".wk......kw.",
                        "............",
                        "....kkkk....",
                        "....w..w...."], 9, 9, anchor=12),
    'shut':  Part.rows(["k..........k",
                        ".kk......kk.",
                        "k..........k",
                        "............",
                        ".....kk.....",
                        ".....kk....."], 9, 11, anchor=12),
    'x':     Part.rows(["k..k....k..k",
                        ".kk......kk.",
                        ".kk......kk.",
                        "k..k....k..k",
                        "............",
                        ".....kk.....",
                        "....k..k...."], 9, 10, anchor=12),
}

TINTS = {          # body hue in degrees -> look B ramp; fix = hand-tuned steps
    'green':   dict(hue=125),
    'red':     dict(hue=12),
    'purple':  dict(hue=272),
    'crimson': dict(hue=344, shift=16),
    'ochre':   dict(hue=38),
}
def pal_for(k):
    t = TINTS[k]
    return sprite_pal(look_ramp(t['hue'], fix=t.get('fix'), shift=t.get('shift')))

def build():
    S = Sheet('slime', 72, 38, ox=36, oy=36)
    B, F = BODY.pose, FACE
    rest = B()
    settle = B().drop(12).widen(1, from_row=6)
    rise = B().dup(12).widen(-1, from_row=6)
    # idle: breathes 1 px at a time; blinks once a loop (home pose = frame 0)
    for p, face, ms in [(rest, 'open', 260), (settle, 'open', 220), (rest, 'open', 200), (rise, 'open', 220),
                        (rest, 'open', 260), (settle, 'open', 220), (rest, 'open', 200), (rise, 'blink', 160)]:
        S.add('idle', S.frame(p, [F[face]]), ms)
    # attack (heavy body slam): anticipation held, fast strike frames, contact, follow-through held, recover
    S.add('attack', S.frame(B().drop(13, 14, 15, 16).widen(3, from_row=4).lean(2), [F['angry']], dx=1), 250)
    S.add('attack', S.frame(B().dup(9, 12, 15).widen(-2, from_row=3).lean(-4), [F['angry']], dy=-2), 50)
    S.add('attack', S.frame(B().dup(9, 12).widen(-1, from_row=3).lean(-7), [F['angry']], dx=-3, dy=-3), 50)
    S.add('attack', S.frame(B().drop(11, 14, 17).widen(3, from_row=3).lean(-3), [F['angry']], dx=-5), 50, hit=True)
    S.add('attack', S.frame(B().drop(11, 13, 14, 17).widen(4, from_row=3).lean(-3), [F['angry']], dx=-6), 300)
    S.add('attack', S.frame(B().dup(12).widen(-1, from_row=6), [F['open']], dx=-1), 100)
    # hurt: knocked flat and back (frame 0 is the one the game shows today), then half back up
    S.add('hurt', S.frame(B().drop(13, 15, 17).widen(2, from_row=3).lean(3), [F['shut']], dx=1), 110)
    S.add('hurt', S.frame(B().drop(14).widen(1, from_row=4).lean(1), [F['shut']]), 110)
    # death: X eyes jolt up, sag, melt, puddle (last frame held)
    S.add('death', S.frame(B().dup(12).widen(-1, from_row=6), [F['x']], dy=-1), 140)
    S.add('death', S.frame(B().drop(13, 16).widen(1, from_row=4), [F['x']]), 120)
    S.add('death', S.frame(B().drop(9, 11, 13, 15, 17, 19).widen(3, from_row=2), [F['x']]), 120)
    S.add('death', S.frame(B().drop(*range(6, 20)).widen(6, from_row=1), [F['x']]), 120)
    S.add('death', S.frame(B().drop(*range(3, 22)).widen(9, from_row=0), []), 160)
    S.add('death', S.frame(B().drop(*range(1, 24)).widen(11, from_row=0), []), 300)
    return S

if __name__ == '__main__':
    S = build()
    P = pal_for('green')
    S.preview('slime_b.png', P)
    S.game_view('slime_b_game.png', P, old_size=(30, 26))
    S.gifs('gif', P)
    S.check(P, old_size=(30, 26))
    out = {'slime': S.export(P)}
    for k in ('red', 'purple', 'crimson', 'ochre'):
        out['slime_' + k] = S.tint('slime', pal_for(k))
    json.dump(out, open('slime_b.json', 'w'))
    # all five tints, idle frame 0, at game scale x3
    f = S.anims['idle']['frames'][0]
    stage_compare('slime_b_tints.png', [(k, f, pal_for(k), S.ox, S.oy) for k in TINTS], scale=3, w=60, h=44)
    print('ok')
