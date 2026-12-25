/* The magazine. It runs from the first touch to the last page with nothing else needed.
   Words and pictures are in reels.js. */
(function(){
'use strict';
const $=s=>document.querySelector(s),SVG='http://www.w3.org/2000/svg',KEY='lujean-place';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const store={get(){try{return +localStorage.getItem(KEY)||0;}catch(e){return 0;}},set(v){try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY);}catch(e){}}};
/* For sound. Nothing here makes a noise.
   'moment' events on document say what is happening; detail.type is one of:
     open {id}  the cover starts to turn, straight from her touch, so audio may start here
     turn {id,from,dir}  a page starts to turn      land {id}  it has arrived      line {id,line}  the words change on the same page
     pause {id,turned}   resume {id,turned}   end   cover        turned is true when it was the iPad being turned
   window.NARRATOR, if there is one, reads the page aloud. It needs three things:
     on        true while the voice is wanted
     say(m)    m is {id,line,lands,quiet,hold}. Start reading m.lands milliseconds from now, when the words are up.
               Return a promise that resolves when it is time to turn the page, and rejects if the voice cannot play.
     stop()    be quiet at once. Called before every new line, and when she stops, goes back or turns the iPad.
   While a voice is reading the page waits for it. With no voice, or if it fails, the clock in stay() turns the page. */
const tell=(type,more)=>{try{document.dispatchEvent(new CustomEvent('moment',{detail:Object.assign({type},more)}));}catch(e){}};
const NUM=['one','two','three','four','five','six','seven','eight','nine'];

/* ---------- one flat list of pages, and one of moments ---------- */
const PAGES=[],BEATS=[];
window.REELS.forEach((r,ri)=>{const n=window.REELS.slice(0,ri).filter(x=>x.card!==0&&!x.inter).length+1;
  if(r.card!==0){const p=Object.assign({lay:r.inter?'half':'open',c:'red',reel:ri,title:r.title,sub:r.sub,n:r.inter?0:n,btn:r.inter?'Start the second half':''},r.open);PAGES.push(p);
    BEATS.push({page:p,li:0,line:{h:r.title,t:r.sub},card:1,hold:!!r.inter,reel:ri});}
  r.pages.forEach(p=>{p.reel=ri;PAGES.push(p);p.lines.forEach((l,li)=>BEATS.push({page:p,li,line:l,hold:!!l.hold,reel:ri}));});});
PAGES.forEach((p,i)=>p.no=i+1);
BEATS.push({credits:1,reel:window.REELS.length-1});
/* ---------- the clock: how long a page stays up, for somebody reading it slowly ---------- */
let timers=[],token=0;
const words=t=>(String(t||'').replace(/<br>/g,' ').replace(/<[^>]+>/g,'').match(/\S+/g)||[]).length;
const later=(ms,fn)=>{const k=token;timers.push(setTimeout(()=>{if(k===token)fn();},ms));};
function hush(){token++;timers.forEach(clearTimeout);timers=[];const n=window.NARRATOR;if(n)try{n.stop();}catch(e){}}
/* time to find the words, time for each word on the page, and more where there is an old paper to read or a map to follow */
function stay(b){const p=b.page,l=b.line;let n=words([l.pre,l.big,l.post,l.h,l.t,l.q].filter(Boolean).join(' '));
  if(b.li===0){n+=words(p.cap);[...(p.lay==='row'?p.cuts:[]),...(p.pics||[]),...(p.faces||[])].forEach(c=>n+=words(c[1]));}
  const more=/^(clip|band)$/.test(p.lay)&&!p.ink?4000:/^(map|storm|world)$/.test(p.lay)?3000:0;
  return Math.max(b.card?7000:8000,4000+n*550+more);}

/* let the narrator turn the page. False when there is nobody to read it */
function aloud(id,line,lands,quiet,hold,next){const n=window.NARRATOR;if(!n||!n.on)return false;let p;try{p=n.say({id,line,lands,quiet,hold});}catch(e){}if(!p||!p.then)return false;
  const k=token;let gone=false;const go=()=>{if(gone||k!==token)return;gone=true;next();};p.then(go,()=>{if(k===token)later(quiet,go);});later(lands+120000,go);return true;}

