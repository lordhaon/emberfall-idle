# Slime, hand-placed. The body below is drawn pixel by pixel (letters = ramp steps, light from the upper
# left); the face is a separate stamp so it rides along when the body squashes. Frames are made the way a
# pixel artist edits a sheet: drop or repeat rows to squash and stretch, slide rows to lean.
from kit import *

RAMPS = {   # o outline, d dark, m mid, l light, h highlight, w shine
    'green':   ["#0b2f2b", "#12594a", "#1f8f4f", "#47c752", "#a6f06a", "#f0ffd2"],
    'red':     ["#3a0c0a", "#6a1a12", "#a8301a", "#e05a2a", "#ff9a4a", "#ffe0b0"],
    'purple':  ["#1a1038", "#2a1a5a", "#4a2a8a", "#7a4ac0", "#b48aec", "#ecdcff"],
    'crimson': ["#3a0810", "#6a0e1c", "#a8182c", "#e03040", "#ff7a7a", "#ffd0d0"],
    'ochre':   ["#3a2408", "#6a440e", "#a86a14", "#e09a2a", "#ffc85a", "#fff0b0"],
}
INK = "#0c0a14"
W = 32
# (left pad, pixels): the resting slime, 32 x 23, no face
BODY = [
    (12, "oooooooo"),
    (9,  "ooohhhhlllmooo"),
    (7,  "oohwwhhhllllllmmoo"),
    (6,  "ohwwhhhlllllllllmmdo"),
    (5,  "ohwhhhllllllllllllmmdo"),
    (4,  "ohhhh" + "l" * 15 + "mmdo"),
    (3,  "ohhh" + "l" * 17 + "mmmdo"),
    (3,  "ohh" + "l" * 18 + "mmmdo"),
    (2,  "oh" + "l" * 20 + "mmmmdo"),
    (2,  "oh" + "l" * 20 + "mmmmdo"),
    (2,  "om" + "l" * 20 + "mmmmdo"),
    (2,  "om" + "l" * 20 + "mmmmdo"),
    (2,  "om" + "l" * 20 + "mmmmdo"),
    (1,  "om" + "l" * 19 + "m" * 6 + "ddo"),
    (1,  "omm" + "l" * 14 + "hw" + "l" + "m" * 7 + "ddo"),
    (1,  "omm" + "l" * 14 + "hh" + "m" * 8 + "ddo"),
    (1,  "odmm" + "lw" + "l" * 12 + "m" * 8 + "dddo"),
    (1,  "odd" + "m" * 23 + "dddo"),
    (1,  "odhh" + "m" * 20 + "ddddo"),
    (1,  "odd" + "m" * 20 + "ddddddo"[:7]),
    (0,  "oll" + "d" * 26 + "mlo"),
    (0,  "o" + "d" * 30 + "o"),
    (1,  "o" * 30),
]
def grid(spec):
    rows = [' ' * (p + 8) + s for p, s in spec]   # 8 spare columns so rows can widen
    for r in rows: assert len(r) <= W + 12, r
    return rows
REST = grid(BODY)
for r in REST: assert len(r.rstrip()) <= W + 8, (len(r), r)

def widen(row, n):
    """Squash: push the row out n px each side by repeating its middle pixels."""
    s = row.strip(); pad = len(row) - len(row.lstrip())
    if len(s) < 6 or n == 0: return row
    if n > 0:
        mid = len(s) // 2
        return ' ' * max(0, pad - n) + s[:mid] + s[mid] * (2 * n) + s[mid:]
    n = -n; mid = len(s) // 2
    return ' ' * (pad + n) + s[:mid - n] + s[mid + n:]

def shape(drop=(), dup=(), wide=0, from_row=6, lean=0):
    """drop/dup: body rows to remove/repeat (squash/stretch); wide: px out each side from from_row down;
    lean: px the top slides left (rows slide less the lower they are; the bottom 3 stay put).
    Returns (rows, x offset per row, where each original row ended up)."""
    rows, where = [], {}
    for i, r in enumerate(REST):
        if i in drop: continue
        rows.append(widen(r, wide if i >= from_row else 0 if wide >= 0 else wide)); where[i] = len(rows) - 1
        if i in dup: rows.append(rows[-1])
    n = len(rows)
    offs = [-round(lean * max(0, n - 3 - j) / (n - 3)) for j in range(n)]
    return rows, offs, where

def eye(x, y, shine=True):
    return [(x, y, "w" if shine else "e"), (x + 1, y, "e")] + [(x + i, y + j, "e") for j in (1, 2, 3) for i in (0, 1)]
