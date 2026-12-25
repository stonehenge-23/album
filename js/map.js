/* Births: every recorded birth in the tree on one moving map, with the direct line drawn as threads.
   The projection (Lambert azimuthal equal-area) is re-centred on the camera every frame, so
   wherever the camera flies the ground below it is upright and undistorted. */
(function(){
'use strict';
const R=Math.PI/180, GA=2.399963;
const LINE={4:'#5B9CEB',5:'#2FB583',6:'#D8433F',7:'#C2961D',0:'#F0EDE6'};
let rings=null, places=null, edges=null;

function prep(){
  if(rings)return;
  const conv=(list,us)=>list.flatMap(s=>s.r.map(r=>{const n=r.length/2,a=new Float32Array(n*3);for(let i=0;i<n;i++){const lo=r[i*2]*R,la=r[i*2+1]*R;a[i*3]=lo;a[i*3+1]=Math.sin(la);a[i*3+2]=Math.cos(la);}return{a,n,us};}));
  rings=[...conv(window.LAND,0),...conv(window.STATES,1)];
  places=window.PLACES.map(p=>({lo:p[0]*R,s:Math.sin(p[1]*R),c:Math.cos(p[1]*R),vague:p[2],name:p[3],yrs:p[4],who:p[5],lon:p[0],lat:p[1]}));
  edges=[];const P=window.PED;
  for(const k in P){const kid=P[k];for(const q of [kid.n*2,kid.n*2+1]){const par=P[q];if(!par||!par.b||!kid.b||!par.by||!kid.by)continue;
    if(Math.abs(par.b[0]-kid.b[0])+Math.abs(par.b[1]-kid.b[1])<.05)continue;
    edges.push({from:par,to:kid,y0:par.by,y1:kid.by,l:par.l||kid.l,side:(q%2?1:-1)*(kid.n%4<2?1:-.6),sure:par.cert});}}
  edges.sort((a,b)=>a.y0-b.y0);
}
const upTo=(arr,y)=>{let lo=0,hi=arr.length;while(lo<hi){const m=lo+hi>>1;if(arr[m]<=y)lo=m+1;else hi=m;}return lo;};

window.BirthMap=function(root,opts){
  prep();
  const cv=root.querySelector('.globe'),cx=cv.getContext('2d'),tk=root.querySelector('.track canvas'),tx=tk.getContext('2d');
  const elY=root.querySelector('.yr'),elT=root.querySelector('.mapcap p'),play=root.querySelector('.play'),track=root.querySelector('.track');
  const beats=window.BEATS,Y0=beats[0].y,Y1=beats[beats.length-1].y;
  let W=0,H=0,dpr=1,year=opts&&opts.year||Y0,playing=false,raf=0,last=0,free=null,only=0,alive=true,shown=-1,hits=[];
  let cam={lon:0,lat:0,span:20};
  // time runs evenly between beats, not between years, so busy decades get the room they need
  const uOf=y=>{for(let i=1;i<beats.length;i++)if(y<=beats[i].y)return(i-1+(y-beats[i-1].y)/(beats[i].y-beats[i-1].y))/(beats.length-1);return 1;};
  const yOf=u=>{const t=Math.max(0,Math.min(1,u))*(beats.length-1),i=Math.min(beats.length-2,Math.floor(t));return beats[i].y+(beats[i+1].y-beats[i].y)*(t-i);};
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  function autoCam(y){const u=uOf(y)*(beats.length-1),i=Math.min(beats.length-2,Math.floor(u)),t=ease(u-i),a=beats[i],b=beats[i+1];
    return{lon:a.c[0]+(b.c[0]-a.c[0])*t,lat:a.c[1]+(b.c[1]-a.c[1])*t,span:Math.exp(Math.log(a.s)+(Math.log(b.s)-Math.log(a.s))*t)};}
  function size(){const r=root.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;const t=track.getBoundingClientRect();tk.width=t.width*dpr;tk.height=t.height*dpr;draw();}
  let k,l0,s0,c0,mx,my;
  const setP=c=>{k=Math.min(W,H*.82)/(c.span*R);l0=c.lon*R;s0=Math.sin(c.lat*R);c0=Math.cos(c.lat*R);mx=W/2;my=H*.44;};
  const px=(lo,s,c)=>{const d=lo-l0,cd=Math.cos(d),q=1+s0*s+c0*c*cd,f=q<.02?0:Math.sqrt(2/q)*k;return[mx+f*c*Math.sin(d),my-f*(c0*s-s0*c*cd)];};
  const pll=(lon,lat)=>px(lon*R,Math.sin(lat*R),Math.cos(lat*R));
  function draw(){
    if(!W)return;cam=free||autoCam(year);setP(cam);cx.setTransform(dpr,0,0,dpr,0,0);cx.fillStyle='#141312';cx.fillRect(0,0,W,H);
    // land
    cx.lineJoin='round';
    for(const pass of [0,1]){cx.beginPath();for(const r of rings){if(r.us!==pass)continue;const a=r.a;let p=px(a[0],a[1],a[2]);cx.moveTo(p[0],p[1]);for(let i=1;i<r.n;i++){p=px(a[i*3],a[i*3+1],a[i*3+2]);cx.lineTo(p[0],p[1]);}}
      cx.fillStyle=pass?'#2A2927':'#201F1D';cx.fill();cx.strokeStyle=pass?'#45423E':'#2E2C29';cx.lineWidth=pass?1:.8;cx.stroke();}
    // births: one dot each, packed like seeds around the place
    const step=Math.max(1.35,Math.min(3.3,70/cam.span+.7)),rad=step*.52;hits=[];const fresh=[];
    for(const pass of [1,0]){cx.beginPath();for(const p of places){if(p.vague!==pass)continue;const n=upTo(p.yrs,year);if(!n)continue;const c=px(p.lo,p.s,p.c);const ext=step*Math.sqrt(n)+6;
      if(c[0]<-ext||c[0]>W+ext||c[1]<-ext||c[1]>H+ext)continue;hits.push([c[0],c[1],ext,p,n]);
      const nw=upTo(p.yrs,year-7);
      for(let i=0;i<n;i++){const q=step*Math.sqrt(i+.5),x=c[0]+q*Math.cos(i*GA),y=c[1]+q*Math.sin(i*GA);if(i>=nw){fresh.push(x,y);continue;}cx.moveTo(x+rad,y);cx.arc(x,y,rad,0,6.2832);}}
      cx.fillStyle=pass?'rgba(205,200,190,.34)':'rgba(244,241,234,.8)';cx.fill();}
    cx.beginPath();for(let i=0;i<fresh.length;i+=2){cx.moveTo(fresh[i]+rad*1.5,fresh[i+1]);cx.arc(fresh[i],fresh[i+1],rad*1.5,0,6.2832);}cx.fillStyle='#FFE0A0';cx.fill();
    // threads
    const lw=Math.max(2,Math.min(4.2,60/cam.span+1.4));cx.lineCap='round';
    for(const e of edges){if(year<=e.y0)continue;const t=Math.min(1,(year-e.y0)/(e.y1-e.y0));const a=pll(e.from.b[0],e.from.b[1]),b=pll(e.to.b[0],e.to.b[1]);
      const dx=b[0]-a[0],dy=b[1]-a[1],qx=(a[0]+b[0])/2-dy*.16*e.side,qy=(a[1]+b[1])/2+dx*.16*e.side;
      const x1=a[0]+(qx-a[0])*t,y1=a[1]+(qy-a[1])*t,x2=qx+(b[0]-qx)*t,y2=qy+(b[1]-qy)*t,ex=x1+(x2-x1)*t,ey=y1+(y2-y1)*t;
      const dim=only&&e.l!==only;cx.globalAlpha=dim?.1:t<1?1:.82;cx.strokeStyle=LINE[e.l];cx.lineWidth=dim?1.5:lw;cx.setLineDash(e.sure==='C'?[lw*1.1,lw*2]:[]);
      cx.beginPath();cx.moveTo(a[0],a[1]);cx.quadraticCurveTo(x1,y1,ex,ey);cx.stroke();
      if(t<1&&!dim){cx.setLineDash([]);cx.beginPath();cx.arc(ex,ey,lw*1.35,0,6.2832);cx.fillStyle='#fff';cx.fill();}}
    cx.setLineDash([]);cx.globalAlpha=1;
    // pins for the current beat
    let bi=0;for(let i=0;i<beats.length;i++)if(year>=beats[i].y-.5)bi=i;const bt=beats[bi];
    for(const pin of bt.pins||[]){if(year<(pin.y||bt.y)-.5)continue;const c=pll(pin.c[0],pin.c[1]);cx.beginPath();cx.arc(c[0],c[1],7,0,6.2832);cx.fillStyle='#fff';cx.fill();cx.lineWidth=3;cx.strokeStyle='#141312';cx.stroke();
      cx.font='650 22px Archivo,sans-serif';const w=cx.measureText(pin.t).width,right=pin.left?c[0]-w-32:c[0]+14;const yy=c[1]+(pin.dy||0);cx.fillStyle='rgba(20,19,18,.88)';cx.beginPath();cx.roundRect?cx.roundRect(right,yy-15,w+18,30,5):cx.rect(right,yy-15,w+18,30);cx.fill();cx.fillStyle='#fff';cx.textBaseline='middle';cx.fillText(pin.t,right+9,yy+1);}
    elY.textContent=Math.round(year);if(bi!==shown){shown=bi;elT.innerHTML=bt.t;}
    drawTrack();
    track.setAttribute('aria-valuenow',Math.round(year));track.setAttribute('aria-valuetext',Math.round(year)+'. '+elT.textContent);
  }
  // timeline with births per year behind it
  let hist=null;
  function drawTrack(){const w=tk.width/dpr,h=tk.height/dpr;tx.setTransform(dpr,0,0,dpr,0,0);tx.clearRect(0,0,w,h);
    if(!hist){ // births per year; each year is spread over its own width, since some bars cover less than a year
      const n=120,cnt={};for(const p of places)for(const y of p.yrs)if(y>=Y0&&y<=Y1)cnt[y]=(cnt[y]||0)+1;
      hist=new Array(n).fill(0);for(let i=0;i<n;i++){const y0=yOf(i/n),y1=Math.max(y0+.05,yOf((i+1)/n));let s=0;
        for(let y=Math.floor(y0);y<y1;y++)s+=(cnt[y]||0)*(Math.min(y+1,y1)-Math.max(y,y0));hist[i]=s/(y1-y0);}}
    const mxh=Math.max(...hist),bw=w/hist.length,base=66,u=uOf(year);
    for(let i=0;i<hist.length;i++){const hh=Math.max(1,Math.sqrt(hist[i]/mxh)*56);tx.fillStyle=(i+.5)/hist.length<=u?'#F0EDE6':'#4A4743';tx.fillRect(i*bw+.75,base-hh,bw-1.5,hh);}
    tx.fillStyle='#6B6761';tx.fillRect(0,base+3,w,2);
    tx.font='600 20px Archivo,sans-serif';tx.textBaseline='top';tx.fillStyle='#B9B4AB';let lx=-99;for(const b of beats){const x=uOf(b.y)*w;tx.fillStyle='#8B867E';tx.fillRect(Math.min(w-2,x),base+3,2,8);const s=String(b.y),tw=tx.measureText(s).width;const p=Math.max(0,Math.min(w-tw,x-tw/2));if(p>lx+12){tx.fillStyle='#B9B4AB';tx.fillText(s,p,base+16);lx=p+tw;}}
    const x=Math.max(10,Math.min(w-10,u*w));tx.fillStyle='#fff';tx.fillRect(x-1.5,2,3,base+4);tx.beginPath();tx.arc(x,base+4,11,0,6.2832);tx.fill();}
  function tick(t){if(!playing||!alive)return;const dt=Math.min(60,t-last);last=t;const u=uOf(year)+dt/(beats.length*4600);if(u>=1){year=Y1;stop();}else year=yOf(u);draw();if(playing)raf=requestAnimationFrame(tick);}
  const icon=p=>play.innerHTML=p?'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M7 3.5v17l14-8.5z"/></svg>';
  function start(){if(year>=Y1-.5)year=Y0;free=null;playing=true;last=performance.now();icon(1);play.setAttribute('aria-label','Pause');raf=requestAnimationFrame(tick);sync();}
  function stop(){playing=false;cancelAnimationFrame(raf);icon(0);play.setAttribute('aria-label','Play');}
  play.onclick=()=>playing?stop():start();
  const foll=root.querySelector('.follow');function sync(){if(foll)foll.hidden=!free;}
  if(foll)foll.onclick=()=>{free=null;sync();draw();};
  // scrub
  let sc=false;const scrub=e=>{const r=track.getBoundingClientRect();stop();year=Math.round(yOf((e.clientX-r.left)/r.width));draw();};
  track.addEventListener('pointerdown',e=>{sc=true;track.setPointerCapture(e.pointerId);scrub(e);});track.addEventListener('pointermove',e=>sc&&scrub(e));track.addEventListener('pointerup',()=>sc=false);track.addEventListener('pointercancel',()=>sc=false);
  track.addEventListener('keydown',e=>{const d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5,PageUp:25,PageDown:-25}[e.key];if(e.key==='Home')year=Y0;else if(e.key==='End')year=Y1;else if(d)year=Math.max(Y0,Math.min(Y1,year+d));else return;e.preventDefault();stop();draw();});
  // pan, pinch, tap
  const pts=new Map();let moved=0,pd=0;
  const nudge=(dx,dy)=>{if(!free)free={...cam};const m=1/k/R;free.lon-=dx*m/Math.max(.3,Math.cos(free.lat*R));free.lat=Math.max(-20,Math.min(75,free.lat+dy*m));sync();};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);moved=0;pd=0;});
  cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved<6&&pts.size===1)return;pts.set(e.pointerId,[e.clientX,e.clientY]);stop();
    if(pts.size===1)nudge(dx,dy);else{const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(!free)free={...cam};if(pd)free.span=Math.max(2.2,Math.min(80,free.span*pd/d));pd=d;nudge(dx/2,dy/2);}draw();});
  const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);pd=0;if(e.type==='pointerup'&&moved<8&&!pts.size)tap(e);};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();stop();if(!free)free={...cam};free.span=Math.max(2.2,Math.min(80,free.span*Math.exp(e.deltaY*.0012)));sync();draw();},{passive:false});
  function tap(e){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,bd=1e9;for(const h of hits){const d=Math.hypot(h[0]-x,h[1]-y);const s=d/Math.max(22,h[2]);if(d<Math.max(26,h[2]+6)&&s<bd){bd=s;best=h;}}if(best){stop();opts.onPlace(best[3],Math.round(year),best[4]);}}
  root.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>{const l=+b.dataset.line;only=only===l?0:l;root.querySelectorAll('[data-line]').forEach(c=>c.setAttribute('aria-pressed',String(+c.dataset.line===only)));draw();});
  const ro=new ResizeObserver(size);ro.observe(root);icon(0);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>alive&&draw());
  return{start,stop,destroy(){alive=false;stop();ro.disconnect();},go(y){stop();free=null;year=y;draw();}};
};
})();
