/* Router and pages */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const view=$('#view'),P=window.PED,A=Object.values(P),S=window.STORIES,LOOK=window.LOOK;
const esc=s=>String(s==null?'':s).replace(/"([^"]{1,40})"/g,'\u201c$1\u201d').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LN={4:'Stone',5:'LaRue',6:'Purvis',7:'Berkley'},LC={4:'var(--l4)',5:'var(--l5)',6:'var(--l6)',7:'var(--l7)',0:'var(--l0)'};
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
const BACK='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const PLAY=window.PLAYI='<svg viewBox="0 0 17 20" aria-hidden="true"><path d="M0 0L17 10L0 20Z"/></svg>';
const store={get(k,d){try{return JSON.parse(localStorage.getItem('memoranda.'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('memoranda.'+k,JSON.stringify(v));}catch(e){}}};
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const bySlug=s=>S.find(x=>x.slug===s),plain=window.storyScenes.plain;
/* exact age when both dates are full, otherwise 0 */
const MON='JanFebMarAprMayJunJulAugSepOctNovDec',full=s=>{const m=/^(\d{1,2}) ([A-Z][a-z]{2})[a-z]* (\d{4})$/.exec((s||'').trim());return m&&MON.indexOf(m[2])>=0?[+m[3],MON.indexOf(m[2])/3,+m[1]]:null;};
const exact=(a,b)=>{const x=full(a),y=full(b);return x&&y?y[0]-x[0]-(y[1]<x[1]||(y[1]===x[1]&&y[2]<x[2])?1:0):0;};let leave=null;

/* how a numbered ancestor is related to Sheryl */
function relation(n){if(n===1)return'you';const g=31-Math.clz32(n),m=n%2;if(g===1)return m?'your mother':'your father';if(g===2)return'your '+(m?'grandmother':'grandfather');const greats=g-2;return'your '+(greats===1?'great-':greats+' times great-')+(m?'grandmother':'grandfather');}
const cap=s=>s[0].toUpperCase()+s.slice(1),relShort=n=>cap(relation(n).replace(/^your /,''));
const initials=nm=>{const w=nm.replace(/"[^"]*"/g,'').trim().split(/\s+/);return w[0][0]+(w.length>1?w[w.length-1][0]:'');};
const GR={A:{t:'Paper trail',d:'A record names this person as the parent.',i:'<circle cx="12" cy="12" r="10" fill="currentColor"/>'},
 B:{t:'Good, but indirect',d:'The dates, places and neighbors fit, but no single record in hand says so outright.',i:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'},
 C:{t:'Not proven yet',d:'This link is in the tree, but nothing found so far proves it. It may well be right.',i:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>'}};
const gradeSvg=c=>`<svg viewBox="0 0 24 24" aria-hidden="true">${GR[c].i}</svg>`;
const who=n=>{const p=P[n];if(!p)return'';return`<button class="who" data-person="${n}" style="--c:${LC[p.l||0]}">${p.face||n===1?`<img src="img/face/${n===1?'sheryl':n}.webp" alt="" loading="lazy">`:`<i class="nf" aria-hidden="true" style="font-style:normal">${initials(p.nm)}</i>`}<b>${esc(p.nm)}</b><span>${relShort(n)}</span></button>`;};

/* side sheet */
const scrim=$('.scrim'),sheet=$('.sheet');let sheetFrom=null;
function openSheet(html){sheetFrom=document.activeElement;sheet.innerHTML=`<button class="x" aria-label="Close">${X}</button>`+html;sheet.classList.add('on');scrim.classList.add('on');sheet.scrollTop=0;$('.x',sheet).onclick=()=>{closeSheet();};$('.x',sheet).focus({preventScroll:true});wire(sheet);window.tell('sheet',{open:true});}
function closeSheet(){if(!sheet.classList.contains('on'))return;sheet.classList.remove('on');scrim.classList.remove('on');window.tell('sheet',{open:false});if(sheetFrom&&sheetFrom.isConnected)sheetFrom.focus({preventScroll:true});}
scrim.onclick=()=>{closeSheet();};addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('.viewer.on'))closeSheet();});
sheet.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=$$('a,button,textarea,select',sheet);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus();}});

const ances=id=>`https://www.ancestry.com/family-tree/person/tree/80281/person/${id}/facts`;
function person(n){const p=P[n];if(!p)return;const kid=P[n>>1],fa=P[n*2],mo=P[n*2+1],sp=n>1?P[n^1]:null;const st=S.filter(s=>(s.who||[]).includes(n)),cs=window.CASES.filter(s=>(s.who||[]).includes(n));
  const wd=window.WEDDINGS.find(w=>w.n===(n&~1));const age=p.by&&p.dy&&/^\d/.test(p.dd)&&!/about|before|after/.test(p.dd+p.bd)?p.dy-p.by:0;
  const link=q=>`<button data-person="${q.n}"><span>${esc(q.nm)}</span><span class="yrs">${q.live?'':(q.by||'?')+'–'+(q.dy||'?')}</span></button>`;
  openSheet(`${p.face||n===1?`<img class="pface" style="--c:${LC[p.l]}" src="img/face/${n===1?'sheryl':n}.webp" alt="${esc(p.nm)}">`:''}<h2>${esc(p.nm)}</h2><p class="rel">${cap(relation(n))}${p.l&&n>7?', '+LN[p.l]+' side':''}</p>
  ${p.nw?`<p class="nwtag">${p.nw==='new'?'New. Not in your tree yet':'In your tree. The link to John Wesley is new'}</p>`:''}
  ${p.live?'':`<dl class="facts"><dt>Born</dt><dd>${esc(p.bd||'Not known')}${p.bp?'<br>'+esc(p.bp):''}</dd>${sp&&sp.nm?`<dt>With</dt><dd>${esc(sp.nm)}${wd?`<br>Married ${wd.d}`+(/not recorded/.test(wd.p)?'':'<br>'+esc(wd.p)):''}</dd>`:''}<dt>Died</dt><dd>${esc(p.dd||'Not known')}${p.dp?'<br>'+esc(p.dp):''}${exact(p.bd,p.dd)?`<br>At ${exact(p.bd,p.dd)}`:age>0?`<br>At about ${age}`:''}</dd></dl>`}
  ${p.note?`<p>${p.note}</p>`:''}
  ${n>3?`<div class="sure">${gradeSvg(p.cert)}<div><b>${GR[p.cert].t}.</b> ${GR[p.cert].d}</div></div>`:''}
  ${st.length||cs.length?`<ul class="plist">${st.map(s=>`<li><a href="#/story/${s.slug}"><span><b>${esc(s.title)}</b></span><span class="yrs">Story</span></a></li>`).join('')}${cs.map(s=>`<li><a href="#/record/${s.slug}"><span><b>${esc(s.title)}</b></span><span class="yrs">Record</span></a></li>`).join('')}</ul>`:''}
  ${fa||mo||kid&&n>1?`<h3 style="font-size:1.1875rem;margin:1.5em 0 .5em">${fa||mo?(kid&&n>1?'Parents and child':'Parents'):'Child'}</h3><ul class="plist">${[fa,mo].filter(Boolean).map(q=>`<li>${link(q)}</li>`).join('')}${kid&&n>1?`<li>${link(kid)}</li>`:''}</ul>`:''}
  <div class="btns">${fa||mo?`<a class="btn" href="#/family/wheel/${n}">Put ${esc(p.nm.split(' ')[0])} in the middle of the wheel</a>`:''}${p.id?`<a class="btn quiet" href="${ances(p.id)}" target="_blank" rel="noopener">Open on Ancestry</a>`:''}</div>`);}
