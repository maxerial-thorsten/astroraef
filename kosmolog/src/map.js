// ===== Map: labels, photo pins, camera, object card, tour =====
let IMGV=0,cap=new Set(),solo=null,focusId=null,ti=-1,TOUR=[],showPics=true,intro=false;
try{showPics=localStorage.getItem('kosmos-pics')!=='0'}catch(e){}
const mobile=()=>innerWidth<=760;
// Reflection nebulae shine in broadband light, a narrowband filter does not help there
const REFL=new Set(['NGC 7023','M78','NGC 1333','IC 2118','NGC 7129','NGC 2261','NGC 1977']);
const tname=o=>REFL.has(o.id)?'Reflection nebula':TYPES[o.t][0];
const typeLine=o=>tname(o)+(o.con?' in '+o.con:'');
const title=o=>o.name||o.id;

function paint(){OBJ.forEach((o,i)=>{const on=vis[grp(o.t)],has=cap.has(o.id),pin=has&&showPics,c=new THREE.Color(has?TYPES[o.t][1]:'#8a8f99');
  OC.set(on?[c.r,c.g,c.b]:[0,0,0],i*3);OS[i]=!on||(pin&&o.id===focusId)?0:o===sel&&!pin?22:has?9:o.t==='G'?11:6});
  OG.attributes.color.needsUpdate=OG.attributes.size.needsUpdate=true;label()}

// Labels
const LB=$('labels');
const fixed=[{n:'Earth',p:sunP,c:'lb big under',v:()=>solOp<.3},{n:'Black hole Sgr A*',p:new THREE.Vector3(0,0,0),c:'lb bhl',v:()=>bhOp<.3},{n:'Virgo Cluster',p:OBJ.find(o=>o.id==='M87').pos.clone().add(new THREE.Vector3(0,-30,0)),c:'lb',far:1}]
  .concat(SPH.map(s=>({n:s.n,p:s.lp,c:'lb shell',v:()=>s.op>.25&&bhOp<.4})))
  .concat([{n:'',p:MID,c:'lb dist',v:()=>!!sel&&ti<0}]).concat([{n:'Sun',p:sunP,c:'lb big',v:()=>solOp>.3}]).concat(PL.map(([n],i)=>({n,p:PLW[i],c:i===2?'lb big':'lb',v:()=>solOp>.3})).sort((x,y)=>(y.n==='Earth')-(x.n==='Earth')))
  .concat([{n:'Solar System, enlarged',p:sunP.clone().add(new THREE.Vector3(0,-.45,0)),c:'lb shell',v:()=>solOp>.6}]);
fixed.forEach(f=>{f.el=document.createElement('div');f.el.className=f.c;f.el.textContent=f.n;LB.appendChild(f.el)});
const midL=fixed.find(f=>f.c==='lb dist');
const goBH=()=>{showBody(SGR);goTo(new THREE.Vector3(),4.2*vfit(),BHDIR(),2600)};fixed.find(f=>f.c==='lb bhl').el.addEventListener('click',goBH);
OBJ.forEach(o=>{o.el=document.createElement('div');o.el.className='lb';o.el.textContent=title(o);LB.appendChild(o.el)});
const tv=new THREE.Vector3();
function scr(p){tv.copy(p).project(cam);if(tv.z>1)return null;return [(tv.x+1)/2*innerWidth,(1-tv.y)/2*innerHeight]}

// Photo pins: one round thumbnail per photographed object, neighbours share one pin with a counter
let PINS=[];
// Where in the photo is the object? The brightest soft patch wins, sharp stars hardly count. Only for kinds with a clear middle
function objCentre(im,t){if(!/[GKP]/.test(t))return null;const n=48,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,0,0,n,n);const d=x.getImageData(0,0,n,n).data,A=[];for(let k=0;k<d.length;k+=4)A.push(.3*d[k]+.59*d[k+1]+.11*d[k+2]);
  const L=A.map((_,k)=>{const w=[];for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=k%n+i,Y=Math.floor(k/n)+j;if(X>=0&&Y>=0&&X<n&&Y<n)w.push(A[Y*n+X])}return w.sort((a,b)=>a-b)[w.length>>1]});
  const S=L.slice().sort((a,b)=>a-b),lo=S[Math.floor(n*n*.6)],mx=S[n*n-9];if(mx-lo<12)return null;
  let cx=.5,cy=.5;for(const rad of [.9,.35,.2,.2]){let W=0,X=0,Y=0;L.forEach((l,k)=>{const u=(k%n+.5)/n,v=(Math.floor(k/n)+.5)/n;if(Math.hypot(u-cx,v-cy)>rad)return;const z=Math.pow(Math.max(0,l-lo),2);W+=z;X+=z*u;Y+=z*v});if(!W)return null;cx=X/W;cy=Y/W}
  const at=L.filter((l,k)=>Math.hypot((k%n+.5)/n-cx,(Math.floor(k/n)+.5)/n-cy)<.045),m=at.reduce((a,b)=>a+b,0)/at.length;
  if(m<lo+(mx-lo)*.45)return null; // several galaxies in one photo: the middle between them is empty sky
  // another galaxy of similar weight: better leave the photo as it is than show the wrong one
  let near=0,all=0;L.forEach((l,k)=>{const z=Math.pow(Math.max(0,l-lo-(mx-lo)*.15),2);all+=z;if(Math.hypot((k%n+.5)/n-cx,(Math.floor(k/n)+.5)/n-cy)<.2)near+=z});if(near<all*.7)return null;
  return Math.max(Math.abs(cx-.5),Math.abs(cy-.5))<.05?null:[cx,cy]}
