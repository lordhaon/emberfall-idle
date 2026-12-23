# Snake skeleton (mbrig), owner's picks 2026-12-22: coiled on the floor, head and neck raised toward the hero,
# green with a pale belly. The body is a chain of short bones from the tail tip: it spirals on the floor
# (each bone turns TURN degrees), the last coil rides up on top of the first, then the neck rises and the
# head looks forward. Units are game pixels; X forward, Y up, Z the snake's left. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *

N, SEG, TURN = 14, 4.8, 32          # coil: bones, length of each, turn per bone (N*TURN = 448: 1.25 loops)
RISE = {9: 10, 10: 8, 11: 0, 12: -9, 13: -9}     # bend per coil bone: the last part rides up over the first
NECK = [(7, 75), (7, 10), (6, -10)]           # (length, bend) of the raised neck
SCALE = 1.4                          # owner 2026-12-22: "snake can be bigger than frog"
THICK = [1.4, 1.8, 2.3, 2.8, 3.3, 3.8, 4.1, 4.4, 4.5, 4.5, 4.5, 4.5, 4.4, 4.2]

def snake_rig(k=None):
    k = k or SCALE
    r = Rig('snake')
    r.bone('c0', None, at=(-12 * k, 1.8 * k, -1.6 * k), vec=(SEG * k, 0, 0), rest=(-(N * TURN) % 360 + TURN, 0, 0), r=THICK[0] * k)
    for i in range(1, N):
        r.bone('c%d' % i, 'c%d' % (i - 1), at='tail', vec=(SEG * k, 0, 0), rest=(TURN, RISE.get(i, 0), 0), r=THICK[i] * k)
    p = 'c%d' % (N - 1)
    for i, (ln, bend) in enumerate(NECK):
        r.bone('n%d' % i, p, at='tail', vec=(ln * k, 0, 0), rest=(0, bend, 0), r=(3.7 - 0.3 * i) * k)
        p = 'n%d' % i
    r.bone('head', p, at='tail', vec=(9 * k, 0, 0), rest=(0, -64, 0), r=(3.4 * k, 4.5 * k))
    r.bone('jaw', 'head', at=(0, -1.5 * k, 0), vec=(7 * k, 0, 0), rest=(0, 0, 0), r=(1.5 * k, 3 * k))
    r.bone('tongue', 'head', at=(8.5 * k, -1.5 * k, 0), vec=(1, 0, 0), rest=(0, 0, 0), r=0.6 * k)
    r.bone('eyeL', 'head', at=(5 * k, 1.5 * k, 2.5 * k), vec=(0, 1, 0), rest=(0, 0, 0), r=1.2 * k, mirror=True)
    return r

if __name__ == '__main__':
    r = snake_rig()
    W = r.where({}, 'W')
    xs = [p[0] for j, t in W.values() for p in (j, t)]; ys = [p[1] for j, t in W.values() for p in (j, t)]
    print('W extent x %.1f..%.1f  y %.1f..%.1f' % (min(xs), max(xs), min(ys), max(ys)))
    r.guide('snake_rig_guide.png', {}, scale=4, size=(80, 56), ground=50, title='snake skeleton, rest pose')
    r.legend('snake_rig_legend.png', scale=6, size=(80, 56), ground=50, view='W')
