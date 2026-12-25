/* The Williams wagon trip of 1906-07, drawn on a canvas that glides from stop to stop.
   RouteMap(box,{pad}) -> {go(i),destroy()}. Words live in ROUTE so both sites share them. */
(function(){
'use strict';
const PL={hamlin:[-100.126,32.885,'Hamlin'],snyder:[-100.918,32.718,'Snyder'],gail:[-101.445,32.770,'Gail'],elida:[-103.654,33.946,'Elida'],roswell:[-104.523,33.394,'Roswell'],sands:[-103.93,33.36,'The Sand Hills'],caprock:[-103.709,33.393,'Caprock'],bronco:[-103.063,33.256,'Bronco'],twin:[-102.985,33.245,'Twin windmills'],gomez:[-102.38,33.19,'Gomez'],brownfield:[-102.274,33.181,'Brownfield'],tahoka:[-101.794,33.167,'Tahoka'],roby:[-100.378,32.744,'Roby']};
const PATH=['hamlin','snyder','gail','elida','roswell','sands','caprock','bronco','twin','gomez','brownfield','tahoka','snyder','roby','hamlin'];
/* leg = how far along PATH the wagon has come; z = degrees of longitude in view */
window.ROUTE=[
{leg:0,c:[-102.35,33.25],z:5.6,h:'Hamlin, Texas, late summer 1906',t:'Robert and Frances Williams load a wagon for New Mexico “with four children, Pearl, R. T., Fate and Beulah.” Beulah is six. Two other families travel with them.'},
{leg:2,c:[-101.75,32.95],z:3.6,h:'Gail, the last town',t:'“This was wide open country. Our dim road led from one windmill to another… for there were no roads, as I have stated. You just headed in a direction and kept going.” One family has already turned back.'},
{leg:4,c:[-103.6,33.5],z:3.6,h:'Roswell, New Mexico',t:'“Mother didn’t like Roswell, She wanted to go back to Hamlin, so we left there with the Hood family in December.”'},
{leg:5,c:'sands',z:1.9,h:'The Sand Hills',t:'They hitch four horses to one wagon, drag it over, and come back for the next. “It took all day to get the three wagons across the sand, so we traveled only four miles that day.”'},
{leg:8,c:'twin',z:1.0,snow:1,h:'East of Bronco, by twin windmills',t:'“Dad and Mother slept in the tent and we kids slept in the wagons. We tied one horse to the wagon. The others were turned loose to graze. The horse that was tied to the wagon froze to death.”'},
{leg:8,c:'twin',z:.7,snow:1,fire:1,h:'The night they burned the windmills',t:'“We camped by twin windmills. We had no fire wood to keep warm by so we chopped down both windmills and burned them to keep warm.”'},
{leg:8,c:'twin',z:1.3,h:'The fourth day',t:'“The 4th day the sun came out, and it stopped snowing. A cowboy came by and told us that several sheep herders had frozen to death.” He rides off to find their horses and is gone until dark. He brings them back.'},
{leg:9,c:'gomez',z:1.6,h:'Gomez, Texas, the fifth day',t:'“We camped in the wagon yard. We were happy to be there in the warm and dry camp house.”'},
{leg:11,c:'tahoka',z:2.2,h:'Tahoka',t:'Fate, nine, sees “the longest string of oxen” he will ever see. Farther on, his father sits down on the open ground with his gun and lets a curious wolf circle closer and closer, until it is in range.'},
{leg:14,c:[-102.0,33.2],z:5.6,h:'Hamlin again, January 1907',t:'“Dad built a house on the two lots… this was his last home. Mother died that April. Dad died in August of the same year.”'}
];
window.RouteMap=function(box,o){
  o=o||{};const C=Object.assign({bg:'#0A1230',land:'#17234C',line:'#4A5C97',state:'#B9C5EA',way:'#8494C8',gold:'#FFC24D',town:'#FFFFFF',soft:'#D5DCF3',wood:'#C9B08C',burnt:'#2A1A10',big:1,mx:1.2,ms:1},o.pal);const cv=document.createElement('canvas');cv.setAttribute('role','img');cv.setAttribute('aria-label','Map of the wagon route between Hamlin, Texas, and Roswell, New Mexico');box.appendChild(cv);
  const x=cv.getContext('2d');let W=0,H=0,D=1,raf=0,idx=0,last=0;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cur={lon:-102.35,lat:33.25,z:5.6,leg:0,snow:0,fire:0};let from={...cur},to={...cur},t0=0,dur=1;
  let seed=1906;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;const rnd=Array.from({length:640},rand);const flakes=Array.from({length:240},()=>{const d=rand();return{x:rand(),y:rand(),s:.5+d*d*2.1,v:.04+d*.13,w:rand()*6};});
  const K=Math.cos(33.2*Math.PI/180);
  function size(){W=box.clientWidth;H=box.clientHeight;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;cv.style.width=W+'px';cv.style.height=H+'px';}
  const cy=()=>H*(o.cy||.5);
  const px=()=>Math.min(W,H*1.7)/(cur.z*K);
  const X=l=>W/2+(l-cur.lon)*K*px(),Y=l=>cy()-(l-cur.lat)*px();
  const at=g=>{const i=Math.max(0,Math.min(PATH.length-1,Math.floor(g))),a=PL[PATH[i]],b=PL[PATH[Math.min(PATH.length-1,i+1)]],f=g-i;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];};
  /* a wooden windmill, the kind you could chop down and burn; fall 0 = standing, 1 = lying over */
  function mill(mx,my,s,spin,fall,dir){x.save();x.translate(mx,my);x.rotate(dir*fall*1.36);x.lineCap='round';x.lineJoin='round';const c=fall>.3?C.burnt:C.wood;x.strokeStyle=c;x.fillStyle=c;const ln=(w,...p)=>{x.lineWidth=Math.max(1.1,s*w);x.beginPath();for(let i=0;i<p.length;i+=4){x.moveTo(p[i]*s,p[i+1]*s);x.lineTo(p[i+2]*s,p[i+3]*s);}x.stroke();};
    const hw=h=>.2-.145*h;x.lineCap='butt';
    ln(.022,-.075,0,-.03,-.96,.075,0,.03,-.96); /* the far legs */
    ln(.046,-.2,.01,-.055,-1,.2,.01,.055,-1); /* the near legs, square timbers */
    for(let k=0;k<3;k++){const a=.05+k*.3,b=a+.3,p=hw(a),q=hw(b);ln(.02,-p,-a,q,-b,p,-a,-q,-b);ln(.034,-p-.03,-a,p+.03,-a);}
    ln(.034,-hw(.95)-.05,-.95,hw(.95)+.05,-.95);
    x.fillRect(-s*.012,-s*.95,s*.024,s*.95); /* the pump rod */
    x.lineCap='round';
    x.translate(0,-s*1.04);ln(.026,0,0,.4,0);for(let k=0;k<5;k++)x.fillRect(s*.36,s*(-.105+k*.043),s*(.19+k%2*.012),s*.036); /* a tail of five boards */
    x.rotate(spin*(1-fall));for(let g=0;g<6;g++)for(let k=0;k<6;k++){x.save();x.rotate(g*Math.PI/3+(k-2.5)*.147);x.fillRect(s*.11,-s*.011,s*.2,s*.022);x.restore();} /* thin slats in six sections */
    for(let g=0;g<6;g++){const q=g*Math.PI/3+Math.PI/6;ln(.018,0,0,Math.cos(q)*.27,Math.sin(q)*.27);}x.lineWidth=Math.max(1,s*.016);x.beginPath();x.arc(0,0,s*.15,0,7);x.moveTo(s*.265,0);x.arc(0,0,s*.265,0,7);x.stroke();x.beginPath();x.arc(0,0,s*.035,0,7);x.fill();x.restore();}
  /* soft sprites for the bonfire */
  const puff=(r,g,b)=>{const c=document.createElement('canvas');c.width=c.height=64;const y=c.getContext('2d'),q=y.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,`rgba(${r},${g},${b},.95)`);q.addColorStop(.45,`rgba(${r},${g},${b},.42)`);q.addColorStop(1,`rgba(${r},${g},${b},0)`);y.fillStyle=q;y.fillRect(0,0,64,64);return c;};
  const HOT=puff(255,226,130),MID=puff(255,140,40),RED=puff(196,44,20);
  function blaze(cx,cy,s,ts,on){x.save();x.globalCompositeOperation='lighter';const N=150;for(let i=0;i<N;i++){const u=(ts*.00046*(.7+rnd[i]*.6)+rnd[i+200])%1,side=(rnd[i+400]-.5)*1.7,k=1-Math.abs(side)*.62;const px=cx+side*s*(.52-u*.34)+Math.sin(ts*.0026+i*1.7)*s*.05*u,py=cy-s*.03-u*s*(.5+rnd[i+300]*.75)*k;const r=s*(.15-.115*u)*(.6+k*.5);x.globalAlpha=on*Math.pow(1-u,1.3)*(u<.12?u*8:1)*(u<.2?.13:.26);const im=u<.2?HOT:u<.52?MID:RED;x.drawImage(im,px-r,py-r*2.1,r*2,r*3.6);}
    x.fillStyle='#FFD98A';for(let i=0;i<26;i++){const u=(ts*.00028*(.6+rnd[i+90])+rnd[i+60])%1;x.globalAlpha=on*(1-u)*.9;x.fillRect(cx+(rnd[i+30]-.5)*s*1.3+Math.sin(ts*.0016+i*2)*s*.12,cy-u*s*2.1,2.2,2.2);}x.restore();}
  function draw(ts){
    raf=0;const dt=Math.min(50,ts-last||16);last=ts;const k=calm?1:Math.min(1,(ts-t0)/dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;for(const q in cur)cur[q]=from[q]+(to[q]-from[q])*e;
    x.setTransform(D,0,0,D,0,0);x.fillStyle=C.bg;x.fillRect(0,0,W,H);
    for(const s of window.STATES){x.beginPath();for(const r of s.r)for(let i=0;i<r.length;i+=2){const a=X(r[i]),b=Y(r[i+1]);i?x.lineTo(a,b):x.moveTo(a,b);}x.fillStyle=C.land;x.fill();x.strokeStyle=C.line;x.lineWidth=1.4;x.setLineDash([7,6]);x.stroke();x.setLineDash([]);}
    x.font='650 '+C.big*Math.max(21,Math.min(27,W*.03))+'px '+(C.font||'Archivo')+',sans-serif';x.fillStyle=C.state;x.textAlign='center';if(cur.z>1.5){x.fillText('NEW MEXICO',X(-103.9),Y(34.22));x.fillText('TEXAS',X(-101.6),Y(33.85));}
    if(cur.fire>.02){const gx=X(PL.twin[0])+C.ms*Math.min(H*.34,W*.24)/(.55+cur.z*.62)*C.mx,gy=Y(PL.twin[1]),g=x.createRadialGradient(gx,gy,0,gx,gy,Math.min(W,H)*.62);g.addColorStop(0,`rgba(255,140,50,${.42*cur.fire})`);g.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=g;x.fillRect(0,0,W,H);}
    x.lineJoin='round';x.lineCap='round';x.beginPath();PATH.forEach((p,i)=>{const a=X(PL[p][0]),b=Y(PL[p][1]);i?x.lineTo(a,b):x.moveTo(a,b);});x.strokeStyle=C.way;x.lineWidth=3;x.setLineDash([2,9]);x.stroke();x.setLineDash([]);
    const p=at(cur.leg);x.beginPath();for(let i=0;i<=Math.floor(cur.leg);i++){const q=PL[PATH[i]],a=X(q[0]),b=Y(q[1]);i?x.lineTo(a,b):x.moveTo(a,b);}x.lineTo(X(p[0]),Y(p[1]));x.strokeStyle=C.gold;x.lineWidth=4.5;x.stroke();
    const fs=C.big*Math.max(24,Math.min(30,W*.034));x.font=`700 ${fs}px ${C.font||'Archivo'},sans-serif`;x.lineWidth=5;x.strokeStyle=C.land;
    const done=new Set();for(const q in PL){if(q==='twin'||q==='brownfield'&&cur.z>1.7||q==='caprock'&&cur.z>2||q==='roby'&&cur.z>2.4||q==='bronco'&&cur.z>2.6||q==='gomez'&&cur.z>2.6||q==='sands'&&cur.z>2.6)continue;const a=X(PL[q][0]),b=Y(PL[q][1]);if(a<-60||a>W+60||b<-40||b>H+40)continue;done.add(q);
      if(q!=='sands'){x.beginPath();x.arc(a,b,6,0,7);x.fillStyle=C.town;x.fill();}
      const up=q==='sands'||q==='gail'||q==='tahoka'||q==='elida'||q==='gomez'||q==='roby';x.textAlign=q==='hamlin'&&W<700?'right':'center';x.fillStyle=q==='sands'?C.soft:C.town;const ly=up?b-15:b+fs+9;x.strokeText(PL[q][2],a,ly);x.fillText(PL[q][2],a,ly);}
    if(cur.z<2){const s=C.ms*Math.min(H*.34,W*.24)/(.55+cur.z*.62),a=X(PL.twin[0]),b=Y(PL.twin[1]),sp=ts*.0011,f=cur.fire,ff=f*f,cx=a+s*C.mx,g=b-s*.1;mill(cx-s*.42,g,s,sp,ff,1);mill(cx+s*.42,g+s*.03,s*.94,sp*1.13+1,ff,-1);if(f>.02)blaze(cx,g+s*.02,s,ts,Math.max(0,f*1.6-.6));}
    x.beginPath();x.arc(X(p[0]),Y(p[1]),13,0,7);x.fillStyle=C.bg;x.fill();x.beginPath();x.arc(X(p[0]),Y(p[1]),9,0,7);x.fillStyle=C.gold;x.fill();
    if(cur.snow>.02){x.fillStyle=`rgba(255,255,255,${.85*cur.snow})`;for(const f of flakes){if(!calm){f.y=(f.y+f.v*dt*.0024)%1;f.x=(f.x+(f.v*.0016+Math.sin(ts*.0007+f.w)*.00006)*dt+1)%1;}x.globalAlpha=Math.min(1,.35+f.s*.3);x.beginPath();x.arc(f.x*W,f.y*H,f.s*1.35,0,7);x.fill();}x.globalAlpha=1;}
    if(!calm&&(k<1||cur.snow>.02||cur.z<2))raf=requestAnimationFrame(draw);
  }
  const kick=()=>{if(!raf)raf=requestAnimationFrame(draw);};
  function go(i,fast){idx=i;const s=window.ROUTE[i],c=Array.isArray(s.c)?s.c:PL[s.c];from={...cur};to={lon:c[0],lat:c[1],z:s.z,leg:s.leg,snow:s.snow?1:0,fire:s.fire?1:0};t0=performance.now();dur=fast?1:Math.max(1500,Math.min(3400,Math.abs(to.leg-from.leg)*900));kick();}
  const rz=()=>{size();kick();};addEventListener('resize',rz);size();go(0,1);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(kick);
  return{go,get i(){return idx;},destroy(){cancelAnimationFrame(raf);raf=1;removeEventListener('resize',rz);cv.remove();}};
};
})();
