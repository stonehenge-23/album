/* The fan: four generations at a time, spread across a wide screen. Any person can be put at the bottom of it. */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg';
const HUE={4:'#74AEF4',5:'#58CC9F',6:'#F4877B',7:'#E8BE48',0:'#DDD6C8'};
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;};
const pol=(r,a)=>[+(r*Math.sin(a)).toFixed(2),+(-r*Math.cos(a)).toFixed(2)];
const arc=(r0,r1,a0,a1)=>{const l=a1-a0>Math.PI?1:0;return`M${pol(r1,a0)}A${r1} ${r1} 0 ${l} 1 ${pol(r1,a1)}L${pol(r0,a1)}A${r0} ${r0} 0 ${l} 0 ${pol(r0,a0)}Z`;};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const RS=[84,180,280,402,542],G=4,THIN=22,HALF=100*Math.PI/180,FS=22.5,R1=RS[G]+THIN+8;
window.Wheel=function(box,opts){
  const P=window.PED;let rootN=opts.root||1,mode='line',uid=0;
  const abs=k=>{const g=31-Math.clz32(k);return rootN*(1<<g)+(k-(1<<g));};
  function fill(p,g){
    if(mode==='line')return mix(HUE[p.l]||HUE[0],g<3?'#FFFFFF':'#0A0B0D',g===1?.26:g===2?.12:g===3?0:.1);
    if(mode==='age'){if(p.live||!p.by||!p.dy)return'#2B2E34';const a=p.dy-p.by;return a<30?'#17463E':a<60?'#2B6157':a<80?'#7CC4B1':'#CDF4E7';}
    return p.cert==='A'?'#EFEADF':p.cert==='B'?'#B8B1A4':'#3A3D43';}
  const ink=c=>{const v=[1,3,5].map(i=>parseInt(c.substr(i,2),16)/255).map(x=>x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]>.19?'#0A0B0D':'#FFFFFF';};
  const first=nm=>nm.replace(/"[^"]*"\s?/g,'').replace(/\bthe elder\b/,'').trim().split(/\s+/);
  const wide=t=>t.length*.56;
  function draw(){
    box.textContent='';const low=Math.round(RS[G]*Math.sin(HALF-Math.PI/2))+14;
    const svg=el('svg',{viewBox:`${-R1} ${-R1} ${2*R1} ${R1+Math.max(low,96)}`,role:'group','aria-label':'Ancestor fan'},box),defs=el('defs',{},svg),gA=el('g',{},svg),gT=el('g',{'pointer-events':'none'},svg);
    /* a line of lettering that follows the curve */
    const curved=(s,r,a0,a1,c,w)=>{const id='tp'+(uid++);const pad=.03;const L=(a1-a0-2*pad)*r;let fs=FS;while(wide(s)*fs>L&&fs>17)fs-=.5;el('path',{id,d:`M${pol(r,a0+pad)}A${r} ${r} 0 0 1 ${pol(r,a1-pad)}`},defs);const t=el('text',{'font-size':fs,fill:c,'font-weight':w||650,'text-anchor':'middle'},gT);const q=el('textPath',{href:'#'+id,startOffset:'50%'},t);q.textContent=s;};
    for(let g=1;g<=G;g++){const n=1<<g,w=2*HALF/n;for(let i=0;i<n;i++){const p=P[abs(n+i)],a0=-HALF+i*w,a1=a0+w,am=(a0+a1)/2,r0=RS[g-1],r1=RS[g],gap=1.6;
      if(!p){if(P[abs(n+i)>>1]||g===1)el('path',{d:arc(r0+gap,r1-gap,a0+gap/r0,a1-gap/r0),fill:'none',stroke:'#33373E','stroke-width':1.4},gA);continue;}
      const f=fill(p,g),c=ink(f);const s=el('path',{class:'s',d:arc(r0+gap,r1-gap,a0+gap/r0,a1-gap/r0),fill:f,tabindex:0,role:'button','aria-label':p.nm+(p.live?'':', '+(p.by||'?')+' to '+(p.dy||'?'))},gA);
      if(p.nw)el('path',{d:arc(r0+6,r1-6,a0+6/r0,a1-6/r0),fill:'none',stroke:c,'stroke-width':2.4,'stroke-dasharray':'8 6'},gT);
      s.addEventListener('click',()=>opts.onPerson(p.n));s.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();opts.onPerson(p.n);}});
      const nm=first(p.nm),given=nm[0],sur=nm.length>1?nm[nm.length-1]:'';
      if(g<=3){
        const two=g===3,rf=two?31:33;
        if(p.face){const q=pol(r0+(two?35:36),am),id='cf'+(uid++);el('circle',{cx:q[0],cy:q[1],r:rf},el('clipPath',{id},defs));el('image',{href:`img/face/${p.n}.webp`,x:q[0]-rf,y:q[1]-rf,width:2*rf,height:2*rf,'clip-path':`url(#${id})`},gT);
          if(two){curved(given,r1-28,a0,a1,c,760);curved(sur,r1-51,a0,a1,c);}else curved(given+' '+sur,r1-27,a0,a1,c,720);}
        else if(two){curved(given,(r0+r1)/2+6,a0,a1,c,760);curved(sur,(r0+r1)/2-20,a0,a1,c);}
        else{curved(given+' '+sur,(r0+r1)/2+2,a0,a1,c,720);if(p.by&&!p.live)curved(`${p.by} to ${p.dy||'?'}`,(r0+r1)/2-25,a0,a1,c,560);}
      }else{ /* names run outward, two lines */
        const deg=am*180/Math.PI,flip=am<0,q=pol((r0+r1)/2,am),L=r1-r0-16;let fs=FS;while(Math.max(wide(given),wide(sur))*fs>L&&fs>17)fs-=.5;
        [given,sur].forEach((t,j)=>{const e=el('text',{transform:`translate(${q}) rotate(${(deg+(flip?90:-90)).toFixed(2)})`,'text-anchor':'middle','font-size':fs,'font-weight':j?650:760,fill:c,y:sur?(j?fs*1.02:-fs*.12):fs*.35},gT);e.textContent=t;});
        /* a rim where the line goes further back */
        const more=P[p.n*2]||P[p.n*2+1];if(more){const m=el('path',{class:'s',d:arc(r1+3,r1+THIN,a0+gap/r0,a1-gap/r0),fill:f,opacity:.5},gA);m.addEventListener('click',()=>opts.onPerson(p.n));}
      }
    }}
    const me=P[rootN],mc=me.l?HUE[me.l]:'#F4F1EA';el('circle',{r:RS[0]-5,fill:'#15171B',stroke:mc,'stroke-width':3.5},gA);const nm=first(me.nm);
    if(me.face||rootN===1){el('circle',{r:46,cy:-20},el('clipPath',{id:'cme'},defs));const im=el('image',{href:`img/face/${rootN===1?'sheryl':rootN}.webp`,x:-46,y:-66,width:92,height:92,'clip-path':'url(#cme)','pointer-events':'auto'},gT);im.style.cursor='pointer';im.addEventListener('click',()=>opts.onPerson(rootN));}
    const y0=me.face||rootN===1?52:-4;[nm[0],rootN===1?'':nm[nm.length-1]].filter(Boolean).slice(0,me.face||rootN===1?1:2).forEach((t,j)=>{const e=el('text',{y:y0+j*25,'text-anchor':'middle','font-size':Math.min(FS,132/wide(t)),'font-weight':740,fill:'#fff'},gT);e.textContent=t;});
    if(opts.onRoot)opts.onRoot(rootN);
  }
  draw();
  return{root(n){rootN=n;draw();},mode(m){mode=m;draw();},get rootN(){return rootN;}};
};
})();
