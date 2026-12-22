"""Emberfall item + food icons, 12x12, Midnight Bitworks style with the house own-colour outline.
Each icon: a palette, a SHAPE grid with no outline ('.' clear), then own_outline(), then hand-tuned
pixels (TUNE) and details drawn after the outline so they stay thin (AFTER).
Run: python build.py -> preview.png, preview_x4.png, before_after.png, rows.js (paste into js/sprites.js)."""
import sys, os, re
sys.path.insert(0, os.path.expanduser("~/.claude/skills/midnight-bitworks-art/scripts"))
from mbart import Art, palette, compare

P = palette("emberfall")
ICONS = {}   # name: (pal, shape, after, tune)

def icon(name, pal, shape, after=None, tune=None):
    ICONS[name] = (pal, shape, after or [], tune or {})

# ---------------- food
icon("f_rations", {"1": "#78290f", "2": "#a15b27", "3": "#cb9b52", "4": "#f4df96", "a": "#90520c", "b": "#f0c040", "c": "#fcf596"}, [
    '............', '............', '............', '..4434434...', '.44314314...', '.33133133...',
    '.33333333...', '.2222222cc..', '..11111ccbc.', '.......babb.', '............', '............'])
icon("f_stew", {"i": "#28293e", "j": "#4a5068", "J": "#bdcae1", "o": "#820d00", "p": "#d8642a", "q": "#f7c88a", "m": "#7a4028", "w": "#dfe8f0", "W": "#9aa8bc"}, [
    '............', '............', '............', '............', '..qpqmpqoq..', '.jJJJJJJJjj.',
    '..Jjjjjjji..', '..Jjjjjjji..', '..jjjjjjii..', '...jiiiii...', '............', '............'],
    after=['....w...W...', '...ww..ww...', '...W....w...'])
icon("f_sausage", {"1": "#73040b", "2": "#982819", "3": "#be6641", "4": "#e3b083", "s": "#5a2010", "t": "#e8dcc0"}, [
    '............', '............', '........44..', '.......4432.', '......44s32.', '.....4433s1.',
    '....44s3321.', '...4433s21..', '..4s33221...', '.43322211...', '..2211......', '............'],
    after=['..........t.', '..........t.', '', '', '', '', '', '', '', '', '', 't...........'])
icon("f_boar", {"1": "#5c0604", "2": "#8c3218", "3": "#bb7541", "4": "#ebc588", "w": "#f4f0e0", "W": "#c8bca8"}, [
    '............', '............', '..4433......', '.443332.....', '.4333322....', '.33332221...',
    '..3222211...', '...221111w..', '.....111wW..', '........wWw.', '.........wW.', '............'])
icon("f_cake", {"h": "#904200", "H": "#f0b020", "y": "#fcf384", "w": "#fff3c0", "c": "#823923", "C": "#d8945a", "d": "#f7dfa8"}, [
    '............', '............', '............', '...HywwyH...', '..HyyyyyyH..', '..hHHHHHHh..',
    '..dhddhdhc..', '..dhdddCdc..', '..ddCdCCCc..', '..CCCCCCcc..', '............', '............'])
# ---------------- potion
icon("i_potion", {"w": "#dfe8f0", "r": "#e8433a", "R": "#ff8a7a", "n": "#8b5a2b"}, [
    '............', '.....nn.....', '.....ww.....', '....wrrw....', '...wRRrrw...', '...rRrrrr...',
    '...rrrrrr...', '...rrrrrr...', '....rrrr....', '............', '............', '............'])
# ---------------- gear
STEEL = {"S": "#e2e8f0", "s": "#94a3b8", "d": "#5b6578"}
icon("i_weapon", {"w": "#f1f5ff", "s": "#9aa4b8", "g": "#e0a030", "n": "#6b4226"}, [
    '............', '.........ws.', '........ws..', '.......ws...', '......ws....', '...g.ws.....',
    '....gs......', '...n.g......', '..n.........', '.g..........', '............', '............'])
icon("i_helm", dict(STEEL, r="#d8432c"), [
    '.....rr.....', '....rr......', '...SSssss...', '..SSsssssd..', '..Sssssssd..', '..Sssssssd..',
    '..Sddddddd..', '..sdd..dds..', '..sd....ds..', '..dd....dd..', '............', '............'])
icon("i_armor", dict(STEEL, g="#e0a030"), [
    '............', '............', '.Ssd....sds.', '.Ssssssssss.', '...sSssssd..', '...sSsgssd..',
    '...sSssssd..', '...sSssssd..', '...sssssss..', '...dddddd...', '............', '............'])
icon("i_boots", {"n": "#8b5a2b", "N": "#5a3a1a", "g": "#e0a030"}, [
    '............', '............', '...nn.......', '...nn.......', '...nn.......', '...gn.......',
    '...nn.......', '...nnn......', '...nnnnn....', '...NNNNNN...', '............', '............'])
