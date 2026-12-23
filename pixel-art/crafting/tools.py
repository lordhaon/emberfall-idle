"""Emberfall tool icons + the Smithy anvil, 12x12, house style (own-colour outline). Owner's picks 2026-12-22:
one icon per tool (Plain / Fine / Masterwork shown by a frame colour in the page, not in the drawing).
Drawn with lines and pixels, then outlined. Run: python tools.py -> tools_preview.png, tools_rows.js."""
import sys, os
sys.path.insert(0, os.path.expanduser("~/.claude/skills/midnight-bitworks-art/scripts"))
from mbart import Art, palette
P = palette("emberfall")
S1, S2, S3, S4 = '#3a3448', '#5b6578', '#94a3b8', '#e2e8f0'
W1, W2, W3 = '#4a2a14', '#8a5a32', '#b07a44'
L1, L2 = '#5a3a1a', '#8b5a2b'
G1, G2 = '#e0a030', '#ffd23a'
ICONS = {}
def tool(fn):
    ICONS[fn.__name__] = fn
    return fn
def pts(a, cells, c):
    for x, y in cells: a.px(x, y, c)

@tool
def t_smith(a):          # hammer over tongs
    a.line(1, 2, 8, 9, S1); a.line(2, 1, 9, 8, S1); pts(a, [(1, 1), (0, 2), (2, 0)], S2)   # tongs, dark behind
    a.line(2, 10, 7, 5, W2); a.line(3, 10, 7, 6, W1)                                    # handle
    a.rect(6, 2, 9, 3, S3); a.rect(5, 3, 10, 4, S3); a.line(6, 2, 9, 2, S4); pts(a, [(5, 4), (10, 4)], S2)
@tool
def t_leather(a):        # a rounded leather swatch with a stitched edge, and a needle and thread
    for y, (x0, x1) in zip(range(3, 11), [(2, 6), (1, 7), (1, 7), (1, 7), (1, 7), (1, 7), (1, 7), (2, 6)]):
        a.line(x0, y, x1, y, L2)
    a.line(2, 4, 5, 4, '#b07a44'); a.line(2, 5, 2, 7, '#b07a44'); a.line(3, 10, 6, 10, L1); a.line(7, 6, 7, 9, L1)
    for x, y in [(3, 5), (5, 5), (6, 7), (6, 9), (4, 9), (2, 8)]: a.px(x, y, '#e8dcc0')
    a.line(10, 1, 10, 7, S4); a.px(10, 0, S3); a.px(10, 8, S3)
    for x, y in [(9, 2), (8, 3), (8, 4), (9, 5)]: a.px(x, y, '#d8432c')
@tool
def t_wood(a):           # carving chisel and a curl of wood
    a.line(1, 10, 5, 6, W2); a.line(2, 10, 5, 7, W1)                                  # handle
    a.line(6, 5, 9, 2, S3); a.line(6, 6, 10, 2, S2); pts(a, [(10, 1), (9, 1)], S4)
    pts(a, [(8, 8), (9, 8), (10, 9), (9, 10), (8, 10), (7, 9)], W3); pts(a, [(8, 9)], W2)
@tool
def t_jewel(a):          # a loupe and a gem
    for x, y in [(2, 2), (3, 1), (4, 1), (5, 1), (6, 2), (7, 3), (7, 4), (7, 5), (6, 6), (5, 7), (4, 7), (3, 7), (2, 6), (1, 5), (1, 4), (1, 3)]:
        a.px(x, y, G1)
    a.rect(2, 3, 6, 5, '#8ad0ff'); a.rect(3, 2, 5, 6, '#8ad0ff'); pts(a, [(3, 3), (4, 2)], '#ffffff')
    a.line(7, 7, 10, 10, W2)
    pts(a, [(8, 2), (9, 2), (10, 3), (9, 4), (8, 3), (9, 3)], '#e8433a'); a.px(9, 2, '#ff8a7a')
@tool
def t_weave(a):          # a shuttle with thread
    a.line(1, 8, 10, 3, W2); a.line(2, 8, 10, 4, W3); a.line(1, 9, 9, 5, W1)
    pts(a, [(5, 6), (6, 5), (5, 5)], '#d8432c'); pts(a, [(6, 6)], '#ff8a7a')
    a.line(1, 3, 4, 2, '#e8dcc0'); a.line(4, 2, 6, 4, '#e8dcc0')
@tool
def t_alch(a):           # a round flask, bubbling
    a.rect(5, 1, 6, 3, '#dfe8f0'); a.px(5, 0, W2); a.px(6, 0, W2)
    for y, (x0, x1) in zip(range(4, 11), [(3, 8), (2, 9), (2, 9), (2, 9), (2, 9), (3, 8), (4, 7)]):
        a.line(x0, y, x1, y, '#6ee07a' if y >= 6 else '#dfe8f0')
    pts(a, [(3, 6), (3, 7)], '#b8ffb0'); pts(a, [(7, 8), (8, 7), (6, 9)], '#3aa04a'); pts(a, [(3, 4), (4, 5)], '#ffffff')
