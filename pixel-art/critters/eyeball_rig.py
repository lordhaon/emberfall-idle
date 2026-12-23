# Spectator (eyeball) skeleton (mbrig). Owner's picks 2026-12-22: a big floating eye with tentacles hanging
# underneath; pinkish flesh with a red iris (gazer: icy blue with a white iris, a recolour); attacks: eye beam
# (played) + tentacle lash (drawn); death: pops. It floats on its own (the game doesn't lift it).
# Owner: "a small body where the tentacles come out": the eye sits in a fleshy cup; the tentacles hang from its
# underside. Units are game pixels; X forward, Y up, Z its left. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *

HOVER = 33                    # the middle of the eye, above the floor
R = 10                        # the eye's radius
# tentacles from the underside: (x, z) where they hang from, their first bend (down = -90), their length scale
TENT = [(5, 3, -70, 0.9), (2, -4, -85, 1.0), (-1, 5, -95, 1.1), (-4, -2, -105, 1.0), (1, 0, -90, 1.15), (-6, 4, -115, 0.8)]
SEG = [4.5, 4, 3.5, 3]

def eyeball_rig():
    r = Rig('eyeball')
    r.bone('body', None, at=(0, HOVER, 0), vec=(2, 0, 0), rest=(0, 0, 0), r=1)
    for i, (x, z, b0, k) in enumerate(TENT):
        p = 'body'
        for j, ln in enumerate(SEG):
            n = 't%d_%d' % (i, j)
            r.bone(n, p, at=(x * 0.9, -R - 5, z * 0.8) if j == 0 else 'tail', vec=(ln * k, 0, 0),
                   rest=(0, b0, 0) if j == 0 else (0, (-1) ** i * 12, 0), r=(2.4 - 0.5 * j))
            p = n
    r.bone('lash', 't0_3', at='tail', vec=(1, 0, 0), r=0.5)
    return r

if __name__ == '__main__':
    r = eyeball_rig()
    r.guide('eyeball_rig_guide.png', {}, scale=4, size=(56, 52), ground=48, title='spectator skeleton')
    print(r.table(None, {}, 'W', ox=28, ground=48))