// A copy cut around the object; the photo itself is never touched
const PINC=new Map();
function pinImg(el,r,t){if(PINC.has(r.key)){el.src=PINC.get(r.key);return}el.src=r.thumb;if(!/[GKP]/.test(t))return;const im=new Image();im.onload=()=>{const q=objCentre(im,t);if(!q)return;const w=im.naturalWidth,h=im.naturalHeight,m=Math.min(w,h),a=Math.max(m*.3,Math.min(m/2,q[0]*w,(1-q[0])*w,q[1]*h,(1-q[1])*h))*2,S=144,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.imageSmoothingQuality='high';
    x.drawImage(im,Math.max(0,Math.min(w-a,q[0]*w-a/2)),Math.max(0,Math.min(h-a,q[1]*h-a/2)),a,a,0,0,S,S);const u=c.toDataURL('image/jpeg',.88);PINC.set(r.key,u);el.src=u};im.src=r.thumb}
function buildPins(){PINS.forEach(p=>p.el.remove());PINS=[];for(const id of Object.keys(IMG)){const o=OBJ.find(x=>x.id===id);if(!o)continue;
  const el=document.createElement('div');el.className='pin';el.style.setProperty('--c',TYPES[o.t][1]);el.innerHTML='<img alt=""><b></b><span></span>';pinImg(el.querySelector('img'),IMG[id].list[0],o.t);el.querySelector('span').textContent=title(o);LB.appendChild(el);PINS.push({o,el,b:el.querySelector('b'),n:0,members:[],x:0,y:0,on:false})}}
// Sun, Moon and planets: the photo stands beside the body on a short line, so nothing in the Solar System is covered
let BPINS=[];
function buildBodyPins(){BPINS.forEach(p=>p.el.remove());BPINS=[];BODY.forEach(b=>{if(!IMG[b.n])return;const el=document.createElement('div');el.className='bpin';el.innerHTML='<i></i><img alt=""><span></span>';el.querySelector('img').src=IMG[b.n].list[0].thumb;el.querySelector('span').textContent=b.n;LB.appendChild(el);BPINS.push({b,el,on:false,c:0,cx:0,cy:0})})}
const BDIR=[62,96].flatMap(r=>[-90,-140,-40,180,0,140,40,90].map(a=>[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180),r,a]));
function bodyPins(placed,free){const W=innerWidth,H=innerHeight,on=showPics&&solOp>.5&&!solo&&!intro&&ti<0,pts=on?BODY.map(b=>scr(b.p())).filter(Boolean):[],bot=card.classList.contains('open')&&mobile()?card.offsetTop:H-(mobile()?140:120);
  BPINS.forEach(p=>{const s=on?scr(p.b.p()):null;p.on=!!s&&s[0]>0&&s[0]<W&&s[1]>60&&s[1]<bot;if(!p.on){p.el.style.display='none';return}
    const cost=k=>{const [dx,dy]=BDIR[k],x=s[0]+dx,y=s[1]+dy;return (x<30||x>W-30||y<92||y>bot-50||!free(x,y+9,58,74)?100:0)+pts.filter(q=>Math.abs(q[0]-x)<32&&q[1]>y-32&&q[1]<y+46).length*10+(k===p.c?0:3)+k*.1};
    let best=p.c,bc=cost(p.c);if(bc>=10)BDIR.forEach((_,k)=>{const c=cost(k);if(c<bc){bc=c;best=k}});p.c=best;const [dx,dy,r,a]=BDIR[best];p.cx=s[0]+dx;p.cy=s[1]+dy;placed.push([p.cx,p.cy+9,54,72]);
    p.el.style.display='';p.el.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`;const st=p.el.style;st.setProperty('--dx',dx.toFixed(1)+'px');st.setProperty('--dy',dy.toFixed(1)+'px');st.setProperty('--r',(r-24)+'px');st.setProperty('--a',a+'deg');p.el.classList.toggle('on',curBody===p.b)})}
const W0=()=>innerWidth;
function label(){
  const d=cam.position.distanceTo(ctl.target),placed=intro||ti>=0?[]:[[mobile()?146:150,34,mobile()?292:300,64],[W0()-30,34,70,64]],W=innerWidth,H=innerHeight,nr=d<150;
  const free=(x,y,w,h)=>!placed.some(r=>Math.abs(r[0]-x)<(w+r[2])/2&&Math.abs(r[1]-y)<(h+r[3])/2);
  const show=(el,s,t)=>{if(s){el.style.display='';el.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,${t})`}else el.style.display='none'};
  // pins first
  PINS.forEach(p=>{p.on=false;p.members=[p.o]});const lead=[];
  if(showPics&&solOp<.2&&bhOp<.6)for(const p of PINS.slice().sort((a,b)=>(b.o===sel)-(a.o===sel))){if(!vis[grp(p.o.t)]||(ti>=0&&sel&&p.o.pos.distanceTo(sel.pos)<cam.position.distanceTo(sel.pos)*.6))continue;const sp=SPR.find(s=>s.userData.id===p.o.id);if(sp&&sp.userData.op>.4)continue;
    const s=scr(p.o.pos);if(!s||s[0]<-30||s[0]>W+30||s[1]<(intro?60:118)||s[1]>H+60||(mobile()&&!intro&&ti<0&&!cardOpen()&&s[1]>H-112))continue;const near=lead.find(q=>Math.hypot(q.x-s[0],q.y-s[1])<48);
    if(near){near.members.push(p.o);continue}p.x=s[0];p.y=s[1];p.on=true;lead.push(p)}
  lead.forEach(p=>placed.push([p.x,p.y-33,50,56]));
  PINS.forEach(p=>{show(p.el,p.on?[p.x,p.y]:null,'-100%');if(!p.on)return;p.el.classList.toggle('on',p.o===sel);const n=p.members.length;p.b.textContent=n>1?n:'';p.b.style.display=n>1?'':'none';
    const sp=p.el.lastChild,w=sp.textContent.length*6.4,ok=n===1&&free(p.x,p.y-72,w,14);sp.style.display=ok?'':'none';if(ok)placed.push([p.x,p.y-72,w,14])});
  bodyPins(placed,free);
  fixed.forEach(f=>{let s=BPINS.some(p=>p.on&&p.b.n===f.n)?null:scr(f.p);const un=f.c.includes('under'),w=f.el.textContent.length*7+10,y=s?s[1]+(un?14:f.c.includes('shell')||f.c.includes('dist')?0:-12):0;
    const ok=s&&s[0]>0&&s[0]<W&&y>0&&y<H&&(!f.far||d>150)&&(!f.v||f.v())&&free(s[0],y,w,18);if(ok)placed.push([s[0],y,w,18]);show(f.el,ok?s:null,un?'30%':f.c.includes('shell')||f.c.includes('dist')?'-50%':'-150%');
    // Earth always gets its name: beside or below the dot if there is no room above
    if(!ok&&s&&f.n==='Earth'&&!un&&f.v()){const q=[[34,0],[0,16],[34,16],[-34,0],[34,-14],[0,32],[60,8]].find(q=>free(s[0]+q[0],s[1]+q[1],46,16));if(q){placed.push([s[0]+q[0],s[1]+q[1],46,16]);show(f.el,[s[0]+q[0],s[1]+q[1]],'-50%')}}});
  // a few names only, the closest and best known first
  let left=ti>=0||solOp>.5?0:mobile()?(nr?9:8):22;
  const list=OBJ.map(o=>({o,od:cam.position.distanceTo(o.pos),pr:o===sel?0:o.name?2:3})).sort((a,b)=>a.pr-b.pr||a.od-b.od);
  for(const {o,od,pr} of list){let s=null;const pin=cap.has(o.id)&&showPics;
    if(!pin&&vis[grp(o.t)]&&(o===sel||(left>0&&((pr<3&&od<d*1.3)||(pr===3&&od<d*.35)))))s=scr(o.pos);
    if(s){const w=o.el.textContent.length*7+12;if(s[0]<w/2||s[0]>W-w/2||s[1]<20||s[1]>H||!free(s[0],s[1]-12,w,22))s=o===sel?s:null;else{placed.push([s[0],s[1]-12,w,22]);left--}}
    o.el.className='lb'+(o===sel?' on':'');show(o.el,s,'-150%')}
}

