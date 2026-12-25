// ===== Tonight and Sky =====
// Until a place is set, the time zone of the phone gives a sensible first guess
const TZ='America/New_York:40.7,-74;America/Toronto:43.7,-79.4;America/Chicago:41.9,-87.6;America/Denver:39.7,-105;America/Phoenix:33.4,-112.1;America/Los_Angeles:34.1,-118.2;America/Vancouver:49.3,-123.1;America/Mexico_City:19.4,-99.1;America/Bogota:4.7,-74.1;America/Lima:-12,-77;America/La_Paz:-16.5,-68.1;America/Santiago:-33.4,-70.7;America/Sao_Paulo:-23.5,-46.6;America/Argentina/Buenos_Aires:-34.6,-58.4;Europe/London:51.5,-.1;Europe/Dublin:53.3,-6.3;Europe/Lisbon:38.7,-9.1;Europe/Madrid:40.4,-3.7;Europe/Paris:48.9,2.4;Europe/Brussels:50.8,4.4;Europe/Amsterdam:52.4,4.9;Europe/Berlin:52.5,13.4;Europe/Zurich:47.4,8.5;Europe/Vaduz:47.1,9.5;Europe/Vienna:48.2,16.4;Europe/Rome:41.9,12.5;Europe/Prague:50.1,14.4;Europe/Warsaw:52.2,21;Europe/Budapest:47.5,19;Europe/Copenhagen:55.7,12.6;Europe/Oslo:59.9,10.8;Europe/Stockholm:59.3,18.1;Europe/Helsinki:60.2,24.9;Europe/Athens:38,23.7;Europe/Istanbul:41,29;Europe/Bucharest:44.4,26.1;Europe/Kyiv:50.5,30.5;Europe/Moscow:55.8,37.6;Africa/Johannesburg:-26.2,28;Africa/Cairo:30,31.2;Africa/Nairobi:-1.3,36.8;Asia/Dubai:25.2,55.3;Asia/Jerusalem:31.8,35.2;Asia/Kolkata:28.6,77.2;Asia/Calcutta:28.6,77.2;Asia/Bangkok:13.8,100.5;Asia/Singapore:1.4,103.8;Asia/Hong_Kong:22.3,114.2;Asia/Shanghai:31.2,121.5;Asia/Taipei:25,121.6;Asia/Seoul:37.6,127;Asia/Tokyo:35.7,139.7;Australia/Perth:-32,115.9;Australia/Adelaide:-34.9,138.6;Australia/Brisbane:-27.5,153;Australia/Sydney:-33.9,151.2;Australia/Melbourne:-37.8,145;Pacific/Auckland:-36.8,174.8;Pacific/Honolulu:21.3,-157.9';
let LOC=(()=>{let z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}const h=TZ.split(';').find(t=>t.startsWith(z+':'));if(z&&h){const [a,b]=h.split(':')[1].split(',').map(Number);return {name:({Kolkata:'Delhi',Calcutta:'Delhi'})[z.split('/').pop()]||z.split('/').pop().replace(/_/g,' '),lat:a,lon:b,set:false}}
  const off=-new Date().getTimezoneOffset()/60;return off===1||off===2?{name:'Zurich',lat:47.4,lon:8.5,set:false}:{name:'your time zone',lat:40,lon:Math.max(-180,Math.min(180,off*15)),set:false}})();try{const s=JSON.parse(localStorage.getItem('kosmolog-loc')||'null');if(s&&s.lat!=null)LOC={...s,set:true}}catch(e){}
LAT=LOC.lat*RAD;LON=LOC.lon;
// Fields of view in degrees, long side × short side
const SCOPES=[['s50','Seestar S50',1.26,.71],['s30','Seestar S30',2.13,1.2],['s30plus','Seestar S30 Plus',2.61,1.47],['s30pro','Seestar S30 Pro',4,2.26],['s50pro','Seestar S50 Pro',2.45,1.38],['dwarf3','Dwarf 3',2.93,1.65],['own','My own setup',2,1.33]];
let SC={id:'s50',n:'Seestar S50',w:1.26,h:.71,set:false};try{const s=JSON.parse(localStorage.getItem('kosmolog-scope')||'null');if(s&&s.w>0)SC={...s,set:true}}catch(e){}
let NIGHT=null,skyM=0,skyT=new Date(),PICKS=[],obsO=null;
const hhmm=d=>d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const sep=(a,b)=>Math.acos(Math.max(-1,Math.min(1,Math.sin(a[1])*Math.sin(b[1])+Math.cos(a[1])*Math.cos(b[1])*Math.cos(a[0]-b[0]))))/RAD;
const DIR=['north','north-east','east','south-east','south','south-west','west','north-west'],dirOf=az=>DIR[Math.round(((az%360)+360)%360/45)%8];

// The coming night at the chosen place: 14 hours centred on local midnight
function night(){const now=Date.now(),day=864e5;let mid=Math.floor(now/day)*day-LON/15*36e5;while(mid+6*36e5<now)mid+=day;while(mid-18*36e5>now)mid-=day;
  const t0=Math.round((mid-7*36e5)/6e5)*6e5,pts=[];for(let m=0;m<=840;m+=10){const d=new Date(t0+m*6e4),sp=sunPos(d),mp=moonPos(d);pts.push({m,d,sun:altaz(...sp.eq,d)[0],moon:altaz(...mp.eq,d)[0],ill:mp.ill,meq:mp.eq})}
  let dark=pts.filter(p=>p.sun<-12),lvl=2;if(dark.length<4){dark=pts.filter(p=>p.sun<-6);lvl=1}if(dark.length<4){dark=[];lvl=0}
  NIGHT={t0,pts,dark,lvl,ds:dark[0],de:dark[dark.length-1]};OBJ.forEach(o=>{o.J=null});
  const m=Math.round((now-t0)/6e5)*10;skyM=Math.max(0,Math.min(840,m));if(NIGHT.ds&&skyM<NIGHT.ds.m)skyM=NIGHT.ds.m;skyT=new Date(t0+skyM*6e4)}
const needNight=()=>{if(!NIGHT||Date.now()>NIGHT.pts[84].d.getTime())night()};

