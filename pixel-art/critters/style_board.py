# Style board: the same hand-drawn slime in three candidate house looks, on the game's night sky.
import colorsys
from PIL import Image, ImageDraw
import slime as S

def hsb(h, s, b):
    r, g, bb = colorsys.hsv_to_rgb((h % 360) / 360, max(0, min(1, s)), max(0, min(1, b)))
    return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(bb * 255))

def toward(h, target, deg):
    d = (target - h + 540) % 360 - 180
    return h + max(-abs(d), min(abs(d), deg if d > 0 else -deg))

def ramp(h, shift, sats, bris):
    """6 steps dark..light. Darker steps lean toward violet (260), lighter toward warm yellow (55):
    Slynyrd-style hue shifting, saturation peaking in the middle, brightness rising."""
    out = []
    for i, (s, b) in enumerate(zip(sats, bris)):
        k = i - 2.5
        hh = toward(h, 260, -k * shift) if k < 0 else toward(h, 55, k * shift)
        out.append(hsb(hh, s, b))
    return out

LOOKS = {
    'A  Cute + dark outline': dict(
        ramp=ramp(130, 12, [.70, .72, .74, .70, .52, .20], [.20, .38, .58, .78, .92, 1.0]),
        outline='#17122b', sel=False),
    'B  Classic RPG, selective outline': dict(
        ramp=ramp(125, 34, [.75, .78, .78, .72, .58, .22], [.18, .36, .56, .78, .93, 1.0]),
        outline=None, sel=True),
    'C  Dark fantasy, muted': dict(
        ramp=ramp(140, 20, [.45, .48, .46, .40, .30, .12], [.14, .27, .44, .62, .80, .95]),
        outline='#0e0b18', sel=False, eyes='#ffd24a'),
}

def draw(look, scale):
    R = look['ramp'][:]
    sh = S.shape()
    rows, offs, where = sh
    P = dict(zip("odmlhw", R)); P['e'] = '#0c0a14'
    n = len(rows); w = max(len(r) for r in rows) + 4
    im = Image.new('RGBA', (w, n + 2), (0, 0, 0, 0))
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch not in P: continue
            c = P[ch]
            if ch == 'o':
                if look.get('sel'):   # selective outline: lit edges (top/left) a mid-dark, shadow side darkest
                    lit = j < n * 0.45 and i < len(r.rstrip()) * 0.6 + 4
                    c = R[1] if lit else '#0d0a1a'
                else:
                    c = look['outline']
            # B: jelly you can see into: light from behind glows through the lower back
            if look.get('sel') and ch == 'm' and j > n * 0.55 and i > len(r.rstrip()) - 9: c = R[3]
            im.putpixel((i + 2, j + 1), tuple(int(c[k:k + 2], 16) for k in (1, 3, 5)) + (255,))
    ref = where[9]; grow = 0
    for fx, fy, ch in S.FACE['open']:
        j = where[fy]
        c = P[ch]
        if look.get('eyes') and ch == 'e' and fy < 11: c = look['eyes']
        if look.get('eyes') and ch == 'w': c = '#fff4c8'
        im.putpixel((8 + fx + 2, j + 1), tuple(int(c[k:k + 2], 16) for k in (1, 3, 5)) + (255,))
    return im.resize((im.width * scale, im.height * scale), Image.NEAREST)

SKY = (28, 30, 62)
cell_w, cell_h = 420, 300
board = Image.new('RGB', (cell_w * 3, cell_h + 40), (12, 10, 18)); d = ImageDraw.Draw(board)
for c, (name, look) in enumerate(LOOKS.items()):
    x0 = c * cell_w
    bg = Image.new('RGB', (cell_w - 10, cell_h), SKY); board.paste(bg, (x0 + 5, 30))
    big = draw(look, 6); board.paste(big, (x0 + 20, 40), big)
    small = draw(look, 2); board.paste(small, (x0 + 300, 220), small)   # about how big it shows on a phone
    d.text((x0 + 8, 8), name, fill=(240, 240, 240))
    for i, col in enumerate(look['ramp']):
        d.rectangle([x0 + 20 + i * 22, 300, x0 + 40 + i * 22, 318], fill=col)
    d.text((x0 + 300, 300), 'game size', fill=(200, 200, 200))
board.save('style_board.png'); print('ok')