// Camera
let fly=null;
function goTo(target,dist,dir,dur){const t=target.clone(),off=(dir||cam.position.clone().sub(ctl.target).normalize()).multiplyScalar(dist);
  fly={t0:performance.now(),dur:matchMedia('(prefers-reduced-motion:reduce)').matches?1:(dur||1400),a:ctl.target.clone(),b:t,ca:cam.position.clone(),cb:t.clone().add(off)}}
const vfit=()=>Math.max(1,.9/(innerWidth/innerHeight));
const VIEWS={kosmos:(d)=>goTo(new THREE.Vector3(0,60,0),1500*vfit(),new THREE.Vector3(0,.75,.66),d),mw:(d)=>goTo(new THREE.Vector3(0,0,0),105*vfit(),new THREE.Vector3(0,.68,.73),d),sonne:(d)=>goTo(sunP,9*vfit(),new THREE.Vector3(.3,.55,.78),d),erde:(d)=>goTo(sunP,.9*vfit(),new THREE.Vector3(.2,.7,.68),d)};
const scaleOn=v=>document.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===v));
// The line at the bottom is a zoom: tap a place, or slide along to travel without steps
const SCL=$('scale'),SV=['erde','sonne','mw','kosmos'],SD=[.9,9,105,1500],ST=[()=>sunP,()=>sunP,()=>new THREE.Vector3(),()=>new THREE.Vector3(0,60,0)];
const WHERE={erde:['Earth','Sun, Moon and planets'],sonne:['Nearby','A few thousand light-years around us'],mw:['Milky Way','100,000 light-years across'],kosmos:['Universe','Millions of light-years away']};
const spOf=dd=>{const n=dd/vfit();if(n<=SD[0])return 0;for(let i=0;i<3;i++)if(n<SD[i+1])return i+Math.log(n/SD[i])/Math.log(SD[i+1]/SD[i]);return 3};
function spSet(p){fly=null;p=Math.max(0,Math.min(3,p));const i=Math.min(2,Math.floor(p)),f=p-i,t=ST[i]().clone().lerp(ST[i+1](),f),dir=cam.position.clone().sub(ctl.target).normalize();ctl.target.copy(t);cam.position.copy(t).add(dir.multiplyScalar(SD[i]*Math.pow(SD[i+1]/SD[i],f)*vfit()))}
function goView(v){select(null);scaleOn(v);VIEWS[v]()}
let sT=null,sDrag=null;function scaleUse(ms){SCL.classList.add('use');clearTimeout(sT);if(ms)sT=setTimeout(()=>SCL.classList.remove('use'),ms)}
const sP=x=>{const r=SCL.getBoundingClientRect();return (x-r.left)/r.width*4-.5};
SCL.addEventListener('pointerdown',e=>{sDrag={x:e.clientX,m:false};SCL.setPointerCapture(e.pointerId);scaleUse()});
SCL.addEventListener('pointermove',e=>{if(!sDrag)return;if(Math.abs(e.clientX-sDrag.x)>6)sDrag.m=true;if(sDrag.m)spSet(sP(e.clientX))});
SCL.addEventListener('pointerup',e=>{if(!sDrag)return;if(!sDrag.m)goView(SV[Math.max(0,Math.min(3,Math.round(sP(e.clientX))))]);sDrag=null;scaleUse(1800)});
SCL.addEventListener('pointercancel',()=>{sDrag=null;scaleUse(1200)});
SCL.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&e.detail===0)goView(b.dataset.v)});SCL.addEventListener('focusin',()=>scaleUse(2500));
let wKey='',wP=-1;
function where(dd){const p=spOf(dd);if(Math.abs(p-wP)>.004){wP=p;SCL.style.setProperty('--p',p.toFixed(3))}
  const v=SV[Math.round(p)],off=ctl.target.distanceTo(sunP)>Math.max(12,dd);let w=WHERE[v];
  const so=solo&&OBJ.find(o=>o.id===solo);if(soloB)w=[soloB.id,IMG[soloB.id]?soloB.b.t.replace(/ \(.*/,''):'Picture: NASA'];else if(so)w=[title(so),skySp?'Sky survey image: DSS2 / CDS':fmt(so.d)+' from Earth'];else if(sel)w=WHERE[sel.gcd>R0?'kosmos':sel.d<8000?'sonne':'mw'];else if(off)w=ctl.target.length()<4?['Galactic centre',fmt(26700)+' from Earth']:WHERE[ctl.target.length()>R0?'kosmos':'mw'];
  if(wKey!==w[0]+w[1]){wKey=w[0]+w[1];$('wt').textContent=w[0];$('ws').textContent=w[1];scaleOn(off||so||soloB?'':v)}}
function frame(o){if(solo)setSolo(null);scaleOn('');const span=sunP.distanceTo(o.pos),dir=cam.position.clone().sub(ctl.target).normalize();dir.y=Math.max(dir.y,.55);dir.normalize();goTo(MID,Math.max(span*1.25,1.5)*vfit()*(mobile()?1.25:1),dir)}
function offs(){const c=mobile()?(ti>=0?$('tour'):card):card;if(!c.classList.contains('open')){cam.clearViewOffset();return}
  if(!mobile())cam.setViewOffset(innerWidth,innerHeight,(card.offsetWidth+24)/2,0,innerWidth,innerHeight);else cam.setViewOffset(innerWidth,innerHeight,0,Math.min(c.offsetHeight,innerHeight*.5)/2-10,innerWidth,innerHeight)}

// Photos in space: only the photo you are at is shown large, so pictures never cover each other
const SPR=[],TL=new THREE.TextureLoader(),VIG=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,20,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
function buildSprites(){const v=++IMGV;SPR.forEach(s=>{scene.remove(s);if(s.material.map)s.material.map.dispose();s.material.dispose()});SPR.length=0;skySp=null;
for(const oid of Object.keys(IMG)){const o=OBJ.find(x=>x.id===oid);if(!o)continue;
  TL.load(IMG[oid].src,t0=>{if(v===IMGV)mkSprite(o,t0.image)})}}
function mkSprite(o,im,sky){const k=Math.min(1,1024/Math.max(im.width,im.height)),q=sky?null:objCentre(im,o.t),hx=q?Math.max(.3,Math.min(q[0],1-q[0])):.5,hy=q?Math.max(.3,Math.min(q[1],1-q[1])):.5,cv=document.createElement('canvas');cv.width=Math.round(im.width*k*hx*2);cv.height=Math.round(im.height*k*hy*2);const cx2=cv.getContext('2d');cx2.drawImage(im,q?(hx-q[0])*im.width*k:0,q?(hy-q[1])*im.height*k:0,im.width*k,im.height*k);
    const id=cx2.getImageData(0,0,cv.width,cv.height),D=id.data;
    // brighten luminance only, colours keep their hue
    // the grey of the sky background goes, so that the object floats in space without a visible frame
    let bg=.05;if(!sky&&/[GKO]/.test(o.t)){const L=[];for(let k=0;k<D.length;k+=4*97)D[k+3]>250&&L.push((.3*D[k]+.59*D[k+1]+.11*D[k+2])/255);L.sort((a,b)=>a-b);bg=Math.max(.05,Math.min(.4,L[Math.floor(L.length*.5)]+.015))}
    for(let k=0;k<D.length;k+=4){const Y=(.3*D[k]+.59*D[k+1]+.11*D[k+2])/255;if(Y<=0)continue;const n=sky?Y*.85:Math.pow(Math.max(0,(Y-bg)/(1-bg)),.75)*1.15,f=n/Y;D[k]*=f;D[k+1]*=f;D[k+2]*=f}cx2.putImageData(id,0,0);const tx=new THREE.CanvasTexture(cv);
    if('colorSpace' in tx)tx.colorSpace=THREE.SRGBColorSpace;else tx.encoding=THREE.sRGBEncoding;
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,alphaMap:VIG,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));
    const s=o.t==='G'?(o.gcd>R0?150:6):1.4,a=cv.width/cv.height;sp.scale.set(a>=1?s:s*a,a>=1?s/a:s,1);sp.position.copy(o.pos);sp.userData={id:o.id,op:0};sp.visible=false;SPR.push(sp);scene.add(sp);return sp}