// How well does an object suit this night and this telescope?
function judge(o){if(o.J)return o.J;const W=SC.w*60,H=SC.h*60,s=o.size?o.size[0]:null,D=NIGHT.dark;let best=null;const P=[];
  D.forEach(p=>{const [a,z]=altaz(o.ra,o.dec,p.d);P.push({p,a,z});if(!best||a>best.a)best={p,a,z}});
  const hi=P.filter(x=>x.a>=30),r=s==null?null:s/H,fit=r==null?.5:s>W*1.2?.1:s>H*1.15?.6:r>=.22?1:r>=.09?.8:r>=.04?.5:.22;
  const J={best,hi,fit,s,score:0};o.J=J;if(!best||best.a<20)return J;
  const alt=Math.min(1,(best.a-18)/38),hrs=Math.min(1,.4+hi.length/18*.6),win=hi.length?hi:[best],up=win.filter(x=>x.p.moon>2).length/win.length;
  J.up=up;J.md=sep([o.ra,o.dec],best.p.meq);J.ill=best.p.ill;const sens=REFL.has(o.id)?.9:{G:1,X:1,N:.35,S:.35,P:.3,O:.45,K:.4}[o.t];J.moon=up*J.ill*sens*(J.md<25?1.2:J.md<60?.85:.65);
  const area=s?s*(o.size[1]||s)*.785:1,sb=o.mag==null?null:o.mag+2.5*Math.log10(Math.max(area,.05)),bs=sb==null?.6:o.t==='G'?Math.max(.15,Math.min(1,(16-sb)/3)):.85,bm=o.mag==null?.6:Math.max(.25,Math.min(1,(13-o.mag)/6));
  J.sens=sens;J.base=(o.id==='M43'?0:1)*fit*bs*bm*(o.name?1:.7)*(o.id.startsWith('Sh2')?.45:1)*(o.id[0]==='M'&&o.id[1]!=='e'?1.1:1);J.score=J.base*alt*hrs*(1-.75*Math.min(1,J.moon));return J}
const fitText=J=>J.s==null?'Extended target':J.s>SC.w*72?'Much larger than your frame':J.s>SC.h*69?'Needs a mosaic':J.fit>=1?'Fits your frame well':J.fit>=.8?'Good size for your frame':J.fit>=.5?'Small in your frame':'Tiny in your frame';
const moonText=(J,o)=>!J.up?'No Moon while it is up':J.ill<.25?'Only a thin Moon':J.md<25?`Close to the Moon (${Math.round(J.md)}°)`:J.moon<.2?'The Moon hardly matters':!REFL.has(o.id)&&(o.t==='N'||o.t==='S'||o.t==='P')?'Use the nebula filter against the Moon':J.moon<.45?'The Moon brightens the sky a little':'The bright Moon washes it out';
function tonightLine(o){needNight();const J=judge(o);if(!J.best)return '';return J.best.a<20?'<b>Tonight</b> stays too low from '+esc(LOC.name):`<b>Tonight</b> best at ${hhmm(J.best.p.d)}, ${Math.round(J.best.a)}° up in the ${dirOf(J.best.z)}`}

