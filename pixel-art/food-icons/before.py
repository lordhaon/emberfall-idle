"""Renders the food icons as they are now in js/sprites.js (the 'before' for comparison)."""
import re, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", ".claude", "skills", "pixel-art-studio", "scripts"))
from pixelstudio import Sprite
src = open(os.path.join(os.path.dirname(__file__), "..", "..", "js", "sprites.js"), encoding="utf-8").read()
OUT = "#1a1020"
def load(name):
    m = re.search(name + r": \{ pal: \{([^}]*)\}, rows: \[(.*?)\] \}", src, re.S)
    pal = dict((k, v) for k, v in re.findall(r"(\w): '?(#[0-9a-f]+|OUT)'?", m.group(1)))
    pal = {k: (OUT if v == "OUT" else v) for k, v in pal.items()}
    rows = re.findall(r"'([^']*)'", m.group(2))
    return rows, pal
names = ["f_rations", "f_stew", "f_sausage", "f_boar", "f_cake", "i_potion"]
s = Sprite(12, 12)
for i, n in enumerate(names):
    if i: s.add_frame(copy=False)
    rows, pal = load(n)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal: s.px(x, y, pal[ch])
s.preview("before.png", scale=12, bg="#120c16", labels=False, cols=6)
