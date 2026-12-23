"""Emberfall crafting material icons, 12x12, house style (own-colour outline), like pixel-art/icons/build.py.
Owner's picks 2026-12-22: each metal tier its own icon; the other kinds one shape recoloured per zone
(Greenmarch, Drowned Fen, Frostfell, Starfall); plus Rare Essence. Shapes use ramp letters 1 (dark) .. 4 (light).
Run: python mats.py -> mats_preview.png, mats_x4.png, rows.js."""
import sys, os
sys.path.insert(0, os.path.expanduser("~/.claude/skills/midnight-bitworks-art/scripts"))
from mbart import Art, palette
P = palette("emberfall")
ICONS = {}
def icon(name, pal, shape, after=None):
    ICONS[name] = (pal, shape, after or [])
def ramp(*c):
    return dict(zip("1234", c))

# ---- metal: an ingot, each tier its own
INGOT = ['............', '............', '............', '...444444...', '..44444444..', '.3333333333.',
         '.2222222221.', '.2222222221.', '.1111111111.', '............', '............', '............']
icon("m_metal0", ramp('#3a3448', '#5b6578', '#8a94a8', '#b8c2d4'), INGOT, ['', '', '', '....w.......'] )   # iron
icon("m_metal1", ramp('#5b6578', '#94a3b8', '#d2dae8', '#f4f8ff'), INGOT, ['', '', '', '....ww......', '...w........'])   # silver
icon("m_metal2", ramp('#1f6a78', '#3aa8b8', '#8ae8e0', '#dafff6'), INGOT, ['', '', '', '....ww......', '...w........'])   # mithral
icon("m_metal3", ramp('#241638', '#43306a', '#6a52a8', '#9a86e0'), INGOT,
     ['..........y.', '.........yWy', '..........y.', '', '', '', '...W........', '', '......W.....'])   # star-iron, with starlight
for n in ("m_metal0", "m_metal1", "m_metal2", "m_metal3"):
    ICONS[n][0].update({"w": "#ffffff", "W": "#fff4c8", "y": "#ffd24a"})