const fitShort=J=>J.s==null?'extended':J.s>SC.w*72?'too large':J.s>SC.h*69?'mosaic':J.fit>=1?'fits well':J.fit>=.8?'good size':J.fit>=.5?'small':'tiny';
// The night as a picture: dusk to dawn, the path of the object, the Moon
function nightSVG(o,J){const P=NIGHT.pts,id='n'+o.id.replace(/\W/g,''),c=TYPES[o.t][1],X=m=>m/840*400,Y=a=>192-a/90*108,col=s=>s<-14?'#0b1430':s<-9?'#1c2350':s<-4?'#4a4072':s<1?'#8a5d6c':'#bd8150';let g='',sd=5;for(const ch of o.id)sd=(sd*31+ch.charCodeAt(0))%9973+1;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const D=NIGHT.dark,x0=D.length?X(D[0].m):130,x1=D.length?X(D[D.length-1].m):270;
  for(let i=0;i<80;i++)g+=`<circle cx="${(x0+rnd()*(x1-x0)).toFixed(1)}" cy="${(rnd()*180).toFixed(1)}" r="${(.4+rnd()*.8).toFixed(1)}" fill="#fff" opacity="${(.2+rnd()*.6).toFixed(2)}"/>`;
  const A=P.map(p=>altaz(o.ra,o.dec,p.d)[0]),path=(f,v)=>{let s='',on=false;P.forEach((p,i)=>{if(f(i)){s+=(on?'L':'M')+X(p.m).toFixed(1)+' '+Y(v(i)).toFixed(1);on=true}else on=false});return s};
  g+=`<path d="${path(i=>P[i].moon>-6,i=>P[i].moon)}" stroke="#f3e6bd" stroke-opacity=".3" stroke-width="1.5"/><path d="${path(i=>A[i]>-6,i=>A[i])}" stroke="${c}" stroke-opacity=".6" stroke-width="2" stroke-dasharray="1 6"/><path d="${path(i=>A[i]>=30&&P[i].sun<-12,i=>A[i])}" stroke="${c}" stroke-width="4.5"/>`;
  const bx=X(J.best.p.m),by=Y(J.best.a),mo=P.filter(p=>p.moon>6&&p.sun<-6&&Math.hypot(X(p.m)-bx,Y(p.moon)-by)>44).sort((a,b)=>b.moon-a.moon)[0];
  if(mo){const x=X(mo.m),y=Y(mo.moon),k=2*mo.ill-1,r=9;g+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#3a3a44"/><path d="M${x} ${y-r}A${r} ${r} 0 0 1 ${x} ${y+r}A${(Math.abs(k)*r).toFixed(2)} ${r} 0 0 ${k>0?1:0} ${x} ${y-r}Z" fill="#f3ead0"/>`}
  g+=`<circle cx="${bx}" cy="${by}" r="27" fill="url(#${id}o)"/><path d="M0 196Q50 176 95 191T190 187T290 196T400 181V240H0Z" fill="#05070c"/><path d="M${bx} ${by+15}V211" stroke="#fff" stroke-opacity=".4" stroke-dasharray="2 4"/>`;
  const T=[[bx,J.best.p.d,1]],put=(m,d)=>{const x=Math.max(26,Math.min(374,X(m)));if(!T.some(t=>Math.abs(t[0]-x)<54))T.push([x,d,0])};if(J.hi.length){put(J.hi[0].p.m,J.hi[0].p.d);const e=J.hi[J.hi.length-1].p;put(e.m,e.d)}put(0,P[0].d);put(840,P[84].d);
  T.forEach(([x,d,b])=>{x=Math.max(b?30:26,Math.min(b?370:374,x));g+=`<text x="${x.toFixed(1)}" y="228" text-anchor="middle" ${b?'class="now"':''}>${hhmm(d)}</text>`});
  const st=P.filter((_,i)=>i%4===0||i===84).map(p=>`<stop offset="${(p.m/840).toFixed(3)}" stop-color="${col(p.sun)}"/>`).join('');
  return `<svg viewBox="0 0 400 240" role="img" aria-label="Path through the night, highest at ${hhmm(J.best.p.d)}"><defs><linearGradient id="${id}s">${st}</linearGradient><linearGradient id="${id}d" x2="0" y2="1"><stop stop-color="#04060b" stop-opacity=".8"/><stop offset=".8" stop-color="#04060b" stop-opacity="0"/></linearGradient><radialGradient id="${id}o"><stop stop-color="#fff"/><stop offset=".25" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><rect width="400" height="240" fill="url(#${id}s)"/><rect width="400" height="240" fill="url(#${id}d)"/>${g}</svg>`}
// Real sky around the object (Digitized Sky Survey, coloured by CDS Strasbourg) with the frame of the telescope.
// The images belong to the app: one set per telescope class, see sky/list.json. Width in degrees:
const TIERS=[['a',1.9],['b',4.3],['c',6]],HIPS=['https://alasky.cds.unistra.fr','https://alaskybis.cds.unistra.fr'],SKYIMG=new Map();
const skySize=o=>(o.size?o.size[0]:0)/60*1.15,scNeed=()=>Math.max(SC.w*1.3,SC.h*2.6),skyW=o=>Math.min(30,Math.max(scNeed(),skySize(o)));
const tierNow=()=>TIERS.find(t=>t[1]>=scNeed()-.001)||null;
const closeFile=o=>skyFile(o,['o']),skyFile=(o,t)=>'sky/'+t[0]+'/'+o.id.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.webp';
// Resolves to the image and the width of sky it shows. A setup wider than all sets is loaded live
function skyImg(o){const T=tierNow(),W=skyW(o),key=o.id+W.toFixed(3);if(SKYIMG.has(key))return SKYIMG.get(key);
  const one=(src,w)=>new Promise((ok,no)=>{const im=new Image(),t=setTimeout(()=>{im.onload=im.onerror=null;im.src='';no()},12000);im.onload=()=>{clearTimeout(t);im.naturalWidth?ok({im,w}):no()};im.onerror=()=>{clearTimeout(t);no()};im.src=src});
  const live=h=>one(`${h}/hips-image-services/hips2fits?hips=CDS%2FP%2FDSS2%2Fcolor&width=800&height=400&fov=${W.toFixed(3)}&projection=TAN&coordsys=icrs&ra=${(o.ra/RAD).toFixed(4)}&dec=${(o.dec/RAD).toFixed(4)}&format=jpg`,W);
  const p=(T?one(skyFile(o,T),Math.min(30,Math.max(T[1],skySize(o)))):Promise.reject()).catch(()=>live(HIPS[0])).catch(()=>live(HIPS[1]));p.catch(()=>SKYIMG.delete(key));SKYIMG.set(key,p);return p}
async function realSky(o){const box=$('obf'),W=skyW(o),w=SC.w/W*200,h=SC.h/W*200,x=100-w/2,y=50-h/2,t=Math.min(12,h*.28),X=x+w,Y=y+h;$('obsrc').hidden=true;
  box.innerHTML=`<div class="real load"><svg viewBox="0 0 200 100" aria-hidden="true"><path d="M${x} ${y+t}V${y}H${x+t}M${X-t} ${y}H${X}V${y+t}M${X} ${Y-t}V${Y}H${X-t}M${x+t} ${Y}H${x}V${Y-t}"/></svg><p>Loading the sky image</p></div>`;const d=box.firstChild;
  try{const {im,w:iw}=await skyImg(o);if(!d.isConnected)return;im.style.transform=`scale(${Math.max(1,iw/W).toFixed(4)})`;im.alt='Sky survey image of '+title(o);d.prepend(im);d.classList.remove('load');$('obsrc').hidden=false}
  catch(e){if(d.isConnected){d.classList.remove('load');d.classList.add('off');d.querySelector('p').textContent=navigator.onLine===false?'The sky image needs an internet connection':'The sky image cannot be loaded right now'}}}
async function skyPreload(){for(const o of PICKS.slice())await skyImg(o).catch(()=>{})}
// Keeps the set for the chosen telescope on the device, so the details work without internet
const SKYC='kosmolog-sky';let skyRun=0;
async function skyCount(){if(!('caches' in window))throw 0;const T=tierNow();if(!T)return null;const ks=await (await caches.open(SKYC)).keys(),h=new Set(ks.map(k=>new URL(k.url).pathname.split('/').slice(-3).join('/')));return OBJ.filter(o=>!h.has(skyFile(o,T))||!h.has(closeFile(o)))}
let skyAsk=0;
async function skyStatus(){const el=$('skyst'),b=$('skyget'),q=++skyAsk;try{const miss=await skyCount();if(q!==skyAsk)return;if(!miss){el.textContent='Your field of view is wider than the stored sky images. They are loaded from the internet when you open an object.';b.hidden=true;return}
  const n=OBJ.length-miss.length;el.textContent=miss.length?`${n} of ${OBJ.length} sky images are on this device.`:`All ${OBJ.length} sky images for your telescope are on this device. The details work without internet.`;b.hidden=!miss.length||skyRun>0;b.textContent=n?'Load the rest':'Load for offline use'}catch(e){el.textContent='This browser cannot keep sky images for offline use.';b.hidden=true}}
async function skyStore(byHand){if(!('caches' in window)||navigator.onLine===false){if(byHand)toast('This needs an internet connection');return}const cn=navigator.connection;if(!byHand&&cn&&(cn.saveData||cn.type==='cellular'))return;
  const run=++skyRun,T=tierNow();if(!T){skyRun=0;return}let bad=0;
  try{const C=await caches.open(SKYC),miss=await skyCount();if(byHand&&miss.length)toast('Loading the sky images');
    for(let i=0;i<miss.length&&bad<6;i+=4){if(run!==skyRun)return;await Promise.all(miss.slice(i,i+4).flatMap(o=>[skyFile(o,T),closeFile(o)]).map(async f=>{if(!await C.match(f))await C.add(f).catch(()=>{bad++})}));if(document.body.dataset.mode==='more')skyStatus()}
    if(run!==skyRun)return;
    if(!bad)for(const k of await C.keys())if(!k.url.includes('/sky/'+T[0]+'/')&&!k.url.includes('/sky/o/'))await C.delete(k); // keep one set and the close-ups
  }catch(e){bad++}
  if(run!==skyRun)return;skyRun=0;if(byHand)toast(bad?'Some sky images could not be loaded. Try again later.':'All sky images are on this device');skyStatus()}
$('skyget').onclick=()=>skyStore(true);

const grp2=o=>grp(o.t);
function tonight(){needNight();const N=NIGHT,X=m=>m/840*320,dk=N.ds;

  $('tdate').textContent=new Date(N.t0).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
  let g='';N.pts.forEach((p,i)=>{if(i)g+=`<rect x="${X(p.m-10)}" y="0" width="${X(10)+.6}" height="34" fill="${p.sun<-12?'#13213f':p.sun<-6?'#28406c':p.sun<0?'#5a5a78':'#c39a62'}"/>`});
  const mp=N.pts.filter(p=>p.moon>0);g+=`<polyline points="${N.pts.map(p=>X(p.m).toFixed(1)+','+(32-Math.max(-2,p.moon)/90*30).toFixed(1)).join(' ')}" fill="none" stroke="#f3e6bd" stroke-width="1.6" opacity=".9"/>`;
  const nm=(Date.now()-N.t0)/6e4;if(nm>0&&nm<840)g+=`<line x1="${X(nm)}" x2="${X(nm)}" y1="0" y2="34" stroke="#8fd0ff" stroke-width="2"/>`;$('tband').innerHTML=g;
  $('tdark').textContent=!dk?'It does not get properly dark':(N.lvl===2?'Dark ':'Only twilight, darkest ')+hhmm(N.ds.d)+' to '+hhmm(N.de.d);
  const ill=Math.round(N.pts[42].ill*100),dm=N.dark.filter(p=>p.moon>0);$('tmoon').textContent=`Moon ${ill}% lit, `+(!dm.length?'below the horizon while it is dark':dm.length===N.dark.length?'up all night':dm[0]===N.dark[0]?'sets at '+hhmm(dm[dm.length-1].d):'rises at '+hhmm(dm[0].d));
  const all=OBJ.filter(o=>vis[grp2(o)]).map(o=>({o,J:judge(o)})).filter(x=>x.J.score>0).sort((a,b)=>b.J.score-a.J.score),mineO=OBJ.filter(o=>cap.has(o.id)),fresh=all.filter(x=>!cap.has(x.o.id)&&!mineO.some(o=>sep([o.ra,o.dec],[x.o.ra,x.o.dec])<.35)),pk=[],cnt={};
  const calm=fresh.filter(x=>x.J.moon<.45&&(!x.J.up||x.J.md>=25));for(const x of calm.length>=3?calm:fresh){const k=grp2(x.o);if((cnt[k]||0)>=1&&pk.length<2&&calm.some(y=>grp2(y.o)!==k&&y.J.score>x.J.score*.5&&!pk.includes(y)))continue;if((cnt[k]||0)>=2||pk.some(p=>sep([p.o.ra,p.o.dec],[x.o.ra,x.o.dec])<4))continue;cnt[k]=(cnt[k]||0)+1;pk.push(x);if(pk.length===3)break}
  PICKS=pk.map(x=>x.o);
  $('tpicks').innerHTML=pk.map(({o,J})=>`<button class="pick" data-id="${o.id}"><div class="arc">${nightSVG(o,J)}<div><h3>${esc(title(o))}</h3><p>${esc((o.name?o.id+', ':'')+tname(o).toLowerCase()+(o.con?' in '+o.con:''))}</p></div></div><dl><div><dt>Best time</dt><dd>${hhmm(J.best.p.d)}</dd></div><div><dt>Height</dt><dd>${Math.round(J.best.a)}° ${dirOf(J.best.z)}</dd></div><div><dt>In your frame</dt><dd>${fitShort(J)}</dd></div></dl><p class="mo">${moonText(J,o)}</p></button>`).join('')||'<p class="empty">Nothing new stands high enough tonight. Try another night, or show more kinds of objects under More.</p>';
  const row=({o,J})=>`<button class="row" data-id="${o.id}">${IMG[o.id]?`<img src="${IMG[o.id].list[0].thumb}" alt="">`:`<i style="background:${TYPES[o.t][1]}"></i>`}<span>${esc(title(o))}<small>${o.name?o.id+' · ':''}${fitText(J)}</small></span><em>${hhmm(J.best.p.d)}<small>${Math.round(J.best.a)}°</small></em></button>`;
  $('tmore').innerHTML=fresh.filter(x=>!PICKS.includes(x.o)).slice(0,8).map(row).join('');const old=all.filter(x=>cap.has(x.o.id)).slice(0,6);$('tagainh').hidden=!old.length;$('tagain').innerHTML=old.map(row).join('');
  $('ttz').hidden=Math.abs(LON/15+new Date().getTimezoneOffset()/60)<3;$('locask').hidden=LOC.set;$('scname').textContent=SC.n;placeText();if(document.body.dataset.mode==='tonight')skyPreload()}
$('tonight').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)obsOpen(b.dataset.id)});

