// ===== Kosmolog: eigene Bilder (IndexedDB), Upload, Zuordnung, Sicherung, Standort, Navigation =====
const toast=(m,ms=2600)=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),ms)};
function ask(title,text,ok='OK'){return new Promise(res=>{$('dlgt').textContent=title;$('dlgp').textContent=text;$('dlgok').textContent=ok;$('dlg').classList.add('open');
  const done=v=>{$('dlg').classList.remove('open');$('dlgok').onclick=$('dlgno').onclick=null;res(v)};$('dlgok').onclick=()=>done(true);$('dlgno').onclick=()=>done(false)})}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// --- Speicher ---
const DB={db:null,mem:new Map(),
  open(){return new Promise(res=>{try{const r=indexedDB.open('kosmolog',1);r.onupgradeneeded=()=>r.result.createObjectStore('img',{keyPath:'key'});
    r.onsuccess=()=>{this.db=r.result;res(true)};r.onerror=()=>res(false)}catch(e){res(false)}})},
  tx(mode){return this.db.transaction('img',mode).objectStore('img')},
  all(){if(!this.db)return Promise.resolve([...this.mem.values()]);return new Promise(res=>{const r=this.tx('readonly').getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>res([])})},
  put(v){if(!this.db){this.mem.set(v.key,v);return Promise.resolve()}return new Promise((res,rej)=>{const r=this.tx('readwrite').put(v);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})},
  del(k){if(!this.db){this.mem.delete(k);return Promise.resolve()}return new Promise(res=>{const r=this.tx('readwrite').delete(k);r.onsuccess=r.onerror=()=>res()})}};
let USER=[];
const BODYN=new Set(['Sonne','Mond','Merkur','Venus','Erde','Mars','Jupiter','Saturn','Uranus','Neptun','Sagittarius A*']);
const MON=['Jan.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dez.'];
const fmtWhen=w=>{if(!w)return '';const d=new Date(w);return isNaN(d)?'':d.getDate()+'. '+MON[d.getMonth()]+' '+d.getFullYear()};
const objLabel=id=>{const o=OBJ.find(x=>x.id===id);return o?(o.name?o.name+' ('+o.id+')':o.id):id};

async function loadUser(){USER.forEach(r=>{URL.revokeObjectURL(r.url);URL.revokeObjectURL(r.turl)});
  USER=(await DB.all()).map(r=>({...r,url:URL.createObjectURL(r.blob),turl:URL.createObjectURL(r.thumb||r.blob)}));
  USER.sort((a,b)=>(b.when||'').localeCompare(a.when||'')||b.added-a.added);rebuildIMG()}
function rebuildIMG(){IMG={};USER.forEach(r=>{(IMG[r.obj]=IMG[r.obj]||{list:[]}).list.push({src:r.url,thumb:r.turl,when:fmtWhen(r.when),note:r.note||'',also:[],key:r.key})});
  for(const id in IMG)IMG[id].src=IMG[id].list[0].src;
  cap=new Set(Object.keys(IMG).filter(id=>OBJ.some(o=>o.id===id)));
  buildSprites();buildPIMG();rebuildGallery();drawLegend();renderMine();paint();
  if(sel)select(sel);else if(curBody)showBody(curBody);if(skyOn&&NIGHT)night()}

