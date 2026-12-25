/* The Williams wagon trip of 1906-07, drawn on a canvas that glides from stop to stop.
   RouteMap(box,{pad}) -> {go(i),destroy()}. Words live in ROUTE as well.
   This is LuJean's own copy: o.cx and o.cy place the center, o.ar is how wide a page it is fitted to. */
(function(){
'use strict';
const PL={hamlin:[-100.126,32.885,'Hamlin'],snyder:[-100.918,32.718,'Snyder'],gail:[-101.445,32.770,'Gail'],elida:[-103.654,33.946,'Elida'],roswell:[-104.523,33.394,'Roswell'],sands:[-103.93,33.36,'The Sand Hills'],caprock:[-103.709,33.393,'Caprock'],bronco:[-103.063,33.256,'Bronco'],twin:[-102.985,33.245,'Twin windmills'],gomez:[-102.38,33.19,'Gomez'],brownfield:[-102.274,33.181,'Brownfield'],tahoka:[-101.794,33.167,'Tahoka'],roby:[-100.378,32.744,'Roby']};
const PATH=['hamlin','snyder','gail','elida','roswell','sands','caprock','bronco','twin','gomez','brownfield','tahoka','snyder','roby','hamlin'];
/* leg = how far along PATH the wagon has come; z = degrees of longitude in view */
window.ROUTE=[
{leg:0,c:[-102.35,33.25],z:5.6},
{leg:2,c:[-101.75,32.95],z:3.6},
{leg:4,c:[-103.6,33.5],z:3.6},
{leg:5,c:'sands',z:1.9},
{leg:8,c:'twin',z:1.0,snow:1},
{leg:8,c:'twin',z:.7,snow:1,fire:1},
{leg:8,c:'twin',z:1.3,ash:1},
{leg:9,c:'gomez',z:1.6,ash:1},
{leg:11,c:'tahoka',z:2.2,ash:1},
{leg:14,c:[-102.0,33.2],z:5.6,ash:1}
];
window.RouteMap=function(box,o){
  o=o||{};const C=Object.assign({bg:'#141312',land:'#262421',line:'#55514B',state:'#8B867E',way:'#6B6761',gold:'#E3BC68',town:'#F0EDE6',soft:'#B9B4AB',wood:'#C9B08C',burnt:'#2A1A10',big:1,mx:1.2,ms:1},o.pal);const cv=document.createElement('canvas');cv.setAttribute('role','img');cv.setAttribute('aria-label','Map of the wagon route between Hamlin, Texas, and Roswell, New Mexico');box.appendChild(cv);
  const x=cv.getContext('2d');let W=0,H=0,D=1,raf=0,idx=0,last=0;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cur={lon:-102.35,lat:33.25,z:5.6,leg:0,snow:0,fire:0,ash:0};let from={...cur},to={...cur},t0=0,dur=1;
  let seed=1906;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;const rnd=Array.from({length:640},rand);const flakes=Array.from({length:240},()=>{const d=rand();return{x:rand(),y:rand(),s:.5+d*d*2.1,v:.04+d*.13,w:rand()*6};});
  const K=Math.cos(33.2*Math.PI/180);
  function size(){W=box.clientWidth;H=box.clientHeight;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;cv.style.width=W+'px';cv.style.height=H+'px';}
  const cy=()=>H*(o.cy||.5),mid=()=>W*(o.cx||.5);
  const px=()=>Math.min(W,H*(o.ar||1.7))/(cur.z*K);
  const X=l=>mid()+(l-cur.lon)*K*px(),Y=l=>cy()-(l-cur.lat)*px();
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
    const sz=C.big*Math.max(15,Math.min(24,W*.022)),lab=(t,a,b)=>{const h=x.measureText(t).width/2+6;if(b>sz*1.15&&b<H-sz*.4&&a>h&&a<W-h)x.fillText(t,a,b);};x.font='800 '+sz+'px '+(C.font||'archivo')+',sans-serif';x.fillStyle=C.state;x.textAlign='center';if(cur.z>1.5){lab('NEW MEXICO',X(-103.95),Y(32.78));lab('TEXAS',X(-101.6),Y(33.85));}
    if(cur.fire>.02){const gx=X(PL.twin[0])+C.ms*Math.min(H*.34,W*.24)/(.55+cur.z*.62)*(C.mx-(C.mf||0)*cur.fire),gy=Y(PL.twin[1]),g=x.createRadialGradient(gx,gy,0,gx,gy,Math.min(W,H)*.62);g.addColorStop(0,`rgba(255,140,50,${.42*cur.fire})`);g.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=g;x.fillRect(0,0,W,H);}
    x.lineJoin='round';x.lineCap='round';/* close in, only the road they are on now is drawn: the way out fades */const out=Math.max(0,Math.min(1,(cur.z-1.45)/.5)),HOME=4;const road=(i0,i1,al)=>{if(al<=.01)return false;x.globalAlpha=al;x.beginPath();for(let i=i0;i<=i1;i++){const q=PL[PATH[i]],a=X(q[0]),b=Y(q[1]);i>i0?x.lineTo(a,b):x.moveTo(a,b);}return true;};
    for(const [i0,i1,al] of [[0,HOME,out],[HOME,PATH.length-1,1]])if(road(i0,i1,al)){x.strokeStyle=C.way;x.lineWidth=3;x.setLineDash([2,9]);x.stroke();x.setLineDash([]);}x.globalAlpha=1;
    const p=at(cur.leg),lf=Math.floor(cur.leg);x.strokeStyle=C.gold;x.lineWidth=4.5;if(road(0,Math.min(lf,HOME),out)){if(cur.leg<HOME)x.lineTo(X(p[0]),Y(p[1]));x.stroke();}if(cur.leg>HOME&&road(HOME,lf,1)){x.lineTo(X(p[0]),Y(p[1]));x.stroke();}x.globalAlpha=1;
    const fs=C.big*Math.max(17,Math.min(24,W*.024));x.font=`800 ${fs}px ${C.font||'archivo'},sans-serif`;x.lineWidth=5;x.strokeStyle=C.land;
    const done=new Set();for(const q in PL){if(q==='twin'||q==='brownfield'&&cur.z>1.7||q==='caprock'&&cur.z>2||q==='roby'&&cur.z>2.4||q==='bronco'&&cur.z>2.6||q==='gomez'&&cur.z>2.6||q==='sands'&&cur.z>2.6)continue;const a=X(PL[q][0]),b=Y(PL[q][1]);if(a<-60||a>W+60||b<-40||b>H+40)continue;done.add(q);
      if(q!=='sands'){x.beginPath();x.arc(a,b,6,0,7);x.fillStyle=C.town;x.fill();}
      const up=q==='sands'||q==='hamlin'||q==='tahoka'||q==='elida'||q==='gomez'||q==='roby';x.textAlign='center';x.fillStyle=q==='sands'?C.soft:C.town;const tw=x.measureText(PL[q][2]).width/2+14,beside=up&&b-15<fs&&b+3>=fs,ly=beside?b+3:up?b-15:b+fs+9,lx=Math.max(tw,Math.min(W-tw,beside?a+tw+3:a));if(a<9||a>W-9||ly<fs||ly>H-6)continue;x.strokeText(PL[q][2],lx,ly);x.fillText(PL[q][2],lx,ly);}
    if(cur.z<2&&cur.ash<.98){x.globalAlpha=1-cur.ash;const s=C.ms*Math.min(H*.34,W*.24)/(.55+cur.z*.62),a=X(PL.twin[0]),b=Y(PL.twin[1]),sp=ts*.0011,f=cur.fire,ff=f*f,cx=a+s*(C.mx-(C.mf||0)*f),g=b-s*.1;mill(cx-s*.42,g,s,sp,ff,1);mill(cx+s*.42,g+s*.03,s*.94,sp*1.13+1,ff,-1);if(f>.02)blaze(cx,g+s*.02,s,ts,Math.max(0,f*1.6-.6));x.globalAlpha=1;}
    x.beginPath();x.arc(X(p[0]),Y(p[1]),13,0,7);x.fillStyle=C.bg;x.fill();x.beginPath();x.arc(X(p[0]),Y(p[1]),9,0,7);x.fillStyle=C.gold;x.fill();
    if(cur.snow>.02){x.fillStyle=`rgba(255,255,255,${.85*cur.snow})`;for(const f of flakes){if(!calm){f.y=(f.y+f.v*dt*.0024)%1;f.x=(f.x+(f.v*.0016+Math.sin(ts*.0007+f.w)*.00006)*dt+1)%1;}x.globalAlpha=Math.min(1,.35+f.s*.3)*(o.clear?Math.max(0,Math.min(1,Math.max((f.x-o.clear[0])/.07,(f.y-o.clear[1])/.07))):1);x.beginPath();x.arc(f.x*W,f.y*H,f.s*1.35,0,7);x.fill();}x.globalAlpha=1;}
    if(!calm&&(k<1||cur.snow>.02||cur.z<2))raf=requestAnimationFrame(draw);
  }
  const kick=()=>{if(!raf)raf=requestAnimationFrame(draw);};
  function go(i,fast){idx=i;const s=window.ROUTE[i],c=Array.isArray(s.c)?s.c:PL[s.c];from={...cur};to={lon:c[0],lat:c[1],z:s.z,leg:s.leg,snow:s.snow?1:0,fire:s.fire?1:0,ash:s.ash?1:0};if(fast){Object.assign(cur,to);from={...to};}t0=performance.now();dur=fast?1:Math.max(1500,Math.min(3400,Math.abs(to.leg-from.leg)*900));kick();}
  const rz=()=>{size();kick();};addEventListener('resize',rz);size();go(0,1);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(kick);
  return{go,get i(){return idx;},destroy(){cancelAnimationFrame(raf);raf=1;removeEventListener('resize',rz);cv.remove();}};
};
})();
