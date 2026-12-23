# Slime: a glossy dome with a flat foot, facing left. Idle: it breathes (squash and stretch) while two
# bubbles rise inside. Attack: crouch, spring, slam forward. Hurt: squeezed, eyes shut. Death: melts.
from kit import *

INK, CATCH = "#0b0a10", "#ffffff"
RAMPS = {
    'green':   ["#0b2f2b", "#12594a", "#1f8f4f", "#47c752", "#a6f06a", "#f0ffd2"],
    'red':     ["#3a0c0a", "#6a1a12", "#a8301a", "#e05a2a", "#ff9a4a", "#ffe0b0"],
    'purple':  ["#1a1038", "#2a1a5a", "#4a2a8a", "#7a4ac0", "#b48aec", "#ecdcff"],
    'crimson': ["#3a0810", "#6a0e1c", "#a8182c", "#e03040", "#ff7a7a", "#ffd0d0"],
    'ochre':   ["#3a2408", "#6a440e", "#a86a14", "#e09a2a", "#ffc85a", "#fff0b0"],
}

def slime(a, S, R, rx, h, dx=0, lift=0, eyes='open', bubbles=(), drip=0):
    body, shine = R[:5], R[5]
    cx, foot = S.ox + dx, S.oy - lift
    if lift:   # airborne: a whole egg shape
        blob(a, cx, foot - h / 2, rx, h / 2, body)
    else:      # sitting: a dome on a flat foot
        for y in range(int(foot - h), foot):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                ddx, ddy = (x + 0.5 - cx) / rx, (y + 0.5 - foot) / h
                if ddx * ddx + ddy * ddy <= 1.0:
                    a.px(x, y, band(body, ddx * 0.95, ddy * 0.95 + 0.25))
        for x in range(int(cx - rx), int(cx + rx) + 1):   # the foot spreads a little
            a.px(x, foot - 1, body[1])
    top = foot - h
    # bubbles inside
    for bx, by in bubbles:
        a.px(cx + bx, foot + by, body[3]); a.px(cx + bx, foot + by - 1, body[4])
    # the shine: a short curve near the top-left
    sx, sy = int(cx - rx * 0.45), int(top + h * 0.22) + (1 if lift else 0)
    for px, py in [(sx, sy + 1), (sx + 1, sy), (sx + 2, sy)]:
        a.px(px, py, shine)
    a.px(sx, sy + 2, body[4])
    # the face, toward the left
    ey = int(foot - h * 0.5) - (0 if h > 14 else -1)
    e1, e2 = int(cx - rx * 0.55), int(cx - rx * 0.08)
    for ex in (e1, e2):
        if eyes == 'open':
            a.rect(ex, ey, ex + 1, ey + 2, INK); a.px(ex, ey, CATCH)
        elif eyes == 'wide':
            a.rect(ex, ey - 1, ex + 1, ey + 2, INK); a.px(ex, ey - 1, CATCH)
        elif eyes == 'shut':
            a.px(ex - 1, ey, INK); a.px(ex, ey + 1, INK); a.px(ex + 1, ey + 1, INK)
        elif eyes == 'x':
            a.px(ex - 1, ey, INK); a.px(ex + 1, ey, INK); a.px(ex, ey + 1, INK); a.px(ex - 1, ey + 2, INK); a.px(ex + 1, ey + 2, INK)
    if eyes in ('open', 'wide'):
        mx = (e1 + e2) // 2
        a.px(mx, ey + 4, body[0]); a.px(mx + 1, ey + 4, body[0])
    if drip:
        for i in range(drip):
            a.px(cx + rx - 3 - i * 5, foot, body[2])

def build(R):
    S = Sheet('slime', 44, 32, 24, 30)
    for rx, h, bub in [(14, 19, [(-4, -5), (5, -9)]), (14.5, 18, [(-4, -7), (5, -11)]), (15, 17, [(-4, -9), (5, -13)]), (14.5, 18, [(-4, -11), (5, -4)])]:
        a = S.frame(); slime(a, S, R, rx, h, bubbles=bub); S.add('idle', a, 190)
    for kw, ms, hit in [(dict(rx=16.5, h=14, eyes='shut'), 110, False), (dict(rx=11.5, h=22, dx=-5, lift=4, eyes='wide'), 80, False),
                        (dict(rx=17.5, h=13, dx=-8, eyes='wide', drip=3), 150, True), (dict(rx=15, h=17, dx=-3), 150, False)]:
        a = S.frame(); slime(a, S, R, **kw); S.add('attack', a, ms, hit=hit)
    a = S.frame(); slime(a, S, R, 16.5, 14, dx=2, eyes='shut'); S.add('hurt', a, 200)
    for rx, h, eyes in [(16, 13, 'x'), (18.5, 8, None), (20, 4, None), (21, 2, None)]:
        a = S.frame(); slime(a, S, R, rx, h, eyes=eyes or 'none', bubbles=[(-6, -1), (7, -1)] if h < 5 else ()); S.add('death', a, 130)
    return S

if __name__ == '__main__':
    import os
    S = build(RAMPS['green']); S.preview('slime.png')
    base, names = S.export()
    out = {'slime': base}
    for k in ('red', 'purple', 'crimson', 'ochre'):
        v, _ = build(RAMPS[k]).export()
        assert all(v['anims'][n]['frames'] == base['anims'][n]['frames'] for n in base['anims']), k
        out['slime_' + k] = {'like': 'slime', 'pal': v['pal']}
    json.dump(out, open('slime.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in base['anims'].items()}, 'colours', len(base['pal']))
