# Wraith (ghost) skeleton (mbrig). Owner's picks 2026-12-22: a hooded, tattered robe with a dark face and
# glowing eyes, long bony hands and a ragged tail instead of legs; charcoal-black robe with pale white eyes
# (specter: blood red with orange eyes; banshee: sickly green with white eyes, both recolours); attacks:
# lunge-and-claw (played) + wail (drawn); death: tears apart into ragged strips that blow away.
# It floats a little off the floor; the root is the hover point. Units are game pixels; X forward, Y up,
# Z its left. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *

HOVER = 9                                           # the bottom of the robe, above the floor
TAIL = [(6, -50, 5.6), (6, -30, 4.0), (5, -25, 2.6), (5, -25, 1.4)]   # (length, bend, radius): down and back

RAGS = [('t0', (3, -5, 4), 95), ('t0', (3, -5, -4), 90), ('t0', (6, -4, 0), 90), ('t1', (5, -3, 0), 100), ('t2', (4, -2, 0), 115)]   # bend: hang down
SHREDS = 9

def ghost_rig():
    r = Rig('ghost')
    r.bone('robe', None, at=(0, HOVER + 2, 0), vec=(15, 0, 0), rest=(0, 98, 0), r=(6.5, 6))
    r.bone('hood', 'robe', at='tail', vec=(7, 0, 0), rest=(0, -55, 0), r=(5, 4.8))
    p = 'robe'
    for i, (ln, bend, rad) in enumerate(TAIL):     # from the bottom of the robe, trailing down and back
        r.bone('t%d' % i, p, at=(0, 0, 0) if i == 0 else 'tail', vec=(ln, 0, 0), rest=(0, 180 + bend if i == 0 else bend, 0), r=rad)
        p = 't%d' % i
    r.bone('armL', 'robe', at=(11, 0, 5), vec=(8, 0, 0), rest=(15, -125, 0), r=2.4, mirror=True)
    r.bone('forearmL', 'armL', at='tail', vec=(8, 0, 0), rest=(-10, 55, 0), r=2.0, mirror=True)
    r.bone('handL', 'forearmL', at='tail', vec=(6, 0, 0), rest=(0, -15, 0), r=1.4, mirror=True)
    # rags hanging off the hem and the tail (pieces hang at their joints; the bones swing them)
    for i, (par, at, bend) in enumerate(RAGS):
        r.bone('rag%d' % i, par, at=at, vec=(8, 0, 0), rest=(0, bend, 0), r=0.8)
    # shreds for the death: spokes out from the middle of the robe; their length (_len) flings the strips
    for i in range(SHREDS):
        r.bone('sh%d' % i, 'robe', at=(2 + 1.6 * i, 0, 0), vec=(2, 0, 0), rest=((-1) ** i * 20, 90 + (-1) ** i * (60 + 7 * i), 0), r=0.6)
    r.bone('wail', 'hood', at=(4, -3, 0), vec=(4, 0, 0), rest=(0, -40, 0), r=1)   # forward, toward the hero
    return r

if __name__ == '__main__':
    r = ghost_rig()
    r.guide('ghost_rig_guide.png', {}, scale=4, size=(56, 52), ground=48, title='wraith skeleton')
    print(r.table(None, {}, 'W', ox=28, ground=48))
