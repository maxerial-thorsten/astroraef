// ===== Photos on this device, upload, collection, sharing, settings =====
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=(m,ms=2600,act)=>{const t=$('toast');t.textContent=m;t.onclick=act||null;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),ms)};
function ask(title,text,ok='OK'){return new Promise(res=>{$('dlgt').textContent=title;$('dlgp').textContent=text;$('dlgok').textContent=ok;$('dlgok').classList.toggle('danger',/^Delete|^Remove/.test(ok));$('dlg').classList.add('open');
  const done=v=>{$('dlg').classList.remove('open');res(v)};layOpen('ask',()=>done(false));$('dlgok').onclick=()=>{res(true);layClose('ask')};$('dlgno').onclick=()=>layClose('ask')})}
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

// The phone's back button closes what is open instead of leaving the app
// The browser history follows this stack a moment later, so that closing one layer and opening the next never collide
const LAY=[];let layN=0,layBusy=false,layT=null;
function laySync(){clearTimeout(layT);layT=setTimeout(()=>{if(layBusy)return;const d=LAY.length-layN;if(d>0)for(let i=0;i<d;i++)history.pushState({k:++layN},'');else if(d<0){layBusy=true;layN=LAY.length;history.go(d)}},0)}
// while a layer is being closed, nothing may open a new one
let layQuiet=0;const layRun=l=>{layQuiet++;try{l.fn()}finally{layQuiet--}};
function layOpen(id,fn){if(layQuiet||LAY.some(l=>l.id===id))return;LAY.push({id,fn});laySync()}
function layClose(id){const i=LAY.findIndex(l=>l.id===id);if(i<0)return;LAY.splice(i).reverse().forEach(layRun);laySync()}
addEventListener('popstate',e=>{if(layBusy){layBusy=false;laySync();return}const n=(e.state&&e.state.k)||0;if(n<layN){layN=n;const l=LAY.pop();if(l)layRun(l)}else layN=n;laySync()});

// --- Storage on this device ---
const DB={db:null,mem:new Map(),
  open(){return new Promise(res=>{try{const r=indexedDB.open('kosmolog',1);r.onupgradeneeded=()=>r.result.createObjectStore('img',{keyPath:'key'});
    r.onsuccess=()=>{this.db=r.result;res(true)};r.onerror=()=>res(false)}catch(e){res(false)}})},
  tx(mode){return this.db.transaction('img',mode).objectStore('img')},
  all(){if(!this.db)return Promise.resolve([...this.mem.values()]);return new Promise(res=>{const r=this.tx('readonly').getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>res([])})},
  put(v){if(!this.db){this.mem.set(v.key,v);return Promise.resolve()}return new Promise((res,rej)=>{const r=this.tx('readwrite').put(v);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})},
  del(k){if(!this.db){this.mem.delete(k);return Promise.resolve()}return new Promise(res=>{const r=this.tx('readwrite').delete(k);r.onsuccess=r.onerror=()=>res()})}};
