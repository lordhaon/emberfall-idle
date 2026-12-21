# Draws the launcher icon (192x192) from the Fighter sprite in ../js/sprites.js, on an ember-sky background.
import re
from PIL import Image, ImageDraw

src = open('../js/sprites.js', encoding='utf-8').read()
block = src[src.index('fighter: {'):src.index('rogue: {')]
pal = dict(re.findall(r"(\w): '(#[0-9a-fA-F]{6})'", block.split('rows:')[0]))
pal['k'] = '#1a1020'
rows = re.findall(r"'([^']{16})'", block.split('rows:')[1])

size, scale = 192, 9
img = Image.new('RGBA', (size, size))
d = ImageDraw.Draw(img)
bands = ['#1d1530', '#3d1f3f', '#7a3040', '#c4583a', '#e07a3a']
for i, c in enumerate(bands):
    d.rectangle([0, i * size // len(bands), size, (i + 1) * size // len(bands)], fill=c)
d.rectangle([0, 158, size, size], fill='#3a2418')
d.rectangle([0, 158, size, 162], fill='#6b4426')
ox, oy = (size - 16 * scale) // 2 + 4, 160 - 16 * scale
for y, row in enumerate(rows):
    for x, ch in enumerate(row):
        if ch in pal:
            d.rectangle([ox + x * scale, oy + y * scale, ox + (x + 1) * scale - 1, oy + (y + 1) * scale - 1], fill=pal[ch])
img.save('res/mipmap-xxxhdpi/ic_launcher.png')
print('icon ok,', len(rows), 'rows')