window.showPerson=person;

/* clicks shared by every page */
function wire(r){$$('[data-person]',r).forEach(b=>b.onclick=e=>{e.preventDefault();person(+b.dataset.person);});
  $$('[data-scan]',r).forEach(b=>b.onclick=()=>{const i=b.dataset.scan;const f=(window.SCANSPOTS||{})[b.dataset.spots];window.tell('paper',{id:i});window.openScan(`img/pic/${i}.webp`,{spots:f||[],cap:b.dataset.cap||'',alt:b.dataset.alt||''});});}

/* ---------- covers and rows ---------- */
const prog=()=>store.get('prog',{});
function cover(slug,resume){const s=bySlug(slug),p=prog()[slug];const pc=p?Math.min(1,p[0]/(p[1]-1)):0;return`<a class="cover" href="#/${resume?'play':'story'}/${slug}" aria-label="${esc(plain(s.title))}. ${esc(plain(s.card))}"><img src="img/cover/${slug}.webp" alt="" loading="lazy" width="480" height="680">${pc>.02?`<span class="pr"><b style="width:${Math.round(pc*100)}%"></b></span>`:''}</a>`;}
const rail=(t,list,f)=>`<section class="rw"><h2>${t}</h2><div class="rail">${list.map(f||(s=>cover(s))).join('')}</div></section>`;
const FEAT=['bettie','windmills','portrait','guardian','kate'];
const ROWS=[['Trials, shootings and one hanging',['rope','feud','kate','fraud','bettie']],['Getting to Texas',['windmills','sweetwater','wilselma','maria','bricks']],['Famous company',['lincoln','bradstreet','guardian','senator','portrait']],['In uniform',['two-armies','backbone','three','pension','portrait']],['Letters, love and a family Bible',['lewis-ruth','newt','bible','maria','wilselma']],['Long before Texas',['hat','pins','courthouse','bradstreet','bricks']],['Names, lost and found',['names','asa','aged-two','bible']]];
const FACTART={lincoln:'70% 30%',windmills:'60% 60%',bradstreet:'70% 40%',bible:'70% 40%',pension:'70% 40%',backbone:'70% 40%',senator:'62% 20%',three:'60% 40%',kate:'70% 40%'};