let USER=[];
const BODYN=new Set(['Sun','Moon','Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune','Sagittarius A*']);
const MIG={Sonne:'Sun',Mond:'Moon',Merkur:'Mercury',Erde:'Earth',Neptun:'Neptune'}; // names used up to version 4
const fmtWhen=w=>{if(!w)return '';const d=new Date(w);return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
const objLabel=id=>{const o=OBJ.find(x=>x.id===id);return o?(o.name?o.name+' ('+o.id+')':o.id):id};
const objName=id=>{const o=OBJ.find(x=>x.id===id);return o?title(o):id};
const DEMO=[['m31','2026-08-14','M31',''],['m31b','2026-08-14','M31','Mosaic, 600 × 10 s'],['m81','2026-03-15','M81','M81 and M82'],['m51','2026-04-05','M51',''],['m51b','2026-04-05','M51','Second version'],['m16','2026-07-07','M16',''],['m16b','2026-07-07','M16','First version'],
  ['ngc6992','2026-09-13','NGC 6992',''],['ngc6992b','2026-08-14','NGC 6992','Mosaic, 495 × 10 s'],['rosette','2026-03-13','NGC 2237',''],['rosetteb','2026-03-13','NGC 2237','Second version'],['ic434','2026-03-09','IC 434',''],['ic434b','2026-03-09','IC 434','Portrait format'],
  ['leo','2026-03-21','NGC 3628','Leo Triplet'],['leob','2026-04-04','M66','170 × 20 s'],['m106','2026-03-20','M106',''],['m42','2026-02-20','M42',''],['m45','2026-03-06','M45',''],['sonne','2026-03-08','Sun','White light, with a solar filter'],['jupiter','2026-02-27','Jupiter',''],['mond','2026-03-06','Moon','Full Moon']];
const demoNote=k=>{const d=DEMO.find(d=>'demo-'+d[0]===k);return 'Sample by AstroRaef'+(d&&d[3]?', '+d[3]:'')};

async function loadUser(){USER.forEach(r=>{URL.revokeObjectURL(r.url);URL.revokeObjectURL(r.turl)});
  USER=(await DB.all()).map(r=>({...r,obj:MIG[r.obj]||r.obj,note:r.demo?demoNote(r.key):r.note,url:URL.createObjectURL(r.blob),turl:URL.createObjectURL(r.thumb||r.blob)}));
  USER.sort((a,b)=>(!!a.demo-!!b.demo)||(b.when||'').localeCompare(a.when||'')||b.added-a.added);rebuildIMG()}
const GHOST=['m31b','m81','m51','m16','ngc6992','rosette','ic434','leob','m106','m42','m45'];
function rebuildIMG(){IMG={};const src=USER.length||!intro?USER:GHOST.map(f=>({key:'demo-'+f,obj:DEMO.find(d=>d[0]===f)[2],url:'demo/'+f+'.jpg',turl:'demo/'+f+'.jpg',demo:true}));
  src.forEach(r=>{(IMG[r.obj]=IMG[r.obj]||{list:[]}).list.push({src:r.url,thumb:r.turl,when:fmtWhen(r.when),note:r.note||'',key:r.key})});
  for(const id in IMG)IMG[id].src=IMG[id].list[0].src;
  cap=new Set(Object.keys(IMG).filter(id=>OBJ.some(o=>o.id===id)));TOUR=OBJ.filter(o=>cap.has(o.id)).sort((a,b)=>b.d-a.d);
  buildPins();buildBodyPins();buildSprites();buildPIMG();focusId=null;PICKS=[];paint();renderPhotos();
  const m=document.body.dataset.mode;if(m==='tonight')tonight();if(sel&&ti<0&&card.classList.contains('open'))select(sel);else if(curBody)showBody(curBody)}

async function decode(file){try{return await createImageBitmap(file)}catch(e){return await new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('this image format cannot be read'));im.src=u})}}
function shrink(img,max,q){const w=img.width,h=img.height,s=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',q))}
async function prep(file){const im=await decode(file);const [blob,thumb]=await Promise.all([shrink(im,1600,.86),shrink(im,640,.8)]);return {blob,thumb}}

// --- Read file names: Seestar pattern, catalogue numbers, names (English and German) ---
const ALIAS={'NGC 224':'M31','NGC 221':'M32','NGC 205':'M110','NGC 598':'M33','NGC 1976':'M42','NGC 1982':'M43','NGC 5194':'M51','NGC 5195':'M51','NGC 3031':'M81','NGC 3034':'M82','NGC 6611':'M16','NGC 6618':'M17','NGC 6514':'M20','NGC 6523':'M8','NGC 6720':'M57','NGC 6853':'M27','NGC 1952':'M1','NGC 5457':'M101','NGC 4594':'M104','NGC 3623':'M65','NGC 3627':'M66','NGC 4258':'M106','NGC 6205':'M13','NGC 4486':'M87','NGC 3587':'M97','NGC 2244':'NGC 2237','NGC 2246':'NGC 2237','NGC 884':'NGC 869','NGC 6995':'NGC 6992','NGC 6974':'NGC 6992','NGC 6992/5':'NGC 6992','Sh2-162':'NGC 7635','Sh2-171':'NGC 7822','Sh2-190':'IC 1805','Sh2-199':'IC 1848','Sh2-117':'NGC 7000','Sh2-220':'NGC 1499','Sh2-131':'IC 1396','Sh2-277':'IC 434','Sh2-275':'NGC 2237','Sh2-25':'M8','Sh2-45':'M17','Sh2-49':'M16'};
const NAMES=[['andromeda','M31'],['triangulum','M33'],['dreieck','M33'],['orion','M42'],['pleiades','M45'],['plejaden','M45'],['siebengestirn','M45'],['horsehead','IC 434'],['pferdekopf','IC 434'],['flame','NGC 2024'],['flammennebel','NGC 2024'],['veil','NGC 6992'],['cirrus','NGC 6992'],['schleier','NGC 6992'],['rosette','NGC 2237'],['eagle','M16'],['adler','M16'],['whirlpool','M51'],['bode','M81'],['cigar','M82'],['zigarre','M82'],['sombrero','M104'],['pinwheel','M101'],['feuerrad','M101'],['lagoon','M8'],['lagune','M8'],['trifid','M20'],['swan','M17'],['dumbbell','M27'],['hantel','M27'],['ring nebula','M57'],['ringnebel','M57'],['crab','M1'],['krebsnebel','M1'],['owl','M97'],['eule','M97'],['heart','IC 1805'],['herz','IC 1805'],['soul','IC 1848'],['seele','IC 1848'],['north america','NGC 7000'],['nordamerika','NGC 7000'],['pelican','IC 5070'],['pelikan','IC 5070'],['california','NGC 1499'],['kalifornien','NGC 1499'],['bubble','NGC 7635'],['blasen','NGC 7635'],['crescent','NGC 6888'],['iris','NGC 7023'],['elephant','IC 1396'],['elefant','IC 1396'],['cocoon','IC 5146'],['wizard','NGC 7380'],['tadpole','IC 410'],['cone','NGC 2264'],['christmas tree','NGC 2264'],['seagull','IC 2177'],['double cluster','NGC 869'],['doppelhaufen','NGC 869'],['hercules','M13'],['herkules','M13'],['leo triplet','NGC 3628'],['hamburger','NGC 3628'],['helix','NGC 7293'],['cat','NGC 6543'],['pacman','NGC 281'],['tulip','Sh2-101'],['tulpe','Sh2-101'],['spaghetti','Sh2-240'],['medusa','Sh2-274'],['tarantula','NGC 2070'],['carina','NGC 3372'],['omega centauri','NGC 5139'],['47 tuc','NGC 104'],['sun','Sun'],['sonne','Sun'],['moon','Moon'],['mond','Moon'],['luna','Moon'],['jupiter','Jupiter'],['saturn','Saturn'],['mars','Mars'],['venus','Venus'],['mercury','Mercury'],['merkur','Mercury'],['uranus','Uranus'],['neptun','Neptune']];
const known=id=>OBJ.some(o=>o.id===id)||BODYN.has(id);
function guess(fname,lastMod){const base=fname.replace(/\.[^.]+$/,'');let target=base,note='',when='';
  const m=base.match(/Stacked_(\d+)_(.+?)_([\d.]+)s_([A-Za-z0-9]+)_(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/i);
  if(m){target=m[2];note=`${m[1]} × ${(+m[3]).toLocaleString('en-US')} s · ${m[4].toUpperCase()}`;when=`${m[5]}-${m[6]}-${m[7]}T${m[8]}:${m[9]}:${m[10]}`}
  else{const d=base.match(/(20\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])/);when=d?`${d[1]}-${d[2]}-${d[3]}T12:00:00`:new Date(lastMod||Date.now()).toISOString()}
  const t=' '+target.replace(/[_]+/g,' ')+' ';let id=null,r;
  if((r=t.match(/\bsh\s*2\s*[-_ ]?\s*0*(\d{1,3})\b/i)))id='Sh2-'+r[1];
  else if((r=t.match(/\bngc\s*0*(\d{1,4})\b/i)))id='NGC '+r[1];
  else if((r=t.match(/\bic\s*0*(\d{1,4})\b/i)))id='IC '+r[1];
  else if((r=t.match(/(?:^|[^a-z])(?:m|messier)\s*0*(\d{1,3})(?![\d])/i))&&+r[1]>=1&&+r[1]<=110)id='M'+(+r[1]);
  else if((r=t.match(/\bmel(?:otte)?\s*0*25\b/i)))id='Mel 25';
  if(id&&ALIAS[id])id=ALIAS[id];
  if(!id||!known(id)){const low=t.toLowerCase();const hit=NAMES.find(([k])=>low.includes(k));if(hit)id=hit[1];
    else{const o=OBJ.find(o=>o.name&&o.name.length>4&&low.includes(o.name.toLowerCase()));if(o)id=o.id}}
  return {id:id&&known(id)?id:null,note,when}}
function parseObj(v){v=(v||'').trim();if(!v)return null;if(known(v))return v;const p=v.match(/\(([^()]+)\)$/);if(p&&known(p[1]))return p[1];const id=v.split(' – ')[0].trim();if(known(id))return id;
  const lo=v.toLowerCase(),o=OBJ.find(o=>(o.name||'').toLowerCase()===lo);if(o)return o.id;const b=[...BODYN].find(b=>b.toLowerCase()===lo);return b||guess(v).id}

// --- Add photos ---
let pending=[],forced=null;
const newKey=()=>Date.now()+'-'+Math.random().toString(36).slice(2,8);
async function store(list){const before=badges(mineSet());for(const r of list)await DB.put(r);if(list.length&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});await loadUser();return badges(mineSet()).filter((b,i)=>b.done&&!before[i].done)}
function addTo(id){forced=id;$('fin').click()}
$('fin').addEventListener('change',async e=>{const files=[...e.target.files];e.target.value='';if(!files.length)return;toast('Preparing your photos …',20000);
  pending=[];const bad=[];for(const f of files){try{const g=guess(f.name,f.lastModified),p=await prep(f);if(forced)g.id=forced;pending.push({f,g,p,u:URL.createObjectURL(p.thumb)})}catch(err){bad.push(f.name)}}
  $('toast').classList.remove('on');if(bad.length)toast('Could not read '+bad.join(', '),4500);if(!pending.length){forced=null;return}
  if(forced){forced=null;saveP(pending.map(x=>({x,id:x.g.id})),0)}else openReview()});
