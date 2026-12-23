# Hero skeleton (mbrig), shared by every race and class: a paper doll, its body, armor, helm, boots, weapon and
# shield drawn as layers on the same bones. Owner's picks 2026-12-22: our own art replacing the pixelfx rig;
# hero + allies first (humanoid monsters later); chibi (head about 1/2.5 of the height); a human about 44 px
# tall, like now; human fighter first; actions: the current set (idle, walk, a swing per weapon kind, cast,
# block, hurt, down) plus resting at camp. The hero faces right in the game (view 'E').
# Units are game pixels; X forward, Y up, Z its left. Every number is a pick.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *

# a human, the same build as the hero before (js/avatar.js BASE): owner turned chibi down 2026-12-22,
# "go back to what it was". Three-quarter view, facing right.
HUMAN = dict(hip=19.7, waist=2.8, chest=4.6, neck=4.0, head=3.1, head_r=3.2, thigh=8.6, shin=8.3, foot=3.5,
             hipw=2.8, shw=5.9, upper=7.6, fore=7.4, hand=1.8)

def hero_rig(b=HUMAN):
    r = Rig('hero')
    r.bone('pelvis', None, at=(0, b['hip'], 0), vec=(b['waist'], 0, 0), rest=(0, 90, 0), r=(3.0, 3.0))
    r.bone('chest', 'pelvis', at='tail', vec=(b['chest'], 0, 0), rest=(0, 0, 0), r=(3.4, 4.2))
    r.bone('neck', 'chest', at='tail', vec=(b['neck'], 0, 0), rest=(0, 0, 0), r=1.3)
    r.bone('head', 'neck', at='tail', vec=(b['head'], 0, 0), rest=(0, 0, 0), r=(b['head_r'], b['head_r']))
    r.bone('skull', 'head', at=(b['head'], 0, 0), vec=(1, 0, 0), rest=(0, 0, 0), r=b['head_r'])   # the head's ball
    # legs (L = its left, the far side when it faces right in the E view)
    r.bone('thighL', 'pelvis', at=(0, 0, b['hipw']), vec=(b['thigh'], 0, 0), rest=(0, 180, 0), r=2.4, mirror=True)
    r.bone('shinL', 'thighL', at='tail', vec=(b['shin'], 0, 0), rest=(0, 0, 0), r=2.1, mirror=True)
    r.bone('footL', 'shinL', at='tail', vec=(b['foot'], 0, 0), rest=(0, 90, 0), r=1.6, mirror=True)
    # arms hang at the sides
    r.bone('upperL', 'chest', at=(b['chest'] + 1.5, 0, b['shw']), vec=(b['upper'], 0, 0), rest=(0, 175, 0), r=1.9, mirror=True)
    r.bone('foreL', 'upperL', at='tail', vec=(b['fore'], 0, 0), rest=(0, 25, 0), r=1.7, mirror=True)
    r.bone('handL', 'foreL', at='tail', vec=(b['hand'], 0, 0), rest=(0, 0, 0), r=1.6, mirror=True)
    # held things: the weapon in the right (near) hand, the shield on the left (far) forearm
    r.bone('weapon', 'handR', at=(1, 0, 0), vec=(18, 0, 0), rest=(0, 95, 0), r=0.8)
    r.bone('shield', 'foreL', at=(b['fore'] / 2, 0, 0), vec=(1, 0, 0), rest=(0, 0, 0), r=1)
    return r

if __name__ == '__main__':
    r = hero_rig()
    r.guide('hero_rig_guide.png', {}, scale=4, size=(56, 56), ground=52, title='hero skeleton (human)')
    print(r.table(None, {}, 'E', ox=28, ground=52))