/* ---------- front page ---------- */
function home(){
  const pr=prog(),going=Object.keys(pr).filter(k=>bySlug(k)&&pr[k][0]>1&&pr[k][0]<pr[k][1]-1).sort((a,b)=>(pr[b][2]||0)-(pr[a][2]||0));
  const row=r=>rail(r[0],r[1]);
  view.innerHTML=`<h1 class="vh">Stone and Purvis, the stories</h1><section class="feat" aria-label="Featured stories">${FEAT.map((f,i)=>{const s=bySlug(f);return`<div class="sl${i?'':' on'}" ${i?'aria-hidden="true"':''}><picture><source media="(min-aspect-ratio:1/1)" srcset="img/hero/${f}-w.webp"><img src="img/hero/${f}.webp" alt="" ${i?'loading="lazy"':'fetchpriority="high"'}></picture><div class="inf"><h2 class="ttl f-${LOOK[f].f}">${s.title}</h2><p>${s.sub}</p><div class="btns"><a class="btn" href="#/play/${f}">${PLAY}Start the story</a><a class="btn soft2" href="#/story/${f}">More about it</a></div></div></div>`;}).join('')}
  <div class="dots">${FEAT.map((f,i)=>`<button aria-label="${esc(plain(bySlug(f).title))}" ${i?'':'aria-current="true"'}><i></i></button>`).join('')}</div></section>
  ${going.length?rail('Keep going',going,s=>cover(s,1)):''}${ROWS.slice(0,3).map(row).join('')}
  <a class="mapban" href="#/map"><img src="img/map/banner.webp" alt="" loading="lazy"><div><h2>How everyone got to Sweetwater</h2><p>Drag through the years and watch each side of the family make its way there.</p><span class="btn">Open the map</span></div></a>
  ${ROWS.slice(3,5).map(row).join('')}
  <section class="rw"><h2>Things that may surprise you</h2><div class="rail">${window.REVEALS.map(r=>{const m=/#\/memoranda\/(\S+)/.exec(r.h),k=m&&m[1];return`<a class="fact" href="${k?'#/story/'+k:r.h.replace('evidence','record')}"><img src="${k?`img/hero/${k}-w.webp`:r.i}" alt="" loading="lazy" style="object-position:${k?FACTART[k]||'70% 40%':r.pos||'50% 50%'}"><strong>${r.t}</strong><span>${r.s}</span></a>`;}).join('')}</div></section>
  ${ROWS.slice(5).map(row).join('')}
  <section class="rw"><div class="rwh"><h2>Faces in the family</h2><a href="#/family">See everyone</a></div><div class="rail">${A.filter(p=>p.face&&p.n>1).sort((a,b)=>a.n-b.n).slice(0,24).map(p=>who(p.n)).join('')}</div></section>
  <section class="rw"><div class="rwh"><h2>Records worth a second look</h2><a href="#/records">See all ${window.CASES.length}</a></div><div class="rail">${['wrong-certificate','luther-day','martha','sixth-mississippi','laura','first-wife','viscount','one-sixteen'].map(x=>recCard(window.CASES.find(c=>c.slug===x))).join('')}</div></section>
  <div class="wrap"><section class="howto"><h2>How to read this</h2><div><p>Your tree is the starting point. Most of the checking went into your direct line, and everybody else is shown the way the tree has them. Where a document disagrees with the tree, the page says so, and shows the scan if there is one. Where the evidence is thin, the page says so. Nothing has been changed on Ancestry.</p><p>The covers and drawings were made for this site. The photographs and papers are from your gallery unless a caption says otherwise. <button class="lnk" id="cred">Picture${window.SNDCREDITS?' and sound':''} credits</button></p></div></section></div>`;
  wire(view);$('#cred').onclick=credits;
  const sl=$$('.sl'),dt=$$('.dots button'),box=$('.feat');let i=0,tm=0,touched=false;
  const go=n=>{i=(n+sl.length)%sl.length;sl.forEach((e,j)=>{e.classList.toggle('on',j===i);j===i?e.removeAttribute('aria-hidden'):e.setAttribute('aria-hidden','true');});dt.forEach((d,j)=>j===i?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'));};
  dt.forEach((d,j)=>d.onclick=()=>{touched=true;clearInterval(tm);go(j);});
  let sx=0,sy=0;box.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;touched=true;clearInterval(tm);},{passive:true});box.addEventListener('touchend',e=>{const t=e.changedTouches[0],dx=t.clientX-sx;if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(t.clientY-sy)){go(i+(dx<0?1:-1));}},{passive:true});
  if(!still())tm=setInterval(()=>{if(!touched&&!document.hidden&&!(window.isUpright&&window.isUpright())&&scrollY<200&&!$('.sheet.on'))go(i+1);},7500);leave=()=>clearInterval(tm);
}
function credits(){openSheet(`<h2>Credits</h2><p>The covers, the big pictures and the drawings were made for this site. Many of them are built from the photographs and papers in your gallery.</p><ul class="plist"><li><div><span><b>Train near Melrose, New Mexico, 1943.</b> Photograph by Jack Delano, Library of Congress.</span></div></li><li><div><span><b>USS Houston, 1930s.</b> US Navy photograph.</span></div></li><li><div><span><b>Captain John Purves and his wife, Anne Pritchard Purves.</b> Painted by Henry Benbridge. Winterthur Museum, Delaware.</span></div></li></ul>${window.SNDCREDITS||''}`);}

/* ---------- one story ---------- */
function chapters(s){const sc=window.storyScenes(s),k=LOOK[s.slug];let L;if(k.eps)L=k.eps.map(e=>({i:e[0],t:e[1]}));else{L=[];sc.forEach((c,i)=>{if(!L.length||c.chap>L[L.length-1].c)L.push({i,c:c.chap,t:c.chapName||k.e0||'How it begins'});});}
  return L.map(e=>{const c=sc[e.i];const tx=c.k==='q'?c.q:c.k==='x'?plain(c.html):c.k==='f'?c.cap:c.ps.join(' ');return{...e,sc:c,tx:plain(tx).replace(/\s+/g,' ')};});}
function story(slug,sub){
  const s=bySlug(slug);if(!s)return home();const k=LOOK[slug],p=prog()[slug],mid=p&&p[0]>1&&p[0]<p[1]-1,next=S[(S.indexOf(s)+1)%S.length];const sc=window.storyScenes(s),figs=sc.filter(c=>c.k==='f');
  const fam=S.filter(x=>x!==s&&(x.who||[]).some(n=>(s.who||[]).includes(n))).slice(0,8);const more=[next,...fam.filter(x=>x!==next)];
  view.innerHTML=`<article><header class="shead"><picture><source media="(min-aspect-ratio:1/1)" srcset="img/hero/${slug}-w.webp"><img src="img/hero/${slug}.webp" alt="" fetchpriority="high"></picture><div class="inf"><h1 class="ttl f-${k.f}">${s.title}</h1><p>${s.sub}</p><div class="btns"><a class="btn" href="#/play/${slug}${mid?'':'/1'}">${PLAY}${mid?'Carry on':'Start the story'}</a>${mid?`<a class="btn soft2" href="#/play/${slug}/1">Start over</a>`:''}<a class="btn soft2" href="#/read/${slug}">Read it as one page</a></div></div></header>
  <div class="wrap"><section class="sect"><h2>In this story</h2><ul class="eps">${chapters(s).map(e=>`<li><button data-at="${e.i+1}">${LOOK.thumb(slug,e.sc,e.i)}<div><b class="t">${e.t}</b><span>${esc(e.tx)}</span></div></button></li>`).join('')}</ul></section></div>
  <section class="rw sect" style="padding-top:36px"><h2>The people in it</h2><div class="rail">${(s.who||[]).slice().sort((a,b)=>(P[b]&&P[b].face?1:0)-(P[a]&&P[a].face?1:0)).map(who).join('')}</div></section>
  ${figs.length?`<section class="rw"><h2>The papers and pictures</h2><div class="rail">${figs.map(c=>`<button class="paper" data-scan="${c.id}" ${c.spots?`data-spots="${c.spots}"`:''} data-cap="${esc(c.capT||'')}" data-alt="${esc(c.alt||'')}" aria-label="${esc(plain(c.cap))}"><img src="img/pic/${c.id}.webp" alt="" loading="lazy"></button>`).join('')}</div></section>`:''}
  <div class="wrap">${s.src?`<section class="sect src" id="src"><h2>Where this comes from</h2><ul>${s.src.map(x=>`<li>${x}</li>`).join('')}</ul></section>`:''}</div>
  ${rail('Up next',more.map(x=>x.slug))}<div class="foot"></div></article>`;
  wire(view);$$('[data-at]').forEach(b=>b.onclick=()=>{location.hash='#/play/'+slug+'/'+b.dataset.at;});
  if(sub==='more')setTimeout(()=>{const e=$('#src');if(e)scrollTo(0,e.getBoundingClientRect().top+scrollY-90);},30);
}
function read(slug){
  const s=bySlug(slug);if(!s)return home();const k=LOOK[slug];
  view.innerHTML=`<article style="--ink:${k.ink}"><header class="shead"><picture><source media="(min-aspect-ratio:1/1)" srcset="img/hero/${slug}-w.webp"><img src="img/hero/${slug}.webp" alt=""></picture><div class="inf"><h1 class="ttl f-${k.f}">${s.title}</h1><p>${s.sub}</p></div></header><div class="read"><div class="body">${s.html}</div>${s.src?`<footer class="src sect"><h2>Where this comes from</h2><ul>${s.src.map(x=>`<li>${x}</li>`).join('')}</ul></footer>`:''}<div class="wrap foot"><a class="btn quiet" href="#/story/${slug}">Back to the story’s page</a></div></div></article>`;
  wire(view);if(s.run)leave=s.run(view)||null;
}

