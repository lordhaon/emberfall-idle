set -e
S=../../js/mbfx/spells
node render.mjs $S/ice-lance.js s_lance 64 20 54 10 8 '{"length":22}'
node render.mjs $S/ice-lance.js s_arrow 64 20 54 10 3 '{"length":16,"arrow":true}'
node render.mjs $S/ice-shatter.js s_shatter 64 36 32 34 10
node render.mjs $S/magic-missile.js s_missile 130 44 10 42 12 '{"height":26,"reach":110}'
node render.mjs $S/zap-hit.js s_zap 60 50 20 32 7
node render.mjs $S/spark-arc.js s_arc 40 36 20 34 6
node render.mjs $S/heal.js s_heal 40 46 20 44 12
node render.mjs $S/flame-pillar.js s_pillar 40 60 20 58 11
node render.mjs $S/fire-breath.js s_fire 90 50 6 25 8
node render.mjs $S/frost-breath.js s_frostb 90 50 6 25 8 '{"angle":0.2}'
python sheet.py s_lance s_arrow s_shatter s_missile s_zap s_arc s_heal s_pillar s_fire s_frostb
rm -f *.rgba
python - <<'PY'
from PIL import Image
ns=['s_lance','s_arrow','s_shatter','s_zap','s_arc','s_heal','s_pillar']
ims=[Image.open(n+'.png') for n in ns]
cr=[im.crop((0,0,im.width,im.height//3)) for im in ims]
W=max(c.width for c in cr); s=Image.new('RGB',(W,sum(c.height for c in cr)+10*len(cr)),(70,66,80)); y=0
for c in cr: s.paste(c,(0,y)); y+=c.height+10
s.save('spells_a.png')
ns=['s_missile','s_fire','s_frostb']
ims=[Image.open(n+'.png') for n in ns]
cr=[im.crop((0,0,im.width,im.height//3)) for im in ims]
W=max(c.width for c in cr); s=Image.new('RGB',(W,sum(c.height for c in cr)+30),(70,66,80)); y=0
for c in cr: s.paste(c,(0,y)); y+=c.height+10
s.save('spells_b.png')
PY
