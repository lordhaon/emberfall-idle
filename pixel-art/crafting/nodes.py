"""Emberfall gathering-trip nodes, house style, drawn at game size (the scene is 256x144, ground row 126; the hero
is about 40 px tall). Owner's picks 2026-12-22: the hero stops at a node and works it; one drawing per node,
recoloured per zone (Greenmarch, Drowned Fen, Frostfell, Starfall); skinning shows tracks and a resting deer; a
find floats the material's icon up. Run: python nodes.py -> nodes_sheet.png, nodes_rows.js."""
import sys, os, math, random
sys.path.insert(0, os.path.expanduser("~/.claude/skills/midnight-bitworks-art/scripts"))
from mbart import Art, palette
P = palette("emberfall")
ZONES = ["Greenmarch", "Drowned Fen", "Frostfell", "Starfall"]
# per zone: rock, metal vein, leaf, trunk, fur, herb, water (each a ramp dark..light)
ROCK = [('#2e2a36', '#4a4452', '#6a6474', '#8e8898'), ('#26281e', '#3c3e30', '#585a46', '#767862'),
        ('#3a4250', '#5a6474', '#8a94a6', '#c4ccda'), ('#1e1628', '#322640', '#4a3a5e', '#66527e')]
VEIN = [('#5b6578', '#94a3b8', '#d2dae8'), ('#94a3b8', '#d2dae8', '#ffffff'), ('#3aa8b8', '#8ae8e0', '#dafff6'), ('#6a52a8', '#b09aff', '#fff4c8')]
LEAF = [('#1a4a1a', '#2a7a2a', '#4ab040', '#8ad860'), ('#2a3a18', '#46561e', '#6a7a2e', '#98a448'),
        ('#1a3a3a', '#2a5a52', '#4a8a7a', '#e8f4ff'), ('#2a1a48', '#4a2e78', '#7a4ab0', '#c08ae8')]
BARK = [('#3a2414', '#5a3820', '#8a5a32'), ('#26261a', '#3e3e28', '#5e5a3a'), ('#3a3438', '#5a5458', '#8a8488'), ('#26162e', '#40284c', '#5e3c70')]
FUR = [('#4a2a14', '#7a4a24', '#a8703e', '#e8d0a8'), ('#2e2a18', '#4a4428', '#6e6638', '#c8c0a0'),
       ('#5a5a68', '#8a8a98', '#c0c0cc', '#f4f4fa'), ('#2a1838', '#4a2e5a', '#6e4884', '#c8a8e0')]
HERB = [('#1a4a1a', '#2a7a2a', '#4ab040', '#9ae070'), ('#2a3a18', '#4a5a20', '#7a8a30', '#b0b850'),
        ('#2a4a5a', '#3a7a8a', '#6ab0c0', '#b8e8f0'), ('#3a1a5a', '#6a3a9a', '#a06ad0', '#d8b0ff')]
WATER = [('#1a2a4a', '#2a4a7a', '#4a7ab0', '#a8d0f0'), ('#1a2418', '#2a3a26', '#46583a', '#8a9a70'),
         ('#2a3a5a', '#4a6a8a', '#8ab0d0', '#eaf6ff'), ('#1a1438', '#2e2a5e', '#4a3a8a', '#b09aff')]
FLOWER = ['#ffd23a', '#e8d070', '#ffffff', '#ff8ae8']

def ore(z):
    a = Art(30, 22); R, V = ROCK[z], VEIN[z]
    for y in range(22):
        for x in range(30):
            dx, dy = (x - 15) / 14.5, (y - 21) / 19
            if dx * dx + dy * dy <= 1 and not (x > 20 and y < 8):
                l = -dx * 0.6 - dy * 0.8
                a.px(x, y, R[3] if l > 0.75 else R[2] if l > 0.35 else R[1] if l > -0.1 else R[0])
    for x0, y0 in [(7, 10), (14, 6), (18, 14), (10, 16), (22, 11)]:   # veins
        for i, (dx, dy) in enumerate([(0, 0), (1, 0), (1, 1), (2, 1), (3, 2)]):
            if a.get(x0 + dx, y0 + dy): a.px(x0 + dx, y0 + dy, V[1] if i % 2 else V[0])
        a.px(x0 + 1, y0, V[2])
    a.own_outline(); return a

def tree(z):
    a = Art(36, 56); L, B = LEAF[z], BARK[z]
    a.rect(15, 30, 20, 55, B[1]); a.line(15, 30, 15, 55, B[0]); a.line(19, 32, 19, 55, B[2]); a.line(20, 30, 20, 55, B[0])
    a.line(12, 55, 15, 52, B[1]); a.line(23, 55, 20, 52, B[1])
    rnd = random.Random(7)
    blobs = [(18, 14, 12), (10, 22, 9), (26, 22, 9), (18, 26, 10), (12, 11, 7), (25, 10, 7)]
    inside = lambda x, y: any(math.hypot(x - cx, y - cy) <= r for cx, cy, r in blobs)
    for y in range(36):
        for x in range(36):
            if not inside(x, y): continue
            # one light for the whole crown (upper left), darker toward the bottom and where blobs tuck under
            l = (-(x - 18) * 0.5 - (y - 18) * 0.9) / 16
            if not inside(x - 2, y - 2): l += 0.35        # rim catching the light
            if not inside(x + 1, y + 2): l -= 0.4         # underside
            a.px(x, y, L[3] if l > 0.75 else L[2] if l > 0.2 else L[1] if l > -0.45 else L[0])
    for _ in range(40):                                  # leaf clumps: a darker tick under a lighter one
        x, y = rnd.randrange(3, 33), rnd.randrange(3, 33)
        if inside(x, y) and inside(x, y + 1): a.px(x, y + 1, L[0]); a.px(x, y, L[2])
    a.own_outline(); return a

