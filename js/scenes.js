/* Cuts a story into scenes for the player. The words come straight from stories.js.
   Scene kinds: p text, q quotation, t dated entry, f a scan or photograph, x something to work through. */
(function(){
'use strict';
const plain=h=>h.replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').trim();
const MAX=560,JOIN=430;
/* split a long paragraph at a sentence end near the middle, never inside a tag */
function split(h){
  if(plain(h).length<=MAX)return[h];
  const cuts=[];let d=0;for(let i=0;i<h.length;i++){const c=h[i];if(c==='<')d++;else if(c==='>')d--;else if(!d&&/[.?!]/.test(c)){let j=i+1;while(/[”’]/.test(h[j]||''))j++;if(h[j]===' '&&/[A-Z“]/.test(h[j+1]||'')&&!/\b(Mr|Mrs|Dr|Rev|Capt|Col|Lt|St|Esq|No|A|B|C|D|E|F|G|H|J|L|M|N|O|P|R|S|T|W|Co)$/.test(h.slice(Math.max(0,i-5),i))){const open=(h.slice(0,j).match(/<a\b/g)||[]).length-(h.slice(0,j).match(/<\/a>/g)||[]).length;if(!open)cuts.push(j);}}}
  if(!cuts.length)return[h];
  const mid=h.length/2;cuts.sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid));const c=cuts[0];
  return[...split(h.slice(0,c)),...split(h.slice(c+1))];
}
function flat(root){const out=[];for(const k of root.children){if(k.classList.contains('prose')&&!k.classList.contains('panel'))out.push(...flat(k));else out.push(k);}return out;}
window.storyScenes=function(s){
  const t=document.createElement('template');t.innerHTML=s.html;
  const B=flat(t.content),out=[];let buf=[],len=0,head='',chap=0,chapName='';
  const add=o=>{o.head=head;o.chap=chap;o.chapName=chapName;head='';out.push(o);};
  const flush=()=>{if(buf.length)add({k:'p',ps:buf});buf=[];len=0;};
  B.forEach((b,i)=>{
    const tag=b.tagName;
    if(tag==='H2'){flush();chap++;head=chapName=b.innerHTML;}
    else if(tag==='P'){for(const h of split(b.innerHTML)){const n=plain(h).length;if(buf.length&&len+n>JOIN)flush();buf.push(h);len+=n;}}
    else if(tag==='BLOCKQUOTE'){let lead='';const l=buf[buf.length-1];if(l&&(/[:,]$/.test(plain(l))&&plain(l).length<300||!/[.?!\u201d\u2019)]$/.test(plain(l))&&plain(l).length<460)){lead=buf.pop();}flush();
      const f=b.querySelector('footer'),by=f?f.innerHTML:'';if(f)f.remove();const V=b.innerHTML.trim().split(/<br>\s*<br>/);V.forEach((v,i)=>add({k:'q',lead:i?'':lead,q:V.length>1?'“'+v.trim().replace(/^“|”$/g,'')+'”':v,by}));}
    else if(b.classList.contains('tl')){flush();for(const li of b.children)add({k:'t',big:li.querySelector('b').innerHTML,ps:[li.querySelector('span').innerHTML]});}
    else if(tag==='FIGURE'){flush();const g=b.querySelector('button');add({k:'f',id:g.dataset.scan,spots:g.dataset.spots||'',cap:b.querySelector('figcaption').innerHTML,capT:g.dataset.cap,alt:g.dataset.alt});}
    else{const run=b.classList.contains('route')?'route':b.classList.contains('build')?'build':b.classList.contains('gentle')?'gentle':'';let lead='';{const l=buf[buf.length-1];if(l&&/[:]$/.test(plain(l))&&plain(l).length<160)lead=buf.pop();}flush();add({k:'x',run,html:(lead?`<p>${lead}</p>`:'')+b.outerHTML,h3:(b.querySelector('h3')||{}).innerHTML||''});}
  });
  flush();
  /* a very short last paragraph right after a quotation belongs with it */
  for(let i=1;i<out.length;i++){const a=out[i-1],b=out[i];if(a.k==='q'&&b.k==='p'&&!b.head&&b.ps.length===1&&plain(b.ps[0]).length<110){a.tail=b.ps[0];out.splice(i,1);i--;}}
  return out;
};
window.storyScenes.plain=plain;
})();