/* ---------- sizes: --u is one pixel of the 1180 by 820 design ---------- */
let W=0,H=0,U=1,M=44,bar=96;
function measure(){if(innerHeight>innerWidth)return;W=innerWidth;H=innerHeight;const phone=H<500;U=Math.min(W/1180,H/820);if(phone)U=Math.max(U,.5);
  document.body.classList.toggle('phone',phone);document.documentElement.style.setProperty('--u',U.toFixed(4)+'px');bar=$('.bar').offsetHeight||bar;M=parseFloat(getComputedStyle($('.bar')).paddingLeft)||44*U;}

/* ---------- building a page ---------- */
const D=window.DIM,SHAPE=n=>{const d=D[n]||[4,3];return d[0]/d[1];};
const pic=(n,c,alt,at)=>`<img class="${c||''}" src="img/${n}.webp" alt="${(alt||'').replace(/"/g,'&quot;')}" draggable="false"${at?` style="object-position:${at[0]*100}% ${at[1]*100}%"`:''}>`;
const cap=t=>t?`<p class="cap">${t}</p>`:'';
/* the strip the buttons sit on: black under figures and full photographs, the page's own color otherwise */
const foot=p=>p.b||(/^(cut|wide|row|full|storm)$/.test(p.lay)||p.cut||p.cuts?'black':p.lay==='open'&&p.wall?'black':p.c);
function build(p){
  const g=el('section',`pg l-${p.lay} c-${p.c} s-${p.side||'r'} f-${foot(p)}${p.cap?' capped':''}${p.d?' d-'+p.d:''}${p.bg?' bg-'+p.bg:''}${p.poem?' poem':''}${p.ink?' inked':''}${p.square?' square':''}${p.tan?' tan':''}${p.two?' two':''}${p.panels?' panels':''}${p.lay==='open'&&p.cuts&&p.cuts.length===2?' duo':''}`);
  g.style.setProperty('--fw',p.fw||.5);const at=p.at||[.5,.4];if(p.bw)g.style.setProperty('--bw',p.bw);if(p.pw)g.style.setProperty('--pw',p.pw*100+'%');
  let a='';const deco=p.bg?`<i class="deco ${p.bg}"></i>`:'';const L=p.lay;
  if(L==='full'||L==='split')a=`<div class="ph"><div class="kb" style="transform-origin:${at.map(v=>v*100+'%').join(' ')}">${pic(p.pic,'ps',p.cap||p.alt,at)}</div></div>${cap(p.cap)}`;
  else if(L==='cut'||(L==='big'&&p.cut))a=`<div class="fg">${deco}${pic(p.cut,'fig',p.cap||p.alt)}</div>${cap(p.cap)}`;
  else if(L==='wide')a=`<div class="fg">${deco}${pic(p.cut,'fig',p.cap||p.alt)}</div>${cap(p.cap)}`;
  else if(L==='row')a=`${deco}<div class="line">${p.cuts.map(c=>`<figure data-n="${c[0]}">${pic(c[0],'',c[1])}<figcaption>${c[1]}</figcaption></figure>`).join('')}</div>`;
  else if(L==='plate')a=`<div class="plates">${p.pics.map(c=>`<figure data-n="${c[0]}">${pic(c[0],'',c[1])}<figcaption>${c[1]}</figcaption></figure>`).join('')}</div>`;
  else if(L==='clip'||L==='band')a=`<div class="paper"><div class="cw" data-n="${p.pic}">${pic(p.pic,'',p.cap||p.alt)}${(p.nums||[]).map((y,i)=>`<b class="num" style="top:${y*100}%;animation-delay:${2.4+i*.85}s">${i+1}</b>`).join('')}</div></div>${cap(p.cap)}`;
  else if(L==='map'||L==='storm')a='<div class="chart"></div>';
  else if(L==='world')a='<div class="chart globe"></div>';
  else if(L==='faces')a=`<div class="crowd">${p.faces.map((f,i)=>`<figure data-n="${f[0]}" style="animation-delay:${(.35+i*.13).toFixed(2)}s">${pic(f[0],'',f[1])}${f[1]?`<figcaption>${f[1]}</figcaption>`:''}</figure>`).join('')}</div>`;
  else if(L==='say')a=(p.ring?'<i class="deco ring"></i>':'')+(p.inks?`<div class="inks">${p.inks.map(n=>pic(n,'','')).join('')}</div>`:'');
  else if(L==='big')a=deco;
  else if(L==='open'||L==='half'){
    if(p.cut)a=`<div class="fg">${deco}${pic(p.cut,'fig',p.alt)}</div>`;
    else if(p.cuts)a=`${deco}<div class="line">${p.cuts.map(n=>`<figure data-n="${n}">${pic(n,'','')}</figure>`).join('')}</div>`;
    else if(p.pic)a=`<div class="ph"><div class="kb">${pic(p.pic,'ps',p.alt,p.at)}</div></div>`;
    else if(p.wall)a=`<div class="wall">${p.wall.map(n=>pic(n,'','')).join('')}</div>`;
    else if(p.ink)a=`<div class="inkbig">${pic(p.ink,'',p.alt)}</div>`;
    else if(L==='half')a='<b class="half" aria-hidden="true">½</b>';}
  g.innerHTML=`<div class="z">${a}<div class="txt"><div class="in"></div></div></div><div class="shade"></div>`;
  return{p,el:g,in:g.querySelector('.in'),txt:g.querySelector('.txt'),li:-1,map:null};
}
/* pictures whose size depends on the page */
function arrange(o){const p=o.p,g=o.el,z=g.querySelector('.z'),zw=z.clientWidth,zh=z.clientHeight,m=M,capH=46*U,set=(f,w,h)=>{const i=f.querySelector('img');i.style.width=w.toFixed(1)+'px';i.style.height=h.toFixed(1)+'px';f.style.width=w.toFixed(1)+'px';};
  /* a cut-out figure stands on the strip and against the edge of the page, with its circle and its name centered on it */
  const fig=g.querySelector('.fig');
  if(fig){const fg=fig.parentNode,s=SHAPE(p.cut),wide=p.lay==='wide',bh=fg.clientHeight;let bw=fg.clientWidth;const h=Math.min(bh*(wide?1:.97),(p.snug?zw:bw)/s),w=h*s;if(p.snug){g.style.setProperty('--fw',(w/zw).toFixed(4));bw=w;}
    const x=wide||p.mid?(bw-w)/2:p.side==='l'?0:bw-w,sun=fg.querySelector('.sun');Object.assign(fig.style,{left:x+'px',width:w+'px',height:h+'px'});if(sun)sun.style.left=x+w/2+'px';
    const c=g.querySelector('.cap');if(c&&!wide){const k=(p.side==='l'?0:zw-bw)+x+w/2;c.style.paddingLeft=Math.max(0,2*k-zw)+'px';c.style.paddingRight=Math.max(0,zw-2*k)+'px';}}
  const line=g.querySelector('.line');
  if(line){const fs=[...line.children],sh=fs.map(f=>SHAPE(f.dataset.n)),lap=p.lay==='open'?.06:0,sum=sh.reduce((a,b)=>a+b)-lap*2,duo=g.classList.contains('duo'),room=duo?zw*.57:p.lay==='open'?zw+2:zw-(p.edge?0:m*1.2),cH=p.lay==='row'?capH:0;const h=Math.min((zh-cH)*(duo?.86:p.lay==='open'?.62:.56),room/sum);if(duo){g.style.setProperty('--fw',(h*sum/zw).toFixed(4));const sun=g.querySelector('.sun');if(sun)sun.style.left=zw-h*sum/2+'px';}fs.forEach((f,i)=>{set(f,h*sh[i],h);if(i&&lap)f.style.marginLeft=-h*lap+'px';});g.style.setProperty('--art',(h+cH)+'px');}
  const pl=g.querySelector('.plates');
  if(pl){const fs=[...pl.children],sh=fs.map(f=>p.square?.86:SHAPE(f.dataset.n)),n=fs.length,gap=26*U,box=(x,y,w,h)=>Object.assign(pl.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});let T={};
    if(n===1){const s=sh[0];const mw=zw*(s>1.1?.56:.47)-m,mh=zh-m*1.2-capH-m;const w=Math.min(mw,mh*s),h=w/s;set(fs[0],w,h);const x=p.side==='l'?zw-m-w:m,y=Math.max(m*.8,(zh-h-capH)/2);box(x,y,w,h+capH);T=p.side==='l'?{left:m,right:zw-x+m,top:m,bottom:m*.6}:{left:x+w+m*1.1,right:m,top:m,bottom:m*.6};}
    else if(n===2&&sh[0]+sh[1]<1.9){const h=Math.min(zh-2*m-capH,(zw*.62-m-gap)/(sh[0]+sh[1])),w=h*(sh[0]+sh[1])+gap,y=(zh-h-capH)/2;fs.forEach((f,i)=>set(f,h*sh[i],h));box(m,y,w+1,h+capH);T={left:m+w+m*1.1,right:m*.8,top:y-8*U,bottom:12*U};}
    else{const sum=sh.reduce((a,b)=>a+b),h=Math.min(zh*(n>2?.48:.52),(zw-2*m-gap*(n>2?1.8:1)*(n-1))/sum);if(n>2)pl.style.gap=Math.min(100*U,(zw-2*m-h*sum)/(n-1))+'px';fs.forEach((f,i)=>set(f,h*sh[i],h));box(m,m,zw-2*m,h+capH);T={left:m,right:m,top:m+h+capH+28*U,bottom:12*U};}
    for(const k in T)o.txt.style[k]=T[k]+'px';}
  const cw=g.querySelector('.cw');
  if(cw){const s=SHAPE(p.pic),ch=p.cap?capH:0;let w,h,y;const pp=g.querySelector('.paper');
    if(p.lay==='band'){const mh=zh*(p.ink?.4:.5),mw=p.ink?zw-2*m:zw;w=Math.min(mw,mh*s);h=w/s;if(!p.ink&&w>zw*.86){w=zw;h=Math.min(mh,w/s);}y=p.ink?m*1.2:0;Object.assign(pp.style,{left:(p.ink?m:0)+'px',top:y+'px',width:w+'px',height:h+'px'});o.txt.style.top=y+h+ch+(p.ink?40:20)*U+'px';g.style.setProperty('--art',(y+h)+'px');}
    else{const bw=zw*.48,bh=zh-ch;w=bw;h=w/s;const vis=Math.min(h,bh);y=h<bh-30*U?Math.max(0,(bh-h)/2):0;if(h<bh*.97&&h>bh*.88){y=0;}Object.assign(pp.style,{left:p.side!=='l'?'0':zw-bw+'px',top:y+'px',width:w+'px',height:vis+'px'});o.slack=h-vis;o.vis=vis;o.cwh=h;g.style.setProperty('--art',(y+vis)+'px');}
    cw.style.width=w+'px';cw.style.height=w/s+'px';}
  const cr=g.querySelector('.crowd');
  if(cr&&p.faces.length>4&&!p.faces.some(f=>f[1])){const s=zw/p.faces.length;cr.classList.add('strip');cr.style.gridTemplateColumns=`repeat(${p.faces.length},${s}px)`;[...cr.children].forEach(f=>{f.style.width=s+'px';f.querySelector('img').style.cssText=`width:${s+.5}px;height:${s}px`;});g.style.setProperty('--art',s+'px');}
  else if(cr){const n=p.faces.length,nm=p.faces.some(f=>f[1])?44*U:0,gap=18*U,aw=zw-2*m,ah=zh*(n>4?.62:.6);let best=[0,1];for(let r=1;r<=2;r++){const c=Math.ceil(n/r),s=Math.min((aw-gap*(c-1))/c,(ah-r*nm-gap*(r-1))/r,(n<3?400:300)*U);const k=n%c?s*.88:s;if(k>best[0])best=[k,c,s];}const [,c,s]=best;const r=Math.ceil(n/c);cr.style.gridTemplateColumns=`repeat(${c*2},${(s+gap)/2}px)`;[...cr.children].forEach((f,i)=>{f.style.width=s+'px';f.querySelector('img').style.cssText=`width:${s}px;height:${s}px`;f.style.gridColumn=i%c===0&&i+c>n&&n%c?`${1+(c-n%c)} / span 2`:'span 2';});const h=r*(s+nm)+gap*(r-1);g.style.setProperty('--art',(h+(nm?0:m*.5))+'px');}
}
/* the words */
function print(o,l,li){const p=o.p;let h='';
  if(p.lay==='open')h=`<p class="k">Part ${NUM[p.n-1]}</p><h1 class="h">${p.title}</h1><p class="t">${p.sub}</p>`;
  else if(p.lay==='half')h=`<h1 class="h">${p.title}</h1><p class="t">${p.sub}</p><button class="go">${p.btn}</button>`;
  else if(l.big)h=`${l.pre?`<p class="pre">${l.pre}</p>`:''}<p class="bg" aria-label="${l.big}">${l.two||l.big}</p>${l.post?`<p class="pre post">${l.post}</p>`:''}`;
  else h=(l.h?`<h2 class="h${l.q?' qt':''}">${l.h}</h2>`:'')+(l.t?`<p class="t">${l.t}</p>`:'')+(l.q?`<p class="q">${l.q}</p>`:'');
  o.in.innerHTML=h;o.li=li;fit(o);}