def deer(z):
    a = Art(34, 22); F = FUR[z]
    for y in range(22):
        for x in range(34):
            if ((x - 15) / 10.5) ** 2 + ((y - 15.5) / 4.8) ** 2 <= 1:
                l = -(y - 15.5) / 4.8 - (x - 15) * 0.02
                a.px(x, y, F[2] if l > 0.25 else F[1] if l > -0.55 else F[0])
    for i, (x, y) in enumerate([(22, 13), (23, 12), (23, 11), (24, 10), (24, 9), (25, 8)]):   # neck, curving up
        a.rect(x, y, x + 2, y + 1, F[2] if i > 1 else F[1])
    for y in range(4, 10):                                # head and muzzle
        for x in range(24, 32):
            if ((x - 27) / 3.2) ** 2 + ((y - 7) / 2.2) ** 2 <= 1 or (29 <= x <= 31 and 7 <= y <= 8):
                a.px(x, y, F[2] if y < 8 else F[1])
    a.px(31, 7, '#1a1020'); a.px(27, 6, '#1a1020')       # nose, eye
    a.px(24, 4, F[1]); a.px(25, 4, F[2]); a.px(24, 3, F[1])   # ear
    for x, y in [(26, 3), (26, 2), (27, 1), (25, 1), (28, 2), (29, 1)]: a.px(x, y, F[0])   # antlers
    a.rect(20, 19, 24, 20, F[1]); a.rect(6, 19, 10, 20, F[1])   # folded legs
    a.line(7, 15, 22, 15, F[1])
    for x, y in [(8, 17), (20, 17), (14, 18)]: a.px(x, y, F[3])  # pale belly
    a.px(4, 13, F[3]); a.px(5, 13, F[2])                   # tail
    a.own_outline()
    for x in (0, 3): a.px(x, 21, F[0]); a.px(x + 1, 20, F[0])   # tracks leading in
    return a

def herbs(z):
    a = Art(26, 16); H = HERB[z]; rnd = random.Random(3)
    for i in range(16):
        x0 = 3 + i * 1.3 + rnd.uniform(-1, 1); h = rnd.randint(5, 12); lean = rnd.uniform(-0.4, 0.4)
        for k in range(h):
            x, y = int(x0 + lean * k), 15 - k
            a.px(x, y, H[2] if k > h * 0.6 else H[1] if k > 2 else H[0])
        if rnd.random() < 0.5: a.px(int(x0 + lean * h), 15 - h, H[3])
        if rnd.random() < 0.3: a.px(int(x0 + lean * h), 14 - h, FLOWER[z])
    a.own_outline(); return a

def pool(z):
    a = Art(44, 14); W = WATER[z]
    for y in range(4, 14):
        for x in range(44):
            if ((x - 22) / 21) ** 2 + ((y - 10) / 4.5) ** 2 <= 1:
                a.px(x, y, W[1] if y > 8 else W[2])
    for x in range(8, 36, 7): a.line(x, 9, x + 3, 9, W[3])
    a.line(14, 11, 17, 11, W[3]); a.line(26, 12, 29, 12, W[3])
    for x, h in [(3, 8), (5, 11), (6, 7), (39, 9), (41, 12)]:            # reeds
        a.line(x, 13, x, 13 - h, LEAF[z][1]); a.px(x, 13 - h, LEAF[z][3])
    a.own_outline(); return a

NODES = {'ore': ore, 'tree': tree, 'deer': deer, 'herbs': herbs, 'pool': pool}

if __name__ == "__main__":
    from PIL import Image, ImageDraw
    K = 4
    img = Image.new('RGB', (110 + 4 * 220, 40 + 5 * (60 * K // 2 + 50)), '#120c16'); d = ImageDraw.Draw(img)
    for z, n in enumerate(ZONES): d.text((110 + z * 220, 10), n, fill='#c8b8a8')
    y = 34
    for name, fn in NODES.items():
        arts = [fn(z) for z in range(4)]
        hmax = max(ar.h for ar in arts) * K
        d.text((8, y + hmax // 2), name, fill='#f1e6d8')
        for z, ar in enumerate(arts):
            im = ar.im.resize((ar.w * K, ar.h * K), Image.NEAREST)
            gy = y + hmax - im.height
            d.rectangle([110 + z * 220 - 6, y + hmax, 110 + z * 220 + 190, y + hmax + 6], fill='#3a2a1e')
            img.paste(im, (110 + z * 220, gy), im)
        y += hmax + 30
    img = img.crop((0, 0, img.width, y))
    img.save('nodes_sheet.png')

def export(path):
    """js module: NODES[kind][zone] = { w, h, pal: {letter: '#hex'}, rows: [...] } (feet at the bottom row)"""
    import json
    out = {}
    for name, fn in NODES.items():
        out[name] = []
        for z in range(4):
            ar = fn(z); rows, table = ar.rows(0)
            out[name].append({'w': ar.w, 'h': ar.h, 'pal': table, 'rows': rows})
    with open(path, 'w', encoding='utf-8') as f:
        f.write('// Emberfall gathering-trip nodes (ore, tree, deer, herbs, pool), one per zone. Made by pixel-art/crafting/nodes.py:\n'
                '// do not edit by hand. NODES[kind][zone] = { w, h, pal, rows }, the bottom row on the ground.\n')
        f.write('export const NODES = ' + json.dumps(out, separators=(',', ':')) + ';\n')

if __name__ == "__main__" and len(sys.argv) > 1:
    export(sys.argv[1])