// --- Bild vorbereiten: verkleinern, Vorschaubild ---
async function decode(file){try{return await createImageBitmap(file)}catch(e){return await new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('Bildformat nicht lesbar'));im.src=u})}}
function shrink(img,max,q){const w=img.width,h=img.height,s=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',q))}
async function prep(file){const im=await decode(file);const [blob,thumb]=await Promise.all([shrink(im,1600,.86),shrink(im,360,.8)]);return {blob,thumb}}

// --- Dateiname lesen: Seestar-Muster, Katalognummern, Namen ---
const ALIAS={'NGC 224':'M31','NGC 221':'M32','NGC 205':'M110','NGC 598':'M33','NGC 1976':'M42','NGC 1982':'M43','NGC 5194':'M51','NGC 5195':'M51','NGC 3031':'M81','NGC 3034':'M82','NGC 6611':'M16','NGC 6618':'M17','NGC 6514':'M20','NGC 6523':'M8','NGC 6720':'M57','NGC 6853':'M27','NGC 1952':'M1','NGC 5457':'M101','NGC 4594':'M104','NGC 3623':'M65','NGC 3627':'M66','NGC 4258':'M106','NGC 6205':'M13','NGC 4486':'M87','NGC 3587':'M97','NGC 2244':'NGC 2237','NGC 2246':'NGC 2237','NGC 884':'NGC 869','NGC 6995':'NGC 6992','NGC 6974':'NGC 6992','NGC 6992/5':'NGC 6992','Sh2-162':'NGC 7635','Sh2-171':'NGC 7822','Sh2-190':'IC 1805','Sh2-199':'IC 1848','Sh2-117':'NGC 7000','Sh2-220':'NGC 1499','Sh2-131':'IC 1396','Sh2-277':'IC 434','Sh2-275':'NGC 2237','Sh2-25':'M8','Sh2-45':'M17','Sh2-49':'M16'};
const NAMES=[['andromeda','M31'],['triangulum','M33'],['dreieck','M33'],['orion','M42'],['pleiades','M45'],['plejaden','M45'],['siebengestirn','M45'],['horsehead','IC 434'],['pferdekopf','IC 434'],['flame','NGC 2024'],['flammennebel','NGC 2024'],['veil','NGC 6992'],['cirrus','NGC 6992'],['schleier','NGC 6992'],['rosette','NGC 2237'],['eagle','M16'],['adler','M16'],['whirlpool','M51'],['bode','M81'],['cigar','M82'],['zigarre','M82'],['sombrero','M104'],['pinwheel','M101'],['feuerrad','M101'],['lagoon','M8'],['lagune','M8'],['trifid','M20'],['swan','M17'],['dumbbell','M27'],['hantel','M27'],['ring nebula','M57'],['ringnebel','M57'],['crab','M1'],['krebsnebel','M1'],['owl','M97'],['eule','M97'],['heart','IC 1805'],['herz','IC 1805'],['soul','IC 1848'],['seele','IC 1848'],['north america','NGC 7000'],['nordamerika','NGC 7000'],['pelican','IC 5070'],['pelikan','IC 5070'],['california','NGC 1499'],['kalifornien','NGC 1499'],['bubble','NGC 7635'],['blasen','NGC 7635'],['crescent','NGC 6888'],['iris','NGC 7023'],['elephant','IC 1396'],['elefant','IC 1396'],['cocoon','IC 5146'],['wizard','NGC 7380'],['tadpole','IC 410'],['cone','NGC 2264'],['christmas tree','NGC 2264'],['seagull','IC 2177'],['double cluster','NGC 869'],['doppelhaufen','NGC 869'],['hercules','M13'],['herkules','M13'],['leo triplet','NGC 3628'],['hamburger','NGC 3628'],['helix','NGC 7293'],['cat','NGC 6543'],['pacman','NGC 281'],['tulip','Sh2-101'],['tulpe','Sh2-101'],['spaghetti','Sh2-240'],['medusa','Sh2-274'],['tarantula','NGC 2070'],['carina','NGC 3372'],['omega centauri','NGC 5139'],['47 tuc','NGC 104'],['sun','Sonne'],['sonne','Sonne'],['moon','Mond'],['mond','Mond'],['luna','Mond'],['jupiter','Jupiter'],['saturn','Saturn'],['mars','Mars'],['venus','Venus'],['mercury','Merkur'],['merkur','Merkur'],['uranus','Uranus'],['neptun','Neptun']];
const known=id=>OBJ.some(o=>o.id===id)||BODYN.has(id);
function guess(fname,lastMod){const base=fname.replace(/\.[^.]+$/,'');let target=base,note='',when='';
  const m=base.match(/Stacked_(\d+)_(.+?)_([\d.]+)s_([A-Za-z0-9]+)_(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/i);
  if(m){target=m[2];note=`${m[1]} × ${(+m[3]).toLocaleString('de-CH')} s · ${m[4].toUpperCase()}`;when=`${m[5]}-${m[6]}-${m[7]}T${m[8]}:${m[9]}:${m[10]}`}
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
function parseObj(v){v=(v||'').trim();if(!v)return null;if(known(v))return v;const id=v.split(' – ')[0].trim();if(known(id))return id;
  const g=guess(v);if(g.id)return g.id;const lo=v.toLowerCase();const o=OBJ.find(o=>(o.name||'').toLowerCase()===lo);return o?o.id:null}

// --- Hinzufügen ---
let pending=[],forced=null;
$('fin').addEventListener('change',async e=>{const files=[...e.target.files];e.target.value='';if(!files.length)return;
  if(forced){const id=forced;forced=null;toast('Bilder werden vorbereitet …',8000);let n=0;
    for(const f of files){try{const g=guess(f.name,f.lastModified),p=await prep(f);await DB.put({key:Date.now()+'-'+Math.random().toString(36).slice(2,8),obj:id,when:g.when,note:g.note,added:Date.now(),...p});n++}catch(err){toast(f.name+': '+err.message)}}
    await loadUser();toast(n+' '+(n===1?'Bild':'Bilder')+' zu '+objLabel(id)+' hinzugefügt');return}
  toast('Bilder werden gelesen …',8000);pending=[];
  for(const f of files){try{const g=guess(f.name,f.lastModified),p=await prep(f);pending.push({f,g,p,u:URL.createObjectURL(p.thumb)})}catch(err){toast(f.name+': '+err.message)}}
  $('toast').classList.remove('on');if(pending.length)openReview()});
function addTo(id){forced=id;$('fin').click()}
function openReview(){const ok=pending.filter(x=>x.g.id).length;$('revsub').textContent=`${pending.length} ${pending.length===1?'Bild':'Bilder'}, ${ok} automatisch erkannt. Prüfe die Zuordnung und ergänze, was fehlt.`;
  $('revlist').innerHTML=pending.map((x,i)=>`<div class="item"><img src="${x.u}" alt=""><div><div class="fn">${esc(x.f.name)}</div>
    <input class="inp" list="objs2" data-i="${i}" value="${esc(x.g.id?objLabel(x.g.id):'')}" placeholder="Objekt wählen, z. B. M42" aria-label="Objekt für ${esc(x.f.name)}">
    <div class="${x.g.id?'ok':'no'}" data-s="${i}">${x.g.id?'✓ erkannt':'Bitte Objekt wählen'}${x.g.note?' · '+esc(x.g.note):''}</div></div></div>`).join('');
  $('rev').classList.add('open')}
$('revlist').addEventListener('input',e=>{const i=e.target.dataset.i;if(i==null)return;const id=parseObj(e.target.value),s=$('revlist').querySelector(`[data-s="${i}"]`);s.className=id?'ok':'no';s.textContent=id?'✓ '+objLabel(id):'Bitte Objekt wählen'});
$('revno').onclick=()=>{pending.forEach(x=>URL.revokeObjectURL(x.u));pending=[];$('rev').classList.remove('open')};
$('revok').onclick=async()=>{const ins=[...$('revlist').querySelectorAll('input[data-i]')];let n=0,skip=0;
  for(const el of ins){const x=pending[+el.dataset.i],id=parseObj(el.value);if(!id){skip++;continue}
    await DB.put({key:Date.now()+'-'+Math.random().toString(36).slice(2,8),obj:id,when:x.g.when,note:x.g.note,added:Date.now(),...x.p});n++}
  $('revno').onclick();await loadUser();toast(`${n} ${n===1?'Bild':'Bilder'} hinzugefügt`+(skip?`, ${skip} ohne Objekt übersprungen`:''));if(n)renderMine()};
async function delPic(key){if(!await ask('Bild löschen?','Das Bild wird von diesem Gerät entfernt. Dein Original bleibt, wo es ist.','Löschen'))return;await DB.del(key);await loadUser();toast('Bild gelöscht')}

// --- Meine Bilder ---
function renderMine(){const ids=Object.keys(IMG),n=USER.length;$('minesub').textContent=n?`${n} ${n===1?'Bild':'Bilder'} · ${ids.length} ${ids.length===1?'Objekt':'Objekte'}`:'Noch keine eigenen Bilder';
  $('mempty').hidden=!!n;$('tourbtn2').disabled=!TOUR.length;
  $('mgrid').innerHTML=ids.map(id=>{const o=OBJ.find(x=>x.id===id),L=IMG[id].list;return `<button data-id="${esc(id)}"><img src="${L[0].thumb}" alt="" loading="lazy"><span>${esc(o?o.name||o.id:id)}</span><small>${L.length>1?L.length+' Bilder':esc(L[0].when)}</small></button>`}).join('');
  $('datasub').textContent=n?`${n} ${n===1?'Bild':'Bilder'} auf diesem Gerät gespeichert.`:'Noch keine Bilder gespeichert.'}
$('mgrid').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;const id=b.dataset.id,o=OBJ.find(x=>x.id===id);
  closeSheets();tab('kosmos');if(o){select(o);frame(o)}else{const bd=BODY.find(x=>x.n===id)||(id===SGR.n?SGR:null);if(bd){tab('kosmos');VIEWS.erde();setTimeout(()=>showBody(bd),300)}}});
$('addbtn').onclick=()=>{forced=null;$('fin').click()};
$('tourbtn2').onclick=()=>{closeSheets();tab('kosmos');tourGo(0)};

// --- Sichern / Wiederherstellen ---
const b64=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
$('expbtn').onclick=async()=>{const recs=await DB.all();if(!recs.length){toast('Noch nichts zu sichern');return}toast('Sicherung wird erstellt …',10000);
  const data={app:'kosmolog',v:1,exported:new Date().toISOString(),loc:LOC,images:[]};
  for(const r of recs)data.images.push({key:r.key,obj:r.obj,when:r.when,note:r.note,added:r.added,demo:!!r.demo,img:await b64(r.blob)});
  const name='kosmolog-sicherung-'+new Date().toISOString().slice(0,10)+'.json',file=new File([JSON.stringify(data)],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Kosmolog-Sicherung'});toast('Sicherung bereit');return}}catch(e){if(e.name==='AbortError'){toast('Abgebrochen');return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Sicherung gespeichert: '+name,4000)};
$('impbtn').onclick=()=>$('fimp').click();
$('fimp').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const data=JSON.parse(await f.text());if(data.app!=='kosmolog')throw new Error('Keine Kosmolog-Sicherung');toast('Wird wiederhergestellt …',10000);
    const have=new Set((await DB.all()).map(r=>r.key));let n=0;
    for(const im of data.images||[]){if(have.has(im.key)||!known(im.obj))continue;const blob=await (await fetch(im.img)).blob(),thumb=await shrink(await decode(blob),360,.8);
      await DB.put({key:im.key,obj:im.obj,when:im.when,note:im.note,added:im.added||Date.now(),demo:im.demo,blob,thumb});n++}
    if(data.loc&&!LOC.set&&data.loc.lat!=null)setLoc(data.loc);await loadUser();toast(n+' '+(n===1?'Bild':'Bilder')+' wiederhergestellt')}
  catch(err){toast('Wiederherstellen fehlgeschlagen: '+err.message,5000)}});
