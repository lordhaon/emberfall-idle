set -e
M=../../js/mbfx
node render.mjs $M/status/stunned.js t_stun 40 50 20 48 12
node render.mjs $M/status/poisoned.js t_pois 40 50 20 48 10
node render.mjs $M/status/cursed.js t_curse 48 52 24 48 12
node render.mjs $M/status/rage.js t_rage 48 52 24 48 12
node render.mjs $M/death/poof.js t_poof 64 48 32 44 10 '{"height":14}'
node render.mjs $M/death/soul-rise.js t_soul 40 90 20 86 16 '{"height":16}'
node render.mjs $M/death/coin-drop.js t_coin 80 40 40 36 17 '{"coins":7}'
python sheet.py t_stun t_pois t_curse t_rage t_poof t_soul t_coin
rm -f *.rgba
python - <<'PY'
from PIL import Image
ns=['t_stun','t_pois','t_curse','t_rage','t_poof','t_coin','t_soul']
ims=[Image.open(n+'.png') for n in ns]
cr=[im.crop((0,0,im.width,im.height//3)) for im in ims]
W=max(c.width for c in cr); s=Image.new('RGB',(W,sum(c.height for c in cr)+10*len(cr)),(70,66,80)); y=0
for c in cr: s.paste(c,(0,y)); y+=c.height+10
s.save('status_death.png')
PY