async function saveP(l,skip){try{const nw=await store(l.map(({x,id})=>({key:newKey(),obj:id,when:x.g.when,note:x.g.note,added:Date.now(),...x.p})));
    pending.forEach(x=>URL.revokeObjectURL(x.u));pending=[];if(l.length)celebrate(l.map(y=>y.id),nw);if(skip)toast(plural(skip,'photo')+' skipped, no object chosen',4000)}
  catch(err){toast('Saving failed. Is the storage of this phone full?',5000)}}
function openReview(){pending.sort((a,b)=>!!a.g.id-!!b.g.id);const ok=pending.filter(x=>x.g.id).length;$('revsub').textContent=ok===pending.length?'All recognised. Correct anything that looks wrong.':pending.length===1?'Choose the object in this photo.':`${ok} of ${pending.length} recognised. ${pending.length-ok===1?'One photo needs':(pending.length-ok)+' photos need'} your help.`;
  $('revlist').innerHTML=pending.map((x,i)=>`<div class="item"><img src="${x.u}" alt=""><div><div class="fn">${esc(x.f.name)}</div>
    <input class="inp" list="objs2" data-i="${i}" value="${esc(x.g.id?objLabel(x.g.id):'')}" placeholder="Object, e.g. M42" aria-label="Object for ${esc(x.f.name)}">
    <div class="${x.g.id?'ok':'no'}" data-s="${i}">${x.g.id?'Recognised':'Choose an object'}${x.g.note?', '+esc(x.g.note):''}</div></div></div>`).join('');$('rev').classList.add('open');layOpen('rev',revClose)}
$('revlist').addEventListener('input',e=>{const i=e.target.dataset.i;if(i==null)return;const id=parseObj(e.target.value),s=$('revlist').querySelector(`[data-s="${i}"]`);s.className=id?'ok':'no';s.textContent=id?objLabel(id):'Choose an object'});
let revKeep=false;function revClose(){if(!revKeep){pending.forEach(x=>URL.revokeObjectURL(x.u));pending=[]}revKeep=false;$('rev').classList.remove('open')}
$('revno').onclick=()=>layClose('rev');
$('revok').onclick=()=>{const l=[];let skip=0;$('revlist').querySelectorAll('input[data-i]').forEach(el=>{const id=parseObj(el.value);if(id)l.push({x:pending[+el.dataset.i],id});else skip++});if(!l.length){toast('Choose an object for at least one photo');return}revKeep=true;layClose('rev');saveP(l,skip)};

// After adding: show where the photo belongs, and new milestones
function celebrate(ids,nw){const id=ids[0],o=OBJ.find(x=>x.id===id),im=IMG[id]&&IMG[id].list[0];if(!im)return;$('cimg').src=im.thumb;$('ctitle').textContent=ids.length>1?plural(ids.length,'photo')+' added':objName(id)+' added';
  $('ctext').textContent=o?`${ids.length>1?'The first one, '+title(o)+',':'It'} is ${fmt(o.d)} from Earth. ${o.t==='G'?'That is far outside our galaxy.':'It now has its place in the Milky Way.'}`:'It now has its place in the Solar System.';
  $('cbadge').innerHTML=nw.map(b=>`<div class="badge done">${b.i}<b>${b.n}</b><small>${b.t}</small></div>`).join('');$('cgo').onclick=()=>{layClose('cele');showOnMap(id,true)};$('cok').onclick=()=>layClose('cele');$('cele').classList.add('open');layOpen('cele',()=>$('cele').classList.remove('open'))}
