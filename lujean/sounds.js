/* Sounds for the magazine: a page turning, and now and then something quiet behind it.
   Listens to the ‘moment’ events that show.js sends out. Library recordings, no voice. The magazine works the same without it. */
(function(){
'use strict';
const S=window.Snd;if(!S)return;S.base='../snd/';
/* page id: b = quiet background [name, how loud], h = one small sound [name, how loud, seconds after the page lands]
   A list under l changes the background as the lines go by. Pages not listed have only the page turn. */
const P={
  'beulah-in-paper':{h:['paper',.6,.9]},
  'santa-fe-engine':{b:['train',.7],h:['whistle',.45,1.1]},
  'picture-show-business':{b:['projector',.5]},'seats-660':{b:['projector',.5]},
  'wilselma':{b:['projector',.5]},
  'christmas-tree':{h:['bell',.35,1]},'christmas-eve':{b:['room',.5]},
  'fate-typed-pages':{h:['type',.6,.9]},'fate-line':{h:['paper',.5,.9]},
  'talking-picture':{b:['projector',.6]},
  'wagon-out':{b:['wind',.45],h:['hooves',.6,1]},'dim-road':{b:['wind',.45]},'roswell':{b:['wind',.55]},
  'sand-hills':{b:['wind',.65],h:['creak',.55,1.1]},
  'snowstorm':{l:[['wind',1],['wind',1],['fire',.9]]},
  'cowboy':{b:['birds',.5],h:['hooves',.55,1]},'home-to-hamlin':{b:['wind',.35]},
  'two-windmills':{b:['fire',.55]},
  'road-petition':{h:['paper',.6,.9]},'isaac-signs':{h:['pen',.6,1]},'knew-each-other':{h:['pen',.45,1]},
  'pilots':{b:['wind',.4]},'pilots-land':{b:['crowd',.45]},'town-pool':{h:['water',.5,1]},
  'don-football':{b:['crowd',.45]},
  'star-trek':{b:['space',.45]},'stone-ring':{b:['space',.75]},'watch-bart':{b:['space',.35]},
  'bradstreet':{h:['pen',.45,1]},'the-poem':{h:['pen',.4,1]},
  'farther':{b:['wind',.4]},
  'goes-on':{b:['birds',.35]},'lujean-and-benjamin':{b:['birds',.35]},'thank-you':{b:['birds',.35]},
  'credits':{b:['projector',.4]}
};
const PAGE=['page','page2','page3'];let n=0,here='',line=0,stopped=true,t=0;
const flip=()=>S.hit(PAGE[n++%3],.95);
function bed(){const p=P[here]||{},b=p.l?p.l[Math.min(line,p.l.length-1)]:p.b;if(stopped||!b)S.bed(null);else S.bed(b[0],b[1]);}
function land(id,small){here=id||'';line=0;stopped=false;clearTimeout(t);t=setTimeout(bed,350);const h=(P[here]||{}).h;if(h&&small)S.hit(h[0],h[1],h[2]);}
/* one button, on the cover only, so there is nothing extra to press while the magazine is going */
const front=document.getElementById('front');
if(front){const st=document.createElement('style');st.textContent='#sounds{position:absolute;right:calc(var(--u)*44 + env(safe-area-inset-right,0px));bottom:calc(var(--u)*44 + var(--safe));z-index:2;height:max(66px,calc(var(--u)*74));padding:0 calc(var(--u)*28);display:flex;align-items:center;gap:calc(var(--u)*16);border-radius:calc(var(--u)*14);background:#141110;color:#fff;box-shadow:inset 0 0 0 calc(var(--u)*4) #fff;font:750 max(26px,calc(var(--u)*29))/1 archivo;font-stretch:90%;white-space:nowrap}#sounds svg{width:1.25em;height:1.25em;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}#sounds svg .f{fill:currentColor;stroke:none}.phone #sounds{height:44px;font-size:20px;padding:0 18px}';document.head.append(st);
  const b=document.createElement('button');b.id='sounds';const draw=()=>{b.innerHTML='<svg viewBox="0 0 26 26" aria-hidden="true"><path class="f" d="M3 9.5h4.5L14 4v18l-6.5-5.5H3z"/>'+(S.on?'<path d="M17.5 9.5a5 5 0 010 7M20.5 6.5a9.3 9.3 0 010 13"/>':'<path d="M18 10l6 6M24 10l-6 6"/>')+'</svg><span>'+(S.on?'Sounds are on':'Sounds are off')+'</span>';b.setAttribute('aria-pressed',String(S.on));};
  b.addEventListener('click',e=>{e.stopPropagation();S.set(!S.on);draw();if(S.on){S.unlock();S.hit('page',.95);}});draw();front.append(b);}
document.addEventListener('moment',e=>{const d=e.detail||{};
  if(d.type==='open'){S.hold(false);S.unlock();flip();land(d.id,true);}
  else if(d.type==='turn'){flip();land(d.id,d.dir>0);}
  else if(d.type==='land'){if(d.id!==here)land(d.id,true);else if(stopped&&d.id!=='the-end'){stopped=false;bed();}}
  else if(d.type==='line'){line=d.line||0;bed();}
  else if(d.type==='pause'){stopped=true;clearTimeout(t);bed();if(d.turned)S.hold(true);}
  else if(d.type==='resume'){S.hold(false);stopped=false;bed();}
  else if(d.type==='end'){here='the-end';stopped=true;bed();}
  else if(d.type==='cover'){here='';stopped=true;bed();flip();}
});
})();
