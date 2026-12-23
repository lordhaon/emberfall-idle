# Flameskull skeleton (mbrig). Owner's picks 2026-12-22: demon skull (horns tried, then scrapped) in a full wreath of flames;
# orange fire (the game's Flameskull), with green and purple as recolours the game picks at random each fight;
# attacks: bite (played) + fire spit (drawn); death: drops, rolls a little and lies still, eyes fading.
# It floats on its own (the game doesn't lift it) and must end on the floor when it dies (scene FALLS).
# Units are game pixels; X forward, Y up, Z its left. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *

HOVER = 22                    # the middle of the skull, above the floor
# flame chains round the skull: (where on the head, first direction (turn, bend), base radius)
FLAMES = [((5, 4, 0), (0, 85), 6.0), ((1, 3, 0), (0, 115), 6.2), ((-1, -1, 0), (0, 150), 5.4),
          ((8, 4, 0), (0, 70), 4.2), ((0, -4, 0), (0, 185), 4.4), ((6, -6, 0), (0, 215), 3.2), ((10, 1, 0), (0, 55), 3.0)]
SEG = [6, 5, 5]               # flame segment lengths, base to tip
EMBERS = 3

def skull_rig():
    r = Rig('skull')
    r.bone('head', None, at=(0, HOVER, 0), vec=(10, 0, 0), rest=(0, 0, 0), r=(6, 6))
    r.bone('jaw', 'head', at=(1, -4, 0), vec=(8, 0, 0), rest=(0, 0, 0), r=2.5)
    # horns: out to the sides from the temples, then curling up at the tips (owner: "horns need to rotate, still
    # looks like mohawk"). The skull is drawn three-quarter, so the near horn reads as sweeping forward (screen
    # left) and the far one back (screen right).
    for side, at, b0, b1 in (('L', (8, 6, 4), 20, 50), ('R', (1, 6, -4), 160, -50)):
        r.bone('horn' + side, 'head', at=at, vec=(5, 0, 0), rest=(0, b0, 0), r=2.0)
        r.bone('horn2' + side, 'horn' + side, at='tail', vec=(5, 0, 0), rest=(0, b1, 0), r=1.3)
        r.bone('horn3' + side, 'horn2' + side, at='tail', vec=(4, 0, 0), rest=(0, b1 * 0.7, 0), r=0.6)
    for i, (at, (turn, bend), rad) in enumerate(FLAMES):
        p = 'head'
        for j, ln in enumerate(SEG):
            n = 'fl%d_%d' % (i, j)
            r.bone(n, p, at=at if j == 0 else 'tail', vec=(ln, 0, 0), rest=(turn, bend, 0) if j == 0 else (0, [0, 28, -22][j], 0),
                   r=rad * (1 - 0.32 * j))
            p = n
    for i in range(EMBERS):
        r.bone('e%d' % i, 'head', at=(-2, 2 - 3 * i, 0), vec=(6 + 4 * i, 0, 0), rest=(0, 170 - 15 * i, 0), r=0.5)
    r.bone('spit', 'head', at=(9, -5, 0), vec=(1, 0, 0), r=1)
    return r

if __name__ == '__main__':
    r = skull_rig()
    r.guide('skull_rig_guide.png', {}, scale=4, size=(60, 56), ground=52, title='flameskull skeleton')
    print(r.table(None, {}, 'W', ox=30, ground=52))