/* what the picture does while a line is up */
function act(o,l,li){const p=o.p,cw=o.el.querySelector('.cw');
  if(cw){cw.querySelectorAll('mark').forEach(m=>m.remove());(l.mark||[]).forEach((m,i)=>{const e=el('mark');e.style.cssText=`left:${m[0]*100}%;top:${m[1]*100}%;width:${m[2]*100}%;height:${m[3]*100}%;animation-delay:${1.3+i*.7}s`;cw.append(e);});
    if(o.slack>1){const f=l.f!=null?l.f:p.f||0;cw.style.transform=`translateY(${(-Math.max(0,Math.min(o.slack,f*o.cwh-o.vis/2))).toFixed(1)}px)`;}}
  const ps=o.el.querySelector('.ps');if(ps){const z=l.z;ps.style.transformOrigin=z?`${z[0]*100}% ${z[1]*100}%`:'';ps.style.transform=z?`scale(${z[2]})`:'';}
  if(p.turns)o.el.querySelectorAll('.plates figure').forEach((f,i)=>f.classList.toggle('off',i>li));
  if(o.map&&l.stop!=null)o.map.go(l.stop);
  if(l.to)fly(o,l.to);}

/* the largest headline that fits its place, with lines of even length */
function fit(o){const T=o.txt,I=o.in,h=I.querySelector('.h'),b=I.querySelector('.bg'),cs=getComputedStyle(o.el);const num=v=>parseFloat(cs.getPropertyValue(v));
  if(b){const pre=[...I.querySelectorAll('.pre')],w=T.clientWidth,H0=T.clientHeight;let ps=66*U;const desc=/[gjpqy,]/.test(b.textContent)?.2:0;b.style.paddingBottom='';for(;ps>60*U;ps-=2*U){pre.forEach(e=>e.style.fontSize=ps+'px');if(pre.reduce((a,e)=>a+e.offsetHeight,0)<H0*.5)break;}
    const used=pre.reduce((a,e)=>a+e.offsetHeight,0)+(pre.length)*30*U,room=H0-used;let fs=Math.min(room/(.74+desc),560*U);b.style.fontStretch='62%';b.style.fontSize=fs+'px';const wd=()=>{b.style.width='max-content';const x=b.offsetWidth;b.style.width='';return x;};let x=wd();if(x>w){fs*=w/x*.995;b.style.fontSize=fs+'px';}
    let st=62;while(st<125){b.style.fontStretch=st+3+'%';if(wd()>w)break;st+=3;}b.style.fontStretch=st+'%';b.style.paddingBottom=desc*fs+'px';return;}
  if(!h)return;h.style.maxWidth='';h.classList.remove('read');I.style.setProperty('--tz',1);let lo=63*U,hi=(num('--hm')||110)*U;
  const ok=()=>I.offsetHeight<=T.clientHeight+.5&&h.scrollWidth<=h.clientWidth+1;
  const go=()=>{let a=lo,c=hi;h.style.fontSize=c+'px';if(ok())return true;for(let i=0;i<11;i++){const m=(a+c)/2;h.style.fontSize=m+'px';ok()?a=m:c=m;}h.style.fontSize=Math.max(lo,a*.985)+'px';return ok();};
  /* condensed type is only for big headlines: a long line that will not fit at that size is set in the reading type */
  if(!go()){let good=false;for(const t of [.95,.9]){I.style.setProperty('--tz',t);if(good=go())break;}
    if(!good){h.classList.add('read');lo=36*U;hi=62*U;for(const t of [1,.95,.9]){I.style.setProperty('--tz',t);if(good=go())break;}}o.tight=!good;}else o.tight=false;
  const hh=h.offsetHeight;let a=h.clientWidth*.5,c=h.clientWidth;if(h.offsetHeight>parseFloat(getComputedStyle(h).fontSize)*1.3){for(let i=0;i<9;i++){const m=(a+c)/2;h.style.maxWidth=m+'px';h.offsetHeight<=hh&&h.scrollWidth<=h.clientWidth+1?c=m:a=m;}h.style.maxWidth=Math.ceil(c)+2+'px';}}

