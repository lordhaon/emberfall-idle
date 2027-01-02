"""Small helpers for the 48x48 app icons, on top of mbart. Hard pixels only."""
import sys; sys.path.insert(0, r"C:/Users/noahh/.claude/skills/midnight-bitworks-art/scripts")
from mbart import Art, palette, rng, blend, hexof, rgba
from PIL import Image, ImageDraw
N = 48

class Icon(Art):
    def __init__(s): super().__init__(N, N)
    def mask(s, pts):
        m = Image.new("1", (N, N)); ImageDraw.Draw(m).polygon(pts, fill=1, outline=1); return m
    def poly(s, pts, c, only=None):
        m = s.mask(pts).load()
        for y in range(N):
            for x in range(N):
                if m[x, y]: s.px(x, y, c, only)
        return s
    def spans(s, y0, rows, c, only=None):
        """rows = [(x0, x1), ...] one per line from y0 down: hand-set widths."""
        for i, r in enumerate(rows):
            if r: s.rect(r[0], y0 + i, r[1], y0 + i, c, only=only)
        return s
    def onto(s, back):
        """Paste this drawing over a background icon."""
        back.im.alpha_composite(s.im); return back

def bands(a, cols):
    """cols = [(y_from, colour)]: flat sky bands with a broken, hand-stepped join."""
    for k, (y, c) in enumerate(cols):
        end = cols[k + 1][0] if k + 1 < len(cols) else N
        a.rect(0, y, N - 1, end - 1, c)
