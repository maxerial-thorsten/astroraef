import re
t=open('index.html').read()
css=open('src/app.css').read();html=open('src/app.html').read();js=open('src/app.js').read()
rs=open('/home/claude/cat/raw_south.txt').read();isouth=open('/home/claude/cat/info_south.txt').read()
def rep(a,b,cnt=1):
    global t
    assert t.count(a)>=1,('MISSING',a[:80])
    t=t.replace(a,b,cnt)
# Kopf
rep('<meta name="viewport" content="width=device-width,initial-scale=1">','<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="theme-color" content="#04060b">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Kosmolog">\n<meta name="description" content="Kosmolog: dein Universum in eigenen Bildern. 3D-Karte des Kosmos, Nachtplanung für deinen Standort und deine Astrofotos dort, wo die Objekte wirklich liegen.">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">')
rep('<title>Unser Kosmos</title>','<title>Kosmolog</title>')
rep('<h1><a id="home" href="../" style="color:inherit;text-decoration:none" title="Zur AstroRaef-Homepage">Unser Kosmos</a></h1>','<h1>Kosmolog</h1>')
t=re.sub(r"\{const h=document\.getElementById\('home'\);[^\n]*\n","",t,1)
rep('<div class="legend" id="legend"></div>\n','')
rep('</head>','<style>\n'+css+'</style>\n</head>')
# Texte mit Ort
rep('<aside id="sky" aria-label="Heute über Räfis">','<aside id="sky" aria-label="Heute am Himmel">')
rep('<h2>Heute über Räfis</h2>','<h2>Heute über <span class="place">Räfis</span></h2>')
rep('aria-label="Himmelskarte über Räfis"','aria-label="Himmelskarte für heute Nacht"')
rep('Mitte = senkrecht über euch','Mitte = senkrecht über dir')
rep('🔭 Blick von Räfis</button>','🔭 Blick von <span class="place">Räfis</span></button>')
rep('<div id="plan" role="dialog" aria-label="Blick von Räfis">','<div id="plan" role="dialog" aria-label="Blick in den Himmel">')
rep('<h2>Blick von Räfis<small id="psub"></small></h2><button class="btn" id="pfit" style="flex:none;padding:0 14px">Zu unseren Bildern</button>','<h2>Blick von <span class="place">Räfis</span><small id="psub"></small></h2><button class="btn" id="pcomp" aria-pressed="false">🧭 Kompass</button><button class="btn" id="pfit">Meine Bilder</button>')
rep('Eure Fotos sind zur besseren Sicht vergrössert','Deine Fotos sind zur besseren Sicht vergrössert')
rep("+' · 47,2° N';","+' · '+LOC.name;")
# Karte: Bild-Knopf
rep('<button class="btn" id="ccap">Als aufgenommen markieren</button>','<button class="btn cadd" id="cadd">＋ Bild</button>')
rep('<div class="ph" id="cph">Noch kein eigenes Bild.<br>Hier erscheint später eure Aufnahme.</div>','<div class="ph" id="cph">Noch kein eigenes Bild.</div>')
rep('<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>',html+'\n<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>')

