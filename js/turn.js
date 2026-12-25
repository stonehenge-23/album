/* The site is made for a screen held sideways. Upright, this covers everything and asks for the turn;
   sideways again, it goes away by itself and the page is where it was. */
(function(){
'use strict';
const q=matchMedia('(orientation:portrait)'),fine=matchMedia('(hover:hover) and (pointer:fine)').matches,small=Math.min(screen.width,screen.height)<600;
const what=small?'phone':'iPad',el=document.createElement('section');
el.className='turn';el.setAttribute('role','alertdialog');el.setAttribute('aria-label',fine?'Make this window wider':'Turn your '+what+' sideways');
el.innerHTML=`<img class="tb" src="img/hero/sweetwater-b.webp" alt=""><div class="dev${small?' ph':''}" aria-hidden="true"><div><img class="a" src="img/hero/lincoln.webp" alt=""><img class="b" src="img/hero/portrait-w.webp" alt=""></div></div>
<h2>${fine?'Make this window wider':'Turn your '+what+' sideways'}</h2><p>${fine?'These stories need a wide screen.':'These stories are made for the wide screen. They pick up right where you were.'}</p>
${fine?'':`<p class="lk2">If the picture doesn’t turn with it, the rotation lock is on. Slide down from the top right corner of the screen, tap the round button with a lock and an arrow, and turn it again.</p>`}`;
document.body.appendChild(el);
let y=0,up=q.matches;addEventListener('scroll',()=>{if(!q.matches&&!up)y=scrollY;},{passive:true});
const rest=[...document.body.children].filter(e=>e!==el&&e.tagName!=='SCRIPT'&&e.tagName!=='NOSCRIPT');
function set(first){
  const p=q.matches;document.documentElement.classList.toggle('upright',p);rest.forEach(e=>{if(p)e.setAttribute('inert','');else e.removeAttribute('inert');});
  if(!first){dispatchEvent(new CustomEvent('turned',{detail:{upright:p}}));
    if(p)up=true;else{const to=y;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(Math.abs(scrollY-to)>2)scrollTo(0,to);up=false;}));}}
}
q.addEventListener('change',()=>set());set(true);window.isUpright=()=>q.matches;
})();
