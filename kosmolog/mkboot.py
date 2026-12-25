# Renders the pictures of the opening: python3 mkboot.py <folder with the NASA Blue Marble textures of three-globe>
import sys,numpy as np,cv2
from PIL import Image
T=sys.argv[1]+'/';rng=np.random.default_rng(4);f=np.float32
def rd(n):return cv2.cvtColor(cv2.imread(T+n),cv2.COLOR_BGR2RGB).astype(f)/255
def save(rgb,a,n,q):Image.fromarray((np.dstack([np.clip(rgb,0,1),np.clip(a,0,1)])*255+.5).astype('uint8'),'RGBA').save('boot/'+n,quality=q,method=6)
def fbm(h,w,o,base):
    s=np.zeros((h,w),f);am=1
    for i in range(o):
        r=rng.random((base*2**i,base*2*2**i)).astype(f);r=np.hstack([r,r[:,:1]]);s+=am*cv2.resize(r,(w,h),interpolation=cv2.INTER_CUBIC);am*=.55
    return (s-s.min())/(s.max()-s.min())
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
# --- Earth
day,night=rd('earth-blue-marble.jpg'),rd('earth-night.jpg');H,W=1024,2048;day=cv2.resize(day,(W,H),interpolation=cv2.INTER_AREA);night=cv2.resize(night,(W,H),interpolation=cv2.INTER_AREA)
wx,wy=fbm(H,W,4,3),fbm(H,W,4,3);yy,xx=np.mgrid[0:H,0:W].astype(f);cl=fbm(H,W,7,6);cl=cv2.remap(cl,(xx+(wx-.5)*330)%(W-1),np.clip(yy+(wy-.5)*130,0,H-1),cv2.INTER_LINEAR);cl=smooth(.52,.82,cl)*.72*smooth(1.08,.8,np.abs((.5-yy/H)*np.pi))
S,R=1800,690;y,x=np.mgrid[0:S,0:S].astype(f);X=(x-S/2+.5)/R;Y=-(y-S/2+.5)/R;rr=np.hypot(X,Y);Z=np.sqrt(np.clip(1-rr**2,0,1));N=np.dstack([X,Y,Z])
la0,lo0=np.radians(22),np.radians(8);y2=Y*np.cos(la0)+Z*np.sin(la0);z2=-Y*np.sin(la0)+Z*np.cos(la0);lat=np.arcsin(np.clip(y2,-1,1));lon=np.arctan2(X,z2)+lo0
u=((lon/(2*np.pi)+.5)%1)*(W-1);v=(.5-lat/np.pi)*(H-1);g=lambda t:cv2.remap(t,u.astype(f),v.astype(f),cv2.INTER_LINEAR)
D,Nt,C=g(day),g(night),g(cl);L=np.array([-.80,.38,.46]);L/=np.linalg.norm(L);nl=(N*L).sum(2);lit=smooth(-.08,.55,nl)
gy=D@np.array([.3,.59,.11],f);D=(gy[...,None]*.3+D*.7)*np.array([.95,1.02,1.12],f);D=np.clip(D*1.25,0,1)**.95
hv=L+np.array([0,0,1]);hv/=np.linalg.norm(hv);sea=smooth(.02,.12,D[...,2]-D[...,0]);sp=np.clip((N*hv).sum(2),0,1)**60*sea*.35
E=D*(1-C[...,None])+C[...,None]*np.array([.93,.96,1.],f);E=E*lit[...,None]+sp[...,None]*(1-C[...,None]);cit=np.clip(Nt@np.array([.4,.4,.2],f)-.10,0,1)*2.4;E+=cit[...,None]*np.array([1,.78,.5],f)*(1-smooth(-.12,.12,nl))[...,None]*(1-C[...,None]*.8)
fr=np.clip(1-Z,0,1)**2.6;at=np.array([.36,.66,1.],f);E+=at*(fr*smooth(-.35,.5,nl)*.85)[...,None]
edge=np.clip((1-rr)*R+.5,0,1);lim=np.exp(-np.clip(rr-1,0,None)/.035)*smooth(-.45,.6,(X*L[0]+Y*L[1])/np.maximum(rr,1e-3))*.75*(rr>0)*smooth(1.3,1.12,rr)
A=edge+(1-edge)*lim;RGB=(E*edge[...,None]+at*(lim*(1-edge))[...,None])/np.maximum(A,1e-4)[...,None]
k=cv2.resize(np.dstack([RGB*A[...,None],A]),(900,900),interpolation=cv2.INTER_AREA);save(k[...,:3]/np.maximum(k[...,3:],1e-4),k[...,3],'earth.webp',86)
# --- Solar System: light from the Sun, orbits that glow behind each planet
W,H,Q=1900,1100,2;w,h=W*Q,H*Q;cx,cy=w*.5,h*.5;tilt=.36;y,x=np.mgrid[0:h,0:w].astype(f);im=np.zeros((h,w,3),f)
P=[('mercury',150,2.3,6,(.62,.6,.58)),('venus',215,.6,11,(.92,.84,.7)),('earth',300,3.55,12,(.3,.58,1.)),('mars',385,5.45,8,(.85,.5,.36)),('jupiter',545,.35,30,(.86,.74,.6)),('saturn',690,3.95,24,(.88,.79,.62)),('uranus',805,5.1,16,(.66,.85,.9)),('neptune',905,1.75,15,(.42,.58,.95))]
dx,dy=x-cx,(y-cy)/tilt;rad=np.hypot(dx,dy);phi=np.arctan2(dy,dx)%(2*np.pi)
P=[(n,r,a,s*1.3,c) for n,r,a,s,c in P]
for n,r,a,s,c in P:
    r*=Q;gr=np.hypot(dx,dy/tilt)/np.maximum(rad,1);dist=np.abs(rad-r)/np.maximum(gr,.2);ln=np.clip(1.5*Q/2-dist+.5,0,1);tr=((a-phi)%(2*np.pi))/(2*np.pi);br=.10+.55*(1-tr)**3.2
    im+=(ln*br)[...,None]*np.array([.72,.82,1.],f)
