# Flaming skull: a floating skull with a crown of fire, facing left. Idle: the fire flickers and the jaw
# chatters. Attack: the fire roars, jaws gape, it lunges to bite. Hurt: the jaw is knocked loose, the fire
# drops low. Death: the fire snuffs out to smoke and the skull falls and cracks.
from kit import *
import math

BONE = ["#4a3a2a", "#8a7458", "#c8b08a", "#ece0c4", "#fff8e8"]
FIRE = ["#7a2a3a", "#d8432c", "#ff8a2a", "#ffd24a", "#fff4c8"]
SOCKET, EYE, SMOKE = "#140808", "#ffb040", ["#2a2228", "#4a4048"]

def flame(a, x, y, h, phase, w=6):
    # tongues of fire rising from the crown: outer red, then orange, yellow, a white heart
    for layer, (k, c) in enumerate([(1.0, FIRE[0]), (0.85, FIRE[1]), (0.65, FIRE[2]), (0.45, FIRE[3]), (0.25, FIRE[4])]):
        for i in range(-2, 3):
            hh = h * k * (0.6 + 0.4 * abs(math.sin(phase + i * 1.3 + layer))) * (1 - abs(i) * 0.15)
            bx = x + i * w * k * 0.4 + 1.2 * math.sin(phase * 1.5 + i)
            tri(a, (bx - w * k * 0.45, y), (bx + w * k * 0.45, y), (bx + 1.5 * math.sin(phase + i), y - hh), c)

def skull(a, S, dx=0, dy=0, jaw=1, fire=12, phase=0.0, eye='lit', crack=False, tilt=0):
    x, y = S.ox + dx, S.oy - 26 + dy           # y: the middle of the cranium
    if fire: flame(a, x + 1, y - 4, fire, phase)
    blob(a, x, y, 7, 6.2, BONE[1:], bias=0.1)                       # the cranium
    for xx in range(int(x - 6), int(x + 3)):                         # the cheekbones/teeth row
        for yy in range(int(y + 3), int(y + 6)):
            a.px(xx, yy, BONE[2] if yy == int(y + 3) else BONE[1])
    # eye sockets (facing left: both on the left half), the nose
    for ex in (int(x - 5), int(x - 1)):
        a.rect(ex, int(y - 1), ex + 2, int(y + 1), SOCKET)
        if eye == 'lit': a.px(ex + 1, int(y), EYE)
        elif eye == 'flare': a.px(ex + 1, int(y), "#fff4c8"); a.px(ex, int(y), EYE); a.px(ex + 2, int(y), EYE)
    a.px(int(x - 3), int(y + 2), SOCKET)
    # teeth
    for t in range(int(x - 6), int(x + 1), 2): a.px(t, int(y + 4), BONE[4])
    # the jaw: hangs lower when open
    jy = int(y + 6 + jaw)
    if jaw > 1:
        a.rect(int(x - 6), int(y + 5), int(x + 1), jy - 1, SOCKET)
    for xx in range(int(x - 6 + (1 if tilt else 0)), int(x + 3)):
        a.px(xx, jy, BONE[2]); a.px(xx, jy + 1, BONE[1])
    for t in range(int(x - 5), int(x + 1), 2): a.px(t, jy - 1, BONE[4])
    if crack:
        a.line(int(x + 1), int(y - 6), int(x - 1), int(y - 2), SOCKET); a.px(int(x + 2), int(y - 4), SOCKET)

def build():
    S = Sheet('skull', 48, 54, 26, 50)
    G = lambda dx=0, dy=0, k=1.0: [dx, -36 + dy, [9 * k, 5 * k], ['#221008', '#3a1808']]
    for i, (j, ph) in enumerate([(1, 0), (2, 1.3), (1, 2.6), (2, 3.9)]):
        a = S.frame(); skull(a, S, jaw=j, phase=ph, dy=-1 if i % 2 else 0); S.add('idle', a, 120, glow=G())
    for kw, ms, hit, gk in [(dict(jaw=1, fire=16, phase=1, eye='flare', dy=-2, dx=2), 150, False, 1.3),
                            (dict(jaw=4, fire=18, phase=2, eye='flare', dx=-6), 60, False, 1.4),
                            (dict(jaw=1, fire=15, phase=3, eye='flare', dx=-11, dy=1), 150, True, 1.3),
                            (dict(jaw=2, fire=12, phase=4, dx=-4), 120, False, 1.0)]:
        a = S.frame(); skull(a, S, **kw); S.add('attack', a, ms, hit=hit, glow=G(kw.get('dx', 0), 0, gk))
    a = S.frame(); skull(a, S, dx=3, jaw=3, tilt=1, fire=6, phase=2, eye='dim'); S.add('hurt', a, 200, glow=G(3, 0, 0.6))
    a = S.frame(); skull(a, S, jaw=3, fire=4, phase=1, eye='dim')
    flat(a, S.ox + 1, S.oy - 38, 2.5, 2, SMOKE[1]); S.add('death', a, 120)
    for dy, ms in [(8, 90), (18, 90), (24, 300)]:
        a = S.frame(); skull(a, S, dy=dy, jaw=2 if dy < 20 else 1, fire=0, eye='dim', crack=dy > 20, tilt=1)
        if dy < 20: flat(a, S.ox + 2, S.oy - 40 + dy // 2, 3, 2.4, SMOKE[0])
        S.add('death', a, ms)
    return S

if __name__ == '__main__':
    S = build(); S.preview('skull.png')
    out, _ = S.export(); json.dump({'skull': out}, open('skull.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in out['anims'].items()}, 'colours', len(out['pal']))