// Plan for one object
function obsOpen(id){const o=OBJ.find(x=>x.id===id);if(!o)return;needNight();obsO=o;const J=judge(o),b=J.best,n=IMG[o.id]?IMG[o.id].list.length:0;
  $('obn').textContent=title(o);$('obi').textContent=(o.name?o.id+', ':'')+typeLine(o).replace(/^./,c=>o.name?c.toLowerCase():c)+(n?`. You have ${n===1?'a photo':n+' photos'} of it.`:'');
  realSky(o);$('obfs').textContent=`${fitText(J)} (${SC.n})`;
  const cell=(k,v)=>`<div>${k}<b>${v}</b></div>`;
  $('obg').innerHTML=(b&&b.a>0?cell('Highest',`${hhmm(b.p.d)}, ${Math.round(b.a)}° ${dirOf(b.z)}`):cell('Highest','below the horizon at night'))+cell('Above 30°',J.hi.length?hhmm(J.hi[0].p.d)+' to '+hhmm(J.hi[J.hi.length-1].p.d):'not tonight')+
    cell('Moon',b?(J.md==null?'–':J.up?`${Math.round(J.md)}° away, ${Math.round(J.ill*100)}% lit`:'not up'):'–')+cell('Size and brightness',(o.size?arc(o.size[0]):'–')+(o.mag!=null?', '+num(o.mag)+' mag':''));
  const X=m=>24+m/840*288,Y=a=>96-Math.max(-5,a)/90*86,P=NIGHT.pts.map(p=>({...p,a:altaz(o.ra,o.dec,p.d)[0]}));let g='';
  P.forEach((p,i)=>{if(i&&p.sun<-12)g+=`<rect x="${X(p.m-10)}" y="10" width="${X(10)-X(0)+.5}" height="86" fill="#13213f"/>`});
  [0,30,60].forEach(a=>g+=`<line x1="24" x2="312" y1="${Y(a)}" y2="${Y(a)}" stroke="${a?'#33415f':'#63708a'}" ${a?'stroke-dasharray="3 4"':''}/><text x="20" y="${Y(a)+3}" text-anchor="end">${a}°</text>`);
  g+=`<polyline points="${P.map(p=>X(p.m).toFixed(1)+','+Y(p.moon).toFixed(1)).join(' ')}" fill="none" stroke="#f3e6bd" stroke-width="1.2" opacity=".5"/><polyline points="${P.map(p=>X(p.m).toFixed(1)+','+Y(p.a).toFixed(1)).join(' ')}" fill="none" stroke="${TYPES[o.t][1]}" stroke-width="2.6" stroke-linejoin="round"/>`;
  for(let i=0;i<P.length;i+=21)g+=`<text x="${X(P[i].m)}" y="115" text-anchor="${i?i+21>=P.length?'end':'middle':'start'}">${hhmm(P[i].d)}</text>`;$('obc').innerHTML=g;
  if(!$('obs').classList.contains('open')){$('obs').classList.add('open');layOpen('obs',()=>$('obs').classList.remove('open'))}$('obs').scrollTop=0}