al=im.max(2)
d=np.hypot(x-cx,y-cy)/Q;sun=smooth(27,24,d);glow=.85*np.exp(-np.clip(d-24,0,None)/16)+.28*np.exp(-d/75)+.07*np.exp(-d/210);glow*=smooth(520,300,d);sc=np.dstack([sun+glow*1.,sun*.97+glow*.86,sun*.88+glow*.62]);im=im*(1-sun[...,None])+sc;al=np.maximum(al,np.maximum(sun,glow))
def ball(px,py,s,c,kind):
    global im,al
    m=int(s*Q*3);x0,x1,y0,y1=int(px-m),int(px+m),int(py-m),int(py+m);xs,ys=x[y0:y1,x0:x1],y[y0:y1,x0:x1];X=(xs-px)/(s*Q);Y=-(ys-py)/(s*Q);r=np.hypot(X,Y);Z=np.sqrt(np.clip(1-r*r,0,1))
    l=np.array([cx-px,-(cy-py)/1.,0]);l=l/np.linalg.norm(l);l=l+np.array([0,.12,.62]);l/=np.linalg.norm(l);nl=np.clip(X*l[0]+Y*l[1]+Z*l[2],0,1);c=np.array(c,f)
    t=np.ones_like(X);tw=Y*.97+X*.22
    if kind=='jupiter':t=.86+.16*np.sin(tw*17+np.sin(X*5)*.35)+.06*np.sin(tw*37)
    if kind=='saturn':t=.93+.07*np.sin(tw*15)
    col=c*(t*(.035+1.12*nl**.8))[...,None]
    if kind=='earth':n2=fbm(xs.shape[0],xs.shape[1],5,3);cw=smooth(.5,.72,n2)*.7;col=(c*(1-cw)[...,None]+cw[...,None])*(.04+1.15*nl**.8)[...,None]
    col+=np.array([.6,.8,1.],f)*((1-Z)**3*nl*.5)[...,None];e=np.clip((1-r)*s*Q+.5,0,1);B=im[y0:y1,x0:x1];Aa=al[y0:y1,x0:x1]
    def ring(front):
        rx=X*.96+Y*.28;ry=(-X*.28+Y*.96)/.33;q=np.hypot(rx,ry);b=smooth(1.28,1.34,q)*smooth(2.3,2.22,q)*(1-.85*smooth(1.92,1.95,q)*smooth(2.02,1.99,q))*(.62+.25*np.sin(q*21));sel=(ry<0) if front else (ry>=0);return b*sel
    if kind=='saturn':
        k=ring(False)*.8;B[:]=B*(1-k[...,None])+k[...,None]*np.array([.86,.78,.64],f);Aa[:]=np.maximum(Aa,k)
    B[:]=B*(1-e[...,None])+col*e[...,None];Aa[:]=np.maximum(Aa,e)
    if kind=='saturn':
        k=ring(True)*.88;B[:]=B*(1-k[...,None])+k[...,None]*np.array([.9,.82,.68],f);Aa[:]=np.maximum(Aa,k)
for n,r,a,s,c in sorted(P,key=lambda p:np.sin(p[2])):
    px,py=cx+r*Q*np.cos(a),cy+r*Q*np.sin(a)*tilt;ball(px,py,s,c,n)
    if n=='earth':print('earth at',px/w,py/h)
im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA);al=np.clip(cv2.resize(al,(W,H),interpolation=cv2.INTER_AREA),0,1);save(im/np.maximum(np.maximum(al,im.max(2)),1e-3)[...,None],np.maximum(al,np.clip(im.max(2),0,1)),'solar.webp',88)