/* ---------- maps ---------- */
const INKS={blue:{bg:'#0A2A70',land:'#143F9E',line:'#4C78D6',state:'#DDE7FF',way:'#7D9FE8'},red:{bg:'#6E0A05',land:'#9C100A',line:'#DB5C55',state:'#FFEFEE',way:'#FFA8A2'},green:{bg:'#063A26',land:'#0C5B3D',line:'#4C9A7B',state:'#ECF8F2',way:'#7DBBA0'},black:{bg:'#141110',land:'#1D1C22',line:'#4A4955',state:'#C4C3CF',way:'#7C7B88'}};
function chart(o,li){const p=o.p,box=o.el.querySelector('.chart');if(!box)return;
  if(p.lay==='world'){drawWorld(o,box);return;}
  const storm=p.lay==='storm',pal=Object.assign({gold:'#FFC61A',town:'#fff',soft:'#FFE08A',wood:storm?'#E8D2AE':'#FFE3AE',big:1.22,mx:storm?1.34:.72,mf:storm?.24:0,ms:storm?1.35:1.25},INKS[p.c]||INKS.blue);
  o.map=window.RouteMap(box,{cy:storm?.84:.52,cx:storm?.37:.5,ar:storm?1.7:2.75,clear:storm?[.52,.62]:null,pal});
  const l=p.lines[li],to=l.stop!=null?l.stop:p.stop,from=p.from!=null&&!li?p.from:to;o.map.go(from,true);if(from!==to)setTimeout(()=>{if(o.map)o.map.go(to);},950);}
