# Spectator (eyeball), game view (W), on eyeball_rig.py. Pinkish flesh eye with a red iris and tentacles
# underneath; the gazer is an icy-blue recolour with a white iris. The eye is drawn by a small shader (a lit
# sphere cut into the palette's bands), the tentacles are tubes on the bones. Every number is a pick.
import sys, math, random
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *
from mbrig import *
from eyeball_rig import eyeball_rig, TENT, SEG, R, HOVER

rig = eyeball_rig()
V = 'W'
B = rig.bones

def eye_rows(r=R, look=(-0.32, 0.06), lid=0.0, pupil=1.0, glow=False, veins=3, dead=False):
    """The eye as letter rows (2r+1 square). look: where the iris sits (x, y as a fraction of r; -x = toward
    the hero). lid: 0 open .. 1 shut (the upper lid comes down). pupil: its size. glow: the iris lit up for
    the beam. Bands: sclera s d m l h w lit from the upper left; iris i j I; pupil k; veins v; lid p o."""
    n = 2 * r + 1
    g = [['.'] * n for _ in range(n)]
    L = (-0.45, -0.55, 0.7); ln = math.sqrt(sum(c * c for c in L)); L = tuple(c / ln for c in L)
    ix, iy = r + look[0] * r, r + look[1] * r
    ia, ib = 0.55 * r * (1 - 0.45 * abs(look[0])), 0.55 * r          # the iris, foreshortened as it turns
    pa, pb = ia * 0.42 * pupil, ib * 0.5 * pupil
    rnd = random.Random(3)
    vein = set()
    for v in range(veins):                                         # short wiggly veins on the back half
        a = rnd.uniform(-1.0, 1.0)            # from the back edge (screen right) inward
        x, y = r + math.cos(a) * r * 0.95, r + math.sin(a) * r * 0.95
        for s in range(int(r * 0.45)):
            vein.add((round(x), round(y)))
            x -= math.cos(a) * 0.9 + rnd.uniform(-0.4, 0.4); y -= math.sin(a) * 0.9 + rnd.uniform(-0.5, 0.5)
    lid_y = -r + lid * 2.1 * r                                     # the lid's edge (screen y from the centre)
    for y in range(n):
        for x in range(n):
            dx, dy = (x - r) / (r + 0.35), (y - r) / (r + 0.35)
            d2 = dx * dx + dy * dy
            if d2 > 1:
                continue
            nz = math.sqrt(1 - d2)
            sh = dx * L[0] + dy * L[1] + nz * L[2]
            ch = 's' if d2 > 0.86 else 'd' if sh < 0.05 else 'm' if sh < 0.35 else 'l' if sh < 0.6 else 'h' if sh < 0.85 else 'w'
            if (x, y) in vein and ch in 'mlh':
                ch = 'v'
            ex, ey = (x - ix) / ia, (y - iy) / ib
            e2 = ex * ex + ey * ey
            if e2 <= 1:
                if glow:
                    ch = 'I' if e2 < 0.55 else 'j'
                else:
                    ch = 'I' if (ey > 0.1 and e2 > 0.3) else 'j' if e2 < 0.75 else 'i'
                if ((x - ix) / max(pa, 0.6)) ** 2 + ((y - iy) / max(pb, 0.6)) ** 2 <= 1:
                    ch = 'w' if glow else 'k'
                if not glow and not dead and abs(x - (ix - ia * 0.35)) < 1 and abs(y - (iy - ib * 0.4)) < 1:
                    ch = 'w'                                       # the wet glint
            if dead and e2 <= 1:
                ch = 'i' if e2 > 0.5 else 'j'
            if (y - r) < lid_y and lid > 0:
                # the lid: flesh shaded like the eye under it, with a dark edge
                ch = 'q' if (y - r) >= lid_y - 1.2 or d2 > 0.86 else 'u' if sh > 0.75 else 'R' if sh > 0.45 else 'r'
            g[y][x] = ch
    return [''.join(row) for row in g]