// No photo of your own yet: flying there shows the sky survey image, and only then. It never appears on the map itself
const CLOSE=new Map();let skySp=null;
function closeUp(o){if(!CLOSE.has(o.id)){const p=new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=closeFile(o)}).catch(()=>skyImg(o).then(x=>x.im));p.catch(()=>CLOSE.delete(o.id));CLOSE.set(o.id,p)}return CLOSE.get(o.id)}
function skyDrop(){if(!skySp)return;const s=skySp;skySp=null;const i=SPR.indexOf(s);if(i<0)return;SPR.splice(i,1);scene.remove(s);s.material.map.dispose();s.material.dispose()}
async function skyFly(o){goTo(o.pos,o.t==='G'?170:o.gcd>R0?25:2);let im;try{im=await closeUp(o)}catch(e){if(sel===o)toast(navigator.onLine===false?'The sky image needs an internet connection':'The sky image cannot be loaded right now');return}
  if(sel!==o||solo||ti>=0||IMG[o.id]||!cardOpen())return;skyDrop();skySp=mkSprite(o,im,true);skySp.userData.sky=true;soloFly(o)}
const TANF=()=>Math.tan(cam.fov*Math.PI/360),sprQ=s=>Math.max(s.scale.x,s.scale.y)/(2*cam.position.distanceTo(s.position)*TANF());
let sprT=0;function sprites(now){const sk=1-Math.exp(-Math.min(200,now-sprT)/130);sprT=now;let f=null;
  if(solo)f=solo;else if(showPics&&!(boot&&boot.on)){if(sel&&IMG[sel.id])f=sel.id;else{let bd=.45;SPR.forEach(s=>{if(s.userData.sky||sprQ(s)<.25)return;tv.copy(s.position).project(cam);if(tv.z>1)return;const e=Math.hypot(tv.x,tv.y);if(e<bd){bd=e;f=s.userData.id}})}}
  if(f!==focusId){focusId=f;paint()}
  SPR.forEach(s=>{const me=s.userData.id===f,q=me?sprQ(s):0,t=me?(solo?1:Math.min(1,Math.max(0,(q-.24)/.22))*(1-solOp)):0;s.userData.op+=(t-s.userData.op)*sk;s.layers.set(solo&&me?1:0);s.material.opacity=s.userData.op;s.visible=s.userData.op>.01});if(skySp&&solo!==skySp.userData.id&&skySp.userData.op<.01)skyDrop()}