/* the world, with a line drawn from home */
function drawWorld(o,box){const M=window.WORLD,s=document.createElementNS(SVG,'svg');s.setAttribute('class','world');s.setAttribute('viewBox','90 76 1010 398');s.setAttribute('preserveAspectRatio','xMidYMin slice');
  s.innerHTML=`<path class="land" d="${M.land}"/>`+['germany','hongkong'].map(k=>`<path class="arc" data-k="${k}" pathLength="1" d="${M.arcs[k]}"/>`).join('')+[['sweetwater','Sweetwater',0,48],['germany','Germany',0,48],['hongkong','Hong Kong',-46,48]].map(([k,t,dx,dy])=>`<g data-p="${k}" ${k==='sweetwater'?'':'opacity="0"'} style="transition:opacity .8s ${k==='sweetwater'?0:3.4}s"><circle cx="${M.pts[k][0]}" cy="${M.pts[k][1]}" r="9"/><text x="${M.pts[k][0]+dx}" y="${M.pts[k][1]+dy}">${t}</text></g>`).join('');box.append(s);o.svg=s;}
function fly(o,k){const s=o.svg;if(!s)return;setTimeout(()=>{if(k==='hongkong'){s.querySelector('[data-k=germany]').classList.add('done');const g=s.querySelector('[data-p=germany]');g.style.transition='none';g.setAttribute('opacity',1);}
  s.querySelector(`[data-k=${k}]`).classList.add('on');s.querySelector(`[data-p=${k}]`).setAttribute('opacity',1);},900);}

