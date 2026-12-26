// Opening film: Earth, Solar System, stars, Milky Way. Prepared pictures that the browser only moves and fades,
// so it stays smooth while the app loads behind it. Every picture shrinks around the same point: home.
(function(){var go=false;try{go=localStorage.getItem('kosmolog-seen')==='1'&&!sessionStorage.getItem('kosmolog-still');sessionStorage.removeItem('kosmolog-still')}catch(e){}
if(!go||!Element.prototype.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
var B=document.getElementById('boot'),q=function(i){return document.getElementById(i)},W=innerWidth,H=innerHeight,K=window.KBOOT={on:true},DUR=4400,run=[],started=false,over=false;document.body.classList.add('boot');
var vf=Math.max(1,.9/(W/H)),F=(H/vf)/(705/1.54007),ES=Math.min(W*.98,H*.72),SW=950,k0=ES*690*2/1800/(12*1.3*2*SW/1900),ZT=Math.log(k0/.012),fx=W/2-111.81*F,fy=H/2;
var ss=function(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
var im=[[q('bearth'),'boot/earth.webp',ES],[q('bsol'),'boot/solar.webp',SW],[q('bmw'),'boot/milkyway.webp',440]];
// Canvases, not image tags: they are handed to the graphics chip once. An image would be unpacked and drawn anew at every size
var load=im.map(function(a){return new Promise(function(ok){var i=new Image(),c=a[0];i.onload=function(){c.width=i.naturalWidth;c.height=i.naturalHeight;c.style.width=a[2]+'px';c.style.height=a[2]*i.naturalHeight/i.naturalWidth+'px';c.getContext('2d').drawImage(i,0,0);ok()};i.onerror=ok;i.src=a[1]})});
var pr=Math.min(2,devicePixelRatio||1),cv=[].slice.call(B.querySelectorAll('canvas:not([id])')),sd=7,rn=function(){return (sd=sd*16807%2147483647)/2147483647};
cv.forEach(function(c,i){var m=i?1.25:1,w=W*m,h=H*m;c.width=w*pr;c.height=h*pr;c.style.width=w+'px';c.style.height=h+'px';var x=c.getContext('2d');x.scale(pr,pr);for(var n=i?90:130;n--;){var r=i?.5+rn()*rn()*1.1:.35+rn()*.5;x.globalAlpha=i?.35+rn()*.6:.2+rn()*.4;x.fillStyle=rn()<.12?'#ffe2bd':rn()<.2?'#bcd8ff':'#fff';x.beginPath();x.arc(rn()*w,rn()*h,r,0,7);x.fill()}});
cv[0].style.opacity=1;var tf=function(ax,ay,s,ox,oy){return 'translate('+(ax-ox*s).toFixed(2)+'px,'+(ay-oy*s).toFixed(2)+'px) scale('+s.toFixed(5)+')'};
var at=function(t){ // everything at time t (0..1)
 var u=ss(0,1,t),e=.55*u+.45*(t*t*t*(t*(t*6-15)+10)),Z=ZT*e,x=Math.exp(-Z),g=ss(.62,.97,t),ax=W/2+(fx-W/2)*g,ay=H/2+(fy-H/2)*g,s2=k0*x,sm=F*Math.exp(ZT-Z),o={};
 o.bearth=[tf(ax,ay,Math.max(x,.02),ES/2,ES/2),1-ss(2.1,2.9,Z)];
 o.bsol=[tf(ax,ay,Math.min(s2,5),SW*.35509,SW*1100/1900*.46101),ss(1.5,2.5,Z)*(1-ss(4.5,5.5,Z))];
 o.bmw=[tf(ax,ay,Math.min(sm,9*F),108.19,152.5),ss(ZT-2,ZT-.7,Z)];
 o.bdot=[tf(ax,ay,1-.35*ss(ZT-1.5,ZT,Z),5,5),ss(3.3,4.3,Z)*(1-ss(.9,1,t)*.4)];
 o.bname=['translateY('+(10*(1-ss(.56,.76,t))).toFixed(2)+'px)',ss(.56,.76,t)];
 for(var i=1;i<4;i++){var s=Math.exp([0,3.1,4.2,5.3][i]-Z);o['s'+i]=[tf(ax,ay,Math.min(s,4),W*.625,H*.625),(1-ss(1.6,3.6,s))*ss(.3,.75,s)]}
 return o};
var el={bearth:q('bearth'),bsol:q('bsol'),bmw:q('bmw'),bdot:q('bdot'),bname:q('bname'),s1:cv[1],s2:cv[2],s3:cv[3]};
K.at=function(t){var o=at(t);for(var n in o){el[n].style.transform=o[n][0];el[n].style.opacity=o[n][1]}};
// Android shows the same Earth while the app starts (splash-1024.png, 212 dp wide). The film takes over at that size, swells once, then flies off
var s0=Math.min(1,212/(ES*.76667)),app=matchMedia('(display-mode:standalone)').matches,e0=q('be0'),A0=tf(W/2,H/2,s0,ES/2,ES/2),A1=at(0).bearth[0],swell=null;
e0.style.width=ES+'px';e0.style.transform=A0;e0.style.opacity=1;if(!app)e0.animate([{opacity:0},{opacity:1}],{duration:400,easing:'ease-out'});cv[0].style.opacity=.004;el.bearth.style.transform=A0;
swell=load[0].then(function(){if(over||K.hold)return;el.bearth.style.opacity=1;return new Promise(function(ok){setTimeout(function(){e0.style.display='none';cv[0].animate([{opacity:.004},{opacity:1}],{duration:900,fill:'forwards'});
 var a=el.bearth.animate([{transform:A0},{transform:A1}],{duration:1100,easing:'cubic-bezier(.45,0,.2,1)',fill:'forwards'});a.onfinish=function(){el.bearth.style.transform=A1;a.cancel();ok()}},120)})});
K.go=function(){if(started||over||K.hold)return;started=true;Promise.all(load).then(function(){if(over)return;var o=at(0);for(var z in el)if(z!=='bearth'){el[z].style.transform=o[z][0];el[z].style.opacity=.004}swell.then(function(){setTimeout(play,60)})});
 // everything is on the graphics chip before the first movement
 function play(){if(over)return;var N=90,fr={},n,i,o;for(i=0;i<=N;i++){o=at(i/N);for(n in o)(fr[n]=fr[n]||[]).push({transform:o[n][0],opacity:o[n][1]})}
 for(n in fr)fr[n].forEach(function(f){f.opacity=Math.max(f.opacity,.004)});for(n in fr)run.push(el[n].animate(fr[n],{duration:DUR,fill:'forwards',easing:'linear'}));run[0].onfinish=function(){if(over)return;if(K.show)K.show();setTimeout(function(){K.end(false)},1500)}}};
K.end=function(skip){if(over)return;over=true;K.on=false;if(K.show)K.show();for(var z in el)if(!skip&&z!=='bmw'&&z!=='bdot'&&z!=='bname')el[z].style.display='none';var d=skip?260:700;setTimeout(function(){if(K.done)K.done(skip);else document.body.classList.remove('boot')},skip?60:40);B.style.display='block';B.style.pointerEvents='none';B.animate([{opacity:1},{opacity:0}],{duration:d,fill:'forwards',easing:'ease-in-out'}).onfinish=function(){B.remove()}};
['pointerdown','keydown','wheel'].forEach(function(v){addEventListener(v,function(e){if(!over){e.stopPropagation();K.end(true)}},{capture:true})});
setTimeout(function(){if(!K.hold)K.end(true)},12000)})();