// Object card
const card=$('card');
// Sun, Moon and planets: your photo, or a NASA picture as long as there is none, with the facts below
let soloB=null;const NASA=b=>b.n==='Earth'?'boot/earth.webp':'sky/p/'+b.n.toLowerCase()+'.webp',BIMG=new Map();
function bodyPic(b){const src=IMG[b.n]?IMG[b.n].src:NASA(b);if(!BIMG.has(src)){const p=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});p.catch(()=>BIMG.delete(src));BIMG.set(src,p)}return BIMG.get(src)}
// A small planet in a big black frame: cut to what is there, moons included. The black sky becomes transparent, colours stay as they are
function bodyCut(im){const W=im.width,H=im.height,n=Math.min(1,1000/Math.max(W,H)),w=Math.round(W*n),h=Math.round(H*n),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h).data,lum=(i,j)=>{const k=(j*w+i)*4;return Math.max(d[k],d[k+1],d[k+2])};
  // how bright is the sky at the edge of the photo
  const E=[];for(let i=0;i<w;i+=3)E.push(lum(i,1),lum(i,h-2));for(let j=0;j<h;j+=3)E.push(lum(1,j),lum(w-2,j));E.sort((a,b)=>a-b);const bg=Math.min(60,E[E.length>>1]),hi=Math.max(42,bg+24);
  let x0=w,x1=0,y0=h,y1=0;for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++)if(lum(i,j)>hi&&lum(i+1,j)>hi*.7&&lum(i,j+1)>hi*.7){if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}
  let r=[0,0,w,h];if(x1>x0&&Math.max(x1-x0,y1-y0)<Math.max(w,h)*.8){const m=Math.max(x1-x0,y1-y0)*.12+6,a=Math.max(0,x0-m),b=Math.max(0,y0-m);r=[a,b,Math.min(w,x1+m)-a,Math.min(h,y1+m)-b]}
  const f=Math.min(1024/Math.max(r[2],r[3]),1/n),o=document.createElement('canvas');o.width=Math.max(2,Math.round(r[2]*f));o.height=Math.max(2,Math.round(r[3]*f));const y=o.getContext('2d',{willReadFrequently:true});y.imageSmoothingQuality='high';y.drawImage(im,r[0]/n,r[1]/n,r[2]/n,r[3]/n,0,0,o.width,o.height);
  const q=y.getImageData(0,0,o.width,o.height),D=q.data;for(let k=0;k<D.length;k+=4)D[k+3]=Math.min(D[k+3],Math.max(0,Math.max(D[k],D[k+1],D[k+2])-bg*1.5-5)*11);y.putImageData(q,0,0);return o}
async function bodyFly(b){const near=()=>goTo(b.p().clone(),b.fd||.12,b===SGR?BHDIR():null,1200);if(b===SGR){near();return}let im;try{im=await bodyPic(b)}catch(e){near();if(mobile())mini(false);toast(navigator.onLine===false?'The picture needs an internet connection':'The picture cannot be loaded right now');return}
  if(curBody!==b||sel||solo||ti>=0||!cardOpen())return;skyDrop();const cv=bodyCut(im),tx=new THREE.CanvasTexture(cv);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthWrite:false,depthTest:false,transparent:true,opacity:0})),a=cv.width/cv.height,s=1.4;
  sp.scale.set(a>=1?s:s*a,a>=1?s/a:s,1);sp.position.copy(b.p());sp.userData={id:b.n,op:0,sky:true};sp.renderOrder=9;sp.visible=false;SPR.push(sp);scene.add(sp);skySp=sp;soloB={id:b.n,pos:sp.position.clone(),b};setSolo(b.n);if(mobile())mini(false);soloFit(soloB,1400)}