$('obsx').onclick=()=>layClose('obs');
$('obsky').onclick=()=>{const o=obsO,b=judge(o).best;layClose('obs');tab('sky');if(b&&b.a>0)skyAt(b.p.m);skyAim(o)};
$('obmap').onclick=()=>{const o=obsO;layClose('obs');tab('map');select(o);frame(o)};

// ----- Sky: look around from your place -----
const PCV=$('pcv'),PX=PCV.getContext('2d');let pAz=180,pAlt=35,pFov=90,pOn=false,pTarget=null,pLines=true;
let PIMG={};function buildPIMG(){PIMG={};for(const id of Object.keys(IMG)){if(!OBJ.some(o=>o.id===id))continue;const im=new Image();im.onload=()=>{const s=360/Math.max(im.width,im.height),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
  const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height),D=d.data;for(let k=0;k<D.length;k+=4){const Y=(.3*D[k]+.59*D[k+1]+.11*D[k+2])/255;if(Y<=0)continue;const f=Math.pow(Math.max(0,(Y-.06)/.94),.8)*1.15/Y;D[k]*=f;D[k+1]*=f;D[k+2]*=f}x.putImageData(d,0,0);
  x.globalCompositeOperation='destination-in';const g=x.createRadialGradient(c.width/2,c.height/2,Math.min(c.width,c.height)*.12,c.width/2,c.height/2,Math.min(c.width,c.height)*.5);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);PIMG[id]=c;if(pOn)pDraw()};im.src=IMG[id].list[0].thumb}}
const SCOL=['#a8c4ff','#bcd1ff','#dbe6ff','#ffffff','#fff8e8','#ffefcf','#ffe0b0','#ffcf96','#ffbd80','#ffaa70'];
// Chart symbols by type: galaxy = tilted ellipse, nebula = square, cluster = dotted ring
function symbol(c,t,x,y,r){const g=grp(t);c.save();c.translate(x,y);c.strokeStyle=TYPES[t][1];c.fillStyle=TYPES[t][1]+'55';c.lineWidth=2;c.beginPath();
  if(g==='G'){c.rotate(-.5);c.ellipse(0,0,r*1.25,r*.62,0,0,7)}else if(g==='N')c.roundRect?c.roundRect(-r*.85,-r*.85,r*1.7,r*1.7,3):c.rect(-r*.85,-r*.85,r*1.7,r*1.7);else{c.setLineDash([2.5,2.6]);c.arc(0,0,r,0,7)}
  c.fill();c.stroke();c.restore()}
