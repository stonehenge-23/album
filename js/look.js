/* How each story looks: its colours, its lettering, and one picture for every scene.
   Pictures: h = the story's own art (h zoom x y crops it), a:slug = another story's art, p:id = a scan or photograph,
   c:name = a person cut out of a photograph, i:name = handwriting or print, n:words = big lettering, b = soft colour only.
   Text after ^ is a caption. */
(function(){
'use strict';
const L=window.LOOK={
lincoln:{bg:'#3A2611',ink:'#F8E7BE',f:'gl',v:['h','h 1.7 46 19','','c:packs ^“Pack Family Portrait”, from your gallery','i:ink-teter','h 2.4 30 62','h 2.2 74 22','h 2.8 24 40','h 2 60 66','h 2.6 56 12','h 2.2 40 82','','n:1809','i:ink-lincoln','a:kate','a:kate','a:windmills 3.4 57 62','n:1841','n:Texas','','']},
bettie:{bg:'#8E1D10',ink:'#FFE9CF',f:'lg',v:['h','n:1906','','','n:Two days','n:1880','h 2.3 48 24','c:bettie2 ^“Sarah Elizabeth Case Stone”, from your gallery','']},
windmills:{bg:'#14265A',ink:'#FFE2A8',f:'lg',v:['h','','p:802 1 50 40 ^“Robert Franklin Williams Family”, from your gallery','n:1908','','','']},
rope:{bg:'#8E1510',ink:'#FFEBD0',f:'lg',v:['h','h 1.5 74 40','h 1.9 26 24','h 2.4 24 62','b','h 2.6 40 80','h 2.4 50 92','h 2.4 22 14','n:White Caps','h 1.7 24 30','','n:Purvis, Miss.','']},
'aged-two':{bg:'#B5401A',ink:'#F6EBD2',f:'ar',v:['h','n:1850','h 1.7 74 44','n:1860','h 1.9 26 52','n:1838','h 1.5 44 58','h 1.35 66 40','','n:1906']},
bradstreet:{bg:'#5B1E60',ink:'#FBE9F6',f:'bi',v:['h','','h 2 28 88','','i:ink-poet ^A page from the preacher’s marriage register','n:Fifteen','h 2 76 88','b','b','b','b','b','','']},
hat:{bg:'#2F5257',ink:'#E8F2EE',f:'gl',v:['h','','h 1.7 50 36','n:1658','','n:Banished','n:1674','','','','h 1.3 50 50','n:1697','','h 1.8 26 46','n:1830','','n:1778','']},
kate:{bg:'#7D560A',ink:'#FFF1CC',f:'gl',v:['h','','n:1841','','n:1899','n:1889','h 1.25 50 46','h 2.4 12 88','h 2.1 50 38','','','','h 1.6 70 30','i:ink-kate','n:1853','i:ink-courthand','','n:1875']},
guardian:{bg:'#2E1A57',ink:'#BDF5E4',f:'lg',v:['h','','c:bart','c:bart','h 1.7 52 47','h 1.35 74 24','n:1974','','n:Ararat','h 1.9 20 44','']},
feud:{bg:'#1B4237',ink:'#E9F2DD',f:'bi',v:['h','','','c:peter r ^Peter Hawkins Blackwell','n:1880','b','b','b','h 1.6 44 74','']},
pins:{bg:'#8F2F33',ink:'#FFEDE6',f:'bo',v:['h','','h 1.7 26 30','','','h 1.9 38 68','h 1.6 74 40','h 1.3 50 50','b','b','b','i:ink-poet ^The page from his marriage register','b','','i:ink-poet']},
portrait:{bg:'#6E1712',ink:'#FFF3DF',f:'bo',tl:'h 1.2 54 34',v:['h','h 1.8 40 62','','h 2.6 28 50','h 2 40 70','b','h 2.2 30 80','b','b','h 2.4 72 82','b','h 2 74 60','b','b','h 1.9 63 24','h 1.5 70 60','n:1784','h 1.25 56 34','']},
newt:{bg:'#1F7A68',ink:'#F3F7E4',f:'gl',v:['h','','','h 1.6 50 34','','n:1891','','c:newt ^“Samuel Newton Williams”, from your gallery','n:1893']},
'two-armies':{bg:'#2C4A86',ink:'#F4F1EA',f:'ar',v:['h','','c:newt ^Newt Williams','','h 1.5 52 24','','p:802 1 50 40 ^“Robert Franklin Williams Family”, from your gallery','c:ambrose ^Ambrose Gore Williams','n:Gravette','n:1907','','n:Five dollars']},
backbone:{bg:'#13404A',ink:'#F2ECD9',f:'lg',v:['h','','h 1.7 50 40','','h 1.5 24 44','c:luther ^“Luther Rice Berkley”, from your gallery','h 1.5 80 42','']},
courthouse:{bg:'#8C4A22',ink:'#FFEBCB',f:'ar',v:['h','h 1.6 48 52','','h 2 24 68','n:1788','i:ink-will','','n:1795','n:1789','n:112 to 18','h 1.4 50 34','']},
bible:{bg:'#4C2450',ink:'#F7E6F2',f:'gl',v:['h','b','b','b','h 1.35 30 34','','h 2 18 26','h 1.9 84 26','','']},
'lewis-ruth':{bg:'#17635B',ink:'#FFF0D6',f:'bi',v:['h','','h 2.1 36 28','n:1914','n:1913','c:parents r ^Oril and Daphne Purvis','','c:ruth ^Ruth, from the family picture','','','c:lewisruth ^Lewis and Ruth Berkley']},
maria:{bg:'#1F6E80',ink:'#FFEFD0',f:'gl',v:['h','n:House 1212','h 1.6 50 36','n:1850','n:Wild Goose','','h 1.8 50 88','','n:1930','']},
pension:{bg:'#8A1C14',ink:'#FFF1DE',f:'ar',v:['h','','i:ink-pension','h 1.6 40 30','','h 2 60 40','n:1860']},
wilselma:{bg:'#6E0F14',ink:'#FFE3A0',f:'lg',v:['h','n:1918','','','h 1.7 50 60','','','','','h 2.4 50 50','','b','b','b','h 1.5 50 84','']},
names:{bg:'#1C1A17',ink:'#F4F1EA',f:'gl',v:['h','k','k','k','k','k','k','k','k','k','n:31','','n:Daniel Welsh','','n:Amey']},
three:{bg:'#123945',ink:'#FBE8D4',f:'lg',v:['h','','n:1943','','h 1.6 50 84','','h 1.5 24 78']},
senator:{bg:'#1E3A7A',ink:'#F7F0DC',f:'lg',v:['h','n:1766','','h 1.6 22 28','c:ambrose ^Ambrose Gore Williams','n:1783','h 1.25 50 30','c:amanda ^Amanda Duckworth Williams','']},
asa:{bg:'#4A2A22',ink:'#F8E6D2',f:'lg',v:['h','h 2 47 18','b','b','b','b','b','n:Cangaw','n:Stewart','h 1.7 40 60','n:1824','n:Strouther','h 1.9 48 20','','n:Spavinaw','n:1738','','']},
fraud:{bg:'#1E3157',ink:'#F6F2E6',f:'ar',v:['h','i:ink-fraud','h 2.2 60 86','','n:$548','n:$500','i:ink-fraud','n:1857','h 2.4 28 88','','n:1781','']},
sweetwater:{bg:'#23486E',ink:'#FFF0DA',f:'lg',v:['p:1302 1 50 40 ^From your gallery','h 2.2 20 40','h 1.7 40 56','h 2 78 64','h 2.4 36 68','h 1.9 26 46','h 1.6 72 40','b','h 1.5 40 16','','h 1.3 50 50','','','n:Sweetwater']},
bricks:{bg:'#8A3A1F',ink:'#FFE9D2',f:'lg',v:['h','','h 1.9 50 86','n:1826','n:450 people','n:39 votes','n:2001','n:1833']}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const zoom=(z,x,y)=>`transform:translate(${clamp(50-x*z,100-100*z,0).toFixed(2)}%,${clamp(46-y*z,100-100*z,0).toFixed(2)}%) scale(${z})`;
const soft=s=>`<img class="soft" src="img/hero/${s}-b.webp" alt="">`;
L.pic=(s,cls='')=>`<picture class="full ${cls}"><source media="(min-aspect-ratio:1/1)" srcset="img/hero/${s}-w.webp"><img src="img/hero/${s}.webp" alt=""></picture>`;
/* the picture for one scene */
L.art=function(slug,spec){
  const k=L[slug]||{};let cap='';spec=spec||'b';const c=spec.indexOf('^');if(c>=0){cap=spec.slice(c+1).trim();spec=spec.slice(0,c).trim();}
  const capt=cap?`<p class="acap">${esc(cap)}</p>`:'';const t=spec.split(' ');const [kind,...rest]=t[0].split(':');const name=rest.join(':');const n=t.slice(1).map(Number);
  if(kind==='h'&&n.length<3&&k.tl)return L.art(slug,k.tl)+capt;
  if(kind==='h'&&n.length<3)return`<div class="art wide">${L.pic(slug,'dr')}</div>${capt}`;
  if(kind==='h'||kind==='a'){const src=kind==='h'?slug:name;return`<div class="art"><div class="crop dr"><img src="img/hero/${src}.webp" alt="" style="${zoom(n[0]||1,n[1]||50,n[2]||46)}"></div></div>${capt}`;}
  if(kind==='p')return`<div class="art"><div class="crop dr"><img src="img/pic/${name}.webp" alt="" style="object-position:${n[1]||50}% ${n[2]||50}%"></div></div>${capt}`;
  if(kind==='c')return`<div class="art cut${t[1]==='r'?' cr':''}">${soft(slug)}<i class="lit"></i><img class="cu up" src="img/cut/${name}.webp" alt=""></div>${capt}`;
  if(kind==='i')return`<div class="art ink">${soft(slug)}<i class="lit"></i><i class="hand dr" style="-webkit-mask-image:url(img/cut/${name}.webp);mask-image:url(img/cut/${name}.webp)"></i></div>${capt}`;
  if(kind==='n'){const w=[name,...t.slice(1)].join(' ');return`<div class="art typ">${soft(slug)}<i class="lit"></i><b class="huge f-${k.f}" data-fit="${w.length>9&&/ /.test(w)?2:1}">${w.length>9&&/ /.test(w)?esc(w).replace(/ (?=\S+$)/,'<br>'):esc(w)}</b></div>`;}
  if(kind==='k')return'<div class="art"></div>';
  return`<div class="art">${soft(slug)}</div>`;
};
/* a small version for lists */
L.thumb=function(slug,sc,i){
  const k=L[slug]||{},spec=((k.v||[])[i]||'').split('^')[0].trim(),t=spec.split(' '),[kind,name]=t[0].split(':'),n=t.slice(1).map(Number);
  if(sc&&sc.k==='f')return`<i class="th"><img src="img/pic/${sc.id}.webp" alt="" loading="lazy" style="object-position:50% 20%"></i>`;
  if(kind==='h'&&n.length>2||kind==='a')return`<i class="th"><img src="img/hero/${kind==='a'?name:slug}.webp" alt="" loading="lazy" style="${zoom(n[0]||1,n[1]||50,n[2]||40)}"></i>`;
  if(kind==='h')return`<i class="th"><img src="img/hero/${slug}.webp" alt="" loading="lazy" style="object-position:50% 34%"></i>`;
  if(kind==='p')return`<i class="th"><img src="img/pic/${name}.webp" alt="" loading="lazy" style="object-position:${n[1]||50}% ${n[2]||50}%"></i>`;
  if(kind==='c')return`<i class="th tint" style="--bg:${k.bg}"><img class="cu" src="img/cut/${name}.webp" alt="" loading="lazy"></i>`;
  if(kind==='i')return`<i class="th tint" style="--bg:${k.bg};--ink:${k.ink}"><i class="hand" style="-webkit-mask-image:url(img/cut/${name}.webp);mask-image:url(img/cut/${name}.webp)"></i></i>`;
  if(kind==='n'){const w=[name,...t.slice(1)].join(' ');return`<i class="th tint" style="--bg:${k.bg};--ink:${k.ink}"><b class="f-${k.f}" style="--n:${Math.max(4,w.length)}">${esc(w)}</b></i>`;}
  if(sc&&sc.k==='t'){const w=window.storyScenes.plain(sc.big);return`<i class="th tint" style="--bg:${k.bg};--ink:${k.ink}"><b class="f-${k.f}" style="--n:${clamp(w.length,4,16)}">${esc(w.length>16?w.slice(0,15)+'…':w)}</b></i>`;}
  return`<i class="th"><img src="img/hero/${slug}-b.webp" alt="" loading="lazy"></i>`;
};
})();