function setSolo(id){if(!id&&soloB){soloB=null;VIEWS.erde(900)}solo=id;cam.layers.set(id?1:0);document.body.classList.toggle('solo',!!id);$('cfly').textContent=id?'Show all':'Fly there'}
function mini(m){card.classList.toggle('mini',m);$('cmore').textContent=m?'More about it':'Show less';if(!m)card.scrollTop=0;offs();if(solo&&(sel||soloB)&&mobile())soloFit(sel||soloB,450)}
// At an object: its picture above, everything about it below. Pushing the card down gives the picture the whole screen
function soloFit(o,dur){const sp=SPR.find(s=>s.userData.id===o.id);if(!sp)return;const m=mobile(),T=TANF(),z=sp.userData.sky&&!soloB?1.2:1,fh=m?Math.max(.25,(innerHeight-card.offsetHeight-150)/innerHeight)*z:.8,fw=m?.96*z:Math.max(.4,(innerWidth-card.offsetWidth-80)/innerWidth);
  goTo(o.pos,Math.max(sp.scale.y/(2*T*fh),sp.scale.x/(2*T*cam.aspect*fw)),null,dur)}
function soloFly(o){if(!SPR.some(s=>s.userData.id===o.id))return false;setSolo(o.id);if(mobile())mini(false);soloFit(o,1600);return true}
function heroOf(key,label){const im=IMG[key],h=$('chero');h.hidden=!im;$('cshare').hidden=!im;card.classList.toggle('has',!!im);if(!im)return;
  h.querySelector('img').src=im.list[0].src;h.querySelector('img').alt=label+', your photo';h.querySelector('span').textContent=im.list.length>1?im.list.length+' photos':'';h.onclick=()=>viewer(im.list[0].key)}
const rowsHTML=r=>r.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
const arc=v=>v>=60?num(v/60)+'°':v>=1?num(v)+'′':Math.round(v*60)+'″';
let pulseOn=false;
// The back key closes the card first. Checked a moment later, because one card often follows another
const cardOpen=()=>card.classList.contains('open')||$('gal').classList.contains('open');
function cardLay(){if(cardOpen())layOpen('card',()=>{clusterClose();select(null)});else setTimeout(()=>{if(!cardOpen())layClose('card')},0)}
function select(o,quiet){if(solo&&!(o&&o.id===solo&&IMG[solo]))setSolo(null);sel=o;curBody=null;if(!o){card.classList.remove('open');document.body.classList.remove('carded');ray.geometry.setFromPoints([sunP,sunP]);paint();offs();cardLay();return}
  ray.geometry.setFromPoints([sunP,o.pos]);MID.copy(sunP).add(o.pos).multiplyScalar(.5);midL.el.textContent=fmt(o.d);pulseT0=performance.now();
  if(!quiet&&!IMG[o.id])closeUp(o).catch(()=>{}); // ready before the flight starts
  if(quiet){card.classList.remove('open');paint();offs();cardLay();return}
  const has=!!IMG[o.id];$('cn').textContent=title(o);$('ci').textContent=(o.name?o.id+', ':'')+tname(o).toLowerCase();$('cl').innerHTML=esc(fmt(o.d))+'<span> from Earth</span>';
  heroOf(o.id,title(o));const [when,era]=lightInfo(o.d);
  $('cstory').innerHTML=`${has?'The light in your photo':'Its light'} left ${esc(when)}. <span>Earth back then</span> ${esc(era)}.`;
  const rows=[];if(o.con)rows.push(['Constellation',o.con]);
  rows.push(['Where it is',o.t==='G'?'outside the Milky Way':o.gcd>55?'in the halo, far above the disk':Math.abs(o.real[2])>3?'above or below the disk':'in the disk of the Milky Way']);
  if(o.mag!=null)rows.push(['Brightness',num(o.mag)+' mag']);
  if(o.size)rows.push(['Size in the sky',o.size[0]===o.size[1]?arc(o.size[0]):arc(o.size[0])+' × '+arc(o.size[1])],['Real size','≈ '+num(o.diam>=1000?Math.round(o.diam/1000)*1000:Math.round(o.diam))+' ly']);
  if(o.t==='G'&&o.diam)rows.push(['For comparison','Milky Way ≈ 100,000 ly']);
  $('cd').innerHTML=rowsHTML(rows)+(o.approx?'<dt></dt><dd class="fine">rounded catalogue values</dd>':'');
  const n=tonightLine(o);$('cton').hidden=!n;$('cton').innerHTML=n||'';$('cton').onclick=()=>obsOpen(o.id);
  $('cfly').hidden=false;card.classList.remove('bod');mini(mobile());card.classList.add('open');document.body.classList.add('carded');paint();offs();cardLay()}
function showBody(b){select(null);curBody=b;scaleOn('');$('cn').textContent=b.n;$('ci').textContent=b.t;$('cl').textContent='';heroOf(b.n,b.n);$('cstory').textContent=b.note||'';$('cd').innerHTML=rowsHTML(b.r);$('cton').hidden=true;$('cfly').hidden=false;
  if(b!==SGR)bodyPic(b).catch(()=>{});card.classList.add('bod');mini(mobile());card.classList.add('open');document.body.classList.add('carded');offs();cardLay()}
$('cx').onclick=()=>select(null);
$('cmore').onclick=$('cgrab').onclick=()=>mini(!card.classList.contains('mini'));
document.querySelector('.ctxt').onclick=()=>{if(card.classList.contains('mini'))mini(false)};
// Pull the strip up for more, push it down to make it small or close it
{let y0=null;card.addEventListener('touchstart',e=>{y0=card.scrollTop<=0?e.touches[0].clientY:null},{passive:true});card.addEventListener('touchend',e=>{if(y0===null||!mobile())return;const d=e.changedTouches[0].clientY-y0,m=card.classList.contains('mini');y0=null;if(m&&d<-24)mini(false);else if(!m&&d>50&&card.scrollTop<=0)mini(true);else if(m&&d>30)select(null)},{passive:true})}
$('cfly').onclick=()=>{if(!sel&&curBody){if(solo){setSolo(null);if(mobile())mini(true)}else bodyFly(curBody);return}if(!sel)return;if(solo){setSolo(null);if(mobile())mini(true);frame(sel);return}if(!soloFly(sel))skyFly(sel)};
$('cadd').onclick=()=>{const id=sel?sel.id:curBody?curBody.n:null;if(id)addTo(id)};
$('cshare').onclick=()=>{const id=sel?sel.id:curBody?curBody.n:null;if(id&&IMG[id])shareOpen(IMG[id].list[0].key)};

