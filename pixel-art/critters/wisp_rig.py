# Lantern wisp skeleton (mbrig). Owner's picks 2026-12-22: cyan-blue; attacks: ram (played) + zap bolt (drawn);
# death: swells and bursts into sparks; then: "needs a base body and then fx around it": the body is a small
# floating iron lantern with blue fire inside its glass (the eyes look out through it), with flames licking up
# from its top, sparks orbiting it, embers trailing behind, and a glow halo. The scene floats it 6 px above
# the floor; the root sits on that point. Units are game pixels; X forward, Y up, Z its left. Every number
# is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *

BASE = 6                                            # the lantern's bottom, above the hover point
LANTERN = 17                                        # its height
FLAME = [(5, 0, 7.6), (6, -8, 6.6), (6, 12, 4.8), (5, -10, 3.0), (5, 8, 1.4)]   # owner: "make the flame bigger"   # (length, bend, radius) up from the top vent
SPARKS = 3                                          # sparks circling the lantern
ORBIT = 11                                          # their distance from its middle
EMBERS = 3
MOTES = 5                                           # little flecks of flame rising off the top

def wisp_rig():
    r = Rig('wisp')
    r.bone('lantern', None, at=(0, BASE, 0), vec=(LANTERN, 0, 0), rest=(0, 90, 0), r=(6.5, 6.5))
    p = 'lantern'
    for i, (ln, bend, rad) in enumerate(FLAME):
        r.bone('f%d' % i, p, at='tail', vec=(ln, 0, 0), rest=(0, bend, 0), r=rad)
        p = 'f%d' % i
    # side licks off the cap
    r.bone('lickF', 'lantern', at=(LANTERN - 3, 0, 0), vec=(10, 0, 0), rest=(0, -50, 0), r=3.4)
    r.bone('lickB', 'lantern', at=(LANTERN - 3, 0, 0), vec=(10, 0, 0), rest=(0, 50, 0), r=3.4)
    for i in range(SPARKS):          # spokes from the middle; turning them (roll) moves the sparks round
        r.bone('s%d' % i, 'lantern', at=(LANTERN / 2, 0, 0), vec=(0, 0, ORBIT), rest=(0, 0, 360 * i / SPARKS + 20), r=0.8)
    for i in range(EMBERS):          # embers drift off behind and up
        r.bone('e%d' % i, 'lantern', at=(LANTERN * 0.7, -3, 0), vec=(0, 8 + 3 * i, 0), rest=(0, -10 - 12 * i, 0), r=0.6)
    for i in range(MOTES):           # spokes up from the vent; their length (_len) lifts the motes
        r.bone('m%d' % i, 'lantern', at=(LANTERN - 1, 0, 0), vec=(10, 0, 0), rest=((-1) ** i * 15 * i, [-30, 18, -12, 28, 4][i], 0), r=0.5)
    r.bone('bolt', 'lantern', at=(LANTERN / 2, -7, 0), vec=(0, -1, 0), r=1)    # -Y: toward the hero
    return r

if __name__ == '__main__':
    r = wisp_rig()
    r.guide('wisp_rig_guide.png', {}, scale=4, size=(56, 52), ground=46, title='wisp skeleton')
    print(r.table(None, {}, 'W', ox=30, ground=50))
