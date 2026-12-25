/* Full-screen scan viewer: pinch, drag, double-tap, and a guided tour of marked spots. */
(function(){
'use strict';
let V,stage,img,ring,cap,W,H,iw,ih,sc,tx,ty,spots,si,min,openEl;
function build(){
  V=document.createElement('div');V.className='viewer';V.setAttribute('role','dialog');V.setAttribute('aria-modal','true');V.setAttribute('aria-label','Scan viewer');
  V.innerHTML='<div class="vstage"><img alt=""><div class="vring"></div></div><button class="vx" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button><div class="vcap dark"></div>';
  document.body.appendChild(V);stage=V.querySelector('.vstage');img=V.querySelector('img');ring=V.querySelector('.vring');cap=V.querySelector('.vcap');
  V.querySelector('.vx').onclick=close;
  const pts=new Map();let pd=0,moved=0,lastTap=0;
  stage.addEventListener('pointerdown',e=>{stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);pd=0;moved=0;img.style.transition=ring.style.transition='';});
  stage.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===1){tx+=dx;ty+=dy;}else{const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),mx=(a[0][0]+a[1][0])/2,my=(a[0][1]+a[1][1])/2;if(pd)zoomAt(mx,my,d/pd);pd=d;tx+=dx/2;ty+=dy/2;}put();});
  const up=e=>{pts.delete(e.pointerId);pd=0;if(e.type==='pointerup'&&moved<8){const n=performance.now();if(n-lastTap<330){glide();sc>min*1.6?fit():zoomAt(e.clientX,e.clientY,2.6);put();lastTap=0;}else lastTap=n;}};
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  stage.addEventListener('wheel',e=>{e.preventDefault();img.style.transition='';zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.0015));put();},{passive:false});
  addEventListener('resize',()=>{if(V.classList.contains('on')){W=innerWidth;H=innerHeight;spots.length?go(si,1):(fit(),put());}});
  V.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='ArrowRight'&&spots.length)go(Math.min(spots.length-1,si+1));if(e.key==='ArrowLeft'&&spots.length)go(Math.max(0,si-1));if(e.key==='Tab'){const f=[...V.querySelectorAll('button')];const i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();}});
}
const glide=()=>{const t='transform .75s cubic-bezier(.3,.7,.2,1)';img.style.transition=matchMedia('(prefers-reduced-motion:reduce)').matches?'':t;};
function zoomAt(x,y,f){const n=Math.max(min*.8,Math.min(6,sc*f));tx=x-(x-tx)*(n/sc);ty=y-(y-ty)*(n/sc);sc=n;}
function fit(){const ch=cap.offsetHeight||0;const h=H-Math.min(ch*.75,H*.3);min=Math.min(W/iw,h/ih)*.97;sc=min;tx=(W-iw*sc)/2;ty=(h-ih*sc)/2;}
function put(){img.style.transform=`translate(${tx}px,${ty}px) scale(${sc})`;const s=spots[si]&&spots[si].r;if(s){ring.style.left=tx+s[0]*iw*sc-8+'px';ring.style.top=ty+s[1]*ih*sc-8+'px';ring.style.width=s[2]*iw*sc+16+'px';ring.style.height=s[3]*ih*sc+16+'px';}}
function go(i,quick){si=i;const s=spots[i];cap.innerHTML='';const p=document.createElement('p');p.innerHTML=s.t;cap.appendChild(p);
  if(spots.length>1){const r=document.createElement('div');r.className='row';r.innerHTML=`<button class="btn quiet" ${i?'':'disabled style="opacity:.35"'}>Back</button><button class="btn">${i<spots.length-1?'Next mark':'Start again'}</button><span class="data">${i+1} of ${spots.length}</span>`;const b=r.querySelectorAll('button');b[0].onclick=()=>i&&go(i-1);b[1].onclick=()=>go(i<spots.length-1?i+1:0);cap.appendChild(r);}
  if(!quick)glide();ring.style.opacity=0;const ch=cap.offsetHeight;const fh=H-ch*.8;min=Math.min(W/iw,fh/ih)*.97;
  if(s.r){const z=Math.min(W*.82/(s.r[2]*iw),fh*.5/(s.r[3]*ih),s.z||2.4);sc=Math.max(min,z);tx=W/2-(s.r[0]+s.r[2]/2)*iw*sc;ty=fh*.52-(s.r[1]+s.r[3]/2)*ih*sc;put();setTimeout(()=>{if(si===i)ring.style.opacity=1;},quick?0:560);}else{fit();put();}}
function close(){V.classList.remove('on');document.body.style.overflow='';if(openEl&&openEl.focus)openEl.focus();}
window.openScan=function(src,o){o=o||{};if(!V)build();openEl=document.activeElement;spots=o.spots||[];si=0;W=innerWidth;H=innerHeight;ring.style.opacity=0;cap.innerHTML='';img.style.transition='';img.alt=o.alt||'';V.classList.add('on');document.body.style.overflow='hidden';
  img.onload=()=>{iw=img.naturalWidth;ih=img.naturalHeight;if(spots.length)go(0,1);else{if(o.cap){const p=document.createElement('p');p.textContent=o.cap;cap.appendChild(p);}fit();put();}};img.src='';img.src=src;V.querySelector('.vx').focus();};
})();