/* ---------- turning the page ---------- */
const book=$('#book');let cur=null;
const drop=o=>{if(!o)return;if(o.map)o.map.destroy();o.map=null;o.el.remove();};
function lay(o,l,li){book.append(o.el);arrange(o);print(o,l,li);chart(o,li);act(o,l,li);}
function turn(p,l,li,dir){const old=cur,o=build(p);cur=o;[...book.children].forEach(e=>{if(!old||e!==old.el)e.remove();});lay(o,l,li);
  const land=()=>{if(cur===o&&!upright)tell('land',{id:p.id});},f=foot(p);stage.dataset.f=f;const up=p.up&&dir>0||old&&old.p.up&&dir<0;
  $('#folio').innerHTML=p.lay==='open'||p.lay==='half'?'':`<span>${window.REELS[p.reel].title}</span><b>${p.no}</b>`;
  if(!old){setTimeout(land,950);return;}
  tell('turn',{id:p.id,from:old.p.id,dir});
  o.el.classList.add(calm?'melt':up?(dir<0?'from-b':'from-t'):dir<0?'from-l':'from-r');void o.el.offsetHeight;
  o.el.classList.add('go-in');if(!calm)old.el.classList.add(up?(dir<0?'to-t':'to-b'):dir<0?'to-r':'to-l');
  setTimeout(()=>{o.el.classList.remove('from-r','from-l','from-t','from-b','melt','go-in');drop(old);land();},calm?650:880);}
/* put the page up again when the size of the screen has changed */
function again(){if(!cur||stage.hidden)return;const {p,li}=cur;measure();drop(cur);cur=null;const o=build(p);cur=o;book.replaceChildren();const l=p.lines?p.lines[Math.max(0,li)]:{};lay(o,l,Math.max(0,li));}

