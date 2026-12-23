# Hero, game view (three-quarter, facing right), on hero_rig.py: the human fighter first.
# Colours from the game's own look data (js/avatar.js): human skin #e8b48a, hair #5a3a22, fighter cloth #3a5fa8,
# chain mail #a4adc0; ramps in Look B. Layers: body (skin, hair, face), cloth, armor, boots, belt, weapon, shield.
import sys
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbsprite import *
from mbrig import *
from hero_rig import hero_rig

rig = hero_rig()
V = 'SE'
def tube(n, bone, r, tones, z=0, **kw):
    rig.piece(n, bone, {}, {}, tube={'r': r, 'tones': tones}, edge=tones[0], z=z, **kw)

# body: legs in cloth trousers, boots, arms in cloth sleeves under the mail, bare hands
for s in 'LR':
    zf = -1 if s == 'L' else 1
    tube('thigh' + s, 'thigh' + s, (2.5, 2.0), 'bcCD', z=zf)
    tube('shin' + s, 'shin' + s, (2.0, 1.9), 'xyYZ', z=zf)          # boots up to the knee
    tube('foot' + s, 'foot' + s, (1.9, 1.6), 'xyYZ', z=zf)
    tube('upper' + s, 'upper' + s, (1.9, 1.6), 'nopq', z=zf * 2)    # mail sleeves
    tube('fore' + s, 'fore' + s, (1.6, 1.3), 'bcCD', z=zf * 2)
    tube('hand' + s, 'hand' + s, (1.5, 1.2), 'efgh', z=zf * 2 + 0.5)
tube('neck', 'neck', (1.3, 1.3), 'efgh')
# chain mail shirt: chest and a skirt over the hips
tube('chest', 'chest', (3.4, 4.3), 'nopq')
tube('pelvis', 'pelvis', (3.6, 3.4), 'nopq', z=0.2)
rig.piece('belt', 'pelvis', {V: ["uuuuuuuu", "uvvUvvvu"]}, {V: (4, 1)}, at='tail', rotate=False, z=1, edge='u')

# the head, drawn: three-quarter facing right; H I J hair dark to light, e f g h skin, k eye, m mouth
HEAD = ["..HIIJI.",
        ".HIJJJII",
        "HHIIJIII",
        "HHIhhhgI",
        "Hfhkhgkg",
        "Hfghhhhg",
        ".fgghmmg",
        ".ffgggg.",
        "..fff..."]
rig.piece('head', 'skull', {V: HEAD}, {V: (4, 6)}, at='joint', rotate=False, z=1.5, edge='H')

# longsword: blade along the weapon bone, crossguard and grip at the hand
rig.piece('blade', 'weapon', {}, {}, tube={'r': (1.0, 0.6), 'tones': 'GGw'}, edge='G', z=4)
rig.piece('guard', 'weapon', {V: ["...a", "..a.", ".a..", "a..."]}, {V: (2, 2)}, at='joint', rotate=False, z=4.5, edge=None)
# round shield on the far forearm, seen three-quarter: wood boards, iron rim and boss
SHIELD = ["....ssss....",
          "..ssrRRrss..",
          ".srRRrRRRrs.",
          ".sRRRrRRRrs.",
          "srRRRrRaRrrs",
          "srRRaaAaRrrs",
          "srRRaAAaRrrs",
          "srRRRaaRRrrs",
          ".srRRrRRRrs.",
          ".srRRrRRrrs.",
          "..ssrrrrss..",
          "....ssss...."]
rig.piece('shield', 'shield', {V: SHIELD}, {V: (6, 6)}, at='joint', rotate=False, z=1.0, edge='s')

