"""Review sheet: each option at 384 px and at the site's 96 / 72 / 48 px."""
import sys
from PIL import Image, ImageDraw
out, *ps = sys.argv[1:]
s = Image.new("RGB", (400 * len(ps) + 16, 520), (18, 23, 56)); d = ImageDraw.Draw(s)
for k, p in enumerate(ps):
    im = Image.open(p).convert("RGB"); g = im.resize((48, 48), 0) if im.width == 192 else im; x = 16 + k * 400
    s.paste(im.resize((384, 384), 0), (x, 8)); s.paste(im.resize((96, 96), 0), (x, 404)); s.paste(im.resize((72, 72), 0), (x + 110, 404)); s.paste(im.resize((48, 48), 0), (x + 196, 404))
s.save(out)
