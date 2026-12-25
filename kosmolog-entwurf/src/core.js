const $=id=>document.getElementById(id);
const TYPES={G:['Galaxy','#7fb4ff'],N:['Emission nebula','#ff5a7a'],S:['Supernova remnant','#ff9a5a'],P:['Planetary nebula','#4fe0c8'],O:['Open cluster','#ffd36b'],K:['Globular cluster','#f1e6ff'],X:['Star cloud','#c8c8c8']};
const GROUPS=[['G','Galaxies',['G']],['N','Nebulae',['N','S','P']],['O','Star clusters',['O','K','X']]];
const R_SUN=26.7,R0=100,K=200; // kly
// Eigene Bilder: werden aus dem Gerätespeicher geladen (siehe Kosmolog-Teil unten)
let IMG={};

function ang(s,hours){const neg=s.trim()[0]==='-',p=s.replace(/[+-]/,'').trim().split(/\s+/).map(Number);let v=p[0]+(p[1]||0)/60+(p[2]||0)/3600;v*=hours?15:1;return (neg?-v:v)*Math.PI/180}
function gal(ra,dec){const x=Math.cos(dec)*Math.cos(ra),y=Math.cos(dec)*Math.sin(ra),z=Math.sin(dec);
  return [-.0548755604*x-.8734370902*y-.4838350155*z,.4941094279*x-.44482963*y+.7469822445*z,-.867666149*x-.1980763734*y+.4559837762*z]}
function map(p){const r=Math.hypot(p[0],p[1],p[2]);if(r<=R0)return p;const f=(R0+K*Math.log10(r/R0))/r;return p.map(c=>c*f)}
function v3(p){return new THREE.Vector3(p[0],p[2],-p[1])}
function mapR(ly){const r=ly/1000;return r<=R0?r:R0+K*Math.log10(r/R0)}

const OBJ=RAW.split('\n').map(l=>{const [id,name,t,d,ra,dec]=l.split('|');const g=gal(ang(ra,1),ang(dec,0)),dk=+d/1000;
  const real=[-R_SUN+dk*g[0],dk*g[1],dk*g[2]],gcd=Math.hypot(...real);
  return {id,name,t,d:+d,real,gcd,pos:v3(map(real)),inMW:gcd<R0&&t!=='G',ra:ang(ra,1),dec:ang(dec,0)}});

// Katalogwerte: Sternbild, Helligkeit (mag), scheinbare Grösse in Bogenminuten. Messier: Wikipedia-Liste; mit ~ markiert: Näherungswerte

INFO.split('\n').forEach(l=>{const approx=l[0]==='~',[id,c,m,a1,a2]=(approx?l.slice(1):l).split('|');const o=OBJ.find(x=>x.id===id);if(!o)return;
  o.con=c;o.mag=m===''?null:+m;o.size=a1?[+a1,a2?+a2:+a1]:null;o.approx=approx;o.diam=o.size?o.d*o.size[0]/60*Math.PI/180:0});
const vis={G:true,N:true,O:true};const grp=t=>GROUPS.find(g=>g[2].includes(t))[0];

