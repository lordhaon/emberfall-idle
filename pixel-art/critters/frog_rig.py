# Giant Frog skeleton (mbrig). Sitting pose from real frog anatomy: the body slopes up from the hips to the
# chest; a wide flat head with eyes bulging on top; back legs folded in a Z (thigh forward along the side,
# shin back, the long foot flat on the ground pointing forward); short front legs upright under the chest.
# Units are game pixels; X forward, Y up, Z the frog's left. Every number here is a pick: change freely.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *

def frog_rig():
    r = Rig('frog')
    r.bone('body',  None,    at=(-13, 8, 0), vec=(15, 0, 0), rest=(0, 28, 0), r=(7, 9))
    r.bone('head',  'body',  at='tail',      vec=(10, 0, 0), rest=(0, -30, 0), r=(4.5, 8))
    r.bone('jaw',   'head',  at=(0, -3, 0),  vec=(10, 0, 0), rest=(0, 0, 0), r=(2.5, 6))
    r.bone('throat', 'head', at=(3, -4, 0),  vec=(4, 0, 0),  rest=(0, 0, 0), r=(3, 5))
    r.bone('eyeL',  'head',  at=(5, 3, 5),   vec=(0, 2, 0),  rest=(0, 0, 0), r=2.5, mirror=True)
    r.bone('thighL', 'body', at=(1, -3, 7),  vec=(10, 0, 0), rest=(12, -45, 0), r=4.5, mirror=True)
    r.bone('shinL', 'thighL', at='tail',     vec=(10, 0, 0), rest=(0, -150, 0), r=2.6, mirror=True)
    r.bone('footL', 'shinL', at='tail',      vec=(12, 0, 0), rest=(-12, 165, 0), r=1.6, mirror=True)
    r.bone('armL',  'body',  at=(14, -4, 5), vec=(6, 0, 0),  rest=(0, -98, 0), r=2.2, mirror=True)
    r.bone('forearmL', 'armL', at='tail',    vec=(5, 0, 0),  rest=(0, -25, 0), r=1.8, mirror=True)
    r.bone('handL', 'forearmL', at='tail',   vec=(3.5, 0, 0), rest=(0, 95, 0), r=1.3, mirror=True)
    return r

if __name__ == '__main__':
    r = frog_rig()
    print(r.table(None, {}, 'W'))
    r.guide('frog_rig_guide.png', {}, scale=4, size=(64, 48), ground=40, title='frog skeleton, rest pose')
    r.legend('frog_rig_legend.png', scale=6, view='W')
    for v in ORDER: r.table('frog_rig_%s.txt' % v, {}, v)