@tool
def t_herb(a):           # mortar and pestle with a leaf
    for y, (x0, x1) in zip(range(6, 11), [(1, 9), (1, 9), (2, 8), (3, 7), (4, 6)]):
        a.line(x0, y, x1, y, S3 if y == 6 else S2)
    a.line(2, 7, 8, 7, S1)
    a.line(6, 6, 9, 1, '#c8bca8'); a.px(9, 0, '#f4f0e0')
    pts(a, [(2, 4), (3, 3), (3, 4), (4, 3), (4, 2), (5, 2)], '#4ab040'); pts(a, [(3, 5)], '#2a7a2a')
@tool
def t_cook(a):           # a frying pan with an egg
    for y, (x0, x1) in zip(range(3, 10), [(2, 6), (1, 7), (0, 8), (0, 8), (0, 8), (1, 7), (2, 6)]):
        a.line(x0, y, x1, y, S1)
    for x, y in [(2, 3), (3, 3), (4, 3), (1, 4), (0, 5)]: a.px(x, y, S3)
    for x, y in [(8, 7), (7, 8), (6, 9), (5, 9)]: a.px(x, y, S2)
    a.rect(2, 5, 5, 7, '#f4f0e0'); a.px(1, 6, '#f4f0e0'); a.px(6, 6, '#f4f0e0'); a.px(3, 4, '#f4f0e0')
    a.rect(3, 5, 4, 6, '#ffd23a'); a.px(3, 5, '#fff3c0')
    a.line(9, 5, 11, 4, W1); a.line(9, 6, 11, 5, W2)
@tool
def t_pick(a):           # pickaxe
    a.line(2, 10, 8, 4, W2); a.line(3, 10, 8, 5, W1)
    a.line(3, 3, 6, 2, S3); a.line(6, 2, 8, 3, S4); a.line(8, 3, 10, 5, S3); a.line(10, 5, 11, 8, S3)
    pts(a, [(2, 4), (4, 3), (9, 5), (10, 6)], S2)
@tool
def t_axe(a):            # woodaxe
    a.line(2, 10, 8, 4, W2); a.line(3, 10, 8, 5, W1)
    a.rect(6, 1, 8, 4, S3); a.line(9, 1, 9, 6, S4); a.line(10, 2, 10, 5, S4); pts(a, [(6, 4), (7, 4)], S2)
@tool
def t_knife(a):          # skinning knife: short, wide, curved
    a.line(1, 10, 3, 8, W2); a.line(2, 10, 3, 9, W1); pts(a, [(4, 7), (3, 7), (4, 8)], G1)
    for x, y in [(5, 6), (6, 5), (7, 4), (8, 3), (9, 3), (10, 3), (10, 2), (5, 7), (6, 7), (7, 6), (8, 5), (9, 4)]:
        a.px(x, y, S3)
    for x, y in [(6, 6), (7, 5), (8, 4)]: a.px(x, y, S4)
    for x, y in [(6, 8), (7, 7), (8, 6), (9, 5), (10, 4)]: a.px(x, y, S2)
@tool
def t_sickle(a):         # sickle
    a.line(2, 10, 4, 8, W2); a.line(3, 10, 4, 9, W1)
    for x, y in [(5, 7), (6, 6), (7, 5), (8, 4), (8, 3), (8, 2), (7, 1), (6, 1), (5, 1), (4, 2)]:
        a.px(x, y, S3)
    pts(a, [(9, 3), (9, 4), (9, 2), (8, 1), (7, 0)], S4)
@tool
def t_rod(a):            # fishing rod, line and hook
    a.line(1, 11, 9, 1, W2); a.line(1, 10, 2, 9, W1); pts(a, [(3, 9), (4, 8)], '#d8432c')
    a.line(10, 1, 10, 7, '#e8dcc0'); pts(a, [(10, 8), (9, 9), (10, 9)], S3)
@tool
def s_smithy(a):         # anvil and hammer
    a.line(1, 5, 9, 5, S3); a.line(0, 6, 10, 6, S2); a.line(2, 4, 8, 4, S4)
    a.rect(4, 7, 7, 8, S1); a.rect(2, 9, 9, 10, S2); a.line(2, 9, 9, 9, S3)
    a.line(6, 2, 10, 0, W2); a.rect(9, 0, 11, 2, S3); a.px(11, 0, S4)

def draw(name):
    a = Art(12, 12)
    ICONS[name](a)
    a.own_outline()
    return a

if __name__ == "__main__":
    ORDER = list(ICONS)
    sheet = Art(12, 12, frames=len(ORDER))
    for i, n in enumerate(ORDER):
        one = draw(n); sheet.frames[i] = one.im; sheet.derived |= one.derived
    sheet.preview("tools_preview.png", scale=8, bg=P["tile"], cols=7)
    with open("tools_rows.js", "w") as f:
        for i, n in enumerate(ORDER):
            rows, table = sheet.rows(i)
            p = ", ".join("%s: '%s'" % (k, v) for k, v in table.items())
            f.write("    %s: { pal: { %s }, rows: [\n      %s] },\n" % (n, p, ", ".join("'%s'" % r for r in rows)))
    print(len(ORDER))