// --- Szene
const host=document.getElementById('scene');
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x04060b);
const cam=new THREE.PerspectiveCamera(55,1,.01,20000);
const ctl=new THREE.OrbitControls(cam,renderer.domElement);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.minDistance=.03;ctl.maxDistance=4000;ctl.zoomSpeed=1.2;
cam.position.set(0,70,75);
function dot(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const DOT=dot();

// Milchstrasse: gemalte Scheibe (Draufsicht) plus 3D-Sterne für Tiefe
const DISK=[];let BULGE=null,MWCV=null,MWP=null;const ARMS=[[33.5,1],[21.5,.55],[16,1],[12,.5]],PITCH=Math.tan(12*Math.PI/180),BAR=-27*Math.PI/180;
(function(){
  const S=innerWidth<700?1024:1536,SPAN=120,cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d'),im=c.createImageData(S,S),D=im.data;
  const NG=200,NZ=new Float32Array(NG*NG);for(let i=0;i<NZ.length;i++)NZ[i]=Math.random();
  const NG2=24,NZ2=new Float32Array(NG2*NG2);for(let i=0;i<NZ2.length;i++)NZ2[i]=Math.random();
  const noise=(x,y,A,n)=>{const fx=(x/SPAN+.5)*(n-1),fy=(y/SPAN+.5)*(n-1),ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy,g=(a,b)=>A[Math.min(n-1,Math.max(0,b))*n+Math.min(n-1,Math.max(0,a))];
    return (g(ix,iy)*(1-tx)+g(ix+1,iy)*tx)*(1-ty)+(g(ix,iy+1)*(1-tx)+g(ix+1,iy+1)*tx)*ty};
  const cb=Math.cos(BAR),sb=Math.sin(BAR);
  for(let py=0;py<S;py++)for(let px=0;px<S;px++){
    const x=(px/S-.5)*SPAN,y=(.5-py/S)*SPAN,r=Math.hypot(x,y),th=Math.atan2(y,x),j=(py*S+px)*4;
    const u=x*cb+y*sb,v=-x*sb+y*cb;
    const bulge=.5*Math.exp(-(u*u/81+v*v/12))+.45*Math.exp(-r*r/9);
    let arm=0,dust=0;
    if(r>3){for(const [Ra,w] of ARMS){let ph=th-Math.PI-Math.log(r/Ra)/PITCH;ph=((ph%6.2832)+9.4248)%6.2832-3.1416;const p=r*ph*.2;const wid=(1.2+r*.04)*(.75+.5*noise(x*1.3,y*1.3,NZ2,NG2));
        arm+=w*Math.exp(-(p*p)/(2*wid*wid));const q=(p+wid*.75)/(wid*.55);dust+=w*Math.exp(-q*q)}
      let ph=th-Math.PI-Math.log(r/27.2)/.25;ph=((ph%6.2832)+9.4248)%6.2832-3.1416;if(Math.abs(ph)<.6){const p=r*ph*.24;arm+=.45*Math.exp(-p*p/1.1)*(1-Math.abs(ph)/.6)}}
    const fade=r<8?Math.pow(r/8,2):r>44?Math.exp(-(r-44)/4):1;
    const n1=noise(x,y,NZ,NG),clump=.25+1.5*n1*n1,big=.7+.6*noise(x,y,NZ2,NG2);
    arm*=fade*clump*big;dust=Math.min(1,dust*fade*(.6+.6*noise(y,x,NZ,NG)));
    const disk=.8*Math.exp(-r/11)*big;
    let R=disk*1.0+arm*.6+bulge*1.05,G=disk*.86+arm*.76+bulge*.8,B=disk*.7+arm*1.05+bulge*.5;
    const dk=1-.88*Math.min(1,dust*1.3)*(r<40?1:.5);R*=dk;G*=dk;B*=dk;
    const Y=255*(1-Math.exp(-(.3*R+.55*G+.15*B)*1.1*(1-.55*Math.exp(-r*r/60))));D[j]=D[j+1]=D[j+2]=Y;D[j+3]=255}
  c.putImageData(im,0,0);
  const toPx=(x,y)=>[(x/SPAN+.5)*S,(.5-y/SPAN)*S];
  c.globalCompositeOperation='lighter';
  for(let i=0;i<650;i++){const A=ARMS[i%4],th=Math.PI+(Math.random()*2-1)*3.3,r=A[0]*Math.exp(PITCH*(th-Math.PI));if(r<6||r>42)continue;
    const [X,Y]=toPx(r*Math.cos(th)+(Math.random()-.5)*2.4,r*Math.sin(th)+(Math.random()-.5)*2.4),rad=(.6+Math.random()*1.6)*S/1024;
    const g=c.createRadialGradient(X,Y,0,X,Y,rad*3);const pink=Math.random()<.65;g.addColorStop(0,pink?'rgba(255,255,255,.35)':'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(X-rad*3,Y-rad*3,rad*6,rad*6)}
  for(let i=0;i<14000;i++){const r=-Math.log(1-Math.random()*.98)*12,t=Math.random()*6.283,[X,Y]=toPx(r*Math.cos(t),r*Math.sin(t));c.fillStyle=`rgba(255,255,255,${.15+Math.random()*.45})`;c.fillRect(X,Y,S/1024,S/1024)}
  MWCV=cv;const tex=new THREE.CanvasTexture(cv);tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  if('colorSpace' in tex)tex.colorSpace=THREE.SRGBColorSpace;else tex.encoding=THREE.sRGBEncoding;
  // Volumen: mehrere Schichten übereinander, aussen dünner, im Zentrum dicker (Bulge)
  const geo=new THREE.PlaneGeometry(SPAN,SPAN);
  for(let i=-4;i<=4;i++){const op=.24*Math.exp(-(i*i)/5);
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
    m.rotation.x=-Math.PI/2;m.position.y=i*.4;m.scale.setScalar(1-Math.abs(i)*.012);m.userData.op=op;DISK.push(m);scene.add(m)}
  for(let i=-5;i<=5;i++){if(!i)continue;const c2=document.createElement('canvas');c2.width=c2.height=256;const x2=c2.getContext('2d'),g2=x2.createRadialGradient(128,128,0,128,128,128);
    g2.addColorStop(0,'rgba(255,255,255,.55)');g2.addColorStop(.5,'rgba(255,255,255,.12)');g2.addColorStop(1,'rgba(0,0,0,0)');x2.fillStyle=g2;x2.fillRect(0,0,256,256);
    const w=20*Math.sqrt(1-(i*i)/36),m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.7),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c2),transparent:true,opacity:.05,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
    m.rotation.x=-Math.PI/2;m.rotation.z=BAR;m.position.y=i*.7;scene.add(m)}
  // Bulge-Glühen (wirkt auch von der Seite)
  const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d'),gg=gx.createRadialGradient(64,64,0,64,64,64);
  gg.addColorStop(0,'rgba(255,255,255,.22)');gg.addColorStop(.3,'rgba(220,220,220,.1)');gg.addColorStop(1,'rgba(0,0,0,0)');gx.fillStyle=gg;gx.fillRect(0,0,128,128);
  const bs=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(gc),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));bs.scale.set(16,11,1);scene.add(bs);BULGE=bs;
  // 3D-Sterne: geben der Scheibe Dicke, wenn man von der Seite schaut
  const N=innerWidth<700?14000:26000,P=new Float32Array(N*3),C=new Float32Array(N*3),g=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5;
  for(let i=0;i<N;i++){let x,y,z,col;const u=Math.random();
    if(u<.14){const a=g()*12,b=g()*4;x=a*Math.cos(BAR)-b*Math.sin(BAR);y=a*Math.sin(BAR)+b*Math.cos(BAR);z=g()*3;col=[.3,.3,.3]}
    else if(u<.7){const A=ARMS[i%4],th=Math.PI+(Math.random()*2-1)*3.4,r=A[0]*Math.exp(PITCH*(th-Math.PI));if(r>48||r<6){i--;continue}
      x=r*Math.cos(th)+g()*1.6;y=r*Math.sin(th)+g()*1.6;z=g()*.7;col=[.9,.9,.9]}
    else{const r=5+Math.random()*40,t=Math.random()*6.283;x=r*Math.cos(t);y=r*Math.sin(t);z=g()*1.4;col=[.55,.55,.55]}
    const p=v3([x,y,z]),b=.35+Math.random()*.65;P.set([p.x,p.y,p.z],i*3);C.set(col.map(c=>c*b),i*3)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('color',new THREE.BufferAttribute(C,3));
  scene.add(MWP=new THREE.Points(G,new THREE.ShaderMaterial({uniforms:{pr:{value:renderer.getPixelRatio()},h:{value:800}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec3 color;varying vec3 vC;varying float vA;uniform float pr;uniform float h;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float s=.4*h/-mv.z;vA=.45*clamp(s/1.2,.12,1.)*smoothstep(.0,.6,-mv.z);vC=color;gl_PointSize=clamp(s,1.,2.6)*pr;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vC*vA*smoothstep(.5,.0,r),1.);}'})));
  // Hintergrundsterne
  const M=3000,Q=new Float32Array(M*3);for(let i=0;i<M;i++){const t=Math.random()*6.283,p=Math.acos(2*Math.random()-1),r=9000;Q.set([r*Math.sin(p)*Math.cos(t),r*Math.cos(p),r*Math.sin(p)*Math.sin(t)],i*3)}
  const H=new THREE.BufferGeometry();H.setAttribute('position',new THREE.BufferAttribute(Q,3));
  {const hp=new THREE.Points(H,new THREE.PointsMaterial({size:1.4,color:0x5b6577,sizeAttenuation:false}));hp.layers.enable(1);scene.add(hp)}
})();

// Objekte als Punkte mit fester Bildschirmgrösse
const OG=new THREE.BufferGeometry(),OP=new Float32Array(OBJ.length*3),OC=new Float32Array(OBJ.length*3),OS=new Float32Array(OBJ.length);
OBJ.forEach((o,i)=>OP.set([o.pos.x,o.pos.y,o.pos.z],i*3));
OG.setAttribute('position',new THREE.BufferAttribute(OP,3));OG.setAttribute('color',new THREE.BufferAttribute(OC,3));OG.setAttribute('size',new THREE.BufferAttribute(OS,1));
// Every object is a tiny drawing of its kind: galaxies in four tilts, nebula, planetary nebula, open and globular cluster
const OK=new Float32Array(OBJ.length),OR=new Float32Array(OBJ.length);
OBJ.forEach((o,i)=>{let h=7;for(const c of o.id)h=(h*31+c.charCodeAt(0))%9973;OR[i]=h%628/100;const q=o.size&&o.size[0]?(o.size[1]||o.size[0])/o.size[0]:.7;OK[i]=o.t==='G'?(q>.8?0:q>.52?1:q>.32?2:3):o.t==='P'?5:o.t==='O'||o.t==='X'?6:o.t==='K'?7:4});
OG.setAttribute('kind',new THREE.BufferAttribute(OK,1));OG.setAttribute('rot',new THREE.BufferAttribute(OR,1));
const GLY=(()=>{const N=96,cv=document.createElement('canvas');cv.width=N*4;cv.height=N*2;const c=cv.getContext('2d'),im=c.createImageData(N*4,N*2),D=im.data;let sd=5;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,T=new Float32Array(4096).map(rn),nz=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j,q=(a,b)=>T[(a&63)+(b&63)*64];return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-h)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*h};
  const st=[...Array(26)].map(()=>{const a=rn()*6.283,r=Math.pow(rn(),.8)*.72;return [Math.cos(a)*r,Math.sin(a)*r,.02+rn()*.05]});
  for(let k=0;k<8;k++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=(x+.5)/N*2-1,Y=(y+.5)/N*2-1,R=Math.hypot(X,Y);let v=0;
    if(k<4){const t=[.92,.6,.36,.2][k],Z=Y/t,r=Math.hypot(X,Z)+1e-3,a=Math.atan2(Z,X),A=Math.pow(.5+.5*Math.cos(a*2-Math.log(r)*4),1.6);v=Math.exp(-r*r*3.2)*(.3+A*1.1)+Math.exp(-Math.pow(Math.hypot(X,Y)/.15,1.5))*1.3}
    else if(k===4)v=Math.exp(-R*R*3.6)*Math.pow(nz(X*4+9,Y*4+9)*.65+nz(X*9+3,Y*9+3)*.35,1.7)*2.7;
    else if(k===5)v=Math.exp(-Math.pow((R-.36)/.13,2))*.9+Math.exp(-R*R*160)*.8;
    else if(k===6)st.forEach(p=>{const d=(X-p[0])**2+(Y-p[1])**2;v+=Math.exp(-d/(p[2]*p[2]*1.6))});
    else v=Math.exp(-R*R*9)*(.55+nz(X*16+20,Y*16+20)*.9)+Math.exp(-R*R*40)*.8;
    v*=Math.min(1,Math.max(0,(1-R)*5));const o=((Math.floor(k/4)*N+y)*N*4+(k%4)*N+x)*4;D[o]=D[o+1]=D[o+2]=255;D[o+3]=255*(1-Math.exp(-v*1.5))}
  c.putImageData(im,0,0);const t=new THREE.CanvasTexture(cv);t.flipY=false;t.premultiplyAlpha=false;return t})();
const OM=new THREE.ShaderMaterial({uniforms:{pr:{value:renderer.getPixelRatio()},h:{value:800},far:{value:0},dim:{value:0},map:{value:GLY}},transparent:true,depthWrite:false,depthTest:false,
  vertexShader:'attribute float size;attribute vec3 color;attribute float kind;attribute float rot;varying vec3 vC;varying float vK;varying float vR;varying float vA;uniform float pr;uniform float h;uniform float far;uniform float dim;void main(){vC=color;vK=kind;vR=rot;vec4 mv=modelViewMatrix*vec4(position,1.);float l=length(position),mw=1.-step(100.,l),g=kind<3.5?1.:0.;float s=abs(size)*h*.96/max(.001,-mv.z);s=mix(clamp(s,4.,15.),clamp(s,9.,30.),g);if(size<0.)s=max(s*1.3,26.);vA=(1.-mw*far)*(1.-dim*.75);gl_PointSize=size==0.?0.:s*pr*vA;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D map;varying vec3 vC;varying float vK;varying float vR;varying float vA;void main(){vec2 p=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+.5;if(p.x<.01||p.y<.01||p.x>.99||p.y>.99)discard;float k=floor(vK+.5);vec2 u=(vec2(mod(k,4.),floor(k/4.))+p)*vec2(.25,.5);float a=texture2D(map,u).a*vA;if(a<.01)discard;gl_FragColor=vec4(vC*(1.+a*.35),a);}'});
scene.add(new THREE.Points(OG,OM));
let sel=null;

// Sonne und Zentrum
const sunP=v3([-R_SUN,0,0]);
const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:DOT,color:0xffe6a0,depthTest:false,sizeAttenuation:false,transparent:true}));sun.scale.set(.05,.05,1);sun.position.copy(sunP);scene.add(sun);
const ray=new THREE.Line(new THREE.BufferGeometry().setFromPoints([sunP,sunP]),new THREE.LineBasicMaterial({color:0x8fd0ff,transparent:true,opacity:.95,depthTest:false}));scene.add(ray);const MID=new THREE.Vector3();
// Lichtlaufzeit: Puls von Objekt zur Erde und was damals auf der Erde los war
const PULSE=new THREE.Sprite(new THREE.SpriteMaterial({map:DOT,color:0xbfe6ff,depthTest:false,sizeAttenuation:false,transparent:true}));PULSE.scale.set(.035,.035,1);PULSE.renderOrder=997;PULSE.visible=false;scene.add(PULSE);
let pulseT0=0;
function pulse(t){if(!sel){PULSE.visible=false;return}const k=((t-pulseT0)%4200)/3200;if(k>1){PULSE.visible=false;return}PULSE.visible=true;const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;PULSE.position.lerpVectors(sel.pos,sunP,e);PULSE.material.opacity=Math.sin(Math.PI*Math.min(1,k*1.05))}
const ERA=[[130,'The modern age: railways, electricity, cars'],[330,'The Enlightenment and the first factories'],[530,'The Renaissance and the great voyages'],[1030,'The Middle Ages: castles and cathedrals'],
 [1600,'The early Middle Ages, as the Western Roman Empire fell'],[2530,'Ancient Greece and Rome'],[5200,'Early civilisations: Egypt built the pyramids'],[12000,'The end of the Ice Age and the first farmers'],
 [45000,'The Ice Age: mammoths and the first cave paintings'],[300000,'The Stone Age: Neanderthals lived in Europe'],[3e6,'The first humans of the genus Homo walked in Africa'],[66e6,'Mammals took over after the dinosaurs'],[1e9,'Dinosaurs or even older life ruled the Earth']];