/* ---------- running it ---------- */
let at=0,said=-1,state='front';           // front, opening, play, hold, pause, end
const stage=$('#stage'),pauseB=$('#pause'),credits=$('#credits'),along=$('#along');
function mode(m){state=m;stage.classList.toggle('stopped',m==='pause');stage.classList.toggle('waiting',m==='hold');stage.classList.toggle('ended',m==='end');pauseB.textContent=m==='pause'?'Keep going':'Stop here a while';}
function show(i){
  hush();const was=at;at=Math.max(0,Math.min(BEATS.length-1,i));said=-1;const b=BEATS[at];store.set(b.credits?0:at);mode(b.hold?'hold':'play');stage.classList.toggle('mid',!!(b.page&&b.page.lay==='half'));
  along.style.setProperty('--p',(at/(BEATS.length-1)).toFixed(4));
  credits.hidden=!b.credits;stage.classList.toggle('rolling',!!b.credits);if(b.credits)return roll();
  const fresh=!cur||cur.p!==b.page,o=cur;
  if(fresh)turn(b.page,b.line,b.li,at<was?-1:1);
  else if(cur.li!==b.li){tell('line',{id:b.page.id,line:b.li});o.in.classList.add('out');act(o,b.line,b.li);later(300,()=>{print(o,b.line,b.li);o.in.classList.remove('out');});}
  else o.in.classList.remove('out');
  ahead(at+1);
  const lands=fresh?760:cur.li!==b.li?420:60,next=()=>{said=at;if(!b.hold)show(at+1);};
  if(!aloud(b.page.id,b.li,lands,stay(b),!!b.hold,next))later(lands+stay(b),next);
}
function ahead(i){const seen=new Set();for(let k=i;k<Math.min(i+4,BEATS.length);k++){const p=BEATS[k].page;if(!p)continue;[p.pic,p.cut,p.ink,...(p.cuts||[]),...(p.pics||[]),...(p.faces||[]),...(p.wall||[]),...(p.inks||[])].forEach(n=>{n=Array.isArray(n)?n[0]:n;if(typeof n==='string'&&!seen.has(n)){seen.add(n);const m=new Image();m.src=`img/${n}.webp`;}});}}
function pause(){hush();if(cur){cur.in.classList.remove('out');const b=BEATS[at];if(b.line&&cur.p===b.page&&cur.li!==b.li)print(cur,b.line,b.li);}mode('pause');tell('pause',{id:here()});}
function resume(){tell('resume',{id:here()});show(at);}
const here=()=>state==='end'?LAST.id:BEATS[at].page?BEATS[at].page.id:'credits';
let rolled=0;
function roll(from){rolled=from||0;if(!rolled)tell('land',{id:'credits'});const r=credits.querySelector('.roll');stage.dataset.f='black';$('#folio').innerHTML='';
  r.innerHTML='<h2>In order of appearance</h2><dl>'+window.CAST.map(c=>`<dt>${c[1]}</dt><dd>${c[0]}</dd>`).join('')+'</dl><p class="made">From the family tree Sheryl built, the photographs in it, and the five typed pages Fate left.</p>';
  r.style.transition='none';r.style.transform='none';
  if(calm){ // with Reduce Motion on, turn the credits a page at a time instead of rolling them
    const V=credits.clientHeight,top=V*.1-r.offsetTop,room=V*.72,bs=[...r.querySelectorAll('h2,dt,.made')].map(e=>{const l=e.tagName==='DT'?e.nextElementSibling:e;return{e,l,y:e.offsetTop,b:l.offsetTop+l.offsetHeight};});let i=rolled;
    const page=()=>{if(i>=bs.length){theEnd();return;}const s=rolled=i,y=bs[i].y;do i++;while(i<bs.length&&bs[i].b-y<=room);
      bs.forEach((b,k)=>{b.e.style.visibility=b.l.style.visibility=k>=s&&k<i?'':'hidden';});r.style.transform=`translateY(${(top-y).toFixed(1)}px)`;later(Math.max(6000,(i-s)*2800),page);};
    page();return;}
  const far=r.offsetHeight+40,ms=(far-rolled)/62*1000;r.style.transform=`translateY(${-rolled}px)`;void r.offsetHeight;
  later(60,()=>{r.style.transition=`transform ${ms}ms linear`;r.style.transform=`translateY(${-far}px)`;});later(ms+300,theEnd);}
