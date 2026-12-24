"""Builds the app icons from the Milky Way picture of the map (icon-src.png)."""
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
N=2048;src=Image.open(sys.argv[1]).convert('RGBA');bg=Image.new('RGBA',src.size,(0,0,0,255));bg.alpha_composite(src);src=bg.convert('RGB')
def icon(out,size,disc,dot,gain=1.0,soft=0,ring=True):
    im=Image.new('RGB',(N,N),(4,6,11));d=int(N*disc);w=src.width;k=int(w/1.175);o=(w-k)//2
    g=src.crop((o,o,o+k,o+k)).resize((d,d),Image.LANCZOS)
    if soft:g=g.filter(ImageFilter.GaussianBlur(soft))
    a=np.asarray(g,np.float32)/255;a=np.clip(a,0,1)**(1/gain);a=np.clip((a-.05)*1.12,0,1);g=Image.fromarray((a*255+np.array([4,6,11])*(1-a)).clip(0,255).astype(np.uint8))
    m=Image.new('L',(d,d),0);ImageDraw.Draw(m).ellipse((0,0,d-1,d-1),fill=255);p=(N-d)//2;im.paste(g,(p,p),m);dr=ImageDraw.Draw(im)
    if ring:dr.ellipse((p,p,p+d,p+d),outline=(150,158,172),width=max(6,int(N*.0055)))
    x=N/2-26.7/120*1.175*d;y=N/2;r=dot*N
    gl=Image.new('L',(N,N),0);ImageDraw.Draw(gl).ellipse((x-r*1.7,y-r*1.7,x+r*1.7,y+r*1.7),fill=170);gl=gl.resize((256,256)).filter(ImageFilter.GaussianBlur(r/N*256*.55)).resize((N,N));im.paste((4,6,11),(0,0),gl);dr=ImageDraw.Draw(im)
    dr.ellipse((x-r*1.28,y-r*1.28,x+r*1.28,y+r*1.28),fill=(255,255,255));dr.ellipse((x-r,y-r,x+r,y+r),fill=(47,158,255));im.resize((size,size),Image.LANCZOS).save(out)
icon('icon-512.png',512,.9,.025,1.25);icon('icon-192.png',192,.9,.035,1.4);icon('apple-touch-icon.png',180,.88,.035,1.4)
icon('logo-s.png',120,1,.06,1.7,ring=False);icon('icon-maskable-512.png',512,.78,.024,1.25);icon('logo.png',256,1,.036,1.4,ring=False);icon('icon-48.png',48,.98,.055,1.6,ring=False)