function lightInfo(ly){const y=new Date().getFullYear()-ly,when=ly<12000?(y>=0?'around the year '+Math.round(y/10)*10:'around '+num(Math.round(-y/100)*100)+' BC'):big(ly)+' years ago';
  return [when,ERA.find(([m])=>ly<m)[1]]}
const num=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
const big=n=>n>=1e6?num(Math.round(n/1e5)/10)+' million':num(Math.round(n));
const fmt=n=>n>=1e6?big(n)+' ly':num(Math.round(n))+' ly';

// Massstab: Kugeln um die Erde (bis 100 000 Lj echt, darüber gestaucht)
const SPH=[[1e3,'1,000 ly'],[1e4,'10,000 ly'],[5e4,'50,000 ly'],[1e6,'1 million ly'],[1e7,'10 million ly'],[1e8,'100 million ly']].map(([ly,n])=>{
  const r=mapR(ly),pts=[];for(let i=0;i<=192;i++){const a=i/192*6.2832;pts.push(new THREE.Vector3(r*Math.cos(a),0,r*Math.sin(a)))}
  const ls=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineDashedMaterial({color:0xffffff,transparent:true,opacity:0,dashSize:r/40,gapSize:r/60,depthWrite:false}));
  ls.computeLineDistances();ls.position.copy(sunP);scene.add(ls);return {r,n,ls,op:0,lp:sunP.clone()}});
