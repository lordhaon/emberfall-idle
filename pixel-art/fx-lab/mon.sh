set -e
M=../../js/mbfx/monster
node render.mjs $M/ground-slam.js m_slam 170 50 85 46 12
node render.mjs $M/spore-burst.js m_spore 80 56 40 52 16
node render.mjs $M/acid-splash.js m_acid 60 40 30 36 12
node render.mjs $M/life-steal.js m_steal 130 50 15 46 13 '{"reach":100}'
python sheet.py m_slam m_spore m_acid m_steal
rm -f *.rgba
python - <<'PY'
from PIL import Image
rows=[]
for n,split in [('m_slam',2),('m_spore',2),('m_acid',1),('m_steal',2)]:
    im=Image.open(n+'.png'); h=im.height//3; top=im.crop((0,0,im.width,h)); fw=im.width
    if split==1: rows.append(top)
    else:
        half=(fw//2); rows+= [top.crop((0,0,half,h)), top.crop((half,0,fw,h))]
W=max(r.width for r in rows); s=Image.new('RGB',(W,sum(r.height for r in rows)+8*len(rows)),(70,66,80)); y=0
for r in rows: s.paste(r,(0,y)); y+=r.height+8
s.save('monster_attacks.png')
PY