function showOnMap(id,fly){tab('map');const o=OBJ.find(x=>x.id===id);if(o){select(o);frame(o);if(fly)setTimeout(()=>{if(sel===o&&!solo)soloFly(o)},2600)}else{const b=BODY.find(b=>b.n===id)||(id===SGR.n?SGR:null);if(b===SGR)goBH();else if(b){VIEWS.erde();showBody(b)}}}

// --- Photos page ---
const mineSet=()=>{const own=USER.filter(r=>!r.demo);return own.length?own:USER};
// The album travels outward: Solar System, Milky Way, far galaxies. Every photo keeps its own format
const ASP=new Map();
const albumIds=()=>[...new Set(USER.map(r=>r.obj))].map(id=>{const o=OBJ.find(x=>x.id===id);return {id,o,g:!o?0:o.t==='G'?2:1,d:o?o.d:[...BODYN].indexOf(id)}}).sort((a,b)=>a.g-b.g||a.d-b.d);
const CHAP=[['Solar System','Close to home'],['Milky Way','Nebulae and star clusters in our own galaxy'],['Beyond','Other galaxies, each with billions of stars']];
// No photo stands above the others: always side by side, three in the last row if one would be left over
function albumRows(L){const R=[];let i=0;while(i<L.length){const n=L.length-i===3?3:2;R.push(L.slice(i,i+n));i+=n}return R}
let albV=0;
async function renderAlbum(){const v=++albV,A=albumIds(),pick=id=>IMG[id].list[0];
  await Promise.all(A.map(({id})=>{const r=pick(id);if(ASP.has(r.key))return;return new Promise(ok=>{const im=new Image();im.onload=()=>{ASP.set(r.key,im.naturalWidth/im.naturalHeight);ok()};im.onerror=()=>ok();im.src=r.thumb})}));if(v!==albV)return;
  const tile=(x,n)=>{const one=n===1,L=IMG[x.id].list,r=pick(x.id),a=n===3?1:Math.max(.7,Math.min(1.7,ASP.get(r.key)||1));return `<button data-key="${esc(r.key)}" style="flex:${one?1:a.toFixed(3)} 1 0"><img src="${r.src}" alt="" loading="lazy" decoding="async" style="aspect-ratio:${a.toFixed(3)}">${L.length>1?`<em>${L.length} photos</em>`:''}<b>${esc(objName(x.id))}</b><small>${x.o?fmt(x.o.d):'&nbsp;'}</small></button>`};
  $('mgrid').innerHTML=CHAP.map(([n,t],g)=>{const L=A.filter(x=>x.g===g);return L.length?`<section class="chap"><header><h3>${n}</h3><p>${t}</p></header>${albumRows(L).map(r=>`<div class="jr${r.length===1?' one':''}">${r.map(x=>tile(x,r.length)).join('')}</div>`).join('')}</section>`:''}).join('')}
function renderPhotos(){const n=USER.length,own=mineSet(),only=n>0&&own[0].demo;$('mempty').hidden=!!n;$('mfull').hidden=!n;$('pseg').hidden=!n;$('addbtn').hidden=!n;$('mstat').textContent='';if(!n)pageSeg('p');
  if(n){const no=new Set(own.map(r=>r.obj)).size;
    $('mstat').textContent=`${plural(own.length,only?'sample photo':'photo')} of ${plural(no,'object')}`+(own.length<n?`, plus ${plural(n-own.length,'sample')}`:'');
    $('mdemo').hidden=own.length===n&&!only;$('mdemo').querySelector('p').textContent=only?'These are sample photos by the astronomy club AstroRaef. Add your own and make this map yours.':'The sample photos by AstroRaef are still mixed in with yours.';renderAlbum()}
  $('datasub').textContent=n?plural(n,'photo')+' stored on this device.':'No photos stored yet.';$('demobtn').textContent=USER.some(r=>r.demo)?'Remove the sample photos':'Load sample photos';renderColl()}