const UPV=new THREE.Vector3();function sphOp(d){UPV.set(1,0,0).applyQuaternion(cam.quaternion);UPV.y=0;UPV.normalize();
  SPH.forEach(s=>{s.lp.copy(UPV).multiplyScalar(s.r).add(sunP);const q=s.r/d;s.op=q<.1||q>3?0:Math.min(1,Math.min((q-.1)/.2,(3-q)/1.5));s.ls.material.opacity=.5*s.op*(1-bhOp)})}

// Sonnensystem: erscheint beim Heranzoomen an die Erde (eigener Massstab, Ekliptik real geneigt)
const SOL=new THREE.Group();SOL.position.copy(sunP);scene.add(SOL);
{const np=gal(ang('18 00 00',1),ang('+66 33 39',0)),n=v3(np).normalize();SOL.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),n)}
const AU=a=>.07*Math.sqrt(a);
const PL=[['Mercury',.39,.24,'#9a9a9a',4],['Venus',.72,.62,'#c9c9c9',6],['Earth',1,1,'#6fb6ff',7],['Mars',1.52,1.88,'#a8a8a8',5],['Jupiter',5.2,11.86,'#e7b98a',10],['Saturn',9.58,29.46,'#bdbdbd',9],['Uranus',19.2,84,'#b0b0b0',7],['Neptune',30.1,164.8,'#a0a0a0',7]];
const SOLM=[];
PL.forEach(([n,a,T,col],i)=>{const r=AU(a),pts=[];for(let k=0;k<=128;k++){const t=k/128*6.2832;pts.push(new THREE.Vector3(r*Math.cos(t),0,r*Math.sin(t)))}
  const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));SOL.add(ln);SOLM.push([ln.material,.28])});
