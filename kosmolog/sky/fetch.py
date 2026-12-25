"""Fetches the sky images listed in list.json once (DSS2 colour, CDS Strasbourg) and stores them as WebP.
Existing images are kept; delete one to fetch it again. Runs in GitHub Actions, see .github/workflows/kosmolog-sky.yml"""
import io,json,pathlib,sys,time,urllib.parse,urllib.request
from PIL import Image
R=pathlib.Path(__file__).parent;HOSTS=['https://alasky.cds.unistra.fr','https://alaskybis.cds.unistra.fr'];bad=[];n=0
for o in json.loads((R/'list.json').read_text()):
    for t,W,H in(('a',800,400),('b',800,400),('c',800,400),('o',640,640)):
        f=R/t/(o['f']+'.webp')
        if f.exists():continue
        f.parent.mkdir(exist_ok=True)
        q=urllib.parse.urlencode({'hips':'CDS/P/DSS2/color','width':W,'height':H,'fov':o[t],'projection':'TAN','coordsys':'icrs','ra':o['ra'],'dec':o['dec'],'format':'jpg'})
        for k in range(5):
            try:
                r=urllib.request.Request(HOSTS[k%2]+'/hips-image-services/hips2fits?'+q,headers={'User-Agent':'Kosmolog (AstroRaef, github.com/maxerial-thorsten/astroraef)'})
                im=Image.open(io.BytesIO(urllib.request.urlopen(r,timeout=90).read())).convert('RGB');assert im.size==(W,H)
                im.save(f,quality=68,method=6);n+=1;break
            except Exception as e:
                print(o['f'],t,k,repr(e)[:160],flush=True);time.sleep(3*(k+1))
        else:bad.append(f'{t}/{o["f"]}')
        time.sleep(.25)
        if len(bad)>=8 and n==0:sys.exit('service not reachable')
print(n,'fetched, missing:',bad)