rep("function pick(id){const o=OBJ.find(x=>x.id===id);if(!o)return;if(innerWidth<=700)$('sky').classList.remove('open');select(o);frame(o)}","function pick(id){obsOpen(id)}")
rep("if(best){select(best)}","if(best){obsOpen(best.id)}")
rep('<div class="cond"><div>Dunkel<b id="cdark"></b></div><div>Mond<b id="cmoon"></b></div></div>\n<svg id="skysvg" viewBox="0 0 300 300" role="img" aria-label="Himmelskarte für heute Nacht"></svg>\n<p class="sub" style="text-align:center;margin:2px 0 0">Mitte = senkrecht über dir · Rand = Horizont · gelber Kreis = Vorschlag</p>\n<div class="trow"><b id="ttime"></b><input type="range" id="tslider" min="0" max="840" step="10" aria-label="Uhrzeit"></div>\n<div class="tband" id="tband"></div>\n<button class="btn main" id="planbtn" style="width:100%;margin:4px 0 6px">🔭 Blick von <span class="place">Räfis</span></button>\n<h3>Vorschläge für heute Nacht · noch nicht fotografiert</h3><div id="sugs"></div>\n<h3>Schon im Kasten und gut sichtbar</h3><div id="sugs2"></div>',
 '<div class="cond"><div>Richtig dunkel<b id="cdark"></b></div><div>Mond<b id="cmoon"></b></div></div>\n<h3>Neu für dich · gut sichtbar</h3><div id="sugs"></div>\n<h3>Schon fotografiert · heute gut sichtbar</h3><div id="sugs2"></div>\n<div class="sec"><h3 style="margin:0 0 4px">Himmel zur gewählten Uhrzeit</h3>\n<div class="trow"><b id="ttime"></b><input type="range" id="tslider" min="0" max="840" step="10" aria-label="Uhrzeit"></div>\n<div class="tband" id="tband"></div>\n<svg id="skysvg" viewBox="0 0 300 300" role="img" aria-label="Himmelskarte für heute Nacht"></svg>\n<p class="hint">Mitte = senkrecht über dir · Rand = Horizont · Objekt antippen für Details</p>\n<button class="btn main" id="planbtn" style="width:100%">🔭 Rundum-Blick von <span class="place">Räfis</span></button></div>')