const PG=new THREE.BufferGeometry(),PP=new Float32Array((PL.length+2)*3),PC=new Float32Array((PL.length+2)*3),PS=new Float32Array(PL.length+2);
PL.forEach(([,,,col,sz],i)=>{const c=new THREE.Color(col);PC.set([c.r,c.g,c.b],i*3);PS[i]=sz});
PC.set([1,.85,.45],PL.length*3);PS[PL.length]=18; // Sonne (von euch aufgenommen)
PC.set([1,.95,.8],(PL.length+1)*3);PS[PL.length+1]=4; // Mond
PG.setAttribute('position',new THREE.BufferAttribute(PP,3));PG.setAttribute('color',new THREE.BufferAttribute(PC,3));PG.setAttribute('size',new THREE.BufferAttribute(PS,1));
const PM=new THREE.ShaderMaterial({uniforms:{pr:{value:renderer.getPixelRatio()},op:{value:0}},transparent:true,depthWrite:false,depthTest:false,
  vertexShader:'attribute float size;attribute vec3 color;varying vec3 vC;uniform float pr;void main(){vC=color;gl_PointSize=size*pr;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vC;uniform float op;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vC,op*smoothstep(.5,.3,r));}'});
SOL.add(new THREE.Points(PG,PM));
const PLW=PL.map(()=>new THREE.Vector3()),MOONW=new THREE.Vector3();let solOp=0;
// Steckbriefe Sonnensystem; Bilder: eigene Aufnahmen (Homepage-Galerie)
const BODY=[
 {n:'Sun',t:'Star (yellow dwarf, G2V)',p:()=>sunP,r:[['Diameter','1,392,700 km'],['Mass','333,000 Earths'],['Surface','≈ 5,500 °C'],['Light reaches Earth in','8 min 20 s']]},
 {n:'Mercury',t:'Rocky planet',i:0,r:[['Distance from the Sun','0.39 AU'],['Diameter','4,879 km'],['One orbit','88 days'],['Moons','none']]},
 {n:'Venus',t:'Rocky planet',i:1,r:[['Distance from the Sun','0.72 AU'],['Diameter','12,104 km'],['One orbit','225 days'],['Moons','none']]},
 {n:'Earth',t:'Rocky planet, our home',i:2,r:[['Distance from the Sun','1 AU = 150 million km'],['Diameter','12,742 km'],['One orbit','365.25 days'],['Moons','1']]},
 {n:'Mars',t:'Rocky planet',i:3,r:[['Distance from the Sun','1.52 AU'],['Diameter','6,779 km'],['One orbit','687 days'],['Moons','2']]},
 {n:'Jupiter',t:'Gas giant',i:4,r:[['Distance from the Sun','5.2 AU'],['Diameter','139,820 km'],['One orbit','11.9 years'],['Moons','more than 90; a telescope shows the four largest']]},
 {n:'Saturn',t:'Gas giant with rings',i:5,r:[['Distance from the Sun','9.6 AU'],['Diameter','116,460 km'],['One orbit','29.5 years'],['Moons','more than 140']]},
 {n:'Uranus',t:'Ice giant',i:6,r:[['Distance from the Sun','19.2 AU'],['Diameter','50,724 km'],['One orbit','84 years'],['Moons','more than 25']]},
 {n:'Neptune',t:'Ice giant',i:7,r:[['Distance from the Sun','30.1 AU'],['Diameter','49,244 km'],['One orbit','165 years'],['Moons','16']]},
 {n:'Moon',t:'Earth’s companion',p:()=>MOONW,r:[['Distance from Earth','384,400 km'],['Diameter','3,474 km'],['One orbit','27.3 days'],['Light reaches Earth in','1.3 s']]}];
