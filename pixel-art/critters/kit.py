# Shared drawing kit for the critter sprites: lit ellipses, frames, export. House style: own-colour outline,
# light from the upper left, crisp bands (no dithered gradients), facing LEFT toward the hero.
import sys, math, json
sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbart import Art, blend, rng

def band(ramp, nx, ny, bias=0.0):
    """Pick a step of ramp (dark..light) by how much a surface faces the light (up-left)."""
    z = math.sqrt(max(0.0, 1 - nx * nx - ny * ny))
    l = -0.42 * nx - 0.6 * ny + 0.66 * z + bias
    n = len(ramp)
    cuts = [0.82, 0.55, 0.25, -0.05][:n - 1]
    for i, c in enumerate(cuts):
        if l > c:
            return ramp[n - 1 - i]
    return ramp[0]

def blob(a, cx, cy, rx, ry, ramp, bias=0.0, only_below=None):
    """A lit ellipse (solid, banded)."""
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            if dx * dx + dy * dy <= 1.0:
                if only_below is not None and y < only_below:
                    continue
                a.px(x, y, band(ramp, dx * 0.95, dy * 0.95, bias))

def flat(a, cx, cy, rx, ry, c):
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            if dx * dx + dy * dy <= 1.0:
                a.px(x, y, c)

class Sheet:
    """All of one critter's frames on a fixed canvas; (ox, oy) is the floor point under it."""
    def __init__(self, name, w, h, ox, oy):
        self.name, self.w, self.h, self.ox, self.oy = name, w, h, ox, oy
        self.anims = {}      # name -> {'ms': [...], 'arts': [Art], 'hit': i, 'glow': [...]}
    def frame(self):
        return Art(self.w, self.h)
    def add(self, anim, art, ms, glow=None, hit=False, outline=True):
        A = self.anims.setdefault(anim, {'ms': [], 'arts': [], 'hit': None, 'glow': []})
        if outline: art.own_outline()
        A['arts'].append(art); A['ms'].append(ms); A['glow'].append(glow)
        if hit: A['hit'] = len(A['arts']) - 1
    def export(self, names=None):
        names = dict(names or {})
        out = {'w': self.w, 'h': self.h, 'ox': self.ox, 'oy': self.oy, 'anims': {}}
        for k, A in self.anims.items():
            frames = []
            for art in A['arts']:
                rows, table = art.rows(0, names)
                names = {h: l for l, h in table.items()}
                frames.append(rows)
            out['anims'][k] = {'ms': A['ms'], 'frames': frames, 'hit': A['hit'], 'glow': A['glow']}
        out['pal'] = {v: k for k, v in names.items()}
        return out, names
    def preview(self, path, scale=4, bg="#1a1420"):
        from PIL import Image
        rows = []
        for k, A in self.anims.items():
            ims = [art.im.copy() for art in A['arts']]
            row = Image.new('RGBA', (len(ims) * (self.w + 2) * scale, self.h * scale), bg)
            for i, im in enumerate(ims):
                b = Image.new('RGBA', (self.w, self.h), bg); b.alpha_composite(im)
                # the floor line
                for x in range(self.w): 
                    if b.getpixel((x, self.oy))[3] and b.getpixel((x, self.oy))[:3] == Image.new('RGB',(1,1),bg).getpixel((0,0)): b.putpixel((x, self.oy), (60, 50, 70, 255))
                row.paste(b.resize((self.w * scale, self.h * scale), 0), (i * (self.w + 2) * scale, 0))
            rows.append(row)
        W = max(r.width for r in rows); H = sum(r.height + 8 for r in rows)
        s = Image.new('RGBA', (W, H), (70, 66, 80, 255)); y = 0
        for r in rows: s.paste(r, (0, y)); y += r.height + 8
        s.save(path)

def tri(a, p, q, r, c):
    """A filled triangle (pixel centres inside)."""
    xs, ys = [p[0], q[0], r[0]], [p[1], q[1], r[1]]
    def side(ax, ay, bx, by, x, y): return (bx - ax) * (y - ay) - (by - ay) * (x - ax)
    for y in range(int(min(ys)) - 1, int(max(ys)) + 2):
        for x in range(int(min(xs)) - 1, int(max(xs)) + 2):
            px, py = x + 0.5, y + 0.5
            d1, d2, d3 = side(*p, *q, px, py), side(*q, *r, px, py), side(*r, *p, px, py)
            if (d1 >= 0 and d2 >= 0 and d3 >= 0) or (d1 <= 0 and d2 <= 0 and d3 <= 0):
                a.px(x, y, c)