/* ---------- the player ---------- */
const plRoot=$('#player');let player=null,depth=0;
function play(slug,at){const s=bySlug(slug);if(!s){location.hash='#/';return;}if(player)player.destroy();document.body.classList.add('playing');const p=prog()[slug];
  const start=at!=null&&at!==''?+at:p&&p[0]>1&&p[0]<p[1]-1?p[0]:0;
  player=window.StoryPlayer(plRoot,s,{at:start,next:S[(S.indexOf(s)+1)%S.length],wire,onSave(i,n){const q=prog();q[slug]=[i,n,Date.now()];store.set('prog',q);},onClose:closePlay});$('.pl-next',plRoot).focus({preventScroll:true});}
function closePlay(){if(depth>0&&depth<history.length)history.go(-depth);else location.replace('#/story/'+(location.hash.split('/')[2]||''));}
function endPlay(){if(player){player.destroy();player=null;}document.body.classList.remove('playing');}

/* ---------- family ---------- */
const TABS=[['','Faces'],['wheel','The fan'],['lives','Who was alive'],['weddings','Weddings']];
const fhead=(t,p,on)=>`<header class="phead"><h1>${t}</h1><p>${p}</p><nav class="chips tabs" aria-label="Family pages">${TABS.map(x=>`<a class="chip" href="#/family${x[0]?'/'+x[0]:''}" ${x[0]===on?'aria-current="page"':''}>${x[1]}</a>`).join('')}</nav></header>`;
function family(tab,arg){if(tab==='wheel')return wheel(arg);if(tab==='lives')return lives();if(tab==='weddings')return weddings();
  const G=[[0,'Your parents',A.filter(p=>p.n===2||p.n===3)],...[4,5,6,7].map(l=>[l,`The ${LN[l]} side`,A.filter(p=>p.l===l&&p.n>3)])];
  view.innerHTML=`<div class="wrap">${fhead('The family','Everyone in your direct line, by the four grandparents they lead to. Tap anyone.','')}<div class="lines">${G.map(([l,t,L])=>{L=L.slice().sort((a,b)=>(b.face?1:0)-(a.face?1:0)||a.n-b.n);const f=L.filter(p=>p.face),r=L.filter(p=>!p.face);return`<section class="line${L.length<3?' l2':f.length<3?' l4':''}"><h2>${l?`<i class="key k${l}"></i>`:''}${t}</h2><div class="cast">${f.map(p=>who(p.n)).join('')}${r.length?`<button class="who rest" data-more="${l}" aria-expanded="false"><i class="nf">+${r.length}</i><b>Show ${r.length} more</b><span>No photograph</span></button>`:''}</div>${r.length?`<div class="cast" hidden style="margin-top:20px">${r.map(p=>who(p.n)).join('')}</div>`:''}</section>`;}).join('')}</div><div class="foot"></div></div>`;
  wire(view);$$('[data-more]').forEach(b=>b.onclick=()=>{const d=b.parentElement.nextElementSibling,k=[...d.children];b.replaceWith(...k);d.remove();k[0].focus({preventScroll:true});});
}
function wheel(arg){
  const n0=P[+arg]?+arg:1;
  view.innerHTML=`<div class="wrap fanp">${fhead('The fan','You’re at the bottom, and each band out is one generation back. Tap anyone.','wheel')}<div class="wheelbox"></div>
  <div class="crumb"><b>Color it by</b><div class="chips col" role="group" aria-label="Color the fan by"><button class="chip" data-m="line" aria-pressed="true">Four grandparents</button><button class="chip" data-m="age" aria-pressed="false">How long they lived</button><button class="chip" data-m="cert" aria-pressed="false">How sure it is</button></div><button class="btn reset" hidden>Back to Sheryl</button></div>
  <ul class="legend"></ul><p class="lede" style="margin:20px 0 0">A colored rim on the outside edge means that line goes further back. Tap the person and choose their own fan to follow it.</p><div class="foot"></div></div>`;
  const lg=$('.legend'),rs=$('.reset');const L={line:[4,5,6,7].map(k=>`<li><i class="sw k${k}"></i>${P[k].nm}</li>`).join('')+'<li><i class="sw nwk"></i>Link found this Christmas</li>',age:'<li><i class="sw" style="background:#17463E"></i>Under 30</li><li><i class="sw" style="background:#2B6157"></i>30 to 59</li><li><i class="sw" style="background:#7CC4B1"></i>60 to 79</li><li><i class="sw" style="background:#CDF4E7"></i>80 or older</li><li><i class="sw" style="background:#2B2E34"></i>Living, or not known</li>',cert:'<li><i class="sw" style="background:#EFEADF"></i>Paper trail</li><li><i class="sw" style="background:#B8B1A4"></i>Good, but indirect</li><li><i class="sw" style="background:#3A3D43"></i>Not proven yet</li>'};
  const w=window.Wheel($('.wheelbox'),{root:n0,onPerson:person,onRoot(n){rs.hidden=n===1;}});lg.innerHTML=L.line;
  $$('[data-m]').forEach(b=>b.onclick=()=>{$$('[data-m]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));w.mode(b.dataset.m);lg.innerHTML=L[b.dataset.m];});
  rs.onclick=()=>{location.hash='#/family/wheel';};
}
function weddings(){
  view.innerHTML=`<div class="wrap">${fhead('Weddings',`${window.WEDDINGS.length} of these couples left a record of the day.`,'weddings')}<div class="scrollx" style="margin-top:26px"><table><thead><tr><th>Date</th><th>Couple</th><th>Their ages</th><th>Where</th></tr></thead><tbody>${window.WEDDINGS.map(w=>{const a=P[w.n],b=P[w.n+1];const g=q=>q&&q.by?w.y-q.by:'?';return`<tr><td style="white-space:nowrap">${w.d}</td><td><a href="#" data-person="${w.n}">${esc(a.nm)}</a> and <a href="#" data-person="${w.n+1}">${esc(b.nm)}</a>${w.t?`<br><span style="color:var(--tx2)">${w.t}</span>`:''}</td><td style="white-space:nowrap">${w.ages||(exact(a.bd,w.d)&&exact(b.bd,w.d)?exact(a.bd,w.d)+' and '+exact(b.bd,w.d):'about '+g(a)+' and '+g(b))}</td><td>${w.p}</td></tr>`;}).join('')}</tbody></table></div><div class="foot"></div></div>`;wire(view);
}
function lives(){
  const LV=A.filter(p=>p.by&&p.n>1);const Y0=1690,Y1=2020;
  view.innerHTML=`<div class="wrap">${fhead('Who was alive','Every line below is one person’s life. Move the year and see who was here for it.','lives')}</div>
  <div class="lifehead" style="margin-top:18px"><div class="wrap"><div class="big"><div class="yr"></div><div class="say" aria-live="polite"></div></div><input type="range" min="${Y0}" max="${Y1}" step="1" aria-label="Year"><div class="chips">${[[1776,'Independence'],[1836,'The Alamo'],[1861,'Civil War begins'],[1906,'The hard winter'],[1918,'The Great War'],[1938,'LuJean is born']].map(b=>`<button class="chip" data-y="${b[0]}">${b[0]} <span style="font-weight:480">${b[1]}</span></button>`).join('')}</div></div></div>
  <div class="wrap"><ul class="faces"></ul><div class="lifechart" style="margin-top:26px"></div>
  <section class="sec"><h2 class="h2">${window.CHAIN.title}</h2><p class="lede">${window.CHAIN.lede}</p><ol class="chain">${window.CHAIN.links.map(l=>{const p=P[l.n];return`<li>${p.face||l.n===1?`<img src="img/face/${l.n===1?'sheryl':l.n}.webp" alt="">`:`<div class="noface" aria-hidden="true">${initials(p.nm)}</div>`}<div><strong>${esc(l.n===1?'You':p.nm)}</strong><span style="color:var(--tx2)">${l.yrs}</span><br>${l.t}</div></li>`;}).join('')}</ol></section></div>`;
  const rg=$('input[type=range]'),yE=$('.yr'),say=$('.say'),fc=$('.faces'),box=$('.lifechart');let y=store.get('year',1861);
  const order=[...LV].sort((a,b)=>(a.l||(a.n===2?3.5:5.5))-(b.l||(b.n===2?3.5:5.5))||a.by-b.by);
  let xOf,line,rows=[];
  function chart(){const W=box.clientWidth,rh=33,pad=44,H=pad+order.length*rh+16;xOf=v=>8+(v-Y0)/(Y1-Y0)*(W-16);const cs=getComputedStyle(document.documentElement);
    let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lifelines of ${order.length} direct ancestors">`;
    [[1775,1783,'Revolution'],[1861,1865,'Civil War'],[1917,1918.9,'WWI'],[1941,1945.7,'WWII']].forEach(w=>{s+=`<rect x="${xOf(w[0])}" y="${pad-6}" width="${xOf(w[1])-xOf(w[0])}" height="${H-pad}" fill="#1F2227"/><text x="${xOf((w[0]+w[1])/2)}" y="24" text-anchor="middle" font-size="20" class="t2">${w[2]}</text>`;});
    order.forEach((p,i)=>{const yy=pad+i*rh,a=xOf(p.by),open=!p.dy,e=xOf(p.dy||p.by+45),c=cs.getPropertyValue('--l'+(p.l||(p.n===2?4:6))).trim();
      s+=`<g class="row" data-i="${i}" data-person="${p.n}" style="cursor:pointer"><rect x="0" y="${yy}" width="${W}" height="${rh}" fill="transparent"/><rect x="${a}" y="${yy+9}" width="${Math.max(4,(p.live?xOf(Y1):e)-a)}" height="15" rx="3" fill="${open&&!p.live?'none':c}" ${open&&!p.live?`stroke="${c}" stroke-dasharray="4 3"`:''}/>`;
      const nm=p.nm.replace(/"[^"]*" ?/,''),end=(p.live?xOf(Y1):e);const lw=nm.length*11.6;s+=end+lw+8<W?`<text x="${end+7}" y="${yy+23.5}" font-size="21" class="t">${esc(nm)}</text>`:`<text x="${a-7}" y="${yy+23.5}" text-anchor="end" font-size="21" class="t">${esc(nm)}</text>`;s+='</g>';});
    s+=`<line id="yl" y1="${pad-10}" y2="${H}" stroke="#FFFFFF" stroke-width="2"/></svg>`;box.innerHTML=s;$$('.t,.t2',box).forEach(t=>{t.style.fontFamily='var(--ar)';t.style.fontWeight=t.matches('.t2')?650:600;t.style.fill=t.matches('.t2')?'#D0CBC0':'#F4F1EA';});line=$('#yl');rows=$$('.row',box);wire(box);}
  const alive=p=>p.by<=y&&(p.live||p.dy&&y<=p.dy);
  function upd(){yE.textContent=y;rg.value=y;store.set('year',y);const L=LV.filter(alive).sort((a,b)=>a.by-b.by);const o=L[0],k=L[L.length-1];
    say.innerHTML=L.length?`At least <b>${L.length}</b> of your direct ancestors ${L.length===1?'was':'were'} living.${L.length>1&&!o.live?` The oldest was ${esc(o.nm)}, about ${y-o.by}. The youngest was ${esc(k.nm)}, ${y-k.by===0?'born that year':'about '+(y-k.by)}.`:''}`:'Nobody in the direct line has a recorded birth this early.';
    fc.innerHTML=L.slice(0,44).map(p=>`<li><button data-person="${p.n}" style="--c:${LC[p.l||(p.n===2?4:6)]}" aria-label="${esc(p.nm)}, about ${y-p.by}">${p.face?`<img src="img/face/${p.n}.webp" alt="" loading="lazy">`:`<span class="noface">${initials(p.nm)}</span>`}${esc(p.nm.replace(/"[^"]*" ?/,'').split(' ')[0])}<br><span style="font-weight:500;color:var(--tx2)">${p.live?'':'age '+(y-p.by)}</span></button></li>`).join('');wire(fc);
    if(line){const x=xOf(y);line.setAttribute('x1',x);line.setAttribute('x2',x);rows.forEach((r,i)=>r.style.opacity=alive(order[i])?1:.42);}}
  chart();upd();rg.oninput=()=>{y=+rg.value;upd();};$$('[data-y]').forEach(b=>b.onclick=()=>{y=+b.dataset.y;upd();});
  let lw=box.clientWidth;const rz=()=>{if(box.clientWidth!==lw){lw=box.clientWidth;chart();upd();}};addEventListener('resize',rz);leave=()=>removeEventListener('resize',rz);
}

/* ---------- map ---------- */
function placeSheet(p,y,n){const list=p.who.slice(0,n).map(i=>window.PEOPLE[i]);
  openSheet(`<h2>${esc(p.name)}</h2><p class="rel">${n} ${n===1?'birth':'births'} in your tree by ${y}</p>${p.vague?'<p>The tree gives only the state for these, so they are gathered at its center.</p>':''}<ul class="plist">${list.map(q=>`<li><button data-p="${window.PEOPLE.indexOf(q)}"><span>${esc(q[2]+' '+q[1])}</span><span class="yrs">${q[3]}</span></button></li>`).join('')}</ul>`);$$('[data-p]',sheet).forEach(b=>b.onclick=()=>anyone(window.PEOPLE[+b.dataset.p]));}
function map(arg){
  const flat=()=>{view.innerHTML=`<section class="mapv dark"><canvas class="globe" aria-label="Map of births. Use the timeline below to change the year."></canvas><h1 class="cart">The map</h1>
  <div class="mapside">${[4,5,6,7].map(l=>`<button class="chip" data-line="${l}" aria-pressed="false"><i class="key k${l}"></i>${LN[l]}</button>`).join('')}<button class="chip follow" hidden>Follow the family</button><button class="chip about">What am I seeing?</button></div>
  <div class="mapcap"><div class="yr" aria-hidden="true"></div><p aria-live="off"></p></div>
  <div class="mapbar"><button class="play" aria-label="Play"></button><div class="track" role="slider" tabindex="0" aria-label="Year" aria-valuemin="${window.BEATS[0].y}" aria-valuemax="${window.BEATS[window.BEATS.length-1].y}"><canvas></canvas></div></div></section>`;
    const m=window.BirthMap($('.mapv'),{year:+arg||0,onPlace:placeSheet});$('.about').onclick=about;leave=()=>m.destroy();if(!+arg&&!still())setTimeout(()=>view.contains($('.mapv'))&&m.start(),700);};
  const about=()=>openSheet(`<h2>What the map shows</h2><p>Each point of light is one birth from your tree. They gather around each birthplace, and they are dimmer where the tree gives only a state.</p><p>The colored lines are your direct line. Each runs from where a parent was born to where their child was born, one color for each of your four grandparents. Dashed lines are links nobody has proved yet.</p><p>Drag the years along the bottom, or press play. You can also drag, pinch and tilt the map, and tap a place or a picture to open it.</p><p>${window.HIDDEN.toLocaleString()} people who may still be living are left off this site.</p>`);
  if(!window.LivingMap)return flat();
  view.innerHTML='<h1 class="vh">The map</h1><section class="lm"></section>';let ok=true;
  try{const m=window.LivingMap($('.lm'),{year:+arg||0,onPerson:person,onPlace:placeSheet,onStory:s=>{location.hash='#/story/'+s;},onAbout:about,onFail(){ok=false;flat();}});if(ok)leave=()=>{m.destroy();};}catch(e){flat();}
}

/* ---------- records ---------- */
const CG={sure:{t:'Certain',c:'A'},strong:{t:'Strong evidence',c:'B'},open:{t:'Open question',c:'C'},right:{t:'You were right',c:'A'}},RCOL={sure:'#7A2A1C',strong:'#6B4A12',open:'#1F4A63',right:'#1D5A45'};
const grade=g=>`<span class="grade">${gradeSvg(CG[g].c)}${CG[g].t}</span>`;
function recCard(x){const V=store.get('verdicts',{});return`<a class="rec" href="#/record/${x.slug}"><i>${x.tile?`<b style="--rc:${RCOL[x.g]}" aria-hidden="true">${x.tile}</b>`:`<img src="img/pic/${x.img}.webp" alt="" loading="lazy" style="object-position:${x.pos||'50% 40%'}">`}</i><strong>${x.title}</strong><span>${x.short}</span>${V[x.slug]&&V[x.slug].v?`<span class="said">You said: ${esc(V[x.slug].v)}</span>`:''}</a>`;}
function records(){
  const V=store.get('verdicts',{});
  const sec=(g,t,p)=>{const L=window.CASES.filter(x=>x.g===g);return L.length?`<section class="sect"><h2 class="h2">${t}</h2><p class="lede">${p}</p><ul class="recs">${L.map(x=>`<li>${recCard(x)}</li>`).join('')}</ul></section>`:'';};
  view.innerHTML=`<div class="wrap"><header class="phead"><h1>Your scans, read again</h1><p>In each of these places, a paper or another source had something to say about the tree. Sometimes it backs the tree up, and sometimes it disagrees. Look at each one and decide for yourself.</p></header>
  ${sec('right','Where you were right','Things in the tree that other sources back up.')}${sec('sure','Worth changing','The papers leave no real doubt about these.')}${sec('strong','Worth a second look','Here the evidence leans away from the tree without settling it. You may know something the papers don’t.')}${sec('open','Still open','Good questions with no good answer yet. If you ever have a free afternoon near a courthouse, start here.')}
  <div class="foot">${Object.keys(V).length?'<button class="btn quiet" id="copy">Copy all my notes</button>':''}</div></div>`;
  const cp=$('#copy');if(cp)cp.onclick=async()=>{const t=window.CASES.filter(x=>V[x.slug]).map(x=>`${x.title.replace(/<[^>]+>/g,'')}\n${V[x.slug].v||'No decision'}${V[x.slug].note?'\n'+V[x.slug].note:''}`).join('\n\n');try{await navigator.clipboard.writeText(t);cp.textContent='Copied';}catch(e){openSheet(`<h2>Your notes</h2><p style="white-space:pre-wrap">${esc(t)}</p>`);}};
}
function record(slug){
  const c=window.CASES.find(x=>x.slug===slug);if(!c)return records();
  const V=store.get('verdicts',{}),m=V[c.slug]||{};const i=window.CASES.indexOf(c),nx=window.CASES[(i+1)%window.CASES.length];const opts=c.g==='open'||!c.a&&c.g==='strong'?['I know this one','Worth chasing','Leave it']:c.g==='right'?['Good to know']:['I agree','Not convinced','Look into it'];
  view.innerHTML=`<article class="wrap onecase"><a class="back" href="#/records">${BACK}All the records</a><h1>${c.title}</h1>${grade(c.g)}
  ${c.a?`<div class="vs"><div><h3>${c.al||'The tree says'}</h3><p>${c.a}</p>${c.as?`<small>${c.as}</small>`:''}</div><div><h3>${c.bl||'The paper says'}</h3><p>${c.b}</p>${c.bs?`<small>${c.bs}</small>`:''}</div></div>`:''}
  ${c.img&&!c.noscan?`<figure class="fig"><button data-scan="${c.img}" ${window.SCANSPOTS[c.slug]?`data-spots="${c.slug}"`:''} data-cap="${esc(c.cap||'')}" data-alt="${esc(c.cap||c.title)}"><img src="img/pic/${c.img}.webp" alt="${esc(c.cap||'')}" style="max-height:62vh;object-fit:cover;object-position:${c.pos||'50% 30%'}"></button><figcaption>${c.cap||''}</figcaption></figure>`:''}
  <div style="margin-top:1.4em">${c.html}</div>
  <section class="panel verdict"><h3>What do you think?</h3><div class="chips">${opts.map(o=>`<button class="chip" data-v="${o}" aria-pressed="${m.v===o}">${o}</button>`).join('')}</div><label class="vh" for="nt">Your note</label><textarea id="nt" placeholder="A note to yourself. It stays on this iPad.">${esc(m.note||'')}</textarea></section>
  <p><a class="btn" href="#/record/${nx.slug}">Next: ${nx.title}</a></p></article>`;
  wire(view);
  const save=()=>{const W=store.get('verdicts',{});W[c.slug]=m;store.set('verdicts',W);};
  $$('[data-v]').forEach(b=>b.onclick=()=>{m.v=m.v===b.dataset.v?'':b.dataset.v;$$('[data-v]').forEach(d=>d.setAttribute('aria-pressed',String(d.dataset.v===m.v)));save();});$('#nt').oninput=e=>{m.note=e.target.value;save();};
}

/* ---------- everyone ---------- */
const PIDX=new Map(A.map(p=>[p.id,p.n]));
function anyone(q){const n=PIDX.get(q[0]);if(n)return person(n);
  openSheet(`<h2>${esc(q[2]+' '+q[1])}</h2><dl class="facts" style="margin-top:14px"><dt>Born</dt><dd>${esc(q[4]||'Not recorded')}${q[5]?'<br>'+esc(q[5]):''}</dd><dt>Died</dt><dd>${esc(q[7]||'Not recorded')}${q[8]?'<br>'+esc(q[8]):''}</dd></dl><div class="btns"><a class="btn quiet" href="${ances(q[0])}" target="_blank" rel="noopener">Open on Ancestry</a><button class="btn quiet" id="samename">Others named ${esc(q[1])}</button></div>`);
  $('#samename',sheet).onclick=()=>{closeSheet();store.set('q',q[1]);if(location.hash==='#/everyone')route();else location.hash='#/everyone';};}
function everyone(){
  const PP=window.PEOPLE;const SN={};PP.forEach(p=>{if(p[9]&&p[9]!=='X')SN[p[9]]=(SN[p[9]]||0)+1;});
  view.innerHTML=`<div class="wrap"><header class="phead"><h1>Everyone</h1><p>${PP.length.toLocaleString()} people from your tree. ${window.HIDDEN.toLocaleString()} more who may still be living are left out here and are only on Ancestry.</p></header>
  <div class="finder"><label class="vh" for="q">Search by name, place or year</label><input id="q" type="search" placeholder="Name, place or year" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="chips"><select id="st" aria-label="Born in"><option value="">Born anywhere</option>${Object.entries(SN).sort((a,b)=>b[1]-a[1]).map(e=>`<option value="${e[0]}">${ST[e[0]]||e[0]} (${e[1]})</option>`).join('')}</select><button class="chip" id="dl" aria-pressed="false">Direct line only</button><span id="cnt" style="align-self:center;color:var(--tx2)" aria-live="polite"></span></div></div>
  <ul class="ppl"></ul><p style="padding:20px 0 40px"><button class="btn quiet" id="more">Show more</button></p></div>`;
  const q=$('#q'),st=$('#st'),dl=$('#dl'),ul=$('.ppl'),mo=$('#more');q.value=store.get('q','')||'';store.set('q','');let lim=120,cur=[];
  const hay=PP.map(p=>(p[2]+' '+p[1]+' '+p[4]+' '+p[5]+' '+p[7]+' '+p[8]).toLowerCase());
  const sorted=PP.map((p,i)=>i).sort((a,b)=>(!PP[a][1]-!PP[b][1])||PP[a][1].localeCompare(PP[b][1])||(PP[a][3]||9999)-(PP[b][3]||9999));
  function run(){const t=q.value.toLowerCase().split(/\s+/).filter(Boolean),d=dl.getAttribute('aria-pressed')==='true';cur=sorted.filter(i=>(!st.value||PP[i][9]===st.value)&&(!d||PIDX.has(PP[i][0]))&&t.every(w=>hay[i].includes(w)));paint();}
  function paint(){$('#cnt').textContent=cur.length.toLocaleString()+(cur.length===1?' person':' people');ul.innerHTML=cur.length?cur.slice(0,lim).map(i=>{const p=PP[i],n=PIDX.get(p[0]);return`<li><button data-p="${i}"><span>${n?`<i class="key" style="background:${LC[P[n].l]};margin-right:.5em" title="Direct ancestor"></i>`:''}${p[1]?`<b>${esc(p[1])}</b>, ${esc(p[2])}`:`${esc(p[2]==='Unknown'?'Name not known':p[2])} ${p[2]==='Unknown'?'':'<i class="nosn">surname not known</i>'}`}</span><span class="y">${p[3]||'?'}–${p[6]||'?'}</span><span class="p">${esc(p[5])}</span></button></li>`;}).join(''):'<li style="padding:26px 0">Nobody matches that. Try just a surname, or a place such as “Erath”.</li>';mo.hidden=cur.length<=lim;$$('[data-p]',ul).forEach(b=>b.onclick=()=>anyone(PP[+b.dataset.p]));}
  let tm;q.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{lim=120;run();},110);};st.onchange=()=>{lim=120;run();};dl.onclick=()=>{dl.setAttribute('aria-pressed',String(dl.getAttribute('aria-pressed')!=='true'));lim=120;run();};mo.onclick=()=>{lim+=300;paint();};run();
}
const ST={TX:'Texas',AR:'Arkansas',TN:'Tennessee',AL:'Alabama',MS:'Mississippi',OK:'Oklahoma',MO:'Missouri',KY:'Kentucky',GA:'Georgia',NC:'North Carolina',SC:'South Carolina',IL:'Illinois',LA:'Louisiana',VA:'Virginia',WV:'West Virginia',NM:'New Mexico',OH:'Ohio',IN:'Indiana',PA:'Pennsylvania',NJ:'New Jersey',NY:'New York',MD:'Maryland',KS:'Kansas',IA:'Iowa',CA:'California',FL:'Florida',WA:'Washington',OR:'Oregon',CO:'Colorado',MI:'Michigan',MN:'Minnesota',WI:'Wisconsin',NE:'Nebraska',MA:'Massachusetts',CT:'Connecticut',DE:'Delaware',ME:'Maine',NH:'New Hampshire',VT:'Vermont',RI:'Rhode Island',AZ:'Arizona',UT:'Utah',NV:'Nevada',ID:'Idaho',MT:'Montana',WY:'Wyoming',ND:'North Dakota',SD:'South Dakota',HI:'Hawaii',AK:'Alaska',DC:'Washington, D.C.'};

/* ---------- router ---------- */
const OLD={births:'map',marriages:'family/wheel',deaths:'family/lives',memoranda:'story',evidence:'record'};
const R={'':home,story,read,family,map,records,record,everyone},TAB={story:'',read:'','':'',family:'family',map:'map',records:'records',record:'records',everyone:'everyone'},TT={family:'Family',map:'Map',records:'Records',everyone:'Everyone'};
const pos={};let under=null,key=0,curKey=null;
function route(){
  let h=location.hash.replace(/^#\/?/,'');const o=h.split('/');if(OLD[o[0]]!=null){let to=OLD[o[0]];if(o[0]==='memoranda'&&!o[1])to='';if(o[0]==='evidence'&&!o[1])to='records';h=[to,...o.slice(1)].filter(Boolean).join('/');history.replaceState(history.state,'','#/'+h);}
  const [a='',b,c]=h.split('/');closeSheet();const vw=$('.viewer.on .vx');if(vw)vw.click();
  if(curKey!=null&&!document.body.classList.contains('playing'))pos[curKey]=scrollY;
  if(a==='play'){if(under==null){story(b);under='story/'+b;view.className='v-story';}depth++;if(leave){leave();leave=null;}play(b,c);document.title=plain(bySlug(b)?bySlug(b).title:'')+' · Stone & Purvis';return;}
  const st=history.state,seen=st&&st.k!=null;if(!seen){history.replaceState({k:++key},'');}curKey=seen?st.k:key;depth=0;endPlay();
  if(leave){leave();leave=null;}const f=R[a]||home;view.className='v-'+(a||'home');f(b,c);under=h;if(!(a==='story'&&c))scrollTo(0,seen&&pos[curKey]||0);top_();window.tell('page',{page:a||'home',id:b||'',tab:c||''});
  $$('.top nav a').forEach(l=>{TAB[a]===l.dataset.tab?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current');});document.title=(TT[a]?TT[a]+' · ':(a==='story'||a==='read')&&bySlug(b)?plain(bySlug(b).title)+' · ':'')+'Stone & Purvis';}
const topEl=$('.top');function top_(){topEl.classList.toggle('solid',scrollY>60&&!view.matches('.v-map'));}
addEventListener('scroll',top_,{passive:true});
if('scrollRestoration'in history)history.scrollRestoration='manual';
addEventListener('hashchange',()=>{route();if(!player)view.focus({preventScroll:true});});

route();
if('serviceWorker'in navigator&&location.protocol.startsWith('http')&&!/[?&]nosw/.test(location.search))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
