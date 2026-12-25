"""Writes sky/list.json: which sky image to fetch for every object and telescope class. 'o' is a square close-up of the object itself."""
import json,re,pathlib
R=pathlib.Path(__file__).parent;s=(R/'src/catalog.js').read_text()
raw=[l.split('|') for l in s.split('const RAW=`')[1].split('`')[0].split('\n') if l]
info={l.lstrip('~').split('|')[0]:l.split('|') for l in s.split('const INFO=`')[1].split('`')[0].split('\n') if l}
TIER={'a':1.9,'b':4.3,'c':6.0} # width in degrees, see TIERS in src/sky.js
out=[]
for p in raw:
    h,m,x=(list(map(float,p[4].split()))+[0,0])[:3];ra=(h+m/60+x/3600)*15;q=p[5].strip();g=-1 if q[0] in '-−–' else 1;d,m,x=(list(map(float,re.sub('[+−–-]','',q).split()))+[0,0])[:3];dec=g*(d+m/60+x/3600)
    i=info.get(p[0]);sz=float(i[3]) if i and i[3] else 0
    out.append({'f':re.sub('[^a-z0-9]+','-',p[0].lower()),'ra':round(ra,4),'dec':round(dec,4),**{k:round(min(30,max(w,sz/60*1.15)),3) for k,w in TIER.items()},'o':round(min(12,max(.1,sz/60*1.9)) if sz else .4,3)})
assert len({o['f'] for o in out})==len(out)
(R/'sky').mkdir(exist_ok=True);(R/'sky/list.json').write_text('[\n'+',\n'.join(json.dumps(o) for o in out)+'\n]\n');print(len(out),out[:2],[o for o in out if o['f'] in('ngc-2070','m31','sh2-101')])