$('wipebtn').onclick=async()=>{if(!USER.length){toast('Keine Bilder vorhanden');return}if(!await ask('Alle Bilder löschen?',`${USER.length} Bilder werden von diesem Gerät entfernt. Mach vorher eine Sicherung, wenn du sie behalten willst.`,'Alle löschen'))return;
  for(const r of USER)await DB.del(r.key);await loadUser();toast('Alle Bilder gelöscht')};

// --- Beispielbilder (AstroRaef) ---
const DEMO=[['m31','2026-08-14','M31','Endbearbeitung'],['m31b','2026-08-14','M31','Mosaik, 600 × 10 s'],['m81','2026-03-15','M81','M81 und M82'],['m51','2026-04-05','M51',''],['m51b','2026-04-05','M51','Version 3'],['m16','2026-07-07','M16','Version 3'],['m16b','2026-07-07','M16','Version 1'],
  ['ngc6992','2026-09-13','NGC 6992',''],['ngc6992b','2026-08-14','NGC 6992','Mosaik, 495 × 10 s'],['rosette','2026-03-13','NGC 2237',''],['rosetteb','2026-03-13','NGC 2237','Version 13'],['ic434','2026-03-09','IC 434',''],['ic434b','2026-03-09','IC 434','Hochformat'],
  ['leo','2026-03-21','NGC 3628','Leo-Triplett'],['leob','2026-04-04','M66','170 × 20 s'],['m106','2026-03-20','M106',''],['m42','2026-02-20','M42',''],['m45','2026-03-06','M45',''],['sonne','2026-03-08','Sonne','Weisslicht mit Sonnenfilter'],['jupiter','2026-02-27','Jupiter',''],['mond','2026-03-06','Mond','Vollmond']];
