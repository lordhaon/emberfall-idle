# Frog: squat and wide-mouthed, facing left, a gold eye on top of its head. Idle: its throat swells and it
# blinks. Attack: a crouch, then its sticky tongue lashes out and snaps back. Hurt: eyes shut, it recoils.
# Death: it flips onto its back, legs twitching.
from kit import *

INK = "#0b0a10"
SKIN = ["#173320", "#23552e", "#318232", "#55b92f", "#8eea3f"]
BELLY = ["#9a9050", "#c8c070", "#ece4a8"]
EYE, TONGUE, TONGUE_D, MOUTH = "#ffd24a", "#ff7a96", "#c8405e", "#5a1a2a"

def frog(a, S, dx=0, dy=0, squash=0, throat=0, eye='open', mouth=0, tongue=0):
    ox, oy = S.ox + dx, S.oy + dy
    # back leg: a big thigh, the foot flat on the floor behind
    blob(a, ox + 6, oy - 4 + squash * 0.5, 5, 3.6 - squash * 0.3, SKIN, bias=-0.15)
    a.line(ox + 6, oy - 1, ox + 12, oy - 1, SKIN[1]); a.px(ox + 13, oy - 1, SKIN[2])
    # body and head
    blob(a, ox + 2, oy - 6 + squash, 9, 5.6 - squash * 0.6, SKIN)
    hy = oy - 8 + squash
    blob(a, ox - 5, hy, 6.5, 4.6 - squash * 0.4, SKIN, bias=0.05)
    # belly and throat: pale under the chin
    flat(a, ox - 3, oy - 3 + squash * 0.5, 4.5, 1.8, BELLY[1])
    if throat:   # the throat sac swells under the chin
        flat(a, ox - 8, oy - 4 + squash, 1.8 + throat * 0.9, 1.4 + throat * 0.7, BELLY[2] if throat > 1 else BELLY[1])
        a.px(int(ox - 9 - throat * 0.5), int(oy - 5 + squash - throat * 0.3), "#ffffff")
    # front leg, over the belly
    a.line(ox - 6, oy - 4, ox - 6, oy - 1, SKIN[2]); a.line(ox - 5, oy - 3, ox - 5, oy - 1, SKIN[1])
    a.px(ox - 7, oy - 1, SKIN[3]); a.px(ox - 8, oy - 1, SKIN[3])
    # the mouth: a long line, or open
    my = hy + 2
    if mouth:
        for x in range(ox - 11, ox - 2):
            for y in range(my - 1, my + mouth):
                a.px(x, y, MOUTH)
        a.line(ox - 11, my - 2, ox - 3, my - 2, SKIN[1])
    else:
        a.line(ox - 11, my, ox - 3, my + 1, SKIN[0])
    if tongue:
        tx = ox - 11 - tongue
        a.line(ox - 10, my, tx, my, TONGUE); a.line(ox - 10, my + 1, tx + 1, my + 1, TONGUE_D)
        flat(a, tx - 1, my + 0.5, 2.2, 1.8, TONGUE); a.px(tx - 2, my, "#ffd0dc")
    # the eye: a bump on top of the head, gold with a black slit
    blob(a, ox - 4, hy - 4, 3, 2.8, SKIN, bias=0.1)
    ex, ey = ox - 5, hy - 5
    if eye == 'open':
        a.rect(ex, ey, ex + 2, ey + 1, EYE); a.px(ex + 1, ey, INK); a.px(ex + 1, ey + 1, INK); a.px(ex, ey, "#fff4c8")
    elif eye == 'shut':
        a.line(ex - 1, ey + 1, ex + 2, ey + 1, SKIN[0])
    elif eye == 'x':
        a.px(ex, ey, INK); a.px(ex + 2, ey, INK); a.px(ex + 1, ey + 1, INK); a.px(ex, ey + 2, INK); a.px(ex + 2, ey + 2, INK)

def on_back(a, S, legs=4, lower=0):
    ox, oy = S.ox, S.oy + lower
    blob(a, ox, oy - 4, 10, 4, BELLY, bias=0.1)                 # pale belly up
    blob(a, ox, oy - 2, 10, 2.5, SKIN, only_below=oy - 2)       # green back underneath
    for lx, side in ((-5, -1), (5, 1)):                          # bent legs in the air, kicking
        kx, ky = ox + lx + side * 2, oy - 8 - legs                # the knee
        a.line(ox + lx, oy - 7, kx, ky, SKIN[2]); a.line(ox + lx + 1, oy - 7, kx + 1, ky, SKIN[1])
        a.line(kx, ky, kx + side * 3, ky + 1, SKIN[3])            # the foot, splayed out
        a.px(kx + side * 4, ky + 1, SKIN[2])
    a.px(ox - 9, oy - 4, INK); a.px(ox - 8, oy - 3, INK)       # a closed eye at the head end

def build():
    S = Sheet('frog', 52, 26, 30, 24)
    for kw in [dict(), dict(throat=1), dict(throat=2.5), dict(throat=1), dict(eye='shut')]:
        a = S.frame(); frog(a, S, **kw); S.add('idle', a, 220 if not kw.get('throat') else 160)
    for kw, ms, hit in [(dict(squash=2, eye='open'), 120, False), (dict(squash=1, mouth=2, tongue=10), 60, False),
                        (dict(mouth=2, tongue=22, dx=-1), 140, True), (dict(mouth=1, tongue=8), 70, False), (dict(), 120, False)]:
        a = S.frame(); frog(a, S, **kw); S.add('attack', a, ms, hit=hit)
    a = S.frame(); frog(a, S, dx=2, squash=1, eye='shut'); S.add('hurt', a, 200)
    a = S.frame(); frog(a, S, squash=2, eye='x', mouth=1); S.add('death', a, 140)
    for legs, ms in [(4, 140), (2, 120), (3, 120), (1, 200)]:
        a = S.frame(); on_back(a, S, legs); S.add('death', a, ms)
    return S

if __name__ == '__main__':
    S = build(); S.preview('frog.png')
    out, _ = S.export(); json.dump({'frog': out}, open('frog.json', 'w'))
    print('ok', {k: len(v['frames']) for k, v in out['anims'].items()}, 'colours', len(out['pal']))