icon("i_gloves", STEEL, [
    '............', '............', '..Ss.Ss.....', '..SssSss....', '..SssssssS..', '..Ssssssss..',
    '..Sssssss...', '...ssssss...', '...ddddd....', '...SSSSS....', '............', '............'])
icon("i_legs", STEEL, [
    '............', '...Ss...Ss..', '...Ss...Ss..', '...Sd...Sd..', '...Ss...Ss..', '...Ss...Ss..',
    '...Ss...Ss..', '...Sd...Sd..', '..Sss..Sss..', '............', '............', '............'])
icon("i_shirt", {"w": "#e8dcc0", "W": "#b8a888"}, [
    '............', '............', '...ww..wW...', '..wwwwwwwW..', '.wwwwwwwwwW.', '.w.wwwwwW.W.',
    '....wwwW....', '....wwwW....', '....wwwW....', '....wwWW....', '............', '............'])
icon("i_pants", {"n": "#5a6a8a", "N": "#3a4a6a"}, [
    '............', '............', '...NNNNNN...', '...nnnnnN...', '...nn..nN...', '...n....N...',
    '...n....N...', '...n....N...', '...N....N...', '............', '............', '............'])
GOLD = {"y": "#ffd23a", "Y": "#c99a1a"}
icon("i_ring", dict(GOLD, r="#e8433a", R="#ff8a7a"), [
    '............', '............', '.....Rr.....', '.....rr.....', '....yYYy....', '...y....Y...',
    '...y....Y...', '...y....Y...', '....yYYY....', '............', '............', '............'])
icon("i_amulet", dict(GOLD, b="#3aa0e8", B="#8ad0ff"), [
    '............', '............', '............', '............', '............', '.....yy.....',
    '....yBbY....', '....ybbY....', '.....YY.....', '............', '............', '............'],
    after=['.Y........Y.', '.Y........Y.', '..Y......Y..', '...Y....Y...', '....Y..Y....'])
icon("i_earring", dict(GOLD, b="#3aa0e8", B="#8ad0ff"), [
    '............', '............', '............', '.....yy.....', '....y..y....', '...y....Y...',
    '...y....Y...', '....Y..Y....', '.....bB.....', '.....bb.....', '............', '............'],
    after=['.....Y......', '.....Y......'])

# pass 2: the outline fills small holes; open them again (None = clear), keeping a 1px edge inside
def hole(name, cells):
    ICONS[name][3].update({c: None for c in cells})
hole("i_ring", [(5, 5), (6, 5), (5, 6), (6, 6), (5, 7), (6, 7)])
hole("i_earring", [(5, 5), (6, 5), (5, 6), (6, 6)])
hole("i_helm", [(5, 8), (6, 8), (5, 9), (6, 9)])
hole("i_pants", [(5, 6), (6, 6), (5, 7), (6, 7), (5, 8), (6, 8), (5, 9), (6, 9)])

ORDER = list(ICONS)

def draw(name):
    pal, shape, after, tune = ICONS[name]
    a = Art(12, 12)
    assert len(shape) == 12 and all(len(r) == 12 for r in shape), name
    a.grid(shape, pal)
    a.own_outline()
    a.grid([r.ljust(12, ".") for r in after], pal)
    for (x, y), c in tune.items():
        a.px(x, y, c)
    return a

sheet = Art(12, 12, frames=len(ORDER))
for i, n in enumerate(ORDER):
    one = draw(n)
    sheet.frames[i] = one.im
    sheet.derived |= one.derived
sheet.preview("preview.png", scale=10, bg=P["tile"], cols=9)
sheet.preview("preview_x4.png", scale=4, bg=P["tile"], cols=17)
sheet.check(P, budget=12)

# before: the icons as they are in the game now
src = open(os.path.join("..", "..", "js", "sprites.js"), encoding="utf-8").read()
def old(name):
    m = re.search(name + r": \{ pal: \{([^}]*)\}, rows: \[(.*?)\] \}", src, re.S)
    if not m:
        return None
    pal = {k: (P["ink"] if v == "OUT" else v) for k, v in re.findall(r"(\w): '?(#[0-9a-fA-F]+|OUT)'?", m.group(1))}
    return Art(12, 12).grid(re.findall(r"'([^']*)'", m.group(2)), pal)
before = Art(12, 12, frames=len(ORDER))
for i, n in enumerate(ORDER):
    o = old(n)
    if o:
        before.frames[i] = o.im
before.preview("before_x4.png", scale=4, bg=P["tile"], cols=17)
compare("before_after.png", ["before_x4.png", "preview_x4.png"], ["before", "after"])

with open("rows.js", "w") as f:
    for i, n in enumerate(ORDER):
        rows, table = sheet.rows(i)
        p = ", ".join("%s: '%s'" % (k, v) for k, v in table.items())
        f.write("    %s: { pal: { %s }, rows: [\n      %s] },\n" % (n, p, ", ".join("'%s'" % r for r in rows)))