// Search: on the phone a magnifier, the field opens when it is needed
const finding=on=>document.body.classList.toggle('finding',on);
$('sbtn').onclick=()=>{finding(true);$('q').focus()};$('q').addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==$('q')&&!$('q').value)finding(false)},120));
const FIND=OBJ.map(o=>({id:o.id,n:title(o),s:(o.id+' '+o.id.replace(' ','')+' '+o.name+' '+(o.con||'')).toLowerCase(),t:typeLine(o),c:TYPES[o.t][1],go:()=>{select(o);frame(o)}}))
  .concat([{id:'Sgr A*',n:'Black hole Sagittarius A*',s:'sgr a* sagittarius a black hole center centre',t:'Centre of the Milky Way',c:'#ffb060',go:goBH}]).concat(BODY.map(b=>({id:b.n,n:b.n,s:b.n.toLowerCase(),t:b.t,c:'#ffe6a0',go:()=>{VIEWS.erde();showBody(b)}})));
let fres=[];
function find(v){v=v.toLowerCase().trim();const sq=v.replace(/\s+/g,'');fres=!v?[]:FIND.map(f=>({f,r:f.id.toLowerCase().replace(/\s/g,'')===sq?0:f.n.toLowerCase().startsWith(v)?1:f.s.includes(v)?2:9})).filter(x=>x.r<9).sort((a,b)=>a.r-b.r).slice(0,6).map(x=>x.f);
  $('qres').innerHTML=fres.map((f,i)=>`<button data-i="${i}"><i style="background:${f.c}"></i><span>${esc(f.n)}<small>${esc(f.n===f.id?f.t:f.id+' · '+f.t)}</small></span></button>`).join('')||(v?'<p>Nothing found. Try a name or a number, such as Orion or M42.</p>':'');$('qres').classList.toggle('open',!!v)}
$('q').addEventListener('input',e=>find(e.target.value));
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'&&fres[0])go(0);if(e.key==='Escape'){find('');e.target.blur()}});
function go(i){const f=fres[i];$('q').value='';find('');$('q').blur();finding(false);if(f)f.go()}
$('qres').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)go(+b.dataset.i)});

// Several photos in one place: choose one
function cluster(list){$('gal').querySelector('h3').textContent=list.length+' photographed objects here';$('strip').innerHTML=list.map(o=>`<button data-id="${o.id}"><img src="${IMG[o.id].list[0].thumb}" alt="">${esc(title(o))}</button>`).join('');select(null);$('gal').classList.add('open');document.body.classList.add('carded');cardLay()}
function clusterClose(){$('gal').classList.remove('open');if(!card.classList.contains('open'))document.body.classList.remove('carded');cardLay()}
$('strip').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;const o=OBJ.find(x=>x.id===b.dataset.id);clusterClose();select(o);frame(o)});$('galx').onclick=clusterClose;

// Tour: from the outside in through your own photos, then home
function tourGo(i){if(!TOUR.length){toast('Add photos first, then the tour can start.');return}if(solo)setSolo(null);clusterClose();ti=Math.max(0,Math.min(TOUR.length,i));document.body.classList.add('touring');$('tour').classList.add('open');layOpen('tour',()=>{if(ti>=0)tourEnd()});
  $('tprev').disabled=ti===0;$('tnext').textContent=ti>=TOUR.length?'Again':ti===TOUR.length-1?'Home':'Next';$('tprog').style.width=(ti/TOUR.length*100)+'%';
  if(ti===TOUR.length){select(null);$('tname').textContent='Home';$('tdist').textContent='Earth and the Solar System';offs();goTo(sunP,.9*vfit(),new THREE.Vector3(.2,.7,.68),3200);return}
  const o=TOUR[ti],dir=sunP.clone().sub(o.pos).normalize();dir.y+=.25;dir.normalize();
  const prev=ti>0?TOUR[ti-1].pos:cam.position,dur=1800+Math.min(2600,Math.log10(1+prev.distanceTo(o.pos))*900),sp=SPR.find(s=>s.userData.id===o.id),sc=sp?Math.max(sp.scale.y,sp.scale.x/cam.aspect*.95):1.4;
  select(o,true);$('tname').textContent=title(o);$('tdist').textContent=`${ti+1} of ${TOUR.length} · ${fmt(o.d)}`;offs();goTo(o.pos,sc*1.45,dir,dur)}
function tourEnd(){ti=-1;document.body.classList.remove('touring');$('tour').classList.remove('open');select(null);layClose('tour');scaleOn('mw');VIEWS.mw()}
$('tnext').onclick=()=>tourGo(ti>=TOUR.length?0:ti+1);$('tprev').onclick=()=>tourGo(ti-1);$('tend').onclick=tourEnd;
addEventListener('keydown',e=>{if(ti<0)return;if(e.key==='ArrowRight'){e.preventDefault();tourGo(ti>=TOUR.length?0:ti+1)}if(e.key==='ArrowLeft')tourGo(ti-1);if(e.key==='Escape')tourEnd()});