rep('<h2>Heute über <span class="place">Räfis</span></h2>','<h2>Heute Nacht in <span class="place">Räfis</span></h2>')
rep('<button class="btn" id="pfit">Meine Bilder</button>','<button class="btn" id="pfit">Fotografierte</button>')
# Katalog: Südhimmel
rep("Sh2-188|Garnelennebel|P|850|01 30 33|+58 24 51`;","Sh2-188|Garnelennebel|P|850|01 30 33|+58 24 51\n"+rs+"`;")
rep("~Sh2-188|Kassiopeia|17.4|10.0|3.0`;","~Sh2-188|Kassiopeia|17.4|10.0|3.0\n"+isouth+"`;")
# Bilder dynamisch
s=t.index('// Bilder aus dem AstroRaef-Drive');e=t.index('for(const id in IMG)IMG[id].src=IMG[id].list[0].src;')+len('for(const id in IMG)IMG[id].src=IMG[id].list[0].src;')
t=t[:s]+'// Eigene Bilder: werden aus dem Gerätespeicher geladen (siehe Kosmolog-Teil unten)\nlet IMG={};'+t[e:]
rep("let cap=new Set(Object.keys(IMG));\ntry{const s=localStorage.getItem('kosmos-cap');if(s)JSON.parse(s).forEach(id=>cap.add(id))}catch(e){}\nfunction saveCap(){try{localStorage.setItem('kosmos-cap',JSON.stringify([...cap].filter(id=>!IMG[id])))}catch(e){}}","let cap=new Set();")
t=re.sub(r"img:\['img/[a-z]+\.jpg','[^']*'\],","",t)
# Karte: Fotos
s=t.index("  $('ccap').textContent=cap.has(o.id)");e=t.index("  $('ccap').style.display=im?'none':'';")+len("  $('ccap').style.display=im?'none':'';")
t=t[:s]+"  renderPics(o.id,o.name||o.id);"+t[e:]
s=t.index("  $('cph').className=b.img?'shot':'ph';$('cph').onclick=null;");e=t.index("  $('ccap').style.display='none';")+len("  $('ccap').style.display='none';")
t=t[:s]+"  renderPics(b.n,b.n);"+t[e:]
rp="""function renderPics(key,label){const im=IMG[key];$('cph').className=im?'shot':'ph';$('cph').onclick=null;
  if(!im){$('cph').innerHTML=(curBody&&curBody.note&&curBody.n===key)?esc(curBody.note):'Noch kein eigenes Bild.<br>Tippe auf «＋ Bild», um eines hinzuzufügen.';return}
  const showPic=k=>{const p=im.list[k];$('cph').querySelector('img.big').src=p.src;$('cph').querySelector('span').textContent=[p.when,p.note,im.list.length>1?`Bild ${k+1} von ${im.list.length}`:''].filter(Boolean).join(' · ');
    $('cph').querySelector('.delpic').dataset.key=p.key;$('cph').querySelectorAll('.th').forEach((b,i)=>b.setAttribute('aria-pressed',i===k))};
  $('cph').innerHTML=`<img class="big" alt="${esc(label)}, eigene Aufnahme"><span></span>${im.list.length>1?`<div class="thumbs">${im.list.map((p,i)=>`<button class="th" data-k="${i}" aria-label="Bild ${i+1}"><img src="${p.thumb||p.src}" alt=""></button>`).join('')}</div>`:''}<button class="delpic">Dieses Bild löschen</button>`;
  showPic(0);$('cph').onclick=e=>{const b=e.target.closest('.th');if(b){e.stopPropagation();showPic(+b.dataset.k)}const d=e.target.closest('.delpic');if(d){e.stopPropagation();delPic(d.dataset.key)}}}
"""
rep("function showBody(b){",rp+"function showBody(b){")
rep("$('ccap').addEventListener('click',()=>{if(!sel||IMG[sel.id])return;cap.has(sel.id)?cap.delete(sel.id):cap.add(sel.id);saveCap();select(sel)});","$('cadd').addEventListener('click',()=>{const id=sel?sel.id:curBody?curBody.n:null;if(id)addTo(id)});")
# Legende raus
s=t.index("// Legende\nfunction drawLegend(){");e=t.index("$('legend').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b){vis[b.dataset.g]=!vis[b.dataset.g];paint()}});")+len("$('legend').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b){vis[b.dataset.g]=!vis[b.dataset.g];paint()}});")
t=t[:s]+t[e:]
# Leuchtbilder dynamisch
rep("for(const [f,[when,ids]] of Object.entries(PICS)){const o=OBJ.find(x=>x.id===ids[0]);\n  TL.load('img/'+f+'.jpg',t0=>{","function buildSprites(){SPR.forEach(s=>{scene.remove(s);if(s.material.map)s.material.map.dispose();s.material.dispose()});SPR.length=0;\nfor(const id of Object.keys(IMG)){const o=OBJ.find(x=>x.id===id);if(!o)continue;\n  TL.load(IMG[id].src,t0=>{")
rep("sp.position.copy(o.pos);SPR.push(sp);scene.add(sp)})}","sp.position.copy(o.pos);SPR.push(sp);scene.add(sp)})}}")
# Galerie / Reise
rep("const PIC1=Object.entries(PICS).map(([f,[when,ids]])=>OBJ.find(o=>o.id===ids[0]));\n$('strip').innerHTML=","let PIC1=[];function rebuildGallery(){PIC1=Object.keys(IMG).map(id=>OBJ.find(o=>o.id===id)).filter(Boolean);TOUR=PIC1.slice().sort((a,b)=>b.d-a.d);\n$('strip').innerHTML=")
rep("+' Bilder':''}</button>`).join('');","+' Bilder':''}</button>`).join('')}")
t=re.sub(r"document\.addEventListener\('click',e=>\{if\(e\.target\.id==='picbtn'\)[^\n]*\n","",t,1)
rep("const TOUR=PIC1.slice().sort((a,b)=>b.d-a.d);let ti=-1;","let TOUR=[];let ti=-1;")
rep("function tourGo(i){","function tourGo(i){if(!TOUR.length){toast('Füge zuerst Bilder hinzu, dann kann die Reise losgehen.');return}")
# Standort
rep("const LAT=47.16*Math.PI/180,LON=9.48,RAD=Math.PI/180;","const RAD=Math.PI/180;let LOC={name:'Räfis',lat:47.16,lon:9.48,set:false};try{const s=JSON.parse(localStorage.getItem('kosmolog-loc')||'null');if(s&&s.lat!=null)LOC={...s,set:true}}catch(e){}\nlet LAT=LOC.lat*RAD,LON=LOC.lon;")
# Planetarium-Bilder dynamisch
rep("const PIMG={};for(const [f,[when,ids]] of Object.entries(PICS)){const im=new Image();","let PIMG={};function buildPIMG(){PIMG={};for(const id of Object.keys(IMG)){const ids=[id];const im=new Image();")
rep("im.src='img/'+f+'.jpg'}","im.src=IMG[id].src}}")
rep("document.addEventListener('click',e=>{if(e.target.id==='planbtn')planOpen()});","document.addEventListener('click',e=>{if(e.target.closest('#planbtn')){tab('himmel');planOpen()}});")