async function loadDemo(){const have=new Set(USER.map(r=>r.key));toast('Beispielbilder werden geladen …',15000);let n=0;
  for(const [f,w,obj,note] of DEMO){const key='demo-'+f;if(have.has(key))continue;try{const r=await fetch('../kosmos/img/'+f+'.jpg');if(!r.ok)throw 0;const blob=await r.blob(),thumb=await shrink(await decode(blob),360,.8);
    await DB.put({key,obj,when:w+'T21:00:00',note:'Beispiel AstroRaef'+(note?' · '+note:''),added:Date.now(),demo:true,blob,thumb});n++}catch(e){}}
  await loadUser();toast(n?`${n} Beispielbilder geladen. Du kannst sie unter «Mehr» wieder entfernen.`:'Beispielbilder sind schon geladen oder gerade nicht erreichbar.',4500);demoBtn()}
async function dropDemo(){for(const r of USER.filter(r=>r.demo))await DB.del(r.key);await loadUser();toast('Beispielbilder entfernt');demoBtn()}
function demoBtn(){const has=USER.some(r=>r.demo);$('demobtn').textContent=has?'Beispielbilder entfernen':'Beispielbilder von AstroRaef laden'}
$('demobtn').onclick=()=>USER.some(r=>r.demo)?dropDemo():loadDemo();$('demobtn2').onclick=loadDemo;