BODY.forEach(b=>{if(b.i!==undefined)b.p=()=>PLW[b.i]});
let curBody=null;
function solar(t){const yrs=t/1000/25;PL.forEach(([,a,T],i)=>{const ang0=i*1.7+yrs/T*6.2832,r=AU(a);PP.set([r*Math.cos(ang0),0,-r*Math.sin(ang0)],i*3)});
  const e=2*3;PP.set([PP[e]+.012*Math.cos(yrs*13.4*6.2832),0,PP[e+2]-.012*Math.sin(yrs*13.4*6.2832)],(PL.length+1)*3);
  PG.attributes.position.needsUpdate=true;SOL.updateMatrixWorld();PL.forEach((_,i)=>PLW[i].set(PP[i*3],PP[i*3+1],PP[i*3+2]).applyMatrix4(SOL.matrixWorld));const mi=(PL.length+1)*3;MOONW.set(PP[mi],PP[mi+1],PP[mi+2]).applyMatrix4(SOL.matrixWorld);
  const d=cam.position.distanceTo(sunP);solOp=Math.min(1,Math.max(0,(2.2-d)/.5))*Math.min(1,Math.max(0,1.4-ctl.target.distanceTo(sunP)*4));PM.uniforms.op.value=solOp;SOLM.forEach(([m,o])=>m.opacity=o*solOp);SOL.visible=solOp>0}