# Einzelbild-Ansicht: beim Hinfliegen nur das eigene Bild zeigen (Kamera-Ebene 1)
rep("scene.add(new THREE.Points(H,new THREE.PointsMaterial({size:1.4,color:0x5b6577,sizeAttenuation:false})));","{const hp=new THREE.Points(H,new THREE.PointsMaterial({size:1.4,color:0x5b6577,sizeAttenuation:false}));hp.layers.enable(1);scene.add(hp)}")
rep("function select(o){sel=o;curBody=null;","""let solo=null;
function setSolo(id){solo=id;cam.layers.set(id?1:0);document.body.classList.toggle('solo',!!id);$('cfly').textContent=id?'Alles zeigen':'Hinfliegen'}
function soloFly(o){const sp=SPR.find(s=>s.userData.id===o.id);if(!sp)return false;card.classList.add('mini');card.classList.remove('full');$('cmore').textContent='Mehr anzeigen';offs();setSolo(o.id);
  const m=innerWidth<=700,T=Math.tan(cam.fov*Math.PI/360),fh=m?Math.max(.3,(innerHeight-card.offsetHeight-190)/innerHeight):.8,fw=m?.96:Math.max(.4,(innerWidth-card.offsetWidth-80)/innerWidth);
  goTo(o.pos,Math.max(sp.scale.y/(2*T*fh),sp.scale.x/(2*T*cam.aspect*fw)),null,1600);return true}
function select(o){if(solo&&!(o&&o.id===solo&&IMG[solo]))setSolo(null);sel=o;curBody=null;""")
rep("if(sel)goTo(sel.pos,sel.t==='G'?60:sel.gcd>R0?25:4)});","if(!sel)return;if(solo){frame(sel);return}if(!soloFly(sel))goTo(sel.pos,sel.t==='G'?60:sel.gcd>R0?25:4)});")
rep("function frame(o){","function frame(o){if(solo)setSolo(null);")
rep("VIEWS[b.dataset.v]()}));","if(solo)setSolo(null);VIEWS[b.dataset.v]()}));")
rep("ti=Math.max(0,Math.min(TOUR.length,i));","if(solo)setSolo(null);ti=Math.max(0,Math.min(TOUR.length,i));")
rep("sp.position.copy(o.pos);SPR.push(sp)","sp.position.copy(o.pos);sp.userData.id=o.id;SPR.push(sp)")
rep("s.material.opacity=1-.96*solOp;s.visible=showPics&&solOp<.99}","const me=s.userData.id===solo;s.layers.set(me?1:0);s.material.opacity=me?1:1-.96*solOp;s.visible=me||(showPics&&solOp<.99)}")
rep("renderer.domElement.addEventListener('pointerup',e=>{if(!down||","renderer.domElement.addEventListener('pointerup',e=>{if(solo||!down||")
# App-Logik vor dem Start einfügen
rep("paint();VIEWS.mw();requestAnimationFrame(loop);",js+"\nwindow.__k=()=>({USER,cap,TOUR,OBJ,IMG,LOC,guess,solo,sel,SPR,cam});\npaint();VIEWS.mw();requestAnimationFrame(loop);")
open('index.html','w').write(t)
print('ok', t.count('PICS'), t.count('Räfis'))