EYE_STATES = {'eye': {}, 'eye_blink': {'lid': 0.62}, 'eye_glare': {'lid': 0.33, 'pupil': 0.7},
              'eye_wide': {'pupil': 0.55}, 'eye_glow': {'glow': True, 'pupil': 0.6}, 'eye_dead': {'lid': 0.4, 'dead': True}}
def add_eye(name, r=R, **kw):
    st = name.split('_', 1)[1] if '_' in name else None
    others = tuple('eye_' + k.split('_')[1] for k in EYE_STATES if '_' in k) + ('swell1', 'swell2', 'popped')
    rig.piece(name + ('' if r == R else '_r%d' % r), 'body', {V: eye_rows(r, **kw)}, {V: (r + 1, r)}, at='joint',
              rotate=False, group='body', z=5,
              **({'when': st if r == R else None} if st else {}),
              **({'unless': others} if (not st and r == R) else {}))

for k, kw in EYE_STATES.items():
    st = k.split('_', 1)[1] if '_' in k else None
    rows = eye_rows(R, **kw)
    if st:
        rig.piece(k, 'body', {V: rows}, {V: (R + 1, R)}, at='joint', rotate=False, group='body', z=5, when=st,
                  unless=('swell1', 'swell2', 'popped') + (('dead',) if st != 'dead' else ()))
    else:
        rig.piece(k, 'body', {V: rows}, {V: (R + 1, R)}, at='joint', rotate=False, group='body', z=5,
                  unless=('blink', 'glare', 'wide', 'glow', 'dead', 'swell1', 'swell2', 'popped'))
for st, rr in (('swell1', R + 1), ('swell2', R + 3)):              # the death swell, veins bulging
    rig.piece('eye_' + st, 'body', {V: eye_rows(rr, lid=0.0, pupil=1.6, veins=9)}, {V: (rr + 1, rr)}, at='joint',
              rotate=False, group='body', z=5, when=st, unless=('popped',))

def cup_rows(w=23, h=13, top=6):
    """The fleshy cup the eye sits in: a squat round body, lit from the upper left, its top rim hidden behind
    the eye's lower half. Flesh letters q (dark) r R u (light)."""
    g = []
    cx, cy = (w - 1) / 2, top
    for y in range(h):
        row = ''
        for x in range(w):
            dx, dy = (x - cx) / (w / 2), (y - cy) / (h - top)
            if dy < 0:
                dy = dy * (h - top) / top
            d2 = dx * dx + dy * dy
            if d2 > 1:
                row += '.'
                continue
            sh = -0.5 * dx - 0.5 * dy + 0.7 * math.sqrt(max(0, 1 - d2))
            row += 'q' if d2 > 0.8 or sh < 0.05 else 'r' if sh < 0.4 else 'R' if sh < 0.7 else 'u'
        g.append(row)
    return g
CUP = cup_rows()
rig.piece('cup', 'body', {V: CUP}, {V: (11, -3)}, at='joint', rotate=False, group='body', z=4, edge='s',
          unless=('popped',))

# tentacles: round flesh along the bones, thinning to a point
for i, (x, z, b0, k) in enumerate(TENT):
    for j in range(len(SEG)):
        n = 't%d_%d' % (i, j)
        r0 = B[n].r; r1 = B['t%d_%d' % (i, j + 1)].r if j + 1 < len(SEG) else 0.4
        rig.piece('tu_' + n, n, {}, {}, tube={'r': (r0, r1), 'tones': 'qrRu'}, group='tent%d' % i, edge='s',
                  z=(3 if z > 0 else -3), unless=('popped',))

KINDS = {'eyeball': dict(sclera=(350, 0.32), iris=(358, 0.95), flesh=(345, 0.62)),
         'gazer': dict(sclera=(205, 0.3), iris=(210, 0.25), flesh=(210, 0.5))}

