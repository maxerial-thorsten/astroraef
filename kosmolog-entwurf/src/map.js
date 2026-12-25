// ===== Map: labels, photo pins, camera, object card, tour =====
let IMGV=0,cap=new Set(),solo=null,focusId=null,ti=-1,TOUR=[],showPics=true,intro=false;
try{showPics=localStorage.getItem('kosmos-pics')!=='0'}catch(e){}
const mobile=()=>innerWidth<=760;
// Reflection nebulae shine in broadband light, a narrowband filter does not help there
const REFL=new Set(['NGC 7023','M78','NGC 1333','IC 2118','NGC 7129','NGC 2261','NGC 1977']);
const tname=o=>REFL.has(o.id)?'Reflection nebula':TYPES[o.t][0];
const typeLine=o=>tname(o)+(o.con?' in '+o.con:'');
const title=o=>o.name||o.id;

// Unphotographed objects are quiet grey, photographed ones light up in the colour of their kind
let BIG=new Set(),PILL=[];const PLE=[];
function tint(){OBJ.forEach((o,i)=>{const on=vis[grp(o.t)],has=cap.has(o.id)&&showPics,c=new THREE.Color(has?TYPES[o.t][1]:'#9aa1ad');if(has)c.lerp(new THREE.Color('#fff'),.25);else c.multiplyScalar(.72);
  OC.set([c.r,c.g,c.b],i*3);const w=o.t==='G'?(o.gcd>R0?26:5):.5;OS[i]=!on||(has&&(o.id===focusId||BIG.has(o.id)))?0:o===sel?-w*1.5:has?w*1.5:w});OG.attributes.color.needsUpdate=OG.attributes.size.needsUpdate=true}
function paint(){tint();label()}

// Labels
const LB=$('labels');
// Seen from far away the Milky Way is drawn larger, otherwise it would be a speck between the galaxies
let MS=1;const EARTH=sunP.clone(),apos=o=>MS>1.001&&o.gcd<R0?o.pos.clone().multiplyScalar(MS):o.pos;
const fixed=[{n:'Earth',p:EARTH,c:'lb big under',v:()=>solOp<.3},{n:'Black hole Sgr A*',p:new THREE.Vector3(0,0,0),c:'lb bhl',v:()=>bhOp<.3}]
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
// The object is cut free from its background: find it, crop around it, make the empty sky transparent, fade the edge
const GLOW=new Map();
function glow(im,t){const S=320,n=36,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true}),w=im.naturalWidth,h=im.naturalHeight,m=Math.min(w,h);x.drawImage(im,0,0,n,n);const d=x.getImageData(0,0,n,n).data,L=[];for(let k=0;k<d.length;k+=4)L.push(.3*d[k]+.59*d[k+1]+.11*d[k+2]);
  const so=L.slice().sort((a,b)=>a-b),lo=so[Math.floor(n*n*.6)];let cx=.5,cy=.5,rad=.8,sp=.3;for(let q=0;q<3;q++){let W=0,X=0,Y=0,V=0;L.forEach((l,k)=>{const u=(k%n+.5)/n,v=(Math.floor(k/n)+.5)/n,g=Math.hypot(u-cx,v-cy);if(g>rad)return;const z=Math.pow(Math.max(0,l-lo),1.6)*(1-g/rad*.5);W+=z;X+=z*u;Y+=z*v;V+=z*g*g});if(W>0){cx=X/W;cy=Y/W;sp=Math.sqrt(V/W)}rad=.38}
  const side=m*(t==='G'?Math.min(.96,Math.max(.5,sp*5.2)):.96),sx=Math.min(w-side,Math.max(0,cx*w-side/2)),sy=Math.min(h-side,Math.max(0,cy*h-side/2));
  const e=document.createElement('canvas');e.width=e.height=S;const y=e.getContext('2d',{willReadFrequently:true});y.imageSmoothingQuality='high';y.drawImage(im,sx,sy,side,side,0,0,S,S);const id=y.getImageData(0,0,S,S),D=id.data,ls=[];for(let k=0;k<D.length;k+=4*37)ls.push(.3*D[k]+.59*D[k+1]+.11*D[k+2]);ls.sort((a,b)=>a-b);
  const bg=ls[Math.floor(ls.length*(t==='G'?.5:t==='N'||t==='S'?.12:.4))]+2,hi=Math.max(bg+30,ls[Math.floor(ls.length*.992)]);
  for(let k=0,i=0;k<D.length;k+=4,i++){const l=.3*D[k]+.59*D[k+1]+.11*D[k+2],r=Math.hypot(i%S-S/2,Math.floor(i/S)-S/2)/(S/2),v=Math.pow(Math.max(0,Math.min(1.25,(l-bg)/(hi-bg))),.72),f=l>0?Math.min(4,Math.max(90,v*235)/l):0,q=Math.min(1,Math.max(0,(1-r)/.42));D[k]=Math.min(255,D[k]*f);D[k+1]=Math.min(255,D[k+1]*f);D[k+2]=Math.min(255,D[k+2]*f);D[k+3]=255*Math.min(1,v*1.5)*q*q*(3-2*q)}
  y.putImageData(id,0,0);return e}
