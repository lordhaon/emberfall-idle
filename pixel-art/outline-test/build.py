"""Outline test: the same Emberfall icons three ways, at game size on the bag tile.
A ink outline (now) / B no outline / C outline in a darker shade of the icon's own colour."""
import sys, os, re
sys.path.insert(0, os.path.expanduser("~/.claude/skills/midnight-bitworks-art/scripts"))
from mbart import Art, palette, blend, rgba, hexof
from PIL import Image, ImageDraw

P = palette("emberfall")
src = open(os.path.join("..", "..", "js", "sprites.js"), encoding="utf-8").read()
NAMES = ["f_rations", "f_stew", "f_sausage", "f_boar", "f_cake", "i_potion", "i_helm", "i_armor", "i_ring", "i_amulet", "i_boots", "i_weapon"]

def load(name):
    m = re.search(name + r": \{ (?:sym: true, )?pal: \{([^}]*)\}, rows: \[(.*?)\] \}", src, re.S)
    pal = {k: (P["ink"] if v == "OUT" else v) for k, v in re.findall(r"(\w): '?(#[0-9a-fA-F]+|OUT)'?", m.group(1))}
    return re.findall(r"'([^']*)'", m.group(2)), pal

def variant(rows, pal, mode):
    a = Art(12, 12).grid(rows, pal)
    if mode == "A":
        return a
    im = a.im.load(); ink = rgba(P["ink"])
    edge = lambda x, y: any(not (0 <= x + dx < 12 and 0 <= y + dy < 12) or im[x + dx, y + dy][3] == 0 for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)))
    ring = [(x, y) for y in range(12) for x in range(12) if im[x, y][:4] == ink and edge(x, y)]
    for x, y in ring:
        if mode == "B":
            a.px(x, y, None if False else (0, 0, 0, 0))
        else:   # C: the darkest-looking neighbouring colour, darkened a bit more
            nb = [im[x + dx, y + dy] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1))
                  if 0 <= x + dx < 12 and 0 <= y + dy < 12 and im[x + dx, y + dy][3] and im[x + dx, y + dy][:4] != ink]
            if nb:
                d = min(nb, key=lambda c: c[0] * 30 + c[1] * 59 + c[2] * 11)
                a.px(x, y, blend(hexof(d), "#1a1030", 0.45))
    return a

# game-size mock: bag tiles (54 px, 2 px border like the game), icon at 4x, dark plum tile
T, S = 54, 4
rows_out = []
for mode, label in (("A", "A  ink outline (now)"), ("B", "B  no outline"), ("C", "C  own-colour outline")):
    row = Image.new("RGB", (len(NAMES) * (T + 6) + 6, T + 12), (30, 22, 36))
    d = ImageDraw.Draw(row)
    for i, n in enumerate(NAMES):
        rows, pal = load(n)
        a = variant(rows, pal, mode)
        x0 = 6 + i * (T + 6)
        border = (74, 122, 216) if n.startswith("f_") or n == "i_potion" else (110, 90, 120)
        d.rounded_rectangle([x0, 6, x0 + T - 1, 6 + T - 1], 5, fill=(18, 12, 22), outline=border, width=2)
        icon = a.im.resize((12 * S, 12 * S), Image.NEAREST)
        row.paste(icon, (x0 + (T - 12 * S) // 2, 6 + (T - 12 * S) // 2), icon)
    path = "row_%s.png" % mode
    row.save(path); rows_out.append((path, label))
    a.check(P, quiet=True)

# also big (10x) for a close look at three icons
big = []
for mode in "ABC":
    a = Art(12, 12, frames=4)
    for i, n in enumerate(["f_boar", "f_stew", "i_helm", "i_potion"]):
        a.frame(i); r, p = load(n); a.frames[i] = variant(r, p, mode).im
    big.append(a.preview("big_%s.png" % mode, scale=10, bg=P["tile"], cols=4))

from mbart import compare
compare("compare_game_size.png", [p for p, _ in rows_out], [l for _, l in rows_out])
compare("compare_close.png", big, ["A  ink (now)", "B  none", "C  own colour"])
print("ok")