FACE = {   # stamps (col, body row, letter): eyes 2 x 4 with a shine, facing left of centre
    'open':  eye(8, 7) + eye(16, 7) + [(12, 12, "e"), (13, 12, "e")],
    'blink': [(8, 10, "e"), (9, 10, "e"), (16, 10, "e"), (17, 10, "e"), (12, 12, "e"), (13, 12, "e")],
    'angry': [(7, 6, "e"), (8, 7, "e"), (18, 6, "e"), (17, 7, "e")] + [(x + i, y, "e") for x in (8, 16) for y in (8, 9, 10) for i in (0, 1)]
             + [(9, 8, "w"), (16, 8, "w")] + [(11, 12, "e"), (12, 12, "e"), (13, 12, "e"), (14, 12, "e"), (11, 13, "w"), (14, 13, "w")],
    'shut':  [(7, 8, "e"), (8, 9, "e"), (9, 9, "e"), (7, 10, "e"), (18, 8, "e"), (17, 9, "e"), (16, 9, "e"), (18, 10, "e"),
              (12, 12, "e"), (13, 12, "e"), (12, 13, "e"), (13, 13, "e")],
    'x':     [(7, 7, "e"), (10, 7, "e"), (8, 8, "e"), (9, 8, "e"), (8, 9, "e"), (9, 9, "e"), (7, 10, "e"), (10, 10, "e"),
              (15, 7, "e"), (18, 7, "e"), (16, 8, "e"), (17, 8, "e"), (16, 9, "e"), (17, 9, "e"), (15, 10, "e"), (18, 10, "e"),
              (11, 13, "e"), (12, 12, "e"), (13, 12, "e"), (14, 13, "e")],
}

def paint(S, R, sh, face='open', dx=0):
    rows, offs, where = sh
    a = S.frame(); P = dict(zip("odmlhw", R)); P['e'] = INK
    n = len(rows); x0 = S.ox - W // 2 - 8 + dx; y0 = S.oy - n + 1
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in P: a.px(x0 + i + offs[j], y0 + j, P[ch])
    if face:
        ref = where.get(9, where[min(where, key=lambda k: abs(k - 9))])
        grow = (len(rows[ref]) - len(rows[ref].lstrip())) - (len(REST[9]) - len(REST[9].lstrip()))
        for fx, fy, ch in FACE[face]:
            if fy not in where: fy = min(where, key=lambda k: abs(k - fy))   # its row was squashed out: nearest
            j = where[fy]
            # the face moves as one piece: half as far as the body's middle row widened to the left
            a.px(x0 + 8 + fx + offs[j] + grow // 2, y0 + j, P[ch])
    return a

def build(R):
    S = Sheet('slime', 48, 36, 24, 34)
    add = lambda anim, a, ms, hit=False: S.add(anim, a, ms, hit=hit, outline=False)
    # idle: rest, settle (1 row shorter, 1 px wider), rest, rise (1 row taller, 1 px narrower); blink on the last
    add('idle', paint(S, R, shape()), 240)
    add('idle', paint(S, R, shape(drop=(12,), wide=1)), 200)
    add('idle', paint(S, R, shape()), 200)
    add('idle', paint(S, R, shape(dup=(12,), wide=-1), face='blink'), 160)
    # attack: crouch low and wide, spring up leaning at the hero, splat forward (the hit), settle
    add('attack', paint(S, R, shape(drop=(13, 14, 15, 16), wide=3, from_row=3), face='angry'), 180)
    add('attack', paint(S, R, shape(dup=(9, 12, 15), wide=-2, lean=4), face='angry'), 80)
    add('attack', paint(S, R, shape(drop=(9,), wide=2, lean=7), face='angry', dx=-6), 150, hit=True)
    add('attack', paint(S, R, shape(drop=(12,), wide=1), dx=-2), 120)
    # hurt: knocked flat, eyes squeezed
    add('hurt', paint(S, R, shape(drop=(14, 15, 16), wide=2, from_row=3), face='shut', dx=2), 220)
    # death: X eyes, then it melts down into a puddle
    add('death', paint(S, R, shape(drop=(12,), wide=1), face='x'), 160)
    add('death', paint(S, R, shape(drop=(11, 13, 14, 15, 16, 17), wide=3, from_row=2), face='x'), 120)
    add('death', paint(S, R, shape(drop=(2, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 16), wide=5, from_row=1), face=None), 120)
    puddle = [r for i, r in enumerate(REST) if i in (0, 19, 20, 21, 22)]
    add('death', paint(S, R, ([widen(r, 6) for r in puddle], [0] * 5, {}), face=None), 300)
    return S

if __name__ == '__main__':
    S = build(RAMPS['green']); S.preview('slime.png', scale=4)
    base, names = S.export()
    out = {'slime': base}
    for k in ('red', 'purple', 'crimson', 'ochre'):
        v, _ = build(RAMPS[k]).export()
        assert all(v['anims'][a]['frames'] == base['anims'][a]['frames'] for a in base['anims']), k
        out['slime_' + k if k != 'ochre' else 'slime_ochre'] = {'like': 'slime', 'pal': v['pal']}
    json.dump(out, open('slime.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in base['anims'].items()}, 'colours', len(base['pal']))