$('mgrid').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b)viewer(b.dataset.key)});
$('addbtn').onclick=$('addbtn2').onclick=()=>{forced=null;$('fin').click()};
$('tourbtn').onclick=()=>{tab('map');tourGo(0)};
function pageSeg(v){document.querySelectorAll('[data-p]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===v));$('pvp').hidden=v!=='p';$('pvc').hidden=v!=='c'}
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{pageSeg(b.dataset.p);$('mine').scrollTop=0});

// --- Collection: Messier album and milestones ---
const IC={star:'<svg viewBox="0 0 24 24"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/></svg>',gal:'<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-25 12 12)"/><circle cx="12" cy="12" r="2"/></svg>',neb:'<svg viewBox="0 0 24 24"><path d="M6 17a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.5 4.5 0 0 1 1 9z"/></svg>',clu:'<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="1.8"/><circle cx="15" cy="7" r="1.3"/><circle cx="12" cy="13" r="2"/><circle cx="6" cy="16" r="1.3"/><circle cx="17" cy="16" r="1.7"/></svg>',sol:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4"/></svg>',far:'<svg viewBox="0 0 24 24"><path d="M4 20L20 4M12 4h8v8"/></svg>',num:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 16V8l4 5 4-5v8"/></svg>',both:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/></svg>'};
const isM=id=>/^M\d+$/.test(id);
function badges(rs){const ids=new Set(rs.map(r=>r.obj)),os=OBJ.filter(o=>ids.has(o.id)),far=Math.max(0,...os.map(o=>o.d)),m=os.filter(o=>isM(o.id)).length,g=k=>os.filter(o=>grp(o.t)===k).length,pl=[...ids].filter(i=>BODYN.has(i)).length,D=os.map(o=>o.dec/RAD);
  const b=(i,n,t,v,max)=>({i:IC[i],n,t,v:Math.min(v,max),max,done:v>=max});
  return [b('star','First light','Your first photo',rs.length,1),b('neb','Stardust','Your first nebula',g('N'),1),b('clu','Good company','Your first star cluster',g('O'),1),b('gal','Island universe','Your first galaxy',g('G'),1),b('sol','Close to home','Sun, Moon and a planet',(ids.has('Sun')?1:0)+(ids.has('Moon')?1:0)+(pl-(ids.has('Sun')?1:0)-(ids.has('Moon')?1:0)>0?1:0),3),
    b('far','Deep time','Light older than 20 million years',far>=2e7?1:0,1),b('gal','Galaxy hunter','Ten galaxies',g('G'),10),b('neb','Cloud atlas','Ten nebulae',g('N'),10),b('num','Messier starter','10 Messier objects',m,10),b('num','Messier half-way','55 Messier objects',m,55),b('num','Messier complete','All 110 Messier objects',m,110),b('both','Pole to pole','Objects from both celestial hemispheres',(D.some(d=>d>30)?1:0)+(D.some(d=>d<-30)?1:0),2)]}
function renderColl(){const own=mineSet(),bs=badges(own),ids=new Set(own.map(r=>r.obj)),m=[...ids].filter(isM).length;$('mcount').textContent=m;$('mdone').textContent=bs.filter(b=>b.done).length+' of '+bs.length;$('mbar').style.width=(m/110*100)+'%';
  $('mbadges').innerHTML=bs.slice().sort((a,b)=>b.done-a.done||(b.v/b.max)-(a.v/a.max)).map(b=>`<div class="badge${b.done?' done':''}">${b.i}<b>${b.n}</b><small>${b.t}${!b.done&&b.max>1?` (${b.v}/${b.max})`:''}</small></div>`).join('');
  $('malbum').innerHTML=Array.from({length:110},(_,i)=>{const id='M'+(i+1),r=own.find(r=>r.obj===id);return `<button data-id="${id}" aria-label="${esc(objLabel(id))}${r?', photographed':''}" ${r?`class="has" style="background-image:url(${r.turl})"`:''}><span>${i+1}</span></button>`}).join('')}
$('malbum').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;const id=b.dataset.id;if(b.classList.contains('has'))viewer(mineSet().find(r=>r.obj===id).key);else obsOpen(id)});

// --- Full-screen viewer: swipe through the photos of this one object ---
let vList=[],vCur=0;
function viewer(key){const r0=USER.find(r=>r.key===key);if(!r0)return;vList=USER.filter(r=>r.obj===r0.obj);vCur=vList.findIndex(r=>r.key===key);
  $('vwrap').innerHTML=vList.map(r=>`<div class="sl"><img data-src="${r.url}" alt="${esc(objName(r.obj))}"></div>`).join('');$('view').classList.remove('bare');$('view').classList.add('open');document.body.classList.add('covered');layOpen('view',()=>{$('view').classList.remove('open');document.body.classList.remove('covered');$('vwrap').innerHTML=''});
  $('vwrap').scrollLeft=vCur*$('vwrap').clientWidth;vCap()}
function vCap(){const r=vList[vCur];if(!r)return;[vCur-1,vCur,vCur+1].forEach(i=>{const im=$('vwrap').children[i]&&$('vwrap').children[i].firstChild;if(im&&!im.src)im.src=im.dataset.src});
  const o=OBJ.find(x=>x.id===r.obj);$('vt').textContent=objName(r.obj);$('vs').textContent=[o?fmt(o.d)+' away':'',fmtWhen(r.when),r.note].filter(Boolean).join(' · ');$('vn').textContent=vList.length>1?`Photo ${vCur+1} of ${vList.length}`:''}
$('vwrap').addEventListener('scroll',()=>{const i=Math.round($('vwrap').scrollLeft/Math.max(1,$('vwrap').clientWidth));if(i!==vCur&&vList[i]){const z=$('vwrap').children[vCur];if(z)z.classList.remove('zoom');vCur=i;vCap()}},{passive:true});
let vTap=0,vBare=0;$('vwrap').addEventListener('click',e=>{const now=Date.now(),s=e.target.closest('.sl');if(s&&now-vTap<320){s.classList.toggle('zoom');if(s.classList.contains('zoom')){const r=s.getBoundingClientRect();s.scrollLeft=(e.clientX-r.left)/r.width*(s.scrollWidth-s.clientWidth);s.scrollTop=(e.clientY-r.top)/r.height*(s.scrollHeight-s.clientHeight)}vTap=0;clearTimeout(vBare)}else{vTap=now;clearTimeout(vBare);vBare=setTimeout(()=>$('view').classList.toggle('bare'),330)}});
addEventListener('keydown',e=>{if(!$('view').classList.contains('open'))return;const w=$('vwrap');if(e.key==='ArrowRight')w.scrollBy({left:w.clientWidth,behavior:'smooth'});if(e.key==='ArrowLeft')w.scrollBy({left:-w.clientWidth,behavior:'smooth'});if(e.key==='Escape')layClose('view')});
$('vx').onclick=()=>layClose('view');$('vshare').onclick=()=>shareOpen(vList[vCur].key);$('vmap').onclick=()=>{const id=vList[vCur].obj;layClose('view');showOnMap(id)};
$('vdel').onclick=async()=>{const r=vList[vCur];if(!await ask('Delete this photo?','It is removed from Kosmolog on this device. Your original file stays where it is.','Delete'))return;const i=vCur,more=vList.length>1;if(!more)layClose('view');await DB.del(r.key);await loadUser();if(more){const L=USER.filter(x=>x.obj===r.obj);viewer(L[Math.min(i,L.length-1)].key)}toast('Photo deleted')};

