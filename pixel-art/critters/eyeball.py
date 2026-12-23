# Eyeball: a great eye on a fleshy stalk rooted in the floor, facing left. Idle: it sways, looks about and
# blinks. Attack: it rears back, then whips forward, pupil narrowed. Hurt: the lid slams shut, bloodshot.
# Death: the stalk wilts and the eye droops to the floor. Recoloured for the gazer.
from kit import *
import math

INK = "#0b0a10"
LOOKS = {
    'eyeball': dict(white=["#8a7a80", "#c8b8bc", "#f0e8e8", "#ffffff"], iris=["#1a5a1a", "#3aa03a", "#8ae06a"], flesh=["#3a0c1e", "#6a1a34", "#a8304a", "#d8607a"], vein="#c83040"),
    'gazer':   dict(white=["#7a6a70", "#b8a8ac", "#e8dcdc", "#fff8f8"], iris=["#6a1a1a", "#c03a2a", "#f08a5a"], flesh=["#0c0c1e", "#1a1a4a", "#2c2c7c", "#4a4ab0"], vein="#5a5ad0"),
}

def eyeball(a, S, L, lean=0.0, look=-1, lid=0.0, droop=0, pupil='round', red=False, wilt=0.0):
    fl = S.oy
    # the stalk: a curve from the root up to the eye, leaning by lean (negative = toward the hero)
    top_y = fl - 30 + droop
    ex = S.ox + lean * 10 - wilt * 6
    pts = []
    for i in range(61):
        u = i / 60
        x = S.ox + (ex - S.ox) * u * u + math.sin(u * 3.0) * 2 * (1 - wilt)
        y = fl - (fl - top_y) * u
        if wilt:   # bowing over: the top swings down and forward in an arc
            ang = u * wilt * 2.2
            r = (fl - top_y) * 0.75
            x, y = S.ox - math.sin(ang) * r * u ** 0.5, fl - (fl - top_y) * u * (1 - wilt * 0.55) - 0 * ang
        pts.append((x, y))
    for i, (x, y) in enumerate(pts[:-2]):
        w = 2.5 - i * 0.012
        for xx in range(int(round(x - w)), int(round(x + w)) + 1):
            k = (xx + 0.5 - x) / w
            a.px(xx, int(round(y)), L['flesh'][3] if k < -0.3 else L['flesh'][2] if k < 0.4 else L['flesh'][1])
    # roots on the floor
    for rx, ln in ((-1, 5), (1, 6)):
        a.line(S.ox, fl - 1, S.ox + rx * ln, fl - 1, L['flesh'][1]); a.px(S.ox + rx * (ln + 1), fl - 1, L['flesh'][2])
    x, y = pts[-1]
    y = min(fl - 1, y + 9 * wilt)   # the eye hangs from the stalk tip as it bows
    # the eye
    blob(a, x, y - 8, 9, 9, L['white'], bias=0.15)
    for v in range(3):                                   # veins creeping in from the back
        vy = y - 11 + v * 3
        a.line(int(x + 8), int(vy), int(x + 5 - (2 if red else 0)), int(vy + 1), L['vein'])
    if lid < 1:
        ix, iy = int(x + look * 3), int(y - 8)
        flat(a, ix, iy, 4.2, 4.2, L['iris'][1]); flat(a, ix - 0.5, iy - 0.5, 3, 3, L['iris'][2])
        if pupil == 'round': flat(a, ix, iy, 2, 2, INK)
        elif pupil == 'slit': a.rect(ix, iy - 3, ix, iy + 3, INK); a.px(ix - 1, iy, INK)
        elif pupil == 'x':
            for d in range(-2, 3): a.px(ix + d, iy + d, INK); a.px(ix + d, iy - d, INK)
        a.px(ix - 2, iy - 2, "#ffffff")
    if lid > 0:                                          # the lid: shaded flesh over the top of the eye, a seam, lashes
        cut = y - 17 + 18 * lid
        for yy in range(int(y - 18), int(cut)):
            for xx in range(int(x - 10), int(x + 10)):
                dx, dy = (xx + 0.5 - x) / 9, (yy + 0.5 - y + 8) / 9
                if dx * dx + dy * dy <= 1: a.px(xx, yy, band(L['flesh'], dx * 0.9, dy * 0.9, 0.15))
        sy = int(cut) - 1
        for xx in range(int(x - 8), int(x + 9)):
            dx = (xx + 0.5 - x) / 9
            if dx * dx < 1: a.px(xx, sy, L['flesh'][0])
        if lid >= 1:
            for lx in range(int(x - 6), int(x + 7), 3): a.px(lx, sy + 1, L['flesh'][0])
    if red:
        for v in range(4): a.px(int(x - 6 + v * 3), int(y - 4 - v % 2), L['vein'])

def build(L):
    S = Sheet('eyeball', 56, 50, 36, 48)
    for kw in [dict(look=-1), dict(lean=-0.1, look=-1), dict(lean=0.1, look=0), dict(lid=1.0), dict(look=-1, lean=0.05)]:
        a = S.frame(); eyeball(a, S, L, **kw); S.add('idle', a, 90 if kw.get('lid') else 230)
    for kw, ms, hit in [(dict(lean=0.6, look=-1, pupil='slit', lid=0.25), 170, False), (dict(lean=-0.8, look=-1, pupil='slit'), 60, False),
                        (dict(lean=-1.3, look=-1, pupil='slit', droop=3), 150, True), (dict(lean=-0.4, look=-1), 120, False)]:
        a = S.frame(); eyeball(a, S, L, **kw); S.add('attack', a, ms, hit=hit)
    a = S.frame(); eyeball(a, S, L, lean=0.4, lid=1.0, red=True); S.add('hurt', a, 200)
    for kw, ms in [(dict(lean=0.2, pupil='x', red=True), 130), (dict(wilt=0.4, pupil='x', red=True), 120),
                   (dict(wilt=0.8, pupil='x', lid=0.5), 120), (dict(wilt=1.0, lid=1.0), 300)]:
        a = S.frame(); eyeball(a, S, L, **kw); S.add('death', a, ms)
    return S

if __name__ == '__main__':
    S = build(LOOKS['eyeball']); S.preview('eyeball.png')
    base, _ = S.export(); out = {'eyeball': base}
    v, _ = build(LOOKS['gazer']).export()
    same = all(v['anims'][n]['frames'] == base['anims'][n]['frames'] for n in base['anims'])
    out['gazer'] = {'like': 'eyeball', 'pal': v['pal']} if same else v
    json.dump(out, open('eyeball.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in base['anims'].items()}, 'colours', len(base['pal']))
