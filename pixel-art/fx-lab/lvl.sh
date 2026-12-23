set -e
M=../../js/mbfx
node render.mjs $M/ui/level-up.js u_lvl 90 80 45 76 24
node render.mjs $M/impacts/shield-block.js u_shield 50 56 14 52 10
python sheet.py u_lvl u_shield
rm -f *.rgba
python - <<'PY'
from PIL import Image
ims=[Image.open(n+'.png') for n in ['u_lvl','u_shield']]
# level-up is long: split into two rows of 12
a=ims[0]; h=a.height//3; fw=a.width//24
rows=[a.crop((0,0,fw*12,h)),a.crop((fw*12,0,fw*24,h)),ims[1].crop((0,0,ims[1].width,ims[1].height//3)),ims[1].crop((0,2*ims[1].height//3,ims[1].width,ims[1].height))]
W=max(r.width for r in rows); s=Image.new('RGB',(W,sum(r.height for r in rows)+40),(70,66,80)); y=0
for r in rows: s.paste(r,(0,y)); y+=r.height+10
s.save('lvl_shield.png')
PY
