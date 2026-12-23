# Snake: long and low, its head raised at the left. Idle: humps roll down its body and its tongue flicks.
# Attack: it draws back into an S, then strikes, jaws wide. Hurt: its head jerks back, eyes shut.
# Death: the head drops, the body goes slack and rolls belly-up.
from kit import *
import math

INK = "#0b0a10"
LOOKS = {
    'snake':       dict(skin=["#0e2a14", "#1a4a1e", "#2e7a2a", "#52aa34", "#8ad84a"], belly=["#a89030", "#d8c860", "#f4e8a0"]),
    'constrictor': dict(skin=["#1c1008", "#3a2410", "#6a4420", "#9a6e34", "#c89a5a"], belly=["#8a7040", "#d8c088", "#f4e8c8"]),
}
TONGUE, FANG, MOUTH, EYE = "#e0304a", "#f4f0e8", "#3a0c14", "#ffd24a"
# the head, facing left: 1-4 skin dark..light, b belly, e eye, m mouth, f fang, j lower jaw
HEAD = ["...3344..",
        ".2344443.",
        "2e3444432",
        "22223332.",
        ".bbbbb2..",
        "..bbb...."]
HEAD_OPEN = ["...3344..",
             ".2344443.",
             "2e3444432",
             "2f2223332",
             "mmmmm2...",
             "mmmmmb...",
             ".fbbbb...",
             "..bbb...."]

def head(a, L, x, y, open_=False, eye='open'):
    rows = HEAD_OPEN if open_ else HEAD
    pal = {'1': L['skin'][1], '2': L['skin'][2], '3': L['skin'][3], '4': L['skin'][4], 'b': L['belly'][1], 'e': EYE,
           'm': MOUTH, 'f': FANG}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': a.px(x + i, y + j, pal[ch])
    if eye == 'open': a.px(x + 1, y + 2, EYE); a.px(x + 2, y + 2, INK)
    elif eye == 'shut': a.px(x + 1, y + 2, L['skin'][1]); a.px(x + 2, y + 2, L['skin'][1])
    elif eye == 'x': a.px(x + 1, y + 1, INK); a.px(x + 2, y + 2, INK); a.px(x + 1, y + 3, INK); a.px(x + 3, y + 1, INK)

def tube_col(a, L, x, cy, r, s, belly_up=False, mark=True):
    """One column of the body tube: top highlight, skin bands, belly below; a dark saddle every 7 px."""
    sk, be = L['skin'], L['belly']
    top, bot = int(round(cy - r)), int(round(cy + r))
    hgt = bot - top
    for y in range(top, bot + 1):
        k = (y - top) / max(1, hgt)
        if belly_up: k = 1 - k
        if k < 0.2: c = sk[4]
        elif k < 0.45: c = sk[3]
        elif k < 0.65: c = sk[2]
        elif k < 0.85: c = be[1]
        else: c = be[0]
        if mark and not belly_up and s % 7 in (0, 1, 2) and 0.2 <= k < 0.65: c = sk[1] if s % 7 == 1 else sk[2]
        a.px(x, y, c)

def snake(a, S, L, hp, phase=0.0, amp=2.2, open_=False, tongue=0, eye='open', slack=0.0, belly_up=False, coil=0.0):
    fl = S.oy
    x0 = S.ox - 24
    # the body: columns from x0 to the tail, humps rolling along
    ys = []
    for s in range(0, 58):
        r = 2.6 if s < 42 else max(0.6, 2.6 - (s - 42) * 0.14)
        wave = (1 - slack) * amp * (0.5 + 0.5 * math.sin(s * 0.22 - phase))
        cy = fl - 1 - r - wave
        if coil and s < 20:
            cy -= coil * (1 - s / 20) * 5 * (0.5 + 0.5 * math.sin(s * 0.35 + 1))
        tube_col(a, L, x0 + s, cy, r, s, belly_up)
        ys.append(cy)
    # the neck: a curve from the body start up to the head
    hx, hy = hp
    nx0, ny0 = x0, ys[0]
    for i in range(14, -1, -1):
        u = i / 14
        cx = hx + 6 + (nx0 - hx - 6) * u + coil * 5 * math.sin(u * math.pi)
        cy = hy + 4 + (ny0 - hy - 4) * u
        flat(a, cx, cy, 2.6, 2.6, L['skin'][3])
        a.px(int(cx) - 1, int(cy) + 2, L['belly'][1]); a.px(int(cx), int(cy) + 2, L['belly'][1])
        a.px(int(cx), int(cy) - 2, L['skin'][4])
    head(a, L, int(hx), int(hy), open_, eye)
    if tongue:
        ty = int(hy) + (5 if open_ else 4)
        a.line(int(hx) - 1, ty, int(hx) - tongue, ty, TONGUE)
        a.px(int(hx) - tongue - 1, ty - 1, TONGUE); a.px(int(hx) - tongue - 1, ty + 1, TONGUE)

def build(L):
    S = Sheet('snake', 96, 30, 50, 28)
    H = (S.ox - 38, S.oy - 16)
    for i, ph in enumerate([0, 1.6, 3.2, 4.8]):
        a = S.frame(); snake(a, S, L, (H[0], H[1] + (1 if i % 2 else 0)), phase=ph, tongue=4 if i == 2 else 0); S.add('idle', a, 170)
    for kw, ms, hit in [(dict(hp=(H[0] + 8, H[1] - 4), coil=1), 170, False),
                        (dict(hp=(H[0] - 6, H[1] + 2), open_=True, coil=0.4), 60, False),
                        (dict(hp=(H[0] - 14, H[1] + 4), open_=True, tongue=2), 160, True),
                        (dict(hp=(H[0] - 4, H[1]), tongue=3), 110, False)]:
        a = S.frame(); snake(a, S, L, **kw); S.add('attack', a, ms, hit=hit)
    a = S.frame(); snake(a, S, L, (H[0] + 6, H[1] - 3), eye='shut', amp=3.5, phase=2); S.add('hurt', a, 200)
    for kw, ms in [(dict(hp=(H[0] + 2, H[1] - 2), eye='x', open_=True), 130), (dict(hp=(H[0] - 2, S.oy - 9), eye='x', slack=0.5), 130),
                   (dict(hp=(H[0] - 4, S.oy - 7), eye='x', slack=1), 150), (dict(hp=(H[0] - 4, S.oy - 7), eye='x', slack=1, belly_up=True), 260)]:
        a = S.frame(); snake(a, S, L, **kw); S.add('death', a, ms)
    return S

if __name__ == '__main__':
    S = build(LOOKS['snake']); S.preview('snake.png', scale=3)
    base, _ = S.export(); out = {'snake': base}
    c, _ = build(LOOKS['constrictor']).export()
    same = all(c['anims'][n]['frames'] == base['anims'][n]['frames'] for n in base['anims'])
    out['constrictor'] = {'like': 'snake', 'pal': c['pal']} if same else c
    json.dump(out, open('snake.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in base['anims'].items()}, 'colours', len(base['pal']), 'recolour shares frames:', same)
