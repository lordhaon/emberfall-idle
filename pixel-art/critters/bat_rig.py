# Vampire bat skeleton (mbrig). Owner's picks 2026-12-22: mean vampire bat (lean body, fangs, ragged wings,
# red eyes), purple-grey; attacks: swoop-bite (played) + screech (drawn); death: spins down to the floor.
# The root sits on the hover point (the scene flies the bat 30 px above the floor). Wings: arm, forearm and
# three fingers, with skin (web pieces) stretched between them. Units are game pixels; X forward, Y up,
# Z the bat's left. Every number is a pick: change freely.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbrig import *

FACE = -65        # the body turned this much toward the camera, so the wings show in the side view

def bat_rig():
    r = Rig('bat')
    r.bone('body', None, at=(-5, 0, 0), vec=(10, 0, 0), rest=(FACE, 5, 0), r=(5.2, 4.6))
    r.bone('head', 'body', at='tail', vec=(5, 0, 0), rest=(0, -5, 0), r=(4.3, 4.3))
    r.bone('jaw', 'head', at=(1, -1.6, 0), vec=(4, 0, 0), rest=(0, 0, 0), r=(1.2, 2))
    r.bone('earL', 'head', at=(0.5, 2.8, 2.4), vec=(6.5, 0, 0), rest=(20, 100, 0), r=1.9, mirror=True)
    r.bone('eyeL', 'head', at=(3.5, 0.8, 1.8), vec=(0, 0.8, 0), r=0.8, mirror=True)
    r.bone('armL', 'body', at=(8, 1.5, 3.4), vec=(7, 0, 0), rest=(75, 15, 0), r=1.2, mirror=True)
    r.bone('forearmL', 'armL', at='tail', vec=(10, 0, 0), rest=(25, -5, 0), r=1.0, mirror=True)
    r.bone('f1L', 'forearmL', at='tail', vec=(12, 0, 0), rest=(-60, 12, 0), r=0.6, mirror=True)
    r.bone('f2L', 'forearmL', at='tail', vec=(14, 0, 0), rest=(5, -8, 0), r=0.6, mirror=True)
    r.bone('f3L', 'forearmL', at='tail', vec=(12, 0, 0), rest=(70, -20, 0), r=0.6, mirror=True)
    r.bone('legL', 'body', at=(0.5, -1.5, 1.6), vec=(5, 0, 0), rest=(10, -175, 0), r=0.9, mirror=True)
    return r

def wings(rig, tones='sdm'):
    """The wing skin, three panels a side, plus the arm and finger bones on top as thin tubes."""
    for s in 'LR':
        rig.piece('web1' + s, 'f1' + s, {}, {}, web={'at': [('forearm' + s, 'tail'), ('f1' + s, 'tail'), ('f2' + s, 'tail')], 'tones': tones, 'notch': {1: 0.35}}, z=-0.2)
        rig.piece('web2' + s, 'f2' + s, {}, {}, web={'at': [('forearm' + s, 'tail'), ('f2' + s, 'tail'), ('f3' + s, 'tail')], 'tones': tones, 'notch': {1: 0.35}}, z=-0.2)
        rig.piece('web3' + s, 'forearm' + s, {}, {}, web={'at': [('arm' + s, 'joint'), ('forearm' + s, 'tail'), ('f3' + s, 'tail'), ('leg' + s, 'tail'), ('body', 'joint')], 'tones': tones, 'notch': {2: 0.3}}, z=-0.3)
        for b in ('arm', 'forearm', 'f1', 'f2', 'f3'):
            rad = rig.bones[b + s].r
            rig.piece('bone_' + b + s, b + s, {}, {}, tube={'r': (rad, rad * 0.8), 'tones': 'sdm'}, z=0.1, group='wing' + s, edge=None)

if __name__ == '__main__':
    from mbsprite import *
    r = bat_rig()
    r.guide('bat_rig_guide.png', {}, scale=4, size=(72, 56), ground=30, title='bat skeleton, rest pose')
