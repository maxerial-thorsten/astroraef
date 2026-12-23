// Sun, Moon and horizon coordinates from low-precision formulas (good to about 1-2 degrees for the Moon)
const RAD=Math.PI/180;let LAT=0,LON=0;
const jd=d=>d.getTime()/864e5+2440587.5;
function lst(d){return ((280.46061837+360.98564736629*(jd(d)-2451545)+LON)%360+360)%360*RAD}
function altaz(ra,dec,d){const H=lst(d)-ra,sa=Math.sin(LAT)*Math.sin(dec)+Math.cos(LAT)*Math.cos(dec)*Math.cos(H),alt=Math.asin(sa);
  const az=Math.atan2(-Math.sin(H)*Math.cos(dec),Math.cos(LAT)*Math.sin(dec)-Math.sin(LAT)*Math.cos(dec)*Math.cos(H));return [alt/RAD,(az/RAD+360)%360]}
function eq(lam,beta,n){const e=(23.439-4e-7*n)*RAD;return [Math.atan2(Math.sin(lam)*Math.cos(e)-Math.tan(beta)*Math.sin(e),Math.cos(lam)),Math.asin(Math.sin(beta)*Math.cos(e)+Math.cos(beta)*Math.sin(e)*Math.sin(lam))]}
function sunPos(d){const n=jd(d)-2451545,L=280.46+.9856474*n,g=(357.528+.9856003*n)*RAD,lam=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD;return {lam,eq:eq(lam,0,n)}}
function moonPos(d){const n=jd(d)-2451545,L=(218.316+13.176396*n)*RAD,M=(134.963+13.064993*n)*RAD,F=(93.272+13.22935*n)*RAD,lam=L+6.289*RAD*Math.sin(M),b=5.128*RAD*Math.sin(F);
  const s=sunPos(d),el=Math.acos(Math.cos(b)*Math.cos(lam-s.lam));return {eq:eq(lam,b,n),ill:(1-Math.cos(el))/2}}
const EQG=[[-.0548755604,-.8734370902,-.4838350155],[.4941094279,-.44482963,.7469822445],[-.867666149,-.1980763734,.4559837762]];
const MWBAND=Array.from({length:73},(_,k)=>{const l=k*5*RAD,g=[Math.cos(l),Math.sin(l),0],x=EQG[0][0]*g[0]+EQG[1][0]*g[1],y=EQG[0][1]*g[0]+EQG[1][1]*g[1],z=EQG[0][2]*g[0]+EQG[1][2]*g[1];return [Math.atan2(y,x),Math.asin(z)]});
