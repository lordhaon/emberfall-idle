# Ghost: a floating sheet with a wavy hem and stubby arms, facing left. Idle: it bobs and its hem ripples.
# Attack: it rears up, arms out, mouth wide, and swoops. Hurt: it flinches, eyes squeezed. Death: it thins
# away upward. Recoloured for the specter and the banshee.
from kit import *
import math

INK = "#0b0a14"
LOOKS = {
    'ghost':   ["#232c52", "#3e4f86", "#6b84bb", "#a3b8e2", "#d8e4ff", "#ffffff"],
    'specter': ["#120a1e", "#221436", "#3a2258", "#5a3a80", "#8a6ab0", "#c8b0e8"],
    'banshee': ["#14281e", "#244a36", "#3e7a5a", "#6ab08a", "#a8e0c0", "#f0fff8"],
}

def ghost(a, S, R, dx=0, dy=0, tall=0, phase=0.0, eye='open', mouth='small', arms=0, thin=0):
    x, top = S.ox + dx, S.oy - 30 + dy - tall
    bottom = S.oy - 4 + dy
    w = 11
    for y in range(int(top), int(bottom) + 3):
        if y < top + w:                              # the round head
            dyn = (y + 0.5 - (top + w)) / w
            half = w * math.sqrt(max(0, 1 - dyn * dyn))
        else:
            half = w + (y - top - w) * 0.12           # the sheet flares a little
        hem = bottom + 1.5 * math.sin((0) + phase)    # placeholder; hem drawn per column below
        for xx in range(int(x - half), int(x + half) + 1):
            hemy = bottom + 2 * math.sin(xx * 0.55 + phase)
            if y > hemy: continue
            nx = (xx + 0.5 - x) / (half + 0.01)
            ny = (y + 0.5 - top - w) / w if y < top + w else 0.25
            c = band(R[:5], nx * 0.9, ny * 0.9, 0.2)
            if thin and ((xx + y) % 2 == 0 or (thin > 1 and (xx * 3 + y) % 3 == 0)): continue
            a.px(xx, y, c)
    # arms: little nubs on the front side
    ay = top + w + 4
    if not thin:
        for k in range(3):
            a.px(x - w - k * (1 if arms else 0) - 1 + (0 if arms else 1), ay - (k if arms else 0), R[3])
        if arms: a.px(x - w - 4, ay - 3, R[4])
    ex, ey = int(x - 6), int(top + w - 2)
    if thin > 1: return
    if eye == 'open':
        a.rect(ex, ey, ex + 1, ey + 2, INK); a.rect(ex + 4, ey, ex + 5, ey + 2, INK)
    elif eye == 'shut':
        a.line(ex - 1, ey + 1, ex + 1, ey + 2, INK); a.line(ex + 4, ey + 2, ex + 6, ey + 1, INK)
    elif eye == 'angry':
        a.rect(ex, ey + 1, ex + 1, ey + 2, INK); a.rect(ex + 4, ey + 1, ex + 5, ey + 2, INK); a.px(ex + 2, ey, INK); a.px(ex + 3, ey, INK)
    if mouth == 'small': a.px(ex + 2, ey + 5, INK); a.px(ex + 3, ey + 5, INK)
    elif mouth == 'wide': a.rect(ex + 1, ey + 4, ex + 4, ey + 8, INK); a.rect(ex + 2, ey + 5, ex + 3, ey + 7, "#3a0c2a")

def build(R):
    S = Sheet('ghost', 44, 46, 22, 42)
    for i, ph in enumerate([0, 1.6, 3.2, 4.8]):
        a = S.frame(); ghost(a, S, R, dy=-1 if i in (1, 2) else 0, phase=ph); S.add('idle', a, 160)
    for kw, ms, hit in [(dict(tall=3, dy=-2, eye='angry', mouth='wide', arms=1, phase=1), 170, False),
                        (dict(tall=2, dx=-7, eye='angry', mouth='wide', arms=1, phase=2), 70, False),
                        (dict(tall=1, dx=-12, dy=1, eye='angry', mouth='wide', arms=1, phase=3), 150, True),
                        (dict(dx=-4, phase=4), 130, False)]:
        a = S.frame(); ghost(a, S, R, **kw); S.add('attack', a, ms, hit=hit)
    a = S.frame(); ghost(a, S, R, dx=3, eye='shut', mouth='small', phase=2); S.add('hurt', a, 200)
    for kw, ms in [(dict(dy=-2, eye='shut', mouth='wide'), 120), (dict(dy=-5, thin=1, eye='shut'), 120), (dict(dy=-9, thin=2), 120), (dict(dy=-13, thin=3), 140)]:
        a = S.frame(); ghost(a, S, R, **kw); S.add('death', a, ms)
    return S

if __name__ == '__main__':
    S = build(LOOKS['ghost']); S.preview('ghost.png')
    base, _ = S.export(); out = {'ghost': base}
    for k in ('specter', 'banshee'):
        v, _ = build(LOOKS[k]).export()
        same = all(v['anims'][n]['frames'] == base['anims'][n]['frames'] for n in base['anims'])
        out[k] = {'like': 'ghost', 'pal': v['pal']} if same else v
    json.dump(out, open('ghost.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in base['anims'].items()}, 'colours', len(base['pal']))