// --- Standort ---
function setLoc(l,quiet){LOC={name:l.name||'Mein Standort',lat:+l.lat,lon:+l.lon,set:true};LAT=LOC.lat*RAD;LON=LOC.lon;try{localStorage.setItem('kosmolog-loc',JSON.stringify(LOC))}catch(e){}
  placeText();NIGHT=null;if(skyOn)night();if(pOn)pDraw();if(!quiet)toast('Standort: '+LOC.name)}
function placeText(){const nm=LOC.name;document.querySelectorAll('.place').forEach(e=>e.textContent=nm);
  const c=`${Math.abs(LOC.lat).toFixed(2).replace('.',',')}° ${LOC.lat>=0?'N':'S'}, ${Math.abs(LOC.lon).toFixed(2).replace('.',',')}° ${LOC.lon>=0?'O':'W'}`;
  $('locnow').innerHTML=`<b>${esc(nm)}</b> <span style="color:var(--mute);font-size:13px">${c}${LOC.set?'':' · Standard'}</span>`;$('latin').value=LOC.lat;$('lonin').value=LOC.lon;$('namein').value=LOC.set?nm:''}
async function revName(lat,lon){try{const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&accept-language=de`);const j=await r.json(),a=j.address||{};
  return a.city||a.town||a.village||a.municipality||a.county||a.state||null}catch(e){return null}}
function gps(){if(!navigator.geolocation){toast('Standort ist in diesem Browser nicht verfügbar');return}toast('Standort wird bestimmt …',10000);
  navigator.geolocation.getCurrentPosition(async p=>{const lat=+p.coords.latitude.toFixed(3),lon=+p.coords.longitude.toFixed(3);setLoc({name:'Mein Standort',lat,lon},true);const n=await revName(lat,lon);if(n)setLoc({name:n,lat,lon},true);toast('Standort: '+LOC.name)},
    e=>toast(e.code===1?'Standortzugriff abgelehnt. Du kannst den Ort unter «Mehr» auch suchen.':'Standort konnte nicht bestimmt werden',4500),{enableHighAccuracy:false,timeout:15000,maximumAge:6e5})}
$('gpsbtn').onclick=gps;
let lqT=null;$('locq').addEventListener('input',e=>{clearTimeout(lqT);const q=e.target.value.trim();if(q.length<3){$('locres').innerHTML='';return}
  lqT=setTimeout(async()=>{try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=de&q='+encodeURIComponent(q));const j=await r.json();
    $('locres').innerHTML=j.length?j.map(x=>`<button class="res" data-lat="${+x.lat}" data-lon="${+x.lon}" data-n="${esc(x.name||x.display_name.split(',')[0])}">${esc(x.name||x.display_name.split(',')[0])}<small>${esc(x.display_name)}</small></button>`).join(''):'<p class="sub">Nichts gefunden.</p>'}
    catch(err){$('locres').innerHTML='<p class="sub">Ortssuche gerade nicht erreichbar. Gib die Koordinaten von Hand ein.</p>'}},450)});
$('locres').addEventListener('click',e=>{const b=e.target.closest('.res');if(!b)return;setLoc({name:b.dataset.n,lat:b.dataset.lat,lon:b.dataset.lon});$('locres').innerHTML='';$('locq').value=''});
$('locsave').onclick=()=>{const lat=parseFloat(String($('latin').value).replace(',','.')),lon=parseFloat(String($('lonin').value).replace(',','.'));
  if(!(Math.abs(lat)<=90&&Math.abs(lon)<=180)){toast('Bitte gültige Koordinaten eingeben (Breite −90 bis 90, Länge −180 bis 180)',4500);return}setLoc({name:$('namein').value.trim()||'Mein Standort',lat,lon})};

// --- Anzeige-Filter ---
function drawLegend(){$('filters').innerHTML=GROUPS.map(([g,n2,ts])=>`<button class="chip" data-g="${g}" aria-pressed="${vis[g]}"><i style="background:${TYPES[ts[0]][1]}"></i>${n2}</button>`).join('')+`<button class="chip" id="picbtn" aria-pressed="${showPics}">Fotos im Raum</button>`}
$('filters').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b){vis[b.dataset.g]=!vis[b.dataset.g];paint()}if(e.target.closest('#picbtn')){showPics=!showPics;try{localStorage.setItem('kosmos-pics',showPics?'1':'0')}catch(_){}drawLegend()}});

// --- Navigation ---
function closeSheets(){['mine','set','obs'].forEach(id=>$(id).classList.remove('open'));if(skyOn)skyClose();if(pOn){pOn=false;$('plan').classList.remove('open');compass(false)}}
function tab(t){document.body.dataset.mode=t;document.querySelectorAll('.nav [data-tab]').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===t))}
document.querySelector('.nav').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;const t=b.dataset.tab;closeSheets();tab(t);if(ti>=0)tourEnd();
  if(t!=='kosmos')select(null);
  if(t==='heute')skyOpen();else if(t==='himmel')planOpen();else if(t==='bilder')$('mine').classList.add('open');else if(t==='mehr'){$('set').classList.add('open');placeText()}});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>{b.closest('.sheet').classList.remove('open');tab('kosmos')}));
$('skyx').addEventListener('click',()=>tab('kosmos'));$('px').addEventListener('click',()=>{tab('kosmos');compass(false)});

// --- Kompass: Handy an den Himmel halten ---
let compOn=false,cGot=false;
function onOri(e){let h=e.webkitCompassHeading;if(h==null){if(e.absolute&&e.alpha!=null)h=(360-e.alpha)%360;else if(e.type==='deviceorientationabsolute'&&e.alpha!=null)h=(360-e.alpha)%360;else return}
  if(e.beta==null)return;cGot=true;const alt=Math.max(-10,Math.min(89,e.beta-90)),d=((h-pAz+540)%360)-180;pAz=(pAz+d*.25+360)%360;pAlt+=(alt-pAlt)*.25;if(pOn)requestAnimationFrame(pDraw)}
async function compass(on){if(on===compOn)return;compOn=on;$('pcomp').setAttribute('aria-pressed',on);
  if(!on){removeEventListener('deviceorientationabsolute',onOri);removeEventListener('deviceorientation',onOri);return}
  try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){const p=await DeviceOrientationEvent.requestPermission();if(p!=='granted'){toast('Ohne Zugriff auf die Bewegungssensoren geht der Kompass nicht');compOn=false;$('pcomp').setAttribute('aria-pressed',false);return}}}catch(e){}
  cGot=false;addEventListener('deviceorientationabsolute',onOri);addEventListener('deviceorientation',onOri);pFov=70;toast('Halte das Handy in den Himmel',2500);
  setTimeout(()=>{if(compOn&&!cGot){toast('Dieses Gerät liefert keine Kompassdaten');compass(false)}},2500)}
$('pcomp').addEventListener('click',()=>compass(!compOn));

// --- Installieren ---
let instEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('instbtn').hidden=false});
$('instbtn').onclick=async()=>{if(!instEv)return;instEv.prompt();await instEv.userChoice;instEv=null;$('instbtn').hidden=true};
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('insthint').textContent='Kosmolog läuft als installierte App.';

// --- Start ---
(async()=>{const ok=await DB.open();if(!ok)toast('Bilder können in diesem Browser nicht dauerhaft gespeichert werden (privater Modus?)',5000);
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  $('objs2').innerHTML=[...BODYN].map(n=>`<option value="${n}">`).join('')+OBJ.map(o=>`<option value="${o.id}${o.name?' – '+esc(o.name):''}">`).join('');
  placeText();await loadUser();demoBtn();
  let seen=false;try{seen=localStorage.getItem('kosmolog-seen')==='1'}catch(e){}
  if(!seen){$('welcome').classList.add('open');const done=()=>{$('welcome').classList.remove('open');try{localStorage.setItem('kosmolog-seen','1')}catch(e){}};
    $('wgps').onclick=()=>{done();gps()};$('wdemo').onclick=()=>{done();loadDemo()};$('wskip').onclick=done}
  if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rl)return;rl=true;location.reload()})}})();

// --- Planungskarte für «Heute Nacht» und «Himmel»: wann und wo, ohne Bilder-Upload ---
let obsO=null;
const sep=(a,b)=>Math.acos(Math.max(-1,Math.min(1,Math.sin(a[1])*Math.sin(b[1])+Math.cos(a[1])*Math.cos(b[1])*Math.cos(a[0]-b[0]))))/RAD;
const DIR=['N','NO','O','SO','S','SW','W','NW'],dirOf=az=>DIR[Math.round(az/45)%8];
function obsOpen(id){const o=OBJ.find(x=>x.id===id);if(!o)return;if(!NIGHT)night();obsO=o;
  $('obn').textContent=o.name||o.id;$('obi').textContent=[o.name?o.id:null,TYPES[o.t][0],o.con].filter(Boolean).join(' · ');
  const n=IMG[o.id]?IMG[o.id].list.length:0;$('obstat').className='ostat'+(n?' yes':'');$('obstat').textContent=n?`📷 ${n} eigene${n===1?'s Bild':' Bilder'}`:'Noch nicht fotografiert';
  const P=NIGHT.pts.map(p=>({...p,a:altaz(o.ra,o.dec,p.d)[0]})),dk=P.filter(p=>p.sun<-12),hi=dk.filter(p=>p.a>=30);
  const best=dk.reduce((b,p)=>!b||p.a>b.a?p:b,null);
  const az=best?altaz(o.ra,o.dec,best.d)[1]:0,mp=best?moonPos(best.d):null,md=best?sep([o.ra,o.dec],mp.eq):null;
  const cell=(k,v)=>`<div>${k}<b>${v}</b></div>`;
  $('obg').innerHTML=(best&&best.a>0?cell('Am höchsten',`${hhmm(best.d)} · ${Math.round(best.a)}° ${dirOf(az)}`):cell('Am höchsten','nachts unter dem Horizont'))+
    cell('Höher als 30°',hi.length?hhmm(hi[0].d)+' – '+hhmm(hi[hi.length-1].d):'heute nicht')+
    cell('Helligkeit',o.mag!=null?String(o.mag).replace('.',',')+' mag':'–')+
    cell('Grösse am Himmel',o.size?(o.size[0]>=60?(o.size[0]/60).toFixed(1).replace('.',',')+'°':Math.round(o.size[0])+'′'):'–')+
    cell('Abstand zum Mond',md!=null?Math.round(md)+'° · '+Math.round(mp.ill*100)+' %':'–')+
    cell('Entfernung',o.d?fmt(o.d):'–');
  // Höhenkurve
  const X=m=>20+m/840*292,Y=a=>96-Math.max(-5,a)/90*86;let g='';
  P.forEach((p,i)=>{if(i&&(p.sun<-12)){g+=`<rect x="${X(P[i-1].m)}" y="10" width="${X(p.m)-X(P[i-1].m)+.5}" height="86" fill="#0e1a33"/>`}});
  [0,30,60].forEach(a=>g+=`<line x1="20" x2="312" y1="${Y(a)}" y2="${Y(a)}" stroke="${a?'#2a3650':'#56627a'}" stroke-dasharray="${a?'3 4':''}"/><text x="16" y="${Y(a)+3}" text-anchor="end">${a}°</text>`);
  g+=`<polyline points="${P.map(p=>X(p.m).toFixed(1)+','+Y(p.a).toFixed(1)).join(' ')}" fill="none" stroke="${n?TYPES[o.t][1]:'#ffd36b'}" stroke-width="2.4" stroke-linejoin="round"/>`;
  for(let i=0;i<P.length;i+=18)g+=`<text x="${X(P[i].m)}" y="108" text-anchor="middle">${hhmm(P[i].d)}</text>`;
  const tm=(skyT-T0)/6e4;if(tm>=0&&tm<=840)g+=`<line x1="${X(tm)}" x2="${X(tm)}" y1="8" y2="96" stroke="#7fc4ff" stroke-width="1.2"/>`;
  $('obc').innerHTML=g;$('obcl').textContent='Dunkelblau = richtig dunkel · blaue Linie = gewählte Uhrzeit';
  $('obs').classList.add('open');$('obs').scrollTop=0;if(skyOn)drawSky()}
$('obsx').onclick=()=>$('obs').classList.remove('open');
$('obsky').onclick=()=>{const o=obsO;if(!o)return;const dk=NIGHT.pts.filter(p=>p.sun<-12),b=dk.reduce((b,p)=>{const a=altaz(o.ra,o.dec,p.d)[0];return !b||a>b.a?{p,a}:b},null);
  $('obs').classList.remove('open');if(skyOn)skyClose();tab('himmel');planOpen();
  if(b&&b.a>0){$('tslider').value=$('pslider').value=b.p.m;skyAt(b.p.m)}const [a,z]=altaz(o.ra,o.dec,skyT);pAz=z;pAlt=Math.min(70,Math.max(5,a));pFov=60;pDraw()};
$('obmap').onclick=()=>{const o=obsO;if(!o)return;closeSheets();tab('kosmos');select(o);frame(o)};
document.body.dataset.mode='kosmos';