// Schwarzes Loch Sagittarius A*: erscheint beim Heranzoomen ans Zentrum (Raymarching mit Lichtablenkung, nicht massstäblich)
const BHR=2.2,BHL=15;
const BHM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.BackSide,
  uniforms:{cam:{value:new THREE.Vector3()},time:{value:0},op:{value:0}},
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`precision highp float;varying vec3 vP;uniform vec3 cam;uniform float time;uniform float op;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){
    vec3 ro=cam,rd=normalize(vP-cam);float R=${BHL.toFixed(1)};
    float b=dot(ro,rd),c=dot(ro,ro)-R*R,d=b*b-c;if(d<0.){discard;}
    float t0=max(0.,-b-sqrt(d));vec3 p=ro+rd*t0,v=rd;
    vec3 hv=cross(p,v);float h2=dot(hv,hv);
    vec3 col=vec3(0.);float a=0.;
    for(int i=0;i<320;i++){
      float r=length(p);
      if(r<1.){col+=vec3(0.)*(1.-a);a=1.;break;}
      float dt=clamp(.06*r,.02,.6);
      vec3 acc=-1.5*h2*p/pow(r,5.);
      vec3 pn=p+v*dt;v+=acc*dt;v=normalize(v);
      if(p.y*pn.y<0.){vec3 q=mix(p,pn,p.y/(p.y-pn.y));float rq=length(q.xz);
        if(rq>2.6&&rq<9.){float ang=atan(q.z,q.x);
          float sw=n(vec2(rq*3.,ang*4.+time*1.2/sqrt(rq)))*.6+n(vec2(rq*9.,ang*9.-time*.8))*.4;
          vec3 vd=normalize(vec3(-q.z,0.,q.x))*sqrt(.5/rq);
          float g=1./(1.-dot(vd,-v)*1.6);g=clamp(g,.3,3.);
          float tmp=pow(2.6/rq,1.4);
          vec3 dc=mix(vec3(1.,.35,.08),vec3(1.,.85,.55),tmp)*tmp*(.5+sw)*pow(g,2.5)*1.6;
          float fe=smoothstep(2.6,3.2,rq)*smoothstep(9.,6.,rq);
          float al=.85*fe;col+=dc*al*(1.-a);a+=al*(1.-a);if(a>.98)break;}}
      p=pn;
      float ph=exp(-pow((r-1.5)*5.,2.))*.006;col+=vec3(1.,.8,.5)*ph*(1.-a);
      if(r>R+.5&&dot(p,v)>0.)break;
    }
    gl_FragColor=vec4(col,a)*op;
    if(gl_FragColor.a<.003)discard;
  }`});