function buildPins(){PINS.forEach(p=>p.el.remove());PINS=[];for(const id of Object.keys(IMG)){const o=OBJ.find(x=>x.id===id);if(!o)continue;const r=IMG[id].list[0];
  const el=document.createElement('div');el.className='pin off';el.innerHTML='<i></i><div class="ph"></div><span></span>';const p={o,el,ph:el.querySelector('.ph'),ln:el.firstChild,h:(o.id.charCodeAt(o.id.length-1)%12)*.5236,dx:0,dy:0,ox:0,oy:0,cx:0,cy:0,tx:el.querySelector('span'),members:[o],on:false,S:0,x:0,y:0,rdy:false};p.tx.innerHTML=esc(title(o))+'<small>'+fmt(o.d)+'</small>';LB.appendChild(el);PINS.push(p);
  const put=c=>{p.ph.replaceChildren(c);p.rdy=true};if(GLOW.has(r.key)){const c=GLOW.get(r.key);put(c)}else{const im=new Image();im.onload=()=>{const c=glow(im,o.t);GLOW.set(r.key,c);put(c)};im.src=r.thumb}}}
// Feet: a fine line shows how high a galaxy lies above or below the plane of the Milky Way
const SG=new THREE.BufferGeometry(),SN=16,SMAX=16*(2+SN*2);SG.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SMAX*3),3));SG.setAttribute('color',new THREE.BufferAttribute(new Float32Array(SMAX*3),3));
const STEM=new THREE.LineSegments(SG,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.75,depthTest:false,blending:THREE.AdditiveBlending}));STEM.frustumCulled=false;STEM.renderOrder=2;scene.add(STEM);SG.setDrawRange(0,0);
function stems(L,d){let n=0;const P=SG.attributes.position.array,C=SG.attributes.color.array,v=(x,y,z,k)=>{P[n*3]=x;P[n*3+1]=y;P[n*3+2]=z;C[n*3]=.45*k;C[n*3+1]=.66*k;C[n*3+2]=.85*k;n++};
  if(d>260&&!sel&&!solo&&ti<0)L.slice(0,16).forEach(p=>{const o=p.o;if(o.gcd<=R0)return;const g=Math.sign(o.pos.y)||1,off=p.S*.34*cam.position.distanceTo(o.pos)*2*TANF()/innerHeight,y=o.pos.y-g*off;if(y*g<=6)return;v(o.pos.x,y,o.pos.z,.85);v(o.pos.x,0,o.pos.z,.25);for(let i=0;i<SN;i++)for(const j of [i,i+1]){const a=j/SN*6.2832;v(o.pos.x+Math.cos(a)*9,0,o.pos.z+Math.sin(a)*9,.6)}});
  SG.setDrawRange(0,n);SG.attributes.position.needsUpdate=SG.attributes.color.needsUpdate=true}