// --- Share picture: photo, distance and place in the galaxy ---
let shFile=null;
async function shareOpen(key){const r=USER.find(r=>r.key===key);if(!r)return;shFile=null;$('shbtn').disabled=$('shsave').disabled=true;$('shimg').removeAttribute('src');$('share').classList.add('open');layOpen('share',()=>$('share').classList.remove('open'));
  try{const b=await sharePic(r);shFile=new File([b],'kosmolog-'+objName(r.obj).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.jpg',{type:'image/jpeg'});$('shimg').src=URL.createObjectURL(b);$('shsave').disabled=false;const can=navigator.canShare&&navigator.canShare({files:[shFile]});$('shbtn').hidden=!can;$('shbtn').disabled=!can;$('shsave').classList.toggle('main',!can)}catch(e){layClose('share');toast('The picture could not be created')}}
async function sharePic(r){const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=await decode(r.blob),o=OBJ.find(q=>q.id===r.obj),F='"Space Grotesk",sans-serif';try{await Promise.all([document.fonts.load('700 80px "Space Grotesk"'),document.fonts.load('500 30px "Space Grotesk"')])}catch(e){}
  x.fillStyle='#04060b';x.fillRect(0,0,W,H);const PH=1080,k=Math.max(W/im.width,PH/im.height),w=im.width*k,h=im.height*k;x.save();x.beginPath();x.rect(0,0,W,PH);x.clip();x.drawImage(im,(W-w)/2,(PH-h)/2,w,h);x.restore();
  const g=x.createLinearGradient(0,620,0,PH);g.addColorStop(0,'rgba(4,6,11,0)');g.addColorStop(1,'rgba(4,6,11,1)');x.fillStyle=g;x.fillRect(0,620,W,PH-619);
  const tw=o?W-460:W-128,name=objName(r.obj);let fs=88;x.fillStyle='#fff';const wrap=(t,mw)=>{const L=[];let l='';t.split(' ').forEach(q=>{if(x.measureText(l+' '+q).width>mw&&l){L.push(l);l=q}else l=l?l+' '+q:q});L.push(l);return L};let L;do{x.font=`700 ${fs}px ${F}`;L=wrap(name,tw);fs-=4}while((L.length>2||L.some(l=>x.measureText(l).width>tw))&&fs>40);fs+=4;
  x.font=`500 33px ${F}`;const s1=o?(o.name?o.id+', ':'')+typeLine(o).toLowerCase().replace(/ in (.*)$/,()=>o.con?' in '+o.con:''):'',S1=wrap(s1,tw);x.font=`700 ${fs}px ${F}`;
  let y=1090-(L.length-1)*fs*1.02-(S1.length-1)*46;L.forEach(l=>{x.fillText(l,64,y);y+=fs*1.02});y+=2;
  x.font=`500 33px ${F}`;x.fillStyle='#b9c6da';if(o){S1.forEach(l=>{x.fillText(l,64,y);y+=42});x.fillStyle='#8fd0ff';x.font=`700 38px ${F}`;wrap(fmt(o.d).replace(' ly',' light-years away'),tw).forEach(l=>{x.fillText(l,64,y+10);y+=46})}else x.fillText('Our Solar System',64,y);
  if(o){const R=150,cx=W-64-R,cy=1130;x.save();x.beginPath();x.arc(cx,cy,R,0,7);x.fillStyle='#05080f';x.fill();x.clip();const gal=o.t==='G'&&o.gcd>R0,sz=gal?110:R*2.35,q=sz/120;x.globalCompositeOperation='lighter';x.drawImage(MWCV,cx-sz/2,cy-sz/2,sz,sz);x.globalCompositeOperation='source-over';const e=[cx-R_SUN*q,cy];
    if(!gal){const p=[cx+o.real[0]*q,cy-o.real[1]*q];x.strokeStyle='#8fd0ff';x.lineWidth=3;x.beginPath();x.moveTo(...e);x.lineTo(...p);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(...e,5,0,7);x.fill();x.fillStyle=TYPES[o.t][1];x.beginPath();x.arc(...p,9,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke()}
    else{const a=Math.atan2(-o.real[1],o.real[0]),p=[cx+Math.cos(a)*(R-30),cy+Math.sin(a)*(R-30)];x.strokeStyle='#8fd0ff';x.lineWidth=3;x.setLineDash([7,7]);x.beginPath();x.moveTo(...e);x.lineTo(...p);x.stroke();x.setLineDash([]);x.fillStyle='#fff';x.beginPath();x.arc(...e,4,0,7);x.fill();x.fillStyle=TYPES.G[1];x.beginPath();x.arc(...p,11,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke()}
    x.restore();x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=2;x.beginPath();x.arc(cx,cy,R,0,7);x.stroke();x.font=`500 24px ${F}`;x.fillStyle='#93a0b4';x.textAlign='center';x.fillText(gal?'beyond the Milky Way':'its place in the Milky Way',cx,cy+R+36);x.textAlign='left'}
  x.font=`500 25px ${F}`;x.fillStyle='#7d8aa0';x.fillText('Kosmolog',64,H-34);x.font=`500 21px ${F}`;x.fillStyle='#5f6c83';x.fillText('maxerial-thorsten.github.io/astroraef/kosmolog',190,H-34);return new Promise((a,b)=>c.toBlob(q=>q?a(q):b(),'image/jpeg',.9))}
const saveFile=(f)=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$('shbtn').onclick=async()=>{try{await navigator.share({files:[shFile]});layClose('share')}catch(e){if(e.name!=='AbortError')toast('Sharing is not possible here. Save the picture instead.')}};
$('shsave').onclick=()=>{saveFile(shFile);toast('Picture saved')};$('shx').onclick=()=>layClose('share');

// --- Backup ---
const b64=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
$('expbtn').onclick=async()=>{const recs=(await DB.all()).filter(r=>!r.demo);if(!recs.length){toast('There are no photos of your own to back up yet');return}toast('Creating the backup …',20000);const parts=['{"app":"kosmolog","v":2,"exported":'+JSON.stringify(new Date().toISOString())+',"loc":'+JSON.stringify(LOC)+',"scope":'+JSON.stringify(SC)+',"images":['];
  for(let i=0;i<recs.length;i++){const r=recs[i];parts.push((i?',':'')+JSON.stringify({key:r.key,obj:MIG[r.obj]||r.obj,when:r.when,note:r.note,added:r.added,img:await b64(r.blob)}))}parts.push(']}');
  const file=new File(parts,'kosmolog-backup-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});saveFile(file);toast('Backup saved to your downloads: '+file.name,4500)};
$('impbtn').onclick=()=>$('fimp').click();
$('fimp').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const data=JSON.parse(await f.text());if(data.app!=='kosmolog')throw new Error('this is not a Kosmolog backup');toast('Restoring …',20000);const have=new Set((await DB.all()).map(r=>r.key));let n=0;
    for(const im of data.images||[]){const obj=MIG[im.obj]||im.obj;if(have.has(im.key)||!known(obj))continue;const blob=await (await fetch(im.img)).blob(),thumb=await shrink(await decode(blob),640,.8);await DB.put({key:im.key,obj,when:im.when,note:im.note,added:im.added||Date.now(),demo:im.demo,blob,thumb});n++}
    if(data.loc&&data.loc.set&&!LOC.set)setLoc(data.loc,true);if(data.scope&&data.scope.set&&!SC.set)setScope(data.scope);await loadUser();toast(plural(n,'photo')+' restored')}
  catch(err){toast('Restoring failed: '+err.message,5000)}});
$('wipebtn').onclick=async()=>{if(!USER.length){toast('There are no photos');return}if(!await ask('Delete all photos?',`${plural(USER.length,'photo')} will be removed from this device. Create a backup first if you want to keep them.`,'Delete all'))return;for(const r of USER)await DB.del(r.key);await loadUser();toast('All photos deleted')};

// --- Sample photos ---
async function loadDemo(){const have=new Set(USER.map(r=>r.key));toast('Loading sample photos …',30000);let n=0;
  await Promise.all(DEMO.map(async([f,w,obj])=>{const key='demo-'+f;if(have.has(key))return;try{const r=await fetch('../kosmos/img/'+f+'.jpg');if(!r.ok)return;const blob=await r.blob(),thumb=await shrink(await decode(blob),640,.8);await DB.put({key,obj,when:w+'T21:00:00',note:'',added:0,demo:true,blob,thumb});n++}catch(e){}}));
  await loadUser();toast(n?'Sample photos loaded. You can remove them under More.':'The sample photos cannot be reached right now.',3500)}
async function dropDemo(){for(const r of USER.filter(r=>r.demo))await DB.del(r.key);await loadUser();toast('Sample photos removed')}
$('demobtn').onclick=()=>USER.some(r=>r.demo)?dropDemo():loadDemo();$('demobtn2').onclick=loadDemo;$('mdrop').onclick=dropDemo;

// --- Place and telescope ---
function setLoc(l,quiet){LOC={name:l.name||'My place',lat:+l.lat,lon:+l.lon,set:true};LAT=LOC.lat*RAD;LON=LOC.lon;try{localStorage.setItem('kosmolog-loc',JSON.stringify(LOC))}catch(e){}NIGHT=null;PICKS=[];placeText();refresh();if(!quiet)toast('Place set: '+LOC.name)}
function setScope(s){SC={...s,set:true};try{localStorage.setItem('kosmolog-scope',JSON.stringify(SC))}catch(e){}if(NIGHT)OBJ.forEach(o=>o.J=null);PICKS=[];scopeUI();refresh();skyStatus();skyStore()}
function refresh(){const m=document.body.dataset.mode;if(m==='tonight')tonight();if(m==='sky'){needNight();tonight();skyBand();skyAt(skyM)}}
function placeText(){document.querySelectorAll('.place').forEach(e=>e.textContent=LOC.name);const c=`${Math.abs(LOC.lat).toFixed(2)}° ${LOC.lat>=0?'N':'S'}, ${Math.abs(LOC.lon).toFixed(2)}° ${LOC.lon>=0?'E':'W'}`;$('locnow').innerHTML=`<b>${esc(LOC.name)}</b><small>${c}${LOC.set?'':', example'}</small>`;$('latin').value=LOC.lat;$('lonin').value=LOC.lon;$('namein').value=LOC.set?LOC.name:''}
function scopeUI(){$('scsel').innerHTML=SCOPES.map(s=>`<option value="${s[0]}" ${s[0]===SC.id?'selected':''}>${s[1]}</option>`).join('');$('scown').hidden=SC.id!=='own';$('scw').value=SC.w;$('sch').value=SC.h;$('scinfo').textContent=`Field of view ${SC.w}° × ${SC.h}°`;$('scname').textContent=SC.n}
$('scsel').onchange=e=>{const s=SCOPES.find(s=>s[0]===e.target.value);setScope({id:s[0],n:s[1],w:s[2],h:s[3]})};
const ownFov=()=>{const f=v=>parseFloat(String(v).replace(',','.')),a=f($('scw').value),b=f($('sch').value);if(a>0&&b>0&&a<60&&b<60)setScope({id:'own',n:'My own setup',w:Math.max(a,b),h:Math.min(a,b)});else toast('Enter the field of view in degrees')};$('scw').onchange=$('sch').onchange=ownFov;
async function revName(lat,lon){try{const j=await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&accept-language=en`)).json(),a=j.address||{};return a.city||a.town||a.village||a.municipality||a.county||a.state||null}catch(e){return null}}
function gps(){if(!navigator.geolocation){toast('This browser cannot share your location');return}toast('Finding your location …',12000);
  navigator.geolocation.getCurrentPosition(async p=>{const lat=+p.coords.latitude.toFixed(2),lon=+p.coords.longitude.toFixed(2);setLoc({name:'My place',lat,lon},true);const n=await revName(lat,lon);if(n)setLoc({name:n,lat,lon},true);toast('Place set: '+LOC.name)},
    e=>toast(e.code===1?'Location access was declined. You can search for your place under More.':'Your location could not be found',4500),{enableHighAccuracy:false,timeout:15000,maximumAge:6e5})}
$('gpsbtn').onclick=$('gpsbtn2').onclick=gps;$('locother').onclick=$('tplace').onclick=()=>{tab('more');$('locq').scrollIntoView({block:'center'})};$('tscope').onclick=()=>{tab('more');$('scsel').scrollIntoView({block:'center'})};
let lqT=null;$('locq').addEventListener('input',e=>{clearTimeout(lqT);const q=e.target.value.trim();if(q.length<3){$('locres').innerHTML='';return}
  lqT=setTimeout(async()=>{try{const j=await (await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=en&q='+encodeURIComponent(q))).json();
    $('locres').innerHTML=j.length?j.map(x=>`<button class="res" data-lat="${+x.lat}" data-lon="${+x.lon}" data-n="${esc(x.name||x.display_name.split(',')[0])}">${esc(x.name||x.display_name.split(',')[0])}<small>${esc(x.display_name)}</small></button>`).join(''):'<p class="sub">Nothing found.</p>'}
    catch(err){$('locres').innerHTML='<p class="sub">The place search cannot be reached. Enter the coordinates by hand.</p>'}},600)});
$('locres').addEventListener('click',e=>{const b=e.target.closest('.res');if(!b)return;setLoc({name:b.dataset.n,lat:(+b.dataset.lat).toFixed(3),lon:(+b.dataset.lon).toFixed(3)});$('locres').innerHTML='';$('locq').value=''});
$('locsave').onclick=()=>{const f=v=>parseFloat(String(v).replace(',','.')),lat=f($('latin').value),lon=f($('lonin').value);if(!(Math.abs(lat)<=90&&Math.abs(lon)<=180)){toast('Latitude goes from −90 to 90, longitude from −180 to 180',4500);return}setLoc({name:$('namein').value.trim()||'My place',lat,lon})};

// --- What the map shows ---
try{const v=JSON.parse(localStorage.getItem('kosmolog-vis')||'null');if(v)['G','N','O'].forEach(k=>{if(k in v)vis[k]=!!v[k]})}catch(e){}
function filters(){$('filters').innerHTML=GROUPS.map(([g,n])=>`<label class="sw"><span>${n}</span><input type="checkbox" role="switch" data-g="${g}" ${vis[g]?'checked':''}></label>`).join('')+`<label class="sw"><span>Photos on the map and in the sky</span><input type="checkbox" role="switch" data-g="pics" ${showPics?'checked':''}></label>`}
$('filters').addEventListener('change',e=>{const g=e.target.dataset.g,on=e.target.checked;try{if(g==='pics'){showPics=on;localStorage.setItem('kosmos-pics',on?'1':'0')}else{vis[g]=on;localStorage.setItem('kosmolog-vis',JSON.stringify(vis))}}catch(_){}PICKS=[];paint()});

// --- Tabs ---
function tab(t){if(ti>=0)tourEnd();LAY.splice(0).reverse().forEach(l=>{if(l.id!=='tab')layRun(l)});if(t!=='map')LAY.push({id:'tab',fn:()=>tab('map')});laySync();clusterClose();find('');if(t!=='map')select(null);const was=document.body.dataset.mode;document.body.dataset.mode=t;document.querySelectorAll('.nav [data-tab]').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===t));
  ['tonight','mine','set'].forEach(id=>$(id).classList.toggle('open',{tonight:'tonight',mine:'photos',set:'more'}[id]===t));if(was==='sky'&&t!=='sky')skyHide();
  if(t==='tonight'){tonight();$('tonight').scrollTop=0}else if(t==='sky')skyShow();else if(t==='photos'){$('mine').scrollTop=0}else if(t==='more'){placeText();skyStatus()}else if(was!=='map')label()}
document.querySelector('.nav').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)tab(b.dataset.tab)});
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>tab('map'));$('topick').onclick=()=>tab('sky');

// --- Install and update ---
let instEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('instbtn').hidden=false;$('insthint').hidden=true});
$('instbtn').onclick=async()=>{if(!instEv)return;instEv.prompt();await instEv.userChoice;instEv=null;$('instbtn').hidden=true};
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('instsec').hidden=true;
$('introbtn').onclick=()=>{tab('map');introStart();if(!USER.length)rebuildIMG()};
$('iown').onclick=()=>{introEnd();tab('photos')};$('idemo').onclick=()=>{introEnd();if(!USER.some(r=>r.demo))loadDemo()};

// --- Start ---
addEventListener('resize',()=>{size();if(pOn)pDraw()});size();document.body.dataset.mode='map';filters();placeText();scopeUI();
(async()=>{const ok=await DB.open();if(!ok)toast('This browser cannot keep photos permanently (private mode?)',5000);
  $('objs2').innerHTML=[...BODYN].map(n=>`<option value="${n}">`).join('')+OBJ.map(o=>`<option value="${esc(objLabel(o.id))}">`).join('');
  let seen=false;try{seen=localStorage.getItem('kosmolog-seen')==='1'}catch(e){}if(!seen)intro=true;await loadUser();if(boot)boot.ready=true;if(!seen)introStart();
  setTimeout(()=>skyStore(),6000);
  if('serviceWorker' in navigator&&location.protocol==='https:'){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});let rl=false;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||rl)return;rl=true;if(performance.now()<8000&&document.body.dataset.mode==='map'&&!LAY.length){try{sessionStorage.setItem('kosmolog-still','1')}catch(e){}location.reload()}else toast('A new version is ready. Tap to load it.',12000,()=>location.reload())})}})();
window.__k=()=>({boot,objCentre,USER,cap,TOUR,OBJ,IMG,LOC,guess,solo,sel,SPR,cam,PICKS,NIGHT,SC,judge,focusId,PINS,BPINS,ti});
VIEWS.mw(1);{let go=false;try{go=localStorage.getItem('kosmolog-seen')==='1'&&!sessionStorage.getItem('kosmolog-still');sessionStorage.removeItem('kosmolog-still')}catch(e){}if(go&&!matchMedia('(prefers-reduced-motion:reduce)').matches)bootStart();else if(!intro)scaleUse(4500)}requestAnimationFrame(loop);
