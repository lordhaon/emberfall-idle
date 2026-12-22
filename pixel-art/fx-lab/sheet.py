import sys, json
from PIL import Image
for n in sys.argv[1:]:
    m = json.load(open(n + ".json")); s = int(m.get("scale", 3))
    Image.frombytes("RGBA", (m["w"], m["h"]), open(n + ".rgba", "rb").read()).resize((m["w"] * 2, m["h"] * 2), Image.NEAREST).save(n + ".png")