def pal(kind='eyeball'):
    K = KINDS[kind]
    Rm = ramp(K['sclera'][0], 22, [K['sclera'][1] * f for f in (1.3, 1.1, 1, .8, .55, .25)], [.3, .48, .64, .78, .88, .96])
    ir = ramp(K['iris'][0], 20, [K['iris'][1], K['iris'][1] * .95, K['iris'][1] * .8], [.3, .46, .62] if kind == 'eyeball' else [.4, .8, .97])
    fl = ramp(K['flesh'][0], 20, [K['flesh'][1] * f for f in (1.1, 1, .9, .75)], [.3, .45, .6, .74])
    return sprite_pal(Rm, extra={'i': ir[0], 'j': ir[1], 'I': ir[2], 'k': '#12060a' if kind == 'eyeball' else '#0a1424',
                                 'v': '#c0384a' if kind == 'eyeball' else '#4a78b8', 'p': fl[2], 'o': fl[0],
                                 'q': fl[0], 'r': fl[1], 'R': fl[2], 'u': fl[3]})

W_, H_, OX, GROUND = 124, 64, 84, 60

def frame(pose, state=()):
    return rig.render(pose, V, W_, H_, OX, GROUND - 1, state=set(state))

def sway(k, amp=1.0):
    p = {'_move': (0, [0, 1, 1, 0, -1, -1][k % 6], 0)}
    for i in range(len(TENT)):
        ph = (k + i * 2) % 6
        w = [0, 1, 2, 1, 0, -1][ph] * amp
        for j in range(len(SEG)):
            p['t%d_%d' % (i, j)] = (0, w * (4 + 3 * j), 0)
    return p

def eye_at(pose):
    """The middle of the eye and of its pupil on the canvas, for this pose."""
    mx, my, _ = pose.get('_move', (0, 0, 0))
    cx, cy = OX - mx, GROUND - 1 - (HOVER + my)
    return (cx, cy), (cx - round(0.32 * R) - 1, cy + 1)

def beam(F, x0, y0, length, width):
    """The eye beam: a hard white core with lit edges, from the pupil toward the hero (screen left)."""
    for x in range(int(x0 - length), int(x0) + 1):
        if not 0 <= x < F.w:
            continue
        far = (x0 - x) / max(1, length)
        w = width * (1 - 0.35 * far)
        for dy in range(-int(w) - 1, int(w) + 2):
            y = y0 + dy
            if 0 <= y < F.h:
                a = abs(dy)
                if a <= w * 0.35:
                    F.put(x, y, 'w')
                elif a <= w * 0.75:
                    F.put(x, y, 'I')
                elif a <= w + 0.3:
                    F.put(x, y, 'j')
    for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0), (0, 0)):            # the flare at the pupil
        X, Y = int(x0) + dx, y0 + dy
        if 0 <= X < F.w and 0 <= Y < F.h:
            F.put(X, Y, 'w')
    return F

def splat(F, cx, cy, t, n=44, seed=5):
    """The pop: bits of eye and flesh fly out and fall; the ones that land stay on the floor a moment."""
    rnd = random.Random(seed)
    floor = GROUND - 1
    for i in range(n):
        a = rnd.uniform(0, 6.283); v = rnd.uniform(2.5, 6.0)
        ch = rnd.choice('hlhlvjrRrq')
        big = rnd.random() < 0.6
        x = cx + math.cos(a) * v * t
        y = cy + math.sin(a) * v * t * 0.8 + 1.1 * t * t
        if y >= floor:
            y = floor
            big = False
        size = 3 if (big and t < 1.5) else 2 if (big and t < 3) else 1
        for dx in range(size):
            for dy in range(size):
                X, Y = round(x) + dx, round(y) - dy
                if 0 <= X < F.w and 0 <= Y < F.h:
                    F.put(X, Y, ch)
    return F