const ring=p=>{PX.beginPath();PX.arc(p[0],p[1],18,0,7);PX.strokeStyle='#8fd0ff';PX.lineWidth=2.2;PX.stroke()};
const symSVG=t=>{const g=grp(t),c=TYPES[t][1];return `<svg viewBox="0 0 20 20" style="stroke:${c};fill:${c}55">`+(g==='G'?'<ellipse cx="10" cy="10" rx="8.5" ry="4.2" transform="rotate(-28 10 10)"/>':g==='N'?'<rect x="3.5" y="3.5" width="13" height="13" rx="2.5"/>':'<circle cx="10" cy="10" r="7" stroke-dasharray="2.400 2.4"/>')+'</svg>'};
// What is worth photographing at the chosen time
let GOOD=[],pCY=0;
function goodNow(){const mp=moonPos(skyT),mUp=altaz(...mp.eq,skyT)[0]>2,mine=OBJ.filter(o=>cap.has(o.id)),L=[];
  OBJ.forEach(o=>{if(!vis[grp(o.t)]||cap.has(o.id))return;const a=altaz(o.ra,o.dec,skyT)[0];if(a<25)return;const J=judge(o);if(!J.base||J.fit<.5)return;const md=sep([o.ra,o.dec],mp.eq),m=mUp?mp.ill*J.sens*(md<25?1.2:md<60?.85:.65):0;if(m>=.5||(mUp&&mp.ill>.4&&md<15))return;
    L.push({o,a,s:J.base*Math.min(1,(a-12)/40)*(1-.75*m)})});L.sort((x,y)=>y.s-x.s);GOOD=[];
  for(const x of L){if(GOOD.length>=12||x.s<L[0].s*.2)break;if(GOOD.some(g=>sep([g.o.ra,g.o.dec],[x.o.ra,x.o.dec])<2)||mine.some(o=>sep([o.ra,o.dec],[x.o.ra,x.o.dec])<.35))continue;GOOD.push(x)}
  const sun=altaz(...sunPos(skyT).eq,skyT)[0];$('pgh').textContent=pTarget?title(pTarget):sun>-6?'Still too bright at '+hhmm(skyT):GOOD.length?'Good to photograph at '+hhmm(skyT):'Nothing stands well at '+hhmm(skyT);$('pdet').hidden=!pTarget;
  const sc=$('pgood').scrollLeft;$('pgood').innerHTML=(sun>-6?[]:GOOD).map(({o,a})=>`<button data-id="${o.id}" aria-pressed="${o===pTarget}">${symSVG(o.t)}<span>${esc(title(o))}<small>${Math.round(a)}° up</small></span></button>`).join('');$('pgood').hidden=sun>-6||!GOOD.length;$('pgood').scrollLeft=sc}
function vec(alt,az){alt*=RAD;az*=RAD;return [Math.cos(alt)*Math.sin(az),Math.sin(alt),Math.cos(alt)*Math.cos(az)]}
function proj(alt,az,W,H){const v=vec(alt,az),ca=Math.cos(pAz*RAD),sa=Math.sin(pAz*RAD),ce=Math.cos(pAlt*RAD),se=Math.sin(pAlt*RAD);
  const x1=v[0]*ca-v[2]*sa,z1=v[0]*sa+v[2]*ca,y2=v[1]*ce-z1*se,z2=v[1]*se+z1*ce;if(z2<-.2)return null;
  const f=(Math.min(W,H)*.5)/Math.tan(pFov*RAD/4)/2,k=2*f/(1+z2);return [W/2+x1*k,(pCY||H/2)-y2*k,k]}
