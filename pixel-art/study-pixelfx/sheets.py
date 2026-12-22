"""Turns the recorded frames into contact sheets (3x) and runs the skill's study on one frame of each."""
import json, glob, os, sys
from PIL import Image
for js in sorted(glob.glob("*.json")):
    if js.endswith("report.json"): continue
    m = json.load(open(js)); base = js[:-5]
    raw = open(base + ".rgba", "rb").read(); w, h, n = m["w"], m["h"], m["n"]
    fr = [Image.frombytes("RGBA", (w, h), raw[i*w*h*4:(i+1)*w*h*4]) for i in range(n)]
    k = 3 if w < 200 else 2
    sheet = Image.new("RGB", (4 * w * k + 5 * 4, 2 * h * k + 3 * 4), (60, 60, 70))
    for i, im in enumerate(fr):
        sheet.paste(im.convert("RGB").resize((w * k, h * k), Image.NEAREST), (4 + (i % 4) * (w * k + 4), 4 + (i // 4) * (h * k + 4)))
    sheet.save(base + "_sheet.png")
    fr[n // 2 - 1].save(base + "_mid.png")
    print(base, "->", base + "_sheet.png")