def pal():
    skin = ramp(25, 16, [.5, .5, .45, .32], [.48, .66, .84, .95])
    hair = ramp(26, 14, [.6, .62, .55], [.2, .33, .48])
    cloth = ramp(222, 20, [.62, .6, .55, .45], [.22, .36, .55, .72])
    mail = ramp(225, 10, [.2, .16, .12, .06], [.38, .55, .72, .9])
    boot = ramp(24, 14, [.5, .48, .42, .35], [.14, .24, .36, .5])
    wood = ramp(28, 14, [.6, .58, .5], [.3, .45, .62])
    steel = ramp(215, 10, [.14, .1, .06], [.5, .72, .95])
    belt = ramp(20, 12, [.55, .5, .3], [.22, .36, .8])
    P = sprite_pal(look_ramp(25), extra={})
    P['O'] = '#2a2438'   # lit outline: a dark neutral, not the skin red
    P.update({'e': skin[0], 'f': skin[1], 'g': skin[2], 'h': skin[3], 'H': hair[0], 'I': hair[1], 'J': hair[2],
              'k': '#1a1020', 'm': '#9a4a3a', 'b': cloth[0], 'c': cloth[1], 'C': cloth[2], 'D': cloth[3],
              'n': mail[0], 'o': mail[1], 'p': mail[2], 'q': mail[3], 'x': boot[0], 'y': boot[1], 'Y': boot[2], 'Z': boot[3],
              's': steel[0], 'r': wood[0], 'R': wood[1], 'a': steel[1], 'A': steel[2], 'G': steel[1], 'w': steel[2],
              'u': belt[0], 'v': belt[1], 'U': '#e8c060'})
    return P

MAIL = {'o': 'n', 'p': 'o', 'q': 'p'}
def chain(f):
    """chain mail: every other pixel one shade darker, in a diagonal weave"""
    for y in range(f.h):
        for x in range(f.w):
            c = f.get(x, y)
            if c in MAIL and (x + y) % 2 == 0 and y % 2 == 0:
                f.put(x, y, MAIL[c])
    return f

# ready stance: sword up and forward, shield held out in front of the chest
IDLE = {'upperR': (0, 25, 0), 'foreR': (0, 55, 0), 'weapon': (0, -80, 0),
        'upperL': (0, 20, 0), 'foreL': (0, 35, 0),
        'thighR': (0, -14, 0), 'shinR': (0, 8, 0), 'thighL': (0, 10, 0)}
# bone signs, found by trying: arms + bend = forward; legs - bend = forward

W_, H_, OX, GROUND = 64, 56, 30, 52
def frame(pose, state=()):
    return chain(rig.render(pose, V, W_, H_, OX, GROUND - 1, state=set(state)))

if __name__ == '__main__':
    import json
    from PIL import Image, ImageDraw
    S = r'C:/Users/noahh/AppData/Local/Temp/claude/s/510658381791/scratchpad/'
    f = frame(IDLE)
    K = 6
    f.image(pal(), bg='#1c1e3e', scale=K).save(S + 'h.png')
    d = json.load(open(S + 'old_hero.json'))
    W, H = 60, 50
    img = Image.new('RGB', (W * 2 * K + K * 4, H * K + 60), '#10101c'); dr = ImageDraw.Draw(img)
    for k, (lab, ox) in enumerate([('hero now (pixelfx rig)', 0), ('new human fighter', W * K + K * 4)]):
        dr.rectangle([ox, 30, ox + W * K - 1, 30 + H * K - 1], fill='#1c1e3e'); dr.text((ox + 4, 8), lab, fill='#c8c8e0')
        dr.rectangle([ox, 30 + (H - 4) * K, ox + W * K - 1, 30 + H * K - 1], fill='#3a2a1e')
    for x, y, r, g, b in d['px']:
        X = (25 + x) * K; Y = 30 + (H - 4 + y) * K; dr.rectangle([X, Y, X + K - 1, Y + K - 1], fill=(r, g, b))
    im = f.image(pal(), bg=None, scale=K)
    img.paste(im, (W * K + K * 4 + (25 - OX) * K, 30 + (H - 4 - (GROUND - 1)) * K - K), im)
    img.save('hero_fighter.png')