// Sun, Moon and planets: the photo stands beside the body on a short line, so nothing in the Solar System is covered
let BPINS=[];
function buildBodyPins(){BPINS.forEach(p=>p.el.remove());BPINS=[];BODY.forEach(b=>{if(!IMG[b.n])return;const el=document.createElement('div');el.className='bpin';el.innerHTML='<i></i><img alt=""><span></span>';el.querySelector('img').src=IMG[b.n].list[0].thumb;el.querySelector('span').textContent=b.n;LB.appendChild(el);BPINS.push({b,el,on:false,c:0,cx:0,cy:0})})}
const BDIR=[62,96].flatMap(r=>[-90,-140,-40,180,0,140,40,90].map(a=>[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180),r,a]));
function bodyPins(placed,free){const W=innerWidth,H=innerHeight,on=showPics&&solOp>.5&&!solo&&!intro&&ti<0,pts=on?BODY.map(b=>scr(b.p())).filter(Boolean):[],bot=card.classList.contains('open')&&mobile()?card.offsetTop:H-(mobile()?140:120);
  BPINS.forEach(p=>{const s=on?scr(p.b.p()):null;p.on=!!s&&s[0]>0&&s[0]<W&&s[1]>60&&s[1]<bot;if(!p.on){p.el.style.display='none';return}
    const cost=k=>{const [dx,dy]=BDIR[k],x=s[0]+dx,y=s[1]+dy;return (x<30||x>W-30||y<92||y>bot-50||!free(x,y+9,58,74)?100:0)+pts.filter(q=>Math.abs(q[0]-x)<32&&q[1]>y-32&&q[1]<y+46).length*10+(k===p.c?0:3)+k*.1};
    let best=p.c,bc=cost(p.c);if(bc>=10)BDIR.forEach((_,k)=>{const c=cost(k);if(c<bc){bc=c;best=k}});p.c=best;const [dx,dy,r,a]=BDIR[best];p.cx=s[0]+dx;p.cy=s[1]+dy;placed.push([p.cx,p.cy+9,54,72]);
    p.el.style.display='';p.el.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`;const st=p.el.style;st.setProperty('--dx',dx.toFixed(1)+'px');st.setProperty('--dy',dy.toFixed(1)+'px');st.setProperty('--r',(r-24)+'px');st.setProperty('--a',a+'deg');p.el.classList.toggle('on',curBody===p.b)})}
function label(){
  const d=cam.position.distanceTo(ctl.target),placed=[],W=innerWidth,H=innerHeight,nr=d<150;
  const free=(x,y,w,h)=>!placed.some(r=>Math.abs(r[0]-x)<(w+r[2])/2&&Math.abs(r[1]-y)<(h+r[3])/2);
  const show=(el,s,t)=>{if(s){el.style.display='';el.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,${t})`}else el.style.display='none'};
  // Photos: a few are large, never on top of each other; the rest glow as small signs of their kind
  const bot=H-(mobile()?(document.body.classList.contains('carded')?(card.classList.contains('open')?H-card.offsetTop:220):150):130),lead=[],es=scr(EARTH);
  if(es&&solOp<.3)placed.push([es[0],es[1]+12,54,34]);
  if(showPics&&solOp<.2&&bhOp<.6&&!solo){const C=[];PINS.forEach(p=>{if(!p.rdy||!vis[grp(p.o.t)]||(ti>=0&&sel&&p.o.pos.distanceTo(sel.pos)<cam.position.distanceTo(sel.pos)*.6))return;const sp=SPR.find(s=>s.userData.id===p.o.id);if(sp&&sp.userData.op>.4)return;
      const a=apos(p.o),s=scr(a);if(!s||s[0]<8||s[0]>W-8||s[1]<(intro?50:90)||s[1]>bot)return;p.x=s[0];p.y=s[1];p.k=(p.o===sel?0:1)*cam.position.distanceTo(a)*(p.on?.8:1);C.push(p)});
    C.sort((a,b)=>a.k-b.k);lead.push(...C)}
  // Seen from afar everything inside the Milky Way is one place: say so in words instead of piling photos up
  const was=BIG,big=[],top=intro?50:72,MAX=mobile()?(sel?4:8):16,S0=mobile()?Math.max(92,Math.min(128,146-lead.length*3)):Math.max(110,170-lead.length*3),home=MS>1.2?lead.filter(p=>p.o.gcd<R0):[],out=lead.filter(p=>!home.includes(p));
  const c0=home.length?scr(new THREE.Vector3()):null;if(c0){c0[1]+=66;placed.push([c0[0],c0[1]-66,150,80],[c0[0],c0[1],200,28])}
  if(!c0&&d>90){const c=scr(new THREE.Vector3());if(c)placed.push([c[0],c[1],110,90])}
  for(const p of out){if(big.length>=MAX)break;if(!p.w&&document.fonts.status==='loaded')p.w=p.tx.offsetWidth+4;const w=p.w||Math.max(56,title(p.o).length*7.1);let hit=null;
    // its own place first, then the nearest free spot beside it, tied to the place by a thin line
    const T=[[0,0,1],[0,0,.8]],R=S0/105;if(p.on&&(p.dx||p.dy))T.push([p.dx,p.dy,p.dk]);for(const r of [70,100,130,160])for(let a=0;a<12;a++)T.push([Math.round(Math.sin(a*.5236+p.h)*r*R),-Math.round(Math.cos(a*.5236+p.h)*r*R),.8]);
    for(const [dx,dy,k] of T){const S=S0*k*(p.o===sel?1.1:1),x=p.x+dx,y=p.y+dy,m=p.on&&p.dx&&!dx&&!dy?22:0,bw=Math.max(S*.84,w)+4+m,bh=S*.84+36+m;if(x-bw/2<4||x+bw/2>W-4||y-S*.42<top||y+S*.42+34>bot||!free(x,y+17,bw,bh))continue;hit=[dx,dy,k,S,x,y,bw,bh];break}
    if(!hit)continue;[p.dx,p.dy,p.dk,p.S]=hit;placed.push([hit[4],hit[5]+17,Math.max(p.S*.84,w)+4,p.S*.84+36]);big.push(p)}
  const set=new Set(big);PINS.forEach(p=>{const on=set.has(p);if(on!==p.on){p.on=on;p.el.classList.toggle('off',!on);if(on){p.ox=p.dx;p.oy=p.dy}}if(!on){return}p.ox+=(p.dx-p.ox)*.25;p.oy+=(p.dy-p.oy)*.25;p.cx=p.x+p.ox;p.cy=p.y+p.oy;p.el.style.transform=`translate(${p.cx.toFixed(1)}px,${p.cy.toFixed(1)}px)`;p.el.style.setProperty('--s',Math.round(p.S/4)*4+'px');const L=Math.hypot(p.ox,p.oy);p.ln.style.width=L<30?'0':L.toFixed(1)+'px';p.ln.style.transform=`rotate(${Math.atan2(-p.oy,-p.ox).toFixed(3)}rad)`;p.el.classList.toggle('on',p.o===sel)});
  // What found no room stays a small light; where several sit close together a line of words says how many
  const rest=out.filter(p=>!set.has(p)),pill=[];if(home.length&&c0)pill.push({x:c0[0],y:c0[1],l:home,t:`${home.length} photo${home.length>1?'s':''} in the Milky Way`,go:1});
  while(rest.length){const a=rest.shift(),g=[a];for(let i=rest.length-1;i>=0;i--)if(Math.hypot(rest[i].x-a.x,rest[i].y-a.y)<44)g.push(rest.splice(i,1)[0]);if(g.length>1){const x0=g.reduce((s,p)=>s+p.x,0)/g.length,y0=g.reduce((s,p)=>s+p.y,0)/g.length,at=[[0,22],[0,-22],[0,40],[0,-40],[76,0],[-76,0],[70,24],[-70,24],[70,-24],[-70,-24],[0,60],[0,-60]].map(q=>[x0+q[0],y0+q[1]]).find(([x,y])=>x>52&&x<W-52&&y>top+20&&y<bot&&free(x,y,96,28));if(at){const [x,y]=at;placed.push([x,y,96,28]);pill.push({x,y,l:g,t:g.length+' more here'})}}}
  PILL=pill;while(PLE.length<pill.length){const e=document.createElement('div');e.className='grpn';LB.appendChild(e);PLE.push(e)}PLE.forEach((e,i)=>{const q=pill[i];e.style.display=q?'':'none';if(q){if(e.textContent!==q.t)e.textContent=q.t;e.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-50%)`}});
  BIG=new Set(big.filter(p=>!p.dx&&!p.dy).map(p=>p.o.id));if(BIG.size!==was.size||[...BIG].some(i=>!was.has(i)))tint();stems(big.filter(p=>!p.dx&&!p.dy),d);
  bodyPins(placed,free);
  fixed.forEach(f=>{let s=BPINS.some(p=>p.on&&p.b.n===f.n)?null:scr(f.p);const un=f.c.includes('under'),w=f.el.textContent.length*7+10,y=s?s[1]+(un?14:f.c.includes('shell')||f.c.includes('dist')?0:-12):0;
    const ok=s&&s[0]>0&&s[0]<W&&y>0&&y<H&&(!f.far||d>150)&&(!f.v||f.v())&&(f.n==='Earth'&&un||free(s[0],y,w,18));if(ok)placed.push([s[0],y,w,18]);show(f.el,ok?s:null,un?'30%':f.c.includes('shell')||f.c.includes('dist')?'-50%':'-150%');
    // Earth always gets its name: beside or below the dot if there is no room above
    if(!ok&&s&&f.n==='Earth'&&!un&&f.v()){const q=[[34,0],[0,16],[34,16],[-34,0],[34,-14],[0,32],[60,8]].find(q=>free(s[0]+q[0],s[1]+q[1],46,16));if(q){placed.push([s[0]+q[0],s[1]+q[1],46,16]);show(f.el,[s[0]+q[0],s[1]+q[1]],'-50%')}}});
  // a few names only, the closest and best known first
  let left=ti>=0||solOp>.5||cap.size>=3?0:4;
  const list=OBJ.map(o=>({o,od:cam.position.distanceTo(o.pos),pr:o===sel?0:o.name?2:3})).sort((a,b)=>a.pr-b.pr||a.od-b.od);
  for(const {o,od,pr} of list){let s=null;const pin=cap.has(o.id)&&showPics;
    if(!pin&&vis[grp(o.t)]&&(o===sel||(left>0&&((pr<3&&od<d*1.3)||(pr===3&&od<d*.35)))))s=scr(o.pos);
    if(s){const w=o.el.textContent.length*7+12;if(s[0]<w/2||s[0]>W-w/2||s[1]<20||s[1]>H||!free(s[0],s[1]-12,w,22))s=o===sel?s:null;else{placed.push([s[0],s[1]-12,w,22]);left--}}
    o.el.className='lb'+(o===sel?' on':'');show(o.el,s,'-150%')}
}

// Camera
let fly=null;
function goTo(target,dist,dir,dur){const t=target.clone(),off=(dir||cam.position.clone().sub(ctl.target).normalize()).multiplyScalar(dist);
  fly={s:(dur||0)>3000,t0:performance.now(),dur:matchMedia('(prefers-reduced-motion:reduce)').matches?1:(dur||1400),a:ctl.target.clone(),b:t,ca:cam.position.clone(),cb:t.clone().add(off)}}
const vfit=()=>Math.max(1,.9/(innerWidth/innerHeight));
const VIEWS={kosmos:(d)=>goTo(new THREE.Vector3(0,40,0),Math.max(480,...OBJ.filter(o=>cap.has(o.id)&&o.gcd>R0).map(o=>o.pos.length()))*1.7*vfit(),new THREE.Vector3(0,.75,.66),d),mw:(d)=>goTo(new THREE.Vector3(0,0,0),105*vfit(),new THREE.Vector3(0,.68,.73),d),sonne:(d)=>goTo(sunP,9*vfit(),new THREE.Vector3(.3,.55,.78),d),erde:(d)=>goTo(sunP,.9*vfit(),new THREE.Vector3(.2,.7,.68),d)};
let scaleNow='mw';const scaleOn=v=>(scaleNow=v,document.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===v)));
document.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{select(null);scaleOn(b.dataset.v);VIEWS[b.dataset.v]()}));
function frame(o){if(solo)setSolo(null);scaleOn('');const span=sunP.distanceTo(o.pos),dir=cam.position.clone().sub(ctl.target).normalize();dir.y=Math.max(dir.y,.55);dir.normalize();goTo(MID,Math.max(span*1.25,1.5)*vfit()*(mobile()?1.25:1),dir)}
function offs(){const c=mobile()?(ti>=0?$('tour'):card):card;if(!c.classList.contains('open')){cam.clearViewOffset();return}
  if(!mobile())cam.setViewOffset(innerWidth,innerHeight,(card.offsetWidth+24)/2,0,innerWidth,innerHeight);else cam.setViewOffset(innerWidth,innerHeight,0,Math.min(c.offsetHeight,innerHeight*.5)/2-10,innerWidth,innerHeight)}

// Photos in space: only the photo you are at is shown large, so pictures never cover each other
const SPR=[],TL=new THREE.TextureLoader(),VIG=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,20,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
function buildSprites(){const v=++IMGV;SPR.forEach(s=>{scene.remove(s);if(s.material.map)s.material.map.dispose();s.material.dispose()});SPR.length=0;
for(const oid of Object.keys(IMG)){const o=OBJ.find(x=>x.id===oid);if(!o)continue;
  TL.load(IMG[oid].src,t0=>{if(v!==IMGV)return;const im=t0.image,k=Math.min(1,1024/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);const cx2=cv.getContext('2d');cx2.drawImage(im,0,0,cv.width,cv.height);
    const id=cx2.getImageData(0,0,cv.width,cv.height),D=id.data;
    // brighten luminance only, colours keep their hue
    for(let k=0;k<D.length;k+=4){const Y=(.3*D[k]+.59*D[k+1]+.11*D[k+2])/255;if(Y<=0)continue;const n=Math.pow(Math.max(0,(Y-.05)/.95),.75)*1.15,f=n/Y;D[k]*=f;D[k+1]*=f;D[k+2]*=f}cx2.putImageData(id,0,0);const tx=new THREE.CanvasTexture(cv);
    if('colorSpace' in tx)tx.colorSpace=THREE.SRGBColorSpace;else tx.encoding=THREE.sRGBEncoding;
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,alphaMap:VIG,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));
    const s=o.t==='G'?(o.gcd>R0?150:6):1.4,a=cv.width/cv.height;sp.scale.set(a>=1?s:s*a,a>=1?s/a:s,1);sp.position.copy(o.pos);sp.userData={id:o.id,op:0};sp.visible=false;SPR.push(sp);scene.add(sp)})}}
const TANF=()=>Math.tan(cam.fov*Math.PI/360),sprQ=s=>Math.max(s.scale.x,s.scale.y)/(2*cam.position.distanceTo(s.position)*TANF());
let sprT=0;function sprites(now){const sk=1-Math.exp(-Math.min(200,now-sprT)/130);sprT=now;let f=null;
  if(solo)f=solo;else if(showPics){if(sel&&IMG[sel.id])f=sel.id;else{let bd=.45;SPR.forEach(s=>{if(sprQ(s)<.25)return;tv.copy(s.position).project(cam);if(tv.z>1)return;const e=Math.hypot(tv.x,tv.y);if(e<bd){bd=e;f=s.userData.id}})}}
  if(f!==focusId){focusId=f;paint()}
  SPR.forEach(s=>{const me=s.userData.id===f,q=me?sprQ(s):0,t=me?(solo?1:Math.min(1,Math.max(0,(q-.24)/.22))*(1-solOp)):0;s.userData.op+=(t-s.userData.op)*sk;s.layers.set(solo&&me?1:0);s.material.opacity=s.userData.op;s.visible=s.userData.op>.01})}

// Object card
const card=$('card');
function setSolo(id){solo=id;cam.layers.set(id?1:0);document.body.classList.toggle('solo',!!id);$('cfly').textContent=id?'Show all':'Fly there'}
function mini(m){card.classList.toggle('mini',m);$('cmore').textContent=m?'More about it':'Show less';if(!m)card.scrollTop=0;offs()}
function soloFly(o){const sp=SPR.find(s=>s.userData.id===o.id);if(!sp)return false;if(mobile())mini(true);setSolo(o.id);
  const m=mobile(),T=TANF(),fh=m?Math.max(.3,(innerHeight-card.offsetHeight-150)/innerHeight):.8,fw=m?.96:Math.max(.4,(innerWidth-card.offsetWidth-80)/innerWidth);
  goTo(o.pos,Math.max(sp.scale.y/(2*T*fh),sp.scale.x/(2*T*cam.aspect*fw)),null,1600);return true}
function heroOf(key,label){const im=IMG[key],h=$('chero');h.hidden=!im;$('cshare').hidden=!im;card.classList.toggle('has',!!im);if(!im)return;
  h.querySelector('img').src=im.list[0].src;h.querySelector('img').alt=label+', your photo';h.querySelector('span').textContent=im.list.length>1?im.list.length+' photos':'';h.onclick=()=>viewer(im.list[0].key)}
const rowsHTML=r=>r.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
const arc=v=>v>=60?num(v/60)+'°':v>=1?num(v)+'′':Math.round(v*60)+'″';
let pulseOn=false;
function select(o,quiet){if(solo&&!(o&&o.id===solo&&IMG[solo]))setSolo(null);sel=o;curBody=null;if(!o){card.classList.remove('open');document.body.classList.remove('carded');ray.geometry.setFromPoints([sunP,sunP]);paint();offs();layClose('card');return}
  ray.geometry.setFromPoints([sunP,o.pos]);MID.copy(sunP).add(o.pos).multiplyScalar(.5);midL.el.textContent=fmt(o.d);pulseT0=performance.now();
  if(quiet){card.classList.remove('open');paint();offs();return}
  layOpen('card',()=>select(null));const has=!!IMG[o.id];$('cn').textContent=title(o);$('ci').textContent=(o.name?o.id+', ':'')+tname(o).toLowerCase();$('cl').textContent=fmt(o.d)+' from Earth';
  heroOf(o.id,title(o));const [when,era]=lightInfo(o.d);
  $('cstory').innerHTML=`${has?'The light in your photo':'Its light'} left ${esc(when)}. <span>Earth back then</span> ${esc(era)}.`;
  const rows=[];if(o.con)rows.push(['Constellation',o.con]);
  rows.push(['Where it is',o.t==='G'?'outside the Milky Way':o.gcd>55?'in the halo, far above the disk':Math.abs(o.real[2])>3?'above or below the disk':'in the disk of the Milky Way']);
  if(o.mag!=null)rows.push(['Brightness',num(o.mag)+' mag']);
  if(o.size)rows.push(['Size in the sky',o.size[0]===o.size[1]?arc(o.size[0]):arc(o.size[0])+' × '+arc(o.size[1])],['Real size','≈ '+num(o.diam>=1000?Math.round(o.diam/1000)*1000:Math.round(o.diam))+' ly']);
  if(o.t==='G'&&o.diam)rows.push(['For comparison','Milky Way ≈ 100,000 ly']);
  $('cd').innerHTML=rowsHTML(rows)+(o.approx?'<dt></dt><dd class="fine">rounded catalogue values</dd>':'');
  const n=tonightLine(o);$('cton').hidden=!n;$('cton').innerHTML=n||'';$('cton').onclick=()=>obsOpen(o.id);
  $('cfly').hidden=false;mini(mobile());card.classList.add('open');document.body.classList.add('carded');paint();offs()}
function showBody(b){select(null);curBody=b;scaleOn('');$('cn').textContent=b.n;$('ci').textContent=b.t;$('cl').textContent='';heroOf(b.n,b.n);$('cstory').textContent=b.note||'';$('cd').innerHTML=rowsHTML(b.r);$('cton').hidden=true;$('cfly').hidden=false;
  mini(mobile());card.classList.add('open');document.body.classList.add('carded');offs()}
$('cx').onclick=()=>select(null);
$('cmore').onclick=()=>mini(!card.classList.contains('mini'));
$('cfly').onclick=()=>{if(!sel&&curBody){goTo(curBody.p().clone(),curBody.fd||.12,curBody===SGR?BHDIR():null,1200);return}if(!sel)return;if(solo){frame(sel);return}if(!soloFly(sel))goTo(sel.pos,sel.t==='G'?90:sel.gcd>R0?25:2)};
$('cadd').onclick=()=>{const id=sel?sel.id:curBody?curBody.n:null;if(id)addTo(id)};
$('cshare').onclick=()=>{const id=sel?sel.id:curBody?curBody.n:null;if(id&&IMG[id])shareOpen(IMG[id].list[0].key)};

// Search
const FIND=OBJ.map(o=>({id:o.id,n:title(o),s:(o.id+' '+o.id.replace(' ','')+' '+o.name+' '+(o.con||'')).toLowerCase(),t:typeLine(o),c:TYPES[o.t][1],go:()=>{select(o);frame(o)}}))
  .concat([{id:'Sgr A*',n:'Black hole Sagittarius A*',s:'sgr a* sagittarius a black hole center centre',t:'Centre of the Milky Way',c:'#ffb060',go:goBH}]).concat(BODY.map(b=>({id:b.n,n:b.n,s:b.n.toLowerCase(),t:b.t,c:'#ffe6a0',go:()=>{VIEWS.erde();showBody(b)}})));
let fres=[];
function find(v){v=v.toLowerCase().trim();const sq=v.replace(/\s+/g,'');fres=!v?[]:FIND.map(f=>({f,r:f.id.toLowerCase().replace(/\s/g,'')===sq?0:f.n.toLowerCase().startsWith(v)?1:f.s.includes(v)?2:9})).filter(x=>x.r<9).sort((a,b)=>a.r-b.r).slice(0,6).map(x=>x.f);
  $('qres').innerHTML=fres.map((f,i)=>`<button data-i="${i}"><i style="background:${f.c}"></i><span>${esc(f.n)}<small>${esc(f.n===f.id?f.t:f.id+' · '+f.t)}</small></span></button>`).join('')||(v?'<p>Nothing found</p>':'');$('qres').classList.toggle('open',!!v)}
$('q').addEventListener('input',e=>find(e.target.value));
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'&&fres[0])go(0);if(e.key==='Escape'){find('');e.target.blur()}});
function go(i){const f=fres[i];$('q').value='';find('');$('q').blur();if(f)f.go()}
$('qres').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)go(+b.dataset.i)});

// Several photos in one place: choose one
function cluster(list){$('gal').querySelector('h3').textContent=list.length+' photographed objects here';$('strip').innerHTML=list.map(o=>`<button data-id="${o.id}"><img src="${IMG[o.id].list[0].thumb}" alt="">${esc(title(o))}</button>`).join('');select(null);$('gal').classList.add('open');document.body.classList.add('carded')}
function clusterClose(){$('gal').classList.remove('open');if(!card.classList.contains('open'))document.body.classList.remove('carded')}
$('strip').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;const o=OBJ.find(x=>x.id===b.dataset.id);clusterClose();select(o);frame(o)});$('galx').onclick=clusterClose;

// Tour: from the outside in through your own photos, then home
function tourGo(i){if(!TOUR.length){toast('Add photos first, then the tour can start.');return}if(solo)setSolo(null);clusterClose();ti=Math.max(0,Math.min(TOUR.length,i));document.body.classList.add('touring');$('tour').classList.add('open');
  $('tprev').disabled=ti===0;$('tnext').textContent=ti>=TOUR.length?'Again':ti===TOUR.length-1?'Home':'Next';$('tprog').style.width=(ti/TOUR.length*100)+'%';
  if(ti===TOUR.length){select(null);$('tname').textContent='Home';$('tdist').textContent='Earth and the Solar System';offs();goTo(sunP,.9*vfit(),new THREE.Vector3(.2,.7,.68),3200);return}
  const o=TOUR[ti],dir=sunP.clone().sub(o.pos).normalize();dir.y+=.25;dir.normalize();
  const prev=ti>0?TOUR[ti-1].pos:cam.position,dur=1800+Math.min(2600,Math.log10(1+prev.distanceTo(o.pos))*900),sp=SPR.find(s=>s.userData.id===o.id),sc=sp?Math.max(sp.scale.y,sp.scale.x/cam.aspect*.95):1.4;
  select(o,true);$('tname').textContent=title(o);$('tdist').textContent=`${ti+1} of ${TOUR.length} · ${fmt(o.d)}`;offs();goTo(o.pos,sc*1.45,dir,dur)}
function tourEnd(){ti=-1;document.body.classList.remove('touring');$('tour').classList.remove('open');select(null);scaleOn('mw');VIEWS.mw()}
$('tnext').onclick=()=>tourGo(ti>=TOUR.length?0:ti+1);$('tprev').onclick=()=>tourGo(ti-1);$('tend').onclick=tourEnd;
addEventListener('keydown',e=>{if(ti<0)return;if(e.key==='ArrowRight'){e.preventDefault();tourGo(ti>=TOUR.length?0:ti+1)}if(e.key==='ArrowLeft')tourGo(ti-1);if(e.key==='Escape')tourEnd()});

// Tap
let down=null;
renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];if($('qres').classList.contains('open')){find('');$('q').blur()}});
renderer.domElement.addEventListener('pointerup',e=>{if(solo||intro||ti>=0||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const X=e.clientX,Y=e.clientY;
  if($('gal').classList.contains('open'))clusterClose();
  const bp=BPINS.filter(p=>p.on).map(p=>({p,d:Math.hypot(p.cx-X,p.cy-Y)})).filter(x=>x.d<30).sort((a,b)=>a.d-b.d)[0];if(bp){showBody(bp.p.b);return}
  const pl=PILL.find(q=>Math.abs(q.x-X)<(q.go?100:52)&&Math.abs(q.y-Y)<18);if(pl){if(pl.go){scaleOn('sonne');VIEWS.sonne()}else cluster(pl.l.map(p=>p.o));return}
  const p=PINS.filter(p=>p.on).map(p=>({p,d:Math.hypot(p.cx-X,(p.cy+8-Y)*.85)/(p.S*.5)})).filter(x=>x.d<1).sort((a,b)=>a.d-b.d)[0];
  if(p){select(p.p.o);frame(p.p.o);return}
  if(showPics&&solOp<.2){const q=PINS.filter(p=>!p.on&&vis[grp(p.o.t)]).map(p=>{const s=scr(apos(p.o));return {o:p.o,d:s?Math.hypot(s[0]-X,s[1]-Y):99}}).filter(x=>x.d<24).sort((a,b)=>a.d-b.d);if(q.length){if(q.length>1)cluster(q.map(x=>x.o));else{select(q[0].o);frame(q[0].o)}return}}
  {const s=scr(new THREE.Vector3());if(s&&Math.hypot(s[0]-X,s[1]-Y)<(bhOp>.2?90:22)){goBH();return}}
  if(solOp>.3){let bb=null,bd2=30;BODY.forEach(b=>{const s=scr(b.p());if(!s)return;const dd=Math.hypot(s[0]-X,s[1]-Y);if(dd<bd2){bd2=dd;bb=b}});if(bb){showBody(bb);return}}
  if(focusId){const s=SPR.find(s=>s.userData.id===focusId);if(s&&s.userData.op>.5){const q=scr(s.position),r=innerHeight*sprQ(s)*.35;if(q&&Math.hypot(q[0]-X,q[1]-Y)<r){const o=OBJ.find(o=>o.id===focusId);if(sel===o)viewer(IMG[o.id].list[0].key);else select(o);return}}}
  let best=null,bd=28;OBJ.forEach(o=>{if(!vis[grp(o.t)])return;const s=scr(o.pos);if(!s)return;const dd=Math.hypot(s[0]-X,s[1]-Y);if(dd<bd){bd=dd;best=o}});
  if(best){select(best);frame(best)}});

function size(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();offs()}
ctl.addEventListener('start',()=>{fly=null});
let last=0;
function loop(t){requestAnimationFrame(loop);const m=document.body.dataset.mode;if(mobile()&&m!=='map'||document.body.classList.contains('covered'))return; // map is hidden: save battery
  if(fly){const k=Math.min(1,(t-fly.t0)/fly.dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    ctl.target.lerpVectors(fly.a,fly.b,e);const ea=1-Math.pow(1-k,3);cam.position.lerpVectors(fly.ca,fly.cb,intro||fly.s?e:ea);if(k>=1)fly=null}
  solar(t);blackhole(t);if(ti<0)pulse(t);else PULSE.visible=false;sprites(t);if(BULGE)BULGE.material.opacity=1-bhOp;const dd=cam.position.distanceTo(ctl.target);sphOp(dd);sun.material.opacity=1-solOp*.8;const fk=Math.min(1,Math.max(.35,(dd-6)/45));DISK.forEach(m=>m.material.opacity=m.userData.op*fk*(1-.9*solOp)*(1-.75*bhOp));
  // the Milky Way grows a little when seen from far away
  {const far=sel||solo||ti>=0?0:Math.min(1,Math.max(0,(dd/vfit()-420)/500)),m=1+1.3*far*far*(3-2*far);MS+=(m-MS)*.12;if(Math.abs(m-MS)<.002)MS=m;DISK.forEach(q=>q.scale.set(MS,MS,MS));if(MWP)MWP.scale.set(MS,MS,MS);if(BULGE)BULGE.scale.set(16*MS,11*MS,1);EARTH.copy(sunP).multiplyScalar(MS);sun.position.copy(EARTH);const g=.034*(1-.4*far);sun.scale.set(g,g,1);OM.uniforms.far.value=Math.min(1,far*3);OM.uniforms.h.value=innerHeight;{const f=SPR.find(q=>q.userData.id===focusId);OM.uniforms.dim.value=Math.max(solOp,f?Math.min(1.3,(f.userData.op||0)*1.3):0)}if(far>0)DISK.forEach(q=>q.material.opacity=Math.min(1,q.material.opacity*(1+.8*far)))}
  ctl.update();renderer.render(scene,cam);if(t-last>33){label();if(!fly&&!sel&&!curBody&&!intro&&ti<0){const n=dd/vfit(),v=n<2.6?'erde':n<34?'sonne':n<300?'mw':'kosmos';if(v!==scaleNow)scaleOn(v)}last=t}}

// Introduction: a flight from home to the galaxies
const ISTEP=[['erde','Home','Earth, the Moon, the planets. This is where every photo starts.',600],['sonne','Our neighbourhood','Nebulae and star clusters lie all around us, each at its real distance.',3200],['mw','The Milky Way','Even light needs about 100,000 years to cross it.',3200],['kosmos','And beyond','Other galaxies, millions of light-years away.',3400]];
let ist=0,iT=null;
function introStart(){select(null);intro=true;document.body.classList.add('intro');$('intro').classList.add('open');introStep(0)}
function introStep(i){ist=i;clearTimeout(iT);const last=i>=ISTEP.length;$('iend').hidden=!last;$('istep').hidden=last;$('intro').classList.toggle('end',last);
  if(last){scaleOn('mw');VIEWS.mw(4000);return}const [v,h,p,d]=ISTEP[i];$('ih').textContent=h;$('ip').textContent=p;$('istep').classList.remove('in');void $('istep').offsetWidth;$('istep').classList.add('in');VIEWS[v](d);$('idots').innerHTML=ISTEP.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('');
  iT=setTimeout(()=>introStep(i+1),d+3000)}
function introEnd(){clearTimeout(iT);intro=false;document.body.classList.remove('intro');$('intro').classList.remove('open');try{localStorage.setItem('kosmolog-seen','1')}catch(e){}rebuildIMG()}
$('istep').onclick=()=>introStep(ist+1);$('iskip').onclick=e=>{e.stopPropagation();introStep(ISTEP.length)};