def pose(k, x=0, y=0, amp=1.0, trail=0, front=None):
    """sway(k) moved by (x, y); trail bends every tentacle back (+) or forward (-); front: bends for the
    front tentacle's four segments (the lash)."""
    p = sway(k, amp)
    mx, my, _ = p['_move']; p['_move'] = (mx + x, my + y, 0)
    for i in range(len(TENT)):
        for j in range(len(SEG)):
            n = 't%d_%d' % (i, j); t, b, r = p[n]
            p[n] = (t, b - trail * (1 if j == 0 else 0.6), r)
    if front:
        for j, b in enumerate(front):
            p['t0_%d' % j] = (0, b, 0)
    return p

def build():
    S = Sheet('eyeball', W_, H_, ox=OX, oy=GROUND)
    for k in range(6):
        S.add('idle', frame(pose(k), ('blink',) if k == 4 else ()), 130)
    # eye beam (played): glare, the iris charges, the beam shoots to the hero and thins out
    S.add('attack', frame(pose(0, x=-2, trail=-6), ('glare',)), 200)
    S.add('attack', frame(pose(1, x=-3, trail=-10), ('glow',)), 120)
    def B(k, L, w, ms, hit=False):
        p = pose(k, x=-1, trail=12)
        F = frame(p, ('glow',))
        _, (px, py) = eye_at(p)
        S.add('attack', beam(F, px, py, L, w), ms, hit=hit)
    B(2, 70, 2.2, 70, hit=True)
    B(3, 70, 1.4, 70)
    B(4, 50, 0.6, 60)
    S.add('attack', frame(pose(5), ('wide',)), 110)
    # tentacle lash (drawn): lean in, the front tentacle whips forward
    S.add('lash', frame(pose(0, x=-2, trail=-8, front=(-60, -30, -20, -10)), ('glare',)), 180)
    S.add('lash', frame(pose(1, x=6, trail=10, front=(60, 45, 30, 20)), ('glare',)), 60)
    S.add('lash', frame(pose(2, x=12, trail=16, front=(100, 35, 15, 5)), ('glare',)), 80, hit=True)
    S.add('lash', frame(pose(3, x=8, trail=8, front=(55, 35, 30, 20))), 100)
    S.add('lash', frame(pose(4, x=3, trail=2)), 100)
    S.add('lash', frame(pose(5)), 100)
    # hurt: knocked back, squeezes shut, tentacles fling forward
    S.add('hurt', frame(pose(1, x=-4, y=1, trail=-18), ('blink',)), 110)
    S.add('hurt', frame(pose(2, x=-2, trail=-8), ('blink',)), 110)
    # death: swells, veins bulge, pops
    S.add('death', frame(pose(0, y=1, amp=2), ('wide',)), 140)
    S.add('death', frame(pose(1, y=2, amp=2.5), ('swell1',)), 100)
    S.add('death', frame(pose(2, y=2, amp=3), ('swell2',)), 90)
    p = pose(3, y=2)
    (cx, cy), _ = eye_at(p)
    F = splat(Frame(W_, H_), cx, cy, 1)
    for dx, dy in [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2), (1, 1), (-1, -1), (1, -1), (-1, 1)]:
        F.put(cx + dx, cy + dy, 'w')                                   # the flash of the pop
    S.add('death', F, 70)
    for t, ms in ((2.2, 90), (3.6, 110)):
        S.add('death', splat(Frame(W_, H_), cx, cy, t), ms)
    return S

if __name__ == '__main__':
    import json
    S, P = build(), pal()
    S.preview('eyeball_w.png', P)
    S.game_view('eyeball_w_game.png', P, old_size=(22, 40))
    S.gifs('gif', P)
    S.check(P, old_size=(22, 40))
    json.dump({'eyeball': S.export(P), 'gazer': S.tint('eyeball', pal('gazer'))}, open('eyeball_w.json', 'w'))
    print('ok')
