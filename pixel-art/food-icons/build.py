"""Emberfall food icons, 12x12, in the Midnight Bitworks style (skill: midnight-bitworks-art).
Light from the top left. Each icon is a letter grid ('.' clear, 'k' the game's ink outline); later grids are
drawn over earlier ones. Colours come from the Emberfall palette file. Run: python build.py
Writes preview.png (to look at), preview_x4.png (game size) and rows.js (paste into js/sprites.js)."""
import sys, os
sys.path.insert(0, os.path.expanduser("~/.claude/skills/midnight-bitworks-art/scripts"))
from mbart import Art, palette

P = palette("emberfall")
OUT = P["ink"]
ICONS = {}


# Rations: a bread loaf with grooves, a cheese wedge in front (two grids: loaf, then cheese on top)
B = P.ramps["crust"]
C = P.ramps["cheese"]
ICONS["f_rations"] = ({"k": OUT, "1": B[0], "2": B[1], "3": B[2], "4": B[3], "a": C[0], "b": C[1], "c": C[2]}, [
    "............",
    "............",
    "..kkkkkkk...",
    ".k4434434k..",
    "k44314314k..",
    "k33133133k..",
    "k33333332k..",
    "k22222221k..",
    ".k111111k...",
    "..kkkkkk....",
    "............",
    "............",
], [
    "............",
    "............",
    "............",
    "............",
    "............",
    "............",
    "........kk..",
    ".......kcck.",
    "......kccbck",
    "......kbabbk",
    "......kkkkkk",
    "............",
])

# Camp stew: iron pot with handles, chunky stew, two curls of steam
I = P.ramps["iron"]
S = P.ramps["stew"]
ICONS["f_stew"] = ({"k": OUT, "i": I[0], "j": I[1], "J": I[2], "o": S[0], "p": S[1], "q": S[2], "w": P["steam"], "W": P["steam_dark"], "m": P["stew_meat"]}, [
    "....w...W...",
    "...ww..ww...",
    "...W....w...",
    ".kkkkkkkkkk.",
    "kkqpqmpqoqkk",
    "kjkkkkkkkkjk",
    ".kJJjjjjjik.",
    ".kJjjjjjjik.",
    ".kjjjjjjiik.",
    "..kjiiiiik..",
    "...kkkkkk...",
    "............",
])

# Spiced sausage: one plump sausage on a gentle curve, lit top left, tied at both ends
R = P.ramps["sausage"]
ICONS["f_sausage"] = ({"k": OUT, "1": R[0], "2": R[1], "3": R[2], "4": R[3], "t": P["twine"], "s": P["spice"]}, [
    "..........t.",
    "........kkt.",
    ".......k44k.",
    "......k4432k",
    ".....k44s32k",
    "....k4433s1k",
    "...k44s3321k",
    "..k4433s21k.",
    ".k4s33221k..",
    "k43322211k..",
    "kk2211kkk...",
    "t.kkkk......",
])

# Roast boar: a meat haunch on the bone, crisp crust, bone knob at the end
M = P.ramps["roast"]
ICONS["f_boar"] = ({"k": OUT, "1": M[0], "2": M[1], "3": M[2], "4": M[3], "w": P["bone"], "W": P["bone_dark"]}, [
    "............",
    "..kkkk......",
    ".k4433k.....",
    "k443332k....",
    "k4333322k...",
    "k33332221k..",
    ".k3222211k..",
    "..k22111kwk.",
    "...kk11kwWk.",
    ".....kkkwkwk",
    "........kwWk",
    ".........kk.",
])

# Honey cake: golden sponge, honey glaze on top with two drips running down
H = P.ramps["honey"]
K = P.ramps["sponge"]
ICONS["f_cake"] = ({"k": OUT, "h": H[0], "H": H[1], "y": H[2], "w": P["honey_shine"], "c": K[0], "C": K[1], "d": K[2]}, [
    "............",
    "............",
    "...kkkkkk...",
    "..kHywwyHk..",
    ".kHyyyyyyHk.",
    ".khHHHHHHhk.",
    ".kdhddhdhck.",
    ".kdhdddCdck.",
    ".kddCdCCCck.",
    ".kCCCCCCcck.",
    "..kkkkkkkk..",
    "............",
])

ORDER = ["f_rations", "f_stew", "f_sausage", "f_boar", "f_cake"]

a = Art(12, 12, frames=len(ORDER))
for i, n in enumerate(ORDER):
    pal, *grids = ICONS[n]
    a.frame(i)
    for rows in grids:
        assert len(rows) == 12 and all(len(r) == 12 for r in rows), (n, [len(r) for r in rows])
        a.grid(rows, pal)
a.preview("preview.png", scale=12, bg=P["tile"])
a.preview("preview_x4.png", scale=4, bg=P["tile"])
a.check(P, budget=10)

with open("rows.js", "w") as f:
    for i, n in enumerate(ORDER):
        pal, *grids = ICONS[n]
        rows = ["".join(next((g[y][x] for g in reversed(grids) if g[y][x] != "."), ".") for x in range(12)) for y in range(12)]
        p = ", ".join("%s: %s" % (k, "OUT" if v == OUT else "'%s'" % v) for k, v in pal.items())
        f.write("    %s: { pal: { %s }, rows: [\n      %s] },\n" % (n, p, ", ".join("'%s'" % r for r in rows)))
