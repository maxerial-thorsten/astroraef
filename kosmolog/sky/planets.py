# Pictures of Sun, Moon and planets for bodies without a photo of the user's own. NASA images, public domain.
# Run by the GitHub Action, saves candidates into kosmolog/sky/p/.
# Chosen and cut out by hand: jupiter 0, mars 1, mercury 0, venus 0 (left half), saturn 0, uranus 0, neptune 1, moon 0, sun 0. Bodies that already have a picture are skipped
import io,os,urllib.request
from PIL import Image
C={'mercury':['PIA15162','PIA11364'],'venus':['PIA23791','PIA00104'],'mars':['PIA00407','PIA04304'],'jupiter':['PIA22946','PIA04866','PIA00343'],'saturn':['PIA11141','PIA06193'],'uranus':['PIA18182','PIA01360'],'neptune':['PIA01492','PIA00046'],'moon':['PIA14011','PIA00405'],
 'sun':['https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_HMIIC.jpg']}
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'p');os.makedirs(D,exist_ok=True)
def get(u):
    r=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (kosmolog image fetch)'});return Image.open(io.BytesIO(urllib.request.urlopen(r,timeout=60).read())).convert('RGB')
for n,L in C.items():
    if os.path.exists(os.path.join(D,n+'.webp')):continue
    for k,x in enumerate(L):
        out=os.path.join(D,f'{n}-{k}.webp')
        if os.path.exists(out):continue
        for u in ([x] if x.startswith('http') else [f'https://photojournal.jpl.nasa.gov/jpeg/{x}.jpg',f'https://images-assets.nasa.gov/image/{x}/{x}~large.jpg',f'https://images-assets.nasa.gov/image/{x}/{x}~orig.jpg',f'https://images-assets.nasa.gov/image/{x}/{x}~medium.jpg']):
            try:im=get(u)
            except Exception as e:print(n,u,'failed',e);continue
            im.thumbnail((1400,1400));im.save(out,quality=85);print(n,k,im.size,u);break