const LAST={id:'the-end',lay:'half',c:'yellow',cut:'c-baby',bg:'sun',d:'white',fw:.5,side:'r',alt:'LuJean as a baby',title:'The End',sub:'You can read it again any time you like.',btn:'Read it again'};
function theEnd(){hush();mode('end');stage.classList.remove('rolling','mid');store.set(0);credits.hidden=true;tell('end');turn(LAST,{},0,1);$('#folio').innerHTML='';aloud(LAST.id,0,760,0,true,()=>{});}
function wake(){if(navigator.wakeLock)navigator.wakeLock.request('screen').catch(()=>{});}

const front=$('#front');
function open(from){
  if(state!=='front')return;state='opening';wake();tell('open',{id:BEATS[from].page?BEATS[from].page.id:'credits'});
  stage.hidden=false;credits.hidden=true;measure();drop(cur);cur=null;book.replaceChildren();
  at=from;show(from);state='opening';
  /* the cover turns like any other page */
  front.classList.add('in');
  setTimeout(()=>{if(state==='opening')state=BEATS[at].hold?'hold':'play';document.body.classList.remove('front');front.hidden=true;},950);}
function lobby(){hush();tell('cover');mode('front');state='front';stage.hidden=true;drop(cur);cur=null;front.hidden=false;document.body.classList.add('front');greet();setTimeout(()=>front.classList.remove('in'),30);}
function greet(){const p=store.get(),on=p>1&&p<BEATS.length-1;$('#startT').textContent=on?'Keep going where you left off':'Touch anywhere to start';$('#again').hidden=!on;front.classList.toggle('back',on);}

front.addEventListener('click',e=>{if(e.target.closest('#again')){store.set(0);open(0);return;}open(store.get()>1&&store.get()<BEATS.length-1?store.get():0);});
stage.addEventListener('click',e=>{if(state==='opening')return;const t=e.target.closest('button');
  if(state==='end'){lobby();return;}
  if(t&&t.id==='back'){at>0?show(at-1):lobby();return;}
  if(t&&t.id==='next'){at>=BEATS.length-1?theEnd():show(at+1);return;}
  if(!t&&e.target.closest('.bar'))return;
  if(state==='pause')resume();else if(state==='hold')show(at+1);else if(BEATS[at].credits)return;else pause();});
document.addEventListener('keydown',e=>{if(upright)return;if(e.target.closest&&e.target.closest('button'))return;if(e.key===' '||e.key==='Enter'){e.preventDefault();state==='front'?$('#start').click():stage.click();}else if(e.key==='ArrowRight'&&state!=='front')$('#next').click();else if(e.key==='ArrowLeft'&&state!=='front')$('#back').click();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(upright)return;if((state==='play')&&!BEATS[at].credits)pause();}else if(state!=='front')wake();});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(upright)return;measure();again();},160);});

/* ---------- the magazine is read sideways. Held upright it stops, and a page asks her to turn the iPad.
   Turned back, it goes on from the start of the line it was on; there is nothing to touch. ---------- */
const sideways=matchMedia('(orientation:landscape)');let upright=false,held=false;
function tilt(){const up=!sideways.matches;if(up===upright)return;upright=up;document.body.classList.toggle('upright',up);front.inert=stage.inert=up;
  if(up){held=false;if(state==='front')return;if(state==='opening')mode(BEATS[at].hold?'hold':'play');if(cur&&cur.map){cur.map.destroy();cur.map=null;}if(state==='pause')return;
    held=true;if(BEATS[at].credits&&state==='play'&&!calm){const r=credits.querySelector('.roll');rolled=Math.max(0,-new DOMMatrix(getComputedStyle(r).transform).m42);r.style.transition='none';r.style.transform=`translateY(${-rolled}px)`;}
    const done=said;hush();said=done;tell('pause',{id:here(),turned:true});return;}
  measure();if(state==='front'){greet();return;}
  if(held&&document.hidden){mode('pause');held=false;}
  again();if(!held||state==='end')return;held=false;
  tell('resume',{id:here(),turned:true});if(BEATS[at].credits)roll(rolled);else if(state==='play'||said!==at)show(at);}
sideways.addEventListener?sideways.addEventListener('change',tilt):sideways.addListener(tilt);

if(document.fonts&&document.fonts.load)document.fonts.load('40px gloock').catch(()=>{});
measure();greet();tilt();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(cur)again();});
if('serviceWorker'in navigator&&!/nosw/.test(location.search)&&location.protocol!=='file:')navigator.serviceWorker.register('../sw.js').catch(()=>{});
window.SHOW={show,open,lobby,theEnd,pause,resume,stay,BEATS,PAGES,get at(){return at;},get state(){return state;}};
})();