// Tap
let down=null;
renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];if(document.body.classList.contains('finding')||$('qres').classList.contains('open')){$('q').value='';find('');$('q').blur()}});
renderer.domElement.addEventListener('pointerup',e=>{if(solo||intro||ti>=0||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const X=e.clientX,Y=e.clientY;
  if($('gal').classList.contains('open'))clusterClose();
  const bp=BPINS.filter(p=>p.on).map(p=>({p,d:Math.hypot(p.cx-X,p.cy-Y)})).filter(x=>x.d<30).sort((a,b)=>a.d-b.d)[0];if(bp){showBody(bp.p.b);return}
  const p=PINS.filter(p=>p.on).map(p=>({p,d:Math.hypot(p.x-X,p.y-32-Y)})).filter(x=>x.d<30).sort((a,b)=>a.d-b.d)[0];
  if(p){if(p.p.members.length>1)cluster(p.p.members);else{select(p.p.o);frame(p.p.o)}return}
  {const s=scr(new THREE.Vector3());if(s&&Math.hypot(s[0]-X,s[1]-Y)<(bhOp>.2?90:22)){goBH();return}}
  if(solOp>.3){let bb=null,bd2=30;BODY.forEach(b=>{const s=scr(b.p());if(!s)return;const dd=Math.hypot(s[0]-X,s[1]-Y);if(dd<bd2){bd2=dd;bb=b}});if(bb){showBody(bb);return}}
  if(focusId){const s=SPR.find(s=>s.userData.id===focusId);if(s&&s.userData.op>.5){const q=scr(s.position),r=innerHeight*sprQ(s)*.35;if(q&&Math.hypot(q[0]-X,q[1]-Y)<r){const o=OBJ.find(o=>o.id===focusId);if(sel===o)viewer(IMG[o.id].list[0].key);else select(o);return}}}
  let best=null,bd=28;OBJ.forEach(o=>{if(!vis[grp(o.t)])return;const s=scr(o.pos);if(!s)return;const dd=Math.hypot(s[0]-X,s[1]-Y);if(dd<bd){bd=dd;best=o}});
  if(best){select(best);frame(best)}});

function size(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();offs()}
ctl.addEventListener('start',()=>{fly=null;document.body.classList.add('touching')});ctl.addEventListener('end',()=>document.body.classList.remove('touching'));
let last=0;
// The opening itself is a film of prepared pictures (src/boot.js). Meanwhile the map only gets ready behind it
const boot=window.KBOOT&&KBOOT.on?{ready:false,warm:0,show:false,on:true}:null;
function bootDone(skip){if(!boot||!boot.on)return;boot.on=false;boot.show=true;
  PINS.filter(p=>p.on).sort((a,b)=>a.x-b.x).forEach((p,i)=>p.el.style.transitionDelay=(skip?0:.1+i*.2)+'s');const c=document.body.classList;c.remove('boot');c.add('booted');setTimeout(()=>{c.remove('booted');PINS.forEach(p=>p.el.style.transitionDelay='')},2600);scaleUse(4500)}
if(boot){KBOOT.show=()=>{boot.show=true};KBOOT.done=bootDone;setTimeout(()=>{boot.ready=true},1800)}
function loop(t){requestAnimationFrame(loop);if(boot&&!boot.show){if(boot.warm>3)return;if(!boot.ready&&boot.warm>1)return;if(++boot.warm>3)KBOOT.go()}else if(boot&&boot.on&&++boot.warm>12)KBOOT.end(false); // the film stands still until the map runs behind it
  const m=document.body.dataset.mode;if(mobile()&&m!=='map'||document.body.classList.contains('covered'))return; // map is hidden: save battery
  if(fly){const k=Math.min(1,(t-fly.t0)/fly.dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    ctl.target.lerpVectors(fly.a,fly.b,e);const ea=1-Math.pow(1-k,3);cam.position.lerpVectors(fly.ca,fly.cb,intro?e:ea);if(k>=1)fly=null}
  solar(t);blackhole(t);if(ti<0)pulse(t);else PULSE.visible=false;sprites(t);if(BULGE)BULGE.material.opacity=1-bhOp;const dd=cam.position.distanceTo(ctl.target);sphOp(dd);sun.material.opacity=1-solOp*.8;const fk=Math.min(1,Math.max(.35,(dd-6)/45));DISK.forEach(m=>m.material.opacity=m.userData.op*fk*(1-.9*solOp)*(1-.75*bhOp));
  ctl.update();renderer.render(scene,cam);if(t-last>33){label();where(dd);last=t}}

// Introduction: a flight from home to the galaxies
const ISTEP=[['erde','Home','Earth, the Moon, the planets. This is where every photo starts.',600],['sonne','Our neighbourhood','Nebulae and star clusters lie all around us, each at its real distance.',3200],['mw','The Milky Way','Even light needs about 100,000 years to cross it.',3200],['kosmos','And beyond','Other galaxies, millions of light-years away.',3400]];
let ist=0,iT=null;
function introStart(){select(null);intro=true;document.body.classList.add('intro');$('intro').classList.add('open');introStep(0)}
function introStep(i){ist=i;clearTimeout(iT);const last=i>=ISTEP.length;$('iend').hidden=!last;$('istep').hidden=last;$('intro').classList.toggle('end',last);
  if(last){scaleOn('mw');VIEWS.mw(4000);return}const [v,h,p,d]=ISTEP[i];$('ih').textContent=h;$('ip').textContent=p;$('istep').classList.remove('in');void $('istep').offsetWidth;$('istep').classList.add('in');VIEWS[v](d);$('idots').innerHTML=ISTEP.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('');
  iT=setTimeout(()=>introStep(i+1),d+3000)}
function introEnd(){clearTimeout(iT);intro=false;document.body.classList.remove('intro');$('intro').classList.remove('open');try{localStorage.setItem('kosmolog-seen','1')}catch(e){}rebuildIMG()}
$('istep').onclick=()=>introStep(ist+1);$('iskip').onclick=e=>{e.stopPropagation();introStep(ISTEP.length)};
