/* The story player: one scene at a time, forward and back. */
(function(){
'use strict';
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
const L='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',R='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
/* opts: next (story), wire(root), onClose(), onStory(slug), onSave(i,total), at */
window.StoryPlayer=function(root,s,o){
  const k=window.LOOK[s.slug],S=window.storyScenes(s),plain=window.storyScenes.plain;
  const scenes=[{k:'title'},...S,{k:'end'}],N=scenes.length,chaps=[];
  scenes.forEach((c,i)=>{if(c.k==='title'||c.k==='end'){if(c.k==='title')chaps.push([0,1]);return;}if(c.chap>chaps.length-1)chaps.push([i,0]);chaps[chaps.length-1][1]++;});chaps[chaps.length-1][1]++;
  if(document.fonts&&document.fonts.load)[k.f,o.next&&window.LOOK[o.next.slug].f].forEach(f=>{const n={lg:'400 60px "League Gothic"',bo:'800 60px Bodoni',bi:'620 60px "Bodoni It"',gl:'400 60px Gloock',ar:'820 60px Archivo'}[f];if(n)document.fonts.load(n).then(()=>cur&&!dead&&fit(cur)).catch(()=>{});});
  root.innerHTML=`<section class="pl f-${k.f}" style="--bg:${k.bg};--ink:${k.ink}" role="region" aria-label="${plain(s.title)}">
  <div class="pl-stage" aria-live="polite"></div>
  <header class="pl-top"><div class="pl-prog" aria-hidden="true">${chaps.map(c=>`<i style="flex:${c[1]}"><b></b></i>`).join('')}</div><p class="pl-name"><b>${s.title}</b><span></span></p><button class="pl-x" aria-label="Close the story">${X}</button></header>
  <footer class="pl-bar"><button class="pl-back" aria-label="Back">${L}</button><span class="pl-n"></span><button class="pl-next"><span>Next</span>${R}</button></footer></section>`;
  const $=q=>root.querySelector(q),pl=$('.pl'),stage=$('.pl-stage'),bars=[...root.querySelectorAll('.pl-prog b')],nm=$('.pl-name span'),cnt=$('.pl-n'),bk=$('.pl-back'),nx=$('.pl-next'),nt=$('.pl-next span');
  let i=-1,cur=null,stop=null,dead=false;
  const vis=n=>(k.v[n-1]||'');
  function art(c,n){return window.LOOK.art(s.slug,vis(n));}
  function make(c,n){
    const head=c.head?`<h2>${c.head}</h2>`:'';
    if(c.k==='title')return[window.LOOK.art(s.slug,'h'),`<h1 class="ttl f-${k.f}">${s.title}</h1><p class="sub">${s.sub}</p>`];
    if(c.k==='p')return[art(c,n),head+c.ps.map(x=>`<p>${x}</p>`).join('')];
    if(c.k==='t')return[art(c,n).replace('class="art','class="art dim')+`<div class="when"><b class="huge f-${k.f}" data-fit="3">${c.big}</b></div>`,head+c.ps.map(x=>`<p>${x}</p>`).join('')];
    if(c.k==='q')return[`<div class="art dim">${`<img class="soft" src="img/hero/${s.slug}-b.webp" alt="">`}</div>`,head+(c.lead?`<p class="lead">${c.lead}</p>`:'')+`<blockquote class="f-${k.f}" style="--ql:${plain(c.q).length}">${c.q}</blockquote>${c.by?`<p class="by">${c.by}</p>`:''}${c.tail?`<p class="lead tail">${c.tail}</p>`:''}`];
    if(c.k==='f')return[`<div class="art dim"><img class="soft" src="img/hero/${s.slug}-b.webp" alt=""></div><div class="sheetpic"><button data-scan="${c.id}" ${c.spots?`data-spots="${c.spots}"`:''} data-cap="${esc(c.capT||'')}" data-alt="${esc(c.alt||'')}"><img src="img/pic/${c.id}.webp" alt="${esc(c.alt||plain(c.cap))}"></button></div>`,head+`<p>${c.cap}</p><p><button class="look" data-scan="${c.id}" ${c.spots?`data-spots="${c.spots}"`:''} data-cap="${esc(c.capT||'')}" data-alt="${esc(c.alt||'')}">Look closer</button></p>`];
    if(c.k==='x')return[`<div class="art dim"><img class="soft" src="img/hero/${s.slug}-b.webp" alt=""></div>`,`<div class="xin">${head}${c.html}</div>`];
    const z=o.next;return[window.LOOK.art(z.slug,'h'),`<p class="kick">Next story</p><h1 class="ttl f-${window.LOOK[z.slug].f}" style="--ink:${window.LOOK[z.slug].ink}">${z.title}</h1><p class="sub">${z.card}</p><div class="row2"><a class="btn go" href="#/play/${z.slug}">${window.PLAYI||''}Start the story</a><a class="btn soft2" href="#/story/${s.slug}/more">Where this one comes from</a></div>`];
  }
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  /* text is made to fit, and the picture takes whatever room is left */
  function fit(l){
    const c=scenes[+l.dataset.i],t=l.querySelector('.txt');const W=stage.clientWidth,H=stage.clientHeight,small=H<520;if(H>W)return;l.style.setProperty('--al',Math.round(W*.42)+'px');
    if(c.k==='x'){fitRun(l);return;}
    if(c.k==='q'){const b=l.querySelector('blockquote'),n=+b.style.getPropertyValue('--ql')||60;let f=(small?.6:Math.min(1.12,Math.max(.86,W/1180)))*(n<60?84:n<110||b.querySelector('br')&&n<170?66:n<170?55:n<240?48:42);const cs=getComputedStyle(b),kk=parseFloat(cs.getPropertyValue('--k'))||1;f*=kk>.95?1.18:.92;b.style.fontSize=f+'px';let g=0;const used=()=>t.lastElementChild.getBoundingClientRect().bottom-t.firstElementChild.getBoundingClientRect().top;const vs=!!b.querySelector('br')&&!small;b.style.whiteSpace=vs?'nowrap':'';while((used()>H-(small?130:190)||vs&&b.scrollWidth>b.clientWidth+1)&&f>20&&g++<30){f*=.94;b.style.fontSize=f+'px';}return;}
    let f=small?17.5:Math.max(27,Math.min(33,W*.0248));const room=H-(small?128:182);t.style.setProperty('--fs',f+'px');const hi=()=>t.lastElementChild.getBoundingClientRect().bottom-t.firstElementChild.getBoundingClientRect().top;let g=0;while(hi()>room&&f>14&&g++<30){f-=.75;t.style.setProperty('--fs',f+'px');}
    l.querySelectorAll('.huge').forEach(b=>{const box=b.parentElement,bw=box.clientWidth*.84,bh=box.clientHeight*.6;let q=300;if(b.dataset.fit==='3'){const n=b.textContent.length;q=n<7?320:n<14?190:n<22?130:92;b.style.whiteSpace=n<16?'nowrap':'normal';b.style.maxWidth=bw+'px';}b.style.fontSize=q+'px';let j=0;while((b.scrollWidth>bw+1||b.offsetHeight>bh)&&q>26&&j++<60){q*=.95;b.style.fontSize=q+'px';}});
  }
  function fitRun(l){const x=l.querySelector('.xin');x.classList.remove('short');const a=x.firstElementChild,b=x.lastElementChild;if(a)x.classList.toggle('short',b.getBoundingClientRect().bottom-a.getBoundingClientRect().top<x.clientHeight-60);}
  function preload(n){const c=scenes[n];if(!c)return;const h=make(c,n)[0];(h.match(/(?:src|srcset)="([^"]+)"|url\(([^)]+)\)/g)||[]).forEach(m=>{const u=m.replace(/^(src|srcset)="|"$|^url\(|\)$/g,'');if(/hero\/[^/]+\.webp/.test(u)&&/<source/.test(h)&&!/-w\.webp/.test(u))return;new Image().src=u;});}
  function show(n,how){
    if(dead||n<0||n>=N)return;const c=scenes[n];if(stop){stop();stop=null;}i=n;
    const l=document.createElement('div');l.className='ly k-'+c.k+(c.run?' run-'+c.run:'')+(n===N-1?' last':'');l.dataset.i=n;const [a,t0]=make(c,n),t=t0.replace(/(\d) (?=(?:January|February|March|April|May|June|July|August|September|October|November|December)\b)/g,'$1\u00a0');l.innerHTML=a+`<div class="txt">${t}</div>`;
    stage.appendChild(l);const old=cur;cur=l;fit(l);o.wire(l);
    if(c.run&&s.run){stop=s.run(l)||null;const r=l.querySelector('.rn');if(r)l.querySelector('.rcap').addEventListener('click',e=>{sync();const b=e.target.closest('.rn,.rb'),m=/^(\d+) of (\d+)/.exec(l.querySelector('.rc').textContent);if(b&&m)window.tell('step',{story:s.slug,screen:i+1,step:+m[1],of:+m[2],back:b.classList.contains('rb')});});}
    if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>l.isConnected&&fit(l));l.querySelectorAll('.sheetpic img').forEach(m=>{const g=()=>{if(!l.isConnected||!m.naturalWidth)return;m.style.maxHeight=m.naturalHeight*4+'px';m.style.maxWidth='min(100%,'+m.naturalWidth*4+'px)';fit(l);};m.complete?g():m.onload=g;});
    if(old){l.classList.add('in');void l.offsetWidth;l.classList.add('on');old.setAttribute('aria-hidden','true');setTimeout(()=>old.remove(),still()?20:480);}else l.classList.add('on');
    sync();o.onSave(i,N);preload(i+1);window.tell('scene',{story:s.slug,screen:i+1,of:N,kind:c.k,how:how||'open',last:i===N-1});
  }
  const step=()=>{const r=cur&&cur.querySelector('.rn');return r?{r,b:cur.querySelector('.rb'),end:/again/.test(r.textContent),first:cur.querySelector('.rb').style.display==='none'}:null;};
  function sync(){const c=scenes[i];let ci=0;for(let j=0,a=0;j<chaps.length;j++){const len=chaps[j][1];const f=Math.max(0,Math.min(1,(i+1-a)/len));bars[j].style.transform=`scaleX(${f})`;if(f>0)ci=j;a+=len;}
    nm.innerHTML=c.chapName&&c.k!=='end'?plain(c.chapName):'';cnt.textContent=`${i+1} of ${N}`;bk.disabled=i===0;const e=i===N-1;nt.textContent=e?'All stories':'Next';pl.classList.toggle('at-end',e);pl.classList.toggle('at-x',c.k==='x');}
  function fwd(){const e=step();if(e&&!e.end){e.r.click();return;}if(i===N-1){location.hash='#/';return;}show(i+1,'fwd');}
  function rev(){const e=step();if(e&&!e.first){e.b.click();return;}if(i>0)show(i-1,'rev');}
  bk.onclick=rev;nx.onclick=fwd;$('.pl-x').onclick=()=>o.onClose();
  const key=e=>{if(document.querySelector('.viewer.on,.sheet.on'))return;if(e.key==='ArrowRight'){e.preventDefault();fwd();}else if(e.key==='ArrowLeft'){e.preventDefault();rev();}else if(e.key==='Escape')o.onClose();};addEventListener('keydown',key);
  /* tap the picture to go on, its left edge to go back; swipe works too */
  let sx=0,sy=0,st=0;stage.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;st=e.timeStamp;},{passive:true});
  let swiped=false;stage.addEventListener('pointerup',e=>{const dx=e.clientX-sx,dy=e.clientY-sy;swiped=Math.abs(dx)>54&&Math.abs(dx)>1.6*Math.abs(dy)&&e.timeStamp-st<900;if(swiped)dx<0?fwd():rev();},{passive:true});
  stage.addEventListener('click',e=>{if(swiped){swiped=false;e.preventDefault();e.stopPropagation();return;}if(e.target.closest('a,button,input,.xin,.rcap')||String(getSelection()))return;if(Math.hypot(e.clientX-sx,e.clientY-sy)>14)return;(e.clientX<innerWidth*.24?rev:fwd)();},true);
  let rt;const rz=()=>{clearTimeout(rt);rt=setTimeout(()=>cur&&fit(cur),90);};addEventListener('resize',rz);
  show(Math.max(0,Math.min(N-1,o.at||0)));
  return{go:show,fwd,rev,get i(){return i;},n:N,destroy(){dead=true;window.tell('leave',{story:s.slug});if(stop)stop();removeEventListener('keydown',key);removeEventListener('resize',rz);root.innerHTML='';}};
};
})();
