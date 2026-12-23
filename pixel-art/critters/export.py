# Combine every critter into js/critters.js, rows run-length encoded ("12.a3b": 12 clear, a, 3 b).
import json, re
def rle(row):
    assert not re.search(r'\d', row), row
    return ''.join((str(len(m.group(0))) if len(m.group(0)) > 1 else '') + m.group(0)[0] for m in re.finditer(r'(.)\1*', row))
def trim(v):
    # drop the empty margin every frame shares (lossless: ox/oy move with it)
    fr = [r for A in v['anims'].values() for f in A['frames'] for r in [f]]
    cols = [x for f in fr for r in f for x, c in enumerate(r) if c != '.']
    rows = [y for f in fr for y, r in enumerate(f) if r.strip('.')]
    if not cols:
        return
    x0, x1, y0, y1 = min(cols), max(cols) + 1, min(rows), max(rows) + 1
    for A in v['anims'].values():
        A['frames'] = [[r[x0:x1].ljust(x1 - x0, '.') for r in f[y0:y1]] for f in A['frames']]
    v['w'], v['h'], v['ox'], v['oy'] = x1 - x0, y1 - y0, v['ox'] - x0, v['oy'] - y0
out = {}
for f in ['slime_b', 'frog_w', 'snake_w', 'bat_w', 'wisp_w', 'ghost_w', 'skull_w', 'eyeball_w']:
    for k, v in json.load(open(f + '.json')).items():
        if 'anims' in v:
            trim(v)
            for A in v['anims'].values():
                A['frames'] = ['|'.join(rle(r) for r in fr) for fr in A['frames']]
        out[k] = v
js = ("// Emberfall Idle - the critter sprites, drawn by pixel-art/critters/*.py and export.py (our own art; do not\n"
      "// hand-edit). Each: w, h, ox, oy (the floor point under it), pal {letter: colour}, anims {idle|attack|hurt|death:\n"
      "// {ms per frame, frames, hit (the attack's strike frame), glow}}. A frame is its rows joined by '|', run-length\n"
      "// encoded ('12.a3b' = 12 clear, a, b b b). A recolour is {like, pal}: the same frames in its own colours.\n"
      "export const CRITTERS = " + json.dumps(out, separators=(',', ':')) + ";\n")
open('../../js/critters.js', 'w').write(js)
print(len(out), 'critters', round(len(js) / 1024), 'KB')