# ---- the recoloured kinds: one shape, a ramp per zone
ZONES = ["Greenmarch", "Fen", "Frostfell", "Starfall"]
KIND = {
    # a stretched hide
    "leather": (['............', '.2........2.', '.23......32.', '..33333333..', '..34444433..', '.3344443332.',
                 '..34443332..', '..33333332..', '..33333332..', '.23......32.', '.2........2.', '............'],
                [('#4a2a14', '#6b4226', '#8b5a2b', '#b07a44'), ('#2e2a18', '#4a4428', '#6a6236', '#8e8650'),
                 ('#4a4a58', '#7a7a88', '#b0b0bc', '#e0e0ea'), ('#2a1838', '#4a2e5a', '#6e4884', '#9670ac')]),
    # two logs, end grain to the right
    "wood": (['............', '............', '..33333334a.', '.22222223abba', '.11111112aba.', '..1111111aa.',
              '.33333334a...', '22222223abba', '11111112aba.', '.1111111aa..', '............', '............'],
             [('#3a2414', '#5a3820', '#8a5a32', '#a8703e'), ('#22261a', '#3a4028', '#56603a', '#727c4a'),
              ('#3a3438', '#5a5458', '#8a8488', '#b0aab0'), ('#26162e', '#40284c', '#5e3c70', '#7e5490')]),
    # a cut gem
    "gem": (['............', '............', '...444443...', '..44w444433.', '.3333333332.', '..2333w322..', '...23332...',
             '....2322....', '.....22.....', '............', '............', '............'],
            [('#1a6a2a', '#2aa040', '#5ad86a', '#b0ffb8'), ('#5a1a10', '#a03a1a', '#e07a2a', '#ffc070'),
             ('#1a4a8a', '#3a7ad8', '#7ab8ff', '#d0eaff'), ('#4a1a6a', '#8a3ad8', '#c07aff', '#ecd0ff')]),
    # a bolt of cloth
    "cloth": (['............', '............', '..b44444443.', '.bab4444433.', '.bab3333332.', '.bab2222222.',
               '.bab2222221.', '..b11111111.', '............', '............', '............', '............'],
              [('#5a2a1a', '#8a4a2a', '#c07a4a', '#e8b07a'), ('#2a3a2a', '#3a5a3a', '#5a805a', '#88aa80'),
               ('#3a4a6a', '#5a6a8a', '#8aa0c0', '#c8d8ec'), ('#3a1a4a', '#5e2e78', '#8a4aa8', '#c08ad8')]),
    # a sprig of herbs
    "herb": (['............', '........34..', '...34..344..', '..344.3443..', '..3442443...', '...24.43..3.',
              '.....2.2.34.', '.344.22.344.', '..34422443..', '....2.2.....', '.....aa.....', '.....a......'],
             [('#1a4a1a', '#2a7a2a', '#4ab040', '#9ae070'), ('#2a3a18', '#4a5a20', '#7a8a30', '#b0b850'),
              ('#2a4a5a', '#3a7a8a', '#6ab0c0', '#b8e8f0'), ('#3a1a5a', '#6a3a9a', '#a06ad0', '#d8b0ff')]),
    # a fish
    "fish": (['............', '............', '............', '.1....4444..', '.11..444444.', '.12334444e4.', '.1233333333.',
              '.11..222222.', '.1....2222..', '............', '............', '............'],
             [('#2a3a5a', '#4a6a8a', '#7aa0c0', '#c0d8ec'), ('#2a3a1a', '#4a5a2a', '#7a8a4a', '#b0b880'),
              ('#3a4a6a', '#6a8aa8', '#a8c8e0', '#eaf6ff'), ('#2a1a4a', '#5a3a8a', '#9a6ad0', '#d8c0ff')]),
    # a bundle of flax, tied
    "flax": (['..4..4..4...', '..44.44.44..', '...3.3.3....', '...3.3.3....', '....333.....', '....aaa.....', '....333.....',
              '...3.3.3....', '..3..3..3...', '..2..2..2...', '............', '............'],
             [('#6a5a1a', '#9a8a2a', '#c8b84a', '#f0e08a'), ('#4a4a1a', '#6a6a2a', '#9a9a4a', '#c8c880'),
              ('#6a7a7a', '#9aaaaa', '#c8d8d8', '#f0ffff'), ('#4a3a5a', '#7a5a8a', '#a888b8', '#e0c8f0')]),
}
EXTRA = {"a": "#3a2414", "b": "#c89060", "w": "#ffffff", "e": "#1a1020"}
for kind, (shape, ramps) in KIND.items():
    shape = [r[:12].ljust(12, '.') for r in shape]
    for z, rr in enumerate(ramps):
        pal = dict(ramp(*rr), **EXTRA)
        if kind == "wood": pal.update({"a": rr[1], "b": rr[3]})
        if kind == "herb": pal.update({"a": "#5a3a1a"})
        if kind == "flax": pal.update({"a": "#8a3a1a"})
        if kind == "cloth": pal.update({"a": rr[1], "b": rr[3]})
        icon("m_%s%d" % (kind, z), pal, shape)
# ---- rare essence: a glowing mote
icon("m_essence", {"1": "#5a1a8a", "2": "#a050ff", "3": "#d8a0ff", "4": "#fff4ff"},
     ['............', '.....2......', '.....2......', '....232.....', '..2234322...', '.22344432...', '..2234322...',
      '....232.....', '.....2......', '.....2......', '............', '............'])

def draw(name):
    pal, shape, after = ICONS[name]
    a = Art(12, 12)
    assert len(shape) == 12 and all(len(r) == 12 for r in shape), (name, [len(r) for r in shape])
    a.grid(shape, pal)
    a.own_outline()
    a.grid([r.ljust(12, ".") for r in after], pal)
    return a

if __name__ == "__main__":
    ORDER = list(ICONS)
    sheet = Art(12, 12, frames=len(ORDER))
    for i, n in enumerate(ORDER):
        one = draw(n); sheet.frames[i] = one.im; sheet.derived |= one.derived
    sheet.preview("mats_preview.png", scale=8, bg=P["tile"], cols=4)
    with open("mats_rows.js", "w") as f:
        for i, n in enumerate(ORDER):
            rows, table = sheet.rows(i)
            p = ", ".join("%s: '%s'" % (k, v) for k, v in table.items())
            f.write("    %s: { pal: { %s }, rows: [\n      %s] },\n" % (n, p, ", ".join("'%s'" % r for r in rows)))
    print(len(ORDER), "icons")
