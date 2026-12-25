/* Sheryl’s sounds: library recordings, no voice, a stand-in until the new ones are ready. All it needs arrives as a ‘moment’ (see moment.js), so replacing this file,
   sound.js, css/sound.css and the snd folder replaces the sound. */
/* What each story sounds like. Quiet on purpose: a background here and there, one small sound when it helps,
   and nothing at all where the story is about a death, a whipping or somebody who was owned.
   bed: scene -> 'name level' (holds until the next entry; '' is silence). hit: scene -> 'name level delay', several with commas.
   step: the same, for the scenes you work through one step at a time ('name level' or '=name level' to change the background).
   Scene -1 is the title. */
(function(){
'use strict';
const Q={
lincoln:{bed:{'-1':'birds .5',4:'room 1',9:'',10:'room 1',12:'birds .5',14:'fire .6',17:''},hit:{0:'pen .5 .3',5:'pen .55 .3',6:'pen .55 .3',8:'hooves .45 .3',10:'gavel .4 .4',12:'leaf .4 .3'}},
bettie:{bed:{'-1':'room 1',3:'birds .4',5:'room .9',7:'fire .4'},hit:{1:'stamp .35 .4',3:'wax .4 .3',5:'page2 .5 .2'}},
windmills:{bed:{'-1':'wind .55',2:'',3:'train .45',4:''},hit:{3:'whistle .42 .8'},step:['hooves .4','=wind .4','','hooves .35','=wind .6','=fire .7','=wind .35','=fire .4','=wind .35','=']},
rope:{bed:{'-1':'wind .4',2:'',4:'room .8',8:'',11:'train .35'},hit:{'-1':'creak .4 .6',1:'gavel .45 .4',3:'wax .45 .3',5:'stamp .45 .4',7:'stamp .4 .4',12:'whistle .42 .5'}},
'aged-two':{bed:{'-1':'birds .5',5:'',7:'room .9',9:'birds .5'},hit:{1:'pen .5 .3',3:'page2 .5 .2',9:'leaf .4 .3'}},
bradstreet:{bed:{'-1':'fire .45',3:'room .9',7:'fire .4',9:'',10:'room .8',13:'fire .4'},hit:{1:'pen .5 .3',4:'page2 .5 .2',10:'pen .5 .3',13:'pen .45 .3'}},
hat:{bed:{'-1':'birds .4',1:'room .8',2:'',5:'wind .4',6:'birds .5',11:'room .8',12:'',14:'birds .5',15:''},hit:{1:'gavel .4 .3',10:'pen .5 .3'}},
kate:{bed:{'-1':'night .6',5:'room .8',6:'fire .55',7:'night .55',13:'room .8',14:'birds .45',15:'room .8',17:''},hit:{4:'page2 .5 .2',7:'blow .6 .5,water .45 1.5',8:'creak .3 .4',14:'bell .5 .4',15:'pen .5 .3'}},
guardian:{bed:{'-1':'space .6',1:'room .8',3:'space .55',6:'wind .5',7:'night .5',9:''},hit:{2:'type .4 .3',6:'page2 .5 .2'}},
feud:{bed:{'-1':'night .5',1:'rain .5',3:'',4:'room .8',8:'rain .4'},hit:{4:'page2 .5 .2',5:'pen .5 .3',6:'pen .4 .3',7:'pen .4 .3'}},
pins:{bed:{'-1':'fire .4',2:'room .8',6:'wind .35',7:'room .7',9:'birds .4',10:'room .7',13:''},hit:{0:'pin .5 .7',1:'pen .5 .3',4:'pin .5 .4',8:'stamp .4 .4',9:'hooves .4 .3',12:'pen .5 .3'}},
portrait:{bed:{'-1':'room .9',3:'crowd .25',4:'',5:'birds .4',6:'wind .4',7:'',11:'room .8',12:'',14:'room .8'},hit:{2:'paper .45 .2',5:'hooves .4 .3',11:'stamp .4 .4',14:'pen .5 .3',16:'pen .45 .3'}},
newt:{bed:{'-1':'birds .5',3:'rain .4',4:'birds .4',5:''},hit:{0:'pen .55 .3',3:'thunder .35 .4',4:'pen .45 .3'}},
'two-armies':{bed:{'-1':'wind .4',3:'room .8',6:'',7:'saw .5',8:'birds .5',9:'room .8',11:''},hit:{1:'hooves .4 .3',9:'pen .5 .3'}},
backbone:{bed:{'-1':'wind .45',3:'',6:'birds .5',7:'room .8'},hit:{2:'hooves .45 .3'}},
courthouse:{bed:{'-1':'birds .5',2:'',3:'birds .4',4:'',5:'room .8',8:'crowd .35',10:''},hit:{1:'pen .55 .3',3:'gavel .45 .4',7:'bell .5 .4'},step:['','=saw .3','','','=','wax .4','']},
bible:{bed:{'-1':'room .9',1:'',5:'room .7',7:''},hit:{0:'pen .55 .3',6:'pen .4 .3',9:'page2 .5 .2'}},
'lewis-ruth':{bed:{'-1':'birds .4',1:''},hit:{0:'stamp .35 .4'}},
maria:{bed:{'-1':'birds .5',4:'wind .4',5:'',6:'wind .4',8:''},hit:{1:'page2 .5 .2',2:'pen .5 .3',4:'geese .45 .4',7:'leaf .4 .3'}},
pension:{bed:{'-1':'fire .45',2:'room .8',5:'night .5',6:''},hit:{0:'gavel .4 .4',2:'stamp .45 .4',4:'stamp .4 .4',6:'pen .5 .3'}},
wilselma:{bed:{'-1':'projector .5',1:'',4:'crowd .35',5:'projector .4',9:'crowd .4',11:'',12:'projector .4',13:'',14:'crowd .35',15:'projector .35'},hit:{'-1':'curtain .5 .4',6:'curtain .45 .3',9:'bell .5 .5',11:'creak .35 .4'}},
names:{hush:1},
three:{bed:{'-1':'sea .4',4:''},soft:1},
senator:{bed:{'-1':'room .8',5:'birds .4',6:'room .7',8:''},hit:{1:'page2 .5 .2',5:'hooves .4 .3',7:'page2 .45 .2'}},
asa:{bed:{'-1':'fire .4',2:'room .7',11:'',14:'birds .5',15:'wind .4',17:''},hit:{2:'bell .45 .4',4:'page2 .5 .2',5:'pen .5 .3',6:'pen .45 .3',12:'pen .45 .3'}},
fraud:{bed:{'-1':'room .9',5:'',6:'room .8',10:''},hit:{0:'page2 .5 .2',1:'pen .5 .4',3:'gavel .45 .4',7:'pen .5 .3',9:'pen .45 .3'}},
sweetwater:{bed:{'-1':'train .5',3:'wind .35',4:'train .4',6:'wind .4',7:'crowd .3',8:'',9:'birds .45',11:'train .35',12:'',13:'wind .4'},hit:{0:'whistle .45 .8',4:'bell .5 .4',5:'stamp .4 .4',9:'hooves .4 .3',13:'whistle .34 .9'}},
bricks:{bed:{'-1':'birds .5',1:'room .8',4:'crowd .28',5:'room .8',7:''},hit:{0:'page2 .5 .2',4:'hooves .4 .3',5:'gavel .4 .4'}}
};
const S=()=>window.Snd,parse=t=>{const a=String(t).trim().split(/\s+/);return[a[0],+a[1]||1,+a[2]||0];};
const at=(m,i)=>{let v='';for(let k=-1;k<=i;k++)if(m&&m[k]!==undefined)v=m[k];return v;};
const bed=t=>{if(!t)S().bed(null);else{const[n,v]=parse(t);S().bed(n,v);}};
window.CUES=Q;
/* i = scene (-1 title), kind = scene kind, how = 'fwd' | 'rev' | 'open', last = the closing card */
window.playCue=function(slug,i,kind,how,last){
  if(!S())return;const q=Q[slug]||{};if(q.hush){S().bed(null);return;}
  bed(last?'':at(q.bed,i));
  if(how==='rev'){S().ui('back');return;}
  const h=!last&&q.hit&&q.hit[i];
  if(h)h.split(',').forEach(x=>{const[n,v,d]=parse(x);S().hit(n,v,d);});
  if(kind==='f'&&!h)S().hit('paper',q.soft?.3:.45);else if(how==='fwd')S().ui('next');
  const nx=q.hit&&q.hit[i+1],b=at(q.bed,i+1),l=[];if(nx)nx.split(',').forEach(x=>l.push(parse(x)[0]));if(b)l.push(parse(b)[0]);if(l.length)S().preload(l);
};
window.stepCue=function(slug,i,back){
  if(!S())return;const q=Q[slug]||{};if(q.hush)return;S().ui(back?'back':'next');if(!Array.isArray(q.step))return;
  let b;const part=k=>(q.step[k]||'').split(',');for(let k=0;k<=i;k++)part(k).forEach(x=>{if(x[0]==='=')b=x.slice(1);});if(b!==undefined)bed(b);
  if(!back)part(i).forEach(x=>{if(x&&x[0]!=='='){const[n,v,d]=parse(x);S().hit(n,v,d);}});
};

/* ---------- what happened -> what is heard ---------- */
const $=q=>document.querySelector(q);let arr=0;
const SPK=on=>`<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 10v6h4l5 4.5v-15L8 10z" fill="#fff" stroke-linejoin="round"/>${on?'<path d="M17 9.5a5 5 0 0 1 0 7M20 6.6a9.2 9.2 0 0 1 0 12.8"/>':'<path d="M17.5 10l6 6M23.5 10l-6 6"/>'}</svg>`;
function paint(){document.querySelectorAll('.snd').forEach(b=>{const on=S().on;b.innerHTML=SPK(on);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Sound is on. Turn it off':'Sound is off. Turn it on');});}
function button(before){if(!before||before.parentNode.querySelector('.snd'))return;const b=document.createElement('button');b.className='snd';b.onclick=()=>{S().set(!S().on);S().unlock();if(S().on)S().ui('open');paint();};before.before(b);paint();}
if(S()){
  button($('.top .find'));
  document.addEventListener('moment',e=>{const m=e.detail;
    if(m.type==='scene'){button($('.pl-top .pl-x'));window.playCue(m.story,m.screen-2,m.kind,m.how,m.last);}
    else if(m.type==='step')window.stepCue(m.story,m.step-1,m.back);
    else if(m.type==='leave')S().bed(null);
    else if(m.type==='page'){if(m.page!=='map'&&m.page!=='play')S().bed(null);}
    else if(m.type==='paper')S().hit('paper',.8);
    else if(m.type==='sheet')S().ui(m.open?'open':'close');
    else if(m.type==='map'){
      if(m.what==='start')S().bed('wind',.7);else if(m.what==='stop')S().bed(null);else if(m.what==='beat')S().ui('next');
      else if(m.what==='open')S().ui('open');else if(m.what==='arrive'){const n=performance.now();if(n-arr>420){arr=n;S().ui('tap');}}}
  });
  addEventListener('turned',e=>S().hold(!!e.detail.upright));
  document.addEventListener('click',e=>{const t=e.target.closest('a.btn,a.cover,a.fact,a.rec,a.mapban,.top a,.tabs a,.eps button,.dots button,[data-m],[data-y],[data-v],.pl-x');if(!t)return;
    if(t.matches('[data-v]')){if(t.getAttribute('aria-pressed')!=='true')S().hit('stamp',.8);}
    else S().ui(t.matches('.pl-x')?'close':t.matches('.btn,.eps button')?'next':'tap');},true);
}
window.SNDCREDITS='<h3>Sounds</h3><ul class="plist"><li><div><span><b>Wind, thunder, geese, morning birds and the wood stove.</b> Yellowstone Sound Library, National Park Service and MSU Acoustic Atlas. Recorded by Jennifer Jerrett and Peter Comley.</span></div></li><li><div><span><b>Campfire.</b> Recorded by Jeremy Hegge, radio aporee.</span></div></li><li><div><span><b>Crickets at night in Killeen, Texas.</b> Recorded by henry.yohann, radio aporee.</span></div></li><li><div><span><b>Surf at Tybee Island, Georgia.</b> Recorded by Adam Johnson, radio aporee.</span></div></li><li><div><span><b>Film projector.</b> Recorded by collettivocromocinque, radio aporee.</span></div></li><li><div><span><b>Rain, trains, bell, wagon, typewriter, pen, doors and other small sounds.</b> The Red Library, from the USC Cinema and Sunset Editorial collections, Internet Archive.</span></div></li><li><div><span><b>Pages turning.</b> Book sound effects, Internet Archive.</span></div></li><li><div><span><b>Everything else</b> was made for this site. All of the recordings are in the public domain or free to use.</span></div></li></ul>';
})();