let pReq=false;const pDraw=()=>{if(!pReq){pReq=true;requestAnimationFrame(()=>{pReq=false;pPaint()})}};
function pPaint(){if(!pOn)return;pCY=(78+document.querySelector('.pbot').offsetTop)/2;const dpr=Math.min(devicePixelRatio,2),W=PCV.clientWidth,H=PCV.clientHeight;if(!W)return;if(PCV.width!==Math.round(W*dpr)||PCV.height!==Math.round(H*dpr)){PCV.width=Math.round(W*dpr);PCV.height=Math.round(H*dpr)}
  PX.setTransform(dpr,0,0,dpr,0,0);const sunA=altaz(...sunPos(skyT).eq,skyT)[0],tw=Math.min(1,Math.max(0,(sunA+15)/15)),dark=1-tw,F="'Space Grotesk',sans-serif";
  const g=PX.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgb(${4+40*tw},${7+70*tw},${16+120*tw})`);g.addColorStop(1,`rgb(${11+120*tw},${17+90*tw},${38+80*tw})`);PX.fillStyle=g;PX.fillRect(0,0,W,H);
  const on=p=>p&&p[0]>-60&&p[0]<W+60&&p[1]>-60&&p[1]<H+60,P=(ra,dec)=>{const [a,z]=altaz(ra,dec,skyT);return a<-3?null:proj(a,z,W,H)};
  {let path=new Path2D(),last=null,kk=1;MWBAND.forEach(([ra,dec])=>{const [a,z]=altaz(ra,dec,skyT),p=a>-8?proj(a,z,W,H):null;if(p&&last&&Math.hypot(p[0]-last[0],p[1]-last[1])<W*.6){path.lineTo(p[0],p[1]);kk=p[2]}else if(p)path.moveTo(p[0],p[1]);last=p});
    // soft band: drawn small, then enlarged
    const mw=pPaint.c||(pPaint.c=document.createElement('canvas')),w=Math.ceil(W/12),h=Math.ceil(H/12);mw.width=w;mw.height=h;const X=mw.getContext('2d');X.scale(1/12,1/12);X.lineCap=X.lineJoin='round';[38,35.5,33,30.5,28,25.5,23,20.5,18,15.5,13,10.5,8,5.5].forEach(q=>{X.strokeStyle='rgba(190,204,235,.021)';X.lineWidth=q*RAD*kk;X.stroke(path)});PX.globalAlpha=dark;PX.imageSmoothingQuality='high';PX.drawImage(mw,0,0,w*12,h*12);PX.globalAlpha=1}
  if(pLines){PX.strokeStyle=`rgba(130,165,225,${.08+.17*dark})`;PX.lineWidth=1;PX.beginPath();CLINES.forEach(s=>{let l=null;for(let i=0;i<s.length;i+=2){const p=P(s[i]*RAD,s[i+1]*RAD);if(p&&l&&Math.hypot(p[0]-l[0],p[1]-l[1])<W)PX.lineTo(p[0],p[1]);else if(p)PX.moveTo(p[0],p[1]);l=p}});PX.stroke()}
  const zf=Math.min(1.9,Math.max(.8,Math.sqrt(80/pFov)));
  STARS.forEach(([ra,dec,m,c])=>{const p=P(ra,dec);if(!on(p))return;const r=Math.max(.45,(3.1-m*.52))*zf;PX.globalAlpha=Math.min(1,.3+dark*.8)*(m>4?.6:1);PX.fillStyle=SCOL[c];if(m<1.6){const q=PX.createRadialGradient(p[0],p[1],0,p[0],p[1],r*4);q.addColorStop(0,SCOL[c]+'88');q.addColorStop(1,SCOL[c]+'00');PX.fillStyle=q;PX.beginPath();PX.arc(p[0],p[1],r*4,0,7);PX.fill();PX.fillStyle=SCOL[c]}PX.beginPath();PX.arc(p[0],p[1],r,0,7);PX.fill()});PX.globalAlpha=1;
  // altitude lines and zenith
  PX.save();PX.setLineDash([3,7]);PX.strokeStyle='rgba(170,190,220,.25)';PX.lineWidth=1;PX.font=`500 11px ${F}`;PX.fillStyle='rgba(190,205,230,.6)';
  [30,60].forEach(al=>{PX.beginPath();let f=true;for(let az=0;az<=360;az+=2){const p=proj(al,az,W,H);if(!p){f=true;continue}f?PX.moveTo(p[0],p[1]):PX.lineTo(p[0],p[1]);f=false}PX.stroke();const q=proj(al,pAz+12,W,H);if(q)PX.fillText(al+'°',q[0]+4,q[1]-4)});PX.restore();
  const lab=[],good=new Set(altaz(...sunPos(skyT).eq,skyT)[0]>-6?[]:GOOD.map(x=>x.o));
  {const z=proj(90,0,W,H);if(z){PX.strokeStyle='rgba(220,230,250,.6)';PX.lineWidth=1.3;PX.beginPath();PX.moveTo(z[0]-7,z[1]);PX.lineTo(z[0]+7,z[1]);PX.moveTo(z[0],z[1]-7);PX.lineTo(z[0],z[1]+7);PX.stroke();lab.push([z[0]+10,z[1]-6,'Zenith',4,'rgba(220,230,250,.7)'])}}
  OBJ.forEach(o=>{o.pp=null;if(!vis[grp(o.t)])return;const [a,z]=altaz(o.ra,o.dec,skyT);if(a<-1)return;const p=proj(a,z,W,H);if(!on(p))return;o.pp=p;const im=PIMG[o.id],c=cap.has(o.id),tg=o===pTarget;
    const gd=good.has(o);
    if(im&&c&&showPics){const deg=Math.max(4,(o.size?o.size[0]/60:.3)*2.5),s=deg*RAD*p[2],ar=im.width/im.height,w=ar>=1?s:s*ar,h=ar>=1?s/ar:s;PX.save();PX.globalCompositeOperation='lighter';PX.globalAlpha=.95*Math.min(1,dark+.3);PX.drawImage(im,p[0]-w/2,p[1]-h/2,w,h);PX.restore();if(tg)ring(p)}
    else if(gd||tg||c){symbol(PX,o.t,p[0],p[1],tg?9:7.5);if(tg)ring(p)}
    else{PX.globalAlpha=pFov<45?.8:.3;PX.beginPath();PX.arc(p[0],p[1],1.6,0,7);PX.fillStyle='#9aa3b2';PX.fill();PX.globalAlpha=1}
    if(c||tg||gd||pFov<32)lab.push([p[0]+(tg?24:gd?13:12),p[1]+5,title(o),tg?0:gd?1:c?1.5:5,tg||gd?'#fff':'rgba(215,224,240,.9)'])});
  const mp=moonPos(skyT),[ma,mz]=altaz(...mp.eq,skyT),pm=ma>-1?proj(ma,mz,W,H):null;
  if(pm){const r=Math.max(9,.26*RAD*pm[2]*2.4);PX.fillStyle=`rgba(243,230,189,${.12*mp.ill})`;PX.beginPath();PX.arc(pm[0],pm[1],r*2.6,0,7);PX.fill();PX.fillStyle='#2a2a30';PX.beginPath();PX.arc(pm[0],pm[1],r,0,7);PX.fill();
    const sp=altaz(...sunPos(skyT).eq,skyT),q=proj(Math.max(sp[0],-60),sp[1],W,H)||[W/2,H*3],an=Math.atan2(q[1]-pm[1],q[0]-pm[0]);PX.save();PX.translate(pm[0],pm[1]);PX.rotate(an);PX.fillStyle='#f3ead0';PX.beginPath();PX.arc(0,0,r,-Math.PI/2,Math.PI/2);PX.ellipse(0,0,r*Math.abs(2*mp.ill-1),r,0,Math.PI/2,-Math.PI/2,mp.ill<.5);PX.fill();PX.restore();lab.push([pm[0]+r+6,pm[1]+4,'Moon',1,'#f3ead0'])}
  SNAMES.forEach(([n,ra,de,m])=>{if(m>1.6&&pFov>70)return;const p=P(ra*RAD,de*RAD);if(on(p))lab.push([p[0]+8,p[1]-6,n,2+m/10,'rgba(170,184,210,.65)'])});
  if(pLines)CNAMES.forEach(([n,ra,de,rk])=>{if(rk>(pFov>70?1:pFov>45?2:3))return;const p=P(ra*RAD,de*RAD);if(on(p))lab.push([p[0]-n.length*4,p[1],n.toUpperCase(),3,'rgba(130,165,225,.6)'])});
  // ground
  PX.beginPath();let first=true;for(let i=-90;i<=90;i+=2){const az=pAz+i,hh=1.2+2.2*Math.abs(Math.sin(az*RAD*3.1))+1.4*Math.abs(Math.sin(az*RAD*7.3+1)),p=proj(hh,az,W,H);if(!p)continue;first?PX.moveTo(p[0],p[1]):PX.lineTo(p[0],p[1]);first=false}
  if(!first){PX.lineTo(W*4,H*4);PX.lineTo(-W*3,H*4);PX.closePath();PX.fillStyle=`rgb(${5+30*tw},${7+34*tw},${11+30*tw})`;PX.fill()}
  PX.textAlign='left';const placed=[];lab.sort((a,b)=>a[3]-b[3]).forEach(([x,y,n,pr,col])=>{PX.font=(pr===0?'700 15px ':pr===1?'600 13px ':pr===3?'500 10px ':'500 12px ')+F;const w=PX.measureText(n).width;if(placed.some(([px,py,pw])=>x<px+pw+4&&px<x+w+4&&Math.abs(py-y)<14))return;placed.push([x,y,w]);PX.fillStyle='rgba(0,0,0,.55)';PX.fillText(n,x+1,y+1);PX.fillStyle=col;PX.fillText(n,x,y)});
  [['N',0],['NE',45],['E',90],['SE',135],['S',180],['SW',225],['W',270],['NW',315]].forEach(([n,az])=>{const p=proj(-3,az,W,H);if(!p)return;PX.fillStyle=n.length===1?'#fff':'#8f9ab0';PX.font=`600 ${n.length===1?15:12}px ${F}`;PX.textAlign='center';PX.fillText(n,p[0],p[1]+4)});PX.textAlign='left';
  $('ptime').textContent=hhmm(skyT);$('psub').textContent='Looking '+(pAlt>72?'straight up':dirOf(pAz))}
const skyAt=m=>{skyM=m;skyT=new Date(NIGHT.t0+m*6e4);$('pslider').value=m;goodNow();pDraw()};
function skyBand(){$('pband').style.background='linear-gradient(90deg,'+NIGHT.pts.map(p=>`${p.sun<-12?'#1c3059':p.sun<0?'#56607f':'#c39a62'} ${(p.m/8.4).toFixed(1)}%`).join(',')+')'}
const fovFit=()=>mobile()?100:95;
function skyAim(o){pTarget=o||null;if(o){const [a,z]=altaz(o.ra,o.dec,skyT);pAz=z;pAlt=Math.min(80,Math.max(8,a));pFov=62}goodNow();pDraw()}
let skyFont=false;
function skyShow(){needNight();if(!skyFont&&document.fonts){skyFont=true;Promise.all(['500','600','700'].map(w=>document.fonts.load(w+' 13px "Space Grotesk"'))).then(()=>pDraw()).catch(()=>{})}if(!PICKS.length)tonight();pOn=true;$('plan').classList.add('open');skyBand();skyAt(skyM);if(!pTarget){pFov=fovFit();pAlt=42;pAz=LOC.lat>=0?180:0;let bn=0;for(let z=0;z<360;z+=15){const n=GOOD.reduce((s,g)=>{const [a,az]=altaz(g.o.ra,g.o.dec,skyT);return s+(Math.abs(((az-z+540)%360)-180)<38&&a<72?g.s:0)},0);if(n>bn){bn=n;pAz=z}}}pDraw()}
$('pgood').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;const o=OBJ.find(x=>x.id===b.dataset.id);if(o===pTarget){obsOpen(o.id);return}compass(false);skyAim(o)});
$('pdet').onclick=()=>pTarget&&obsOpen(pTarget.id);
function skyHide(){pOn=false;pTarget=null;$('plan').classList.remove('open');compass(false)}
let pPtr=new Map(),pPinch=0,pDown=null;
PCV.addEventListener('pointerdown',e=>{PCV.setPointerCapture(e.pointerId);pPtr.set(e.pointerId,[e.clientX,e.clientY]);pDown=[e.clientX,e.clientY];if(pPtr.size===2){const [a,b]=[...pPtr.values()];pPinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
PCV.addEventListener('pointermove',e=>{if(!pPtr.has(e.pointerId))return;const pr0=pPtr.get(e.pointerId);pPtr.set(e.pointerId,[e.clientX,e.clientY]);
  if(pPtr.size===2){const [a,b]=[...pPtr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pPinch)pFov=Math.min(140,Math.max(8,pFov*pPinch/d));pPinch=d;pDown=null}
  else{if(compOn&&Math.hypot(e.clientX-pDown?.[0],e.clientY-pDown?.[1])>12)compass(false);const s=pFov/Math.min(PCV.clientWidth,PCV.clientHeight);pAz-=(e.clientX-pr0[0])*s/Math.max(.25,Math.cos(pAlt*RAD));pAlt=Math.min(89,Math.max(14,pAlt+(e.clientY-pr0[1])*s))}pDraw()});
const pUp=e=>{pPtr.delete(e.pointerId);if(pPtr.size<2)pPinch=0;if(e.type==='pointerup'&&pDown&&Math.hypot(e.clientX-pDown[0],e.clientY-pDown[1])<7){let best=null,bd=26;OBJ.forEach(o=>{if(!o.pp)return;const d=Math.hypot(o.pp[0]-e.clientX,o.pp[1]-e.clientY)-(cap.has(o.id)||GOOD.some(g=>g.o===o)?12:0);if(d<bd){bd=d;best=o}});if(best){pTarget=best;goodNow();pDraw();obsOpen(best.id)}else if(pTarget){pTarget=null;goodNow();pDraw()}}if(!pPtr.size)pDown=null};
PCV.addEventListener('pointerup',pUp);PCV.addEventListener('pointercancel',pUp);
PCV.addEventListener('wheel',e=>{e.preventDefault();pFov=Math.min(140,Math.max(8,pFov*(e.deltaY>0?1.1:.9)));pDraw()},{passive:false});
$('pslider').addEventListener('input',e=>skyAt(+e.target.value));
$('plines').onclick=()=>{pLines=!pLines;$('plines').setAttribute('aria-pressed',pLines);pDraw()};

// Compass: hold the phone up to the sky
let compOn=false,cGot=false;
function onOri(e){let h=e.webkitCompassHeading;if(h==null){if((e.absolute||e.type==='deviceorientationabsolute')&&e.alpha!=null)h=(360-e.alpha)%360;else return}
  if(e.beta==null)return;cGot=true;const alt=Math.max(-10,Math.min(89,e.beta-90)),d=((h-pAz+540)%360+360)%360-180;pAz=(pAz+d*.25+360)%360;pAlt+=(alt-pAlt)*.25;pDraw()}
async function compass(on){if(on===compOn)return;compOn=on;$('pcomp').setAttribute('aria-pressed',on);
  if(!on){removeEventListener('deviceorientationabsolute',onOri);removeEventListener('deviceorientation',onOri);return}
  try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){const p=await DeviceOrientationEvent.requestPermission();if(p!=='granted'){toast('The compass needs access to the motion sensors');compOn=false;$('pcomp').setAttribute('aria-pressed',false);return}}}catch(e){}
  cGot=false;addEventListener('deviceorientationabsolute',onOri);addEventListener('deviceorientation',onOri);pFov=70;toast('Hold your phone up to the sky',2500);
  setTimeout(()=>{if(compOn&&!cGot){toast('This device has no compass data');compass(false)}},2500)}
$('pcomp').onclick=()=>compass(!compOn);