const BH=new THREE.Mesh(new THREE.SphereGeometry(BHL,48,24),BHM);BH.scale.setScalar(BHR/BHL);BH.rotation.set(.35,0,.15);BH.renderOrder=999;scene.add(BH);
let bhOp=0;const BHC=new THREE.Vector3();
const BHDOT=new THREE.Sprite(new THREE.SpriteMaterial({map:DOT,color:0xffb060,depthTest:false,sizeAttenuation:false,transparent:true}));BHDOT.scale.set(.028,.028,1);BHDOT.renderOrder=998;scene.add(BHDOT);
const BHDIR=()=>new THREE.Vector3(1,.13,.25).applyEuler(BH.rotation).normalize();
function blackhole(t){bhOp=Math.min(1,Math.max(0,(14-cam.position.length())/5));BH.visible=bhOp>0;BHDOT.material.opacity=1-bhOp;BHM.uniforms.op.value=bhOp;BHM.uniforms.time.value=t/1000;
  if(bhOp>0){BH.updateMatrixWorld();BHC.copy(cam.position);BH.worldToLocal(BHC);BHM.uniforms.cam.value.copy(BHC)}}
const SGR={n:'Sagittarius A*',t:'Supermassive black hole at the centre of the Milky Way',p:()=>new THREE.Vector3(0,0,0),fd:4.2,
  note:'A simulation: gravity bends the light of the glowing gas disk around the hole, so you see the disk above and below it too. Size not to scale.',
  r:[['Mass','≈ 4 million Suns'],['Distance from Earth','≈ 26,700 ly'],['Event horizon','≈ 24 million km across'],['For comparison','it fits inside the orbit of Mercury'],['First image','Event Horizon Telescope, 2022']]};
