/* The living map: real ground, in 3D, drawn with plain WebGL.
   LivingMap(root,opts)   the family moving across the country, year by year
   LivingRoute(box,opts)  the wagon trip of 1906, on the same ground under snow
   World units are web-mercator pixels at zoom 7 (about a kilometer each), measured from one fixed corner.
   Elevation and colour were worked out beforehand from public elevation data and live in img/map/. */
(function(){
'use strict';
const N7=32768,RAD=Math.PI/180,OX=8800,OY=12900,EX=.021,CURVE=7.8e-5,GA=2.399963,DEG=N7/360;
const LX=l=>(l+180)/360*N7,LY=l=>{const r=l*RAD;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*N7;};
const wx=lo=>LX(lo)-OX,wy=la=>OY-LY(la);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mixn=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const calmQ=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* the four pieces of ground; numbers written by the bake script */
const REG={world:{x0:3072,y0:7168,x1:19456,y1:15360,nx:256,ny:128,off:0,f:'world'},core:{x0:6464,y0:11648,x1:10176,y1:14080,nx:406,ny:266,off:33153,f:'core'},tx:{x0:6656,y0:12928,x1:7424,y1:13440,nx:192,ny:128,off:141822,f:'texas'},uk:{x0:15360,y0:9472,x1:16704,y1:11200,nx:126,ny:162,off:166719,f:'britain'}};
const KEYS=['world','core','tx','uk'],BASE='img/map/';
const LINE={4:[.52,.79,1],5:[.42,.93,.74],6:[1,.44,.33],7:[1,.80,.26],0:[1,1,1]};
const HEX={4:'#85C9FF',5:'#6BEDBD',6:'#FF7054',7:'#FFCC42',0:'#FFFFFF'};

/* ---------- ground heights, shared by every map on the page ---------- */
let heights=null;
function loadHeights(){return heights||(heights=fetch(BASE+'heights.bin').then(r=>{if(!r.ok)throw Error('heights '+r.status);return r.arrayBuffer();}).then(b=>{const all=new Int16Array(b),H={};
  for(const k of KEYS){const R=REG[k],n=(R.nx+1)*(R.ny+1),a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=all[R.off+i]*EX;H[k]=a;}
  // where a finer piece meets a coarser one, ease its edge onto the coarser ground so there is no step
  const sew=(kid,dad,ring)=>{const R=REG[kid],a=H[kid];for(let j=0;j<=R.ny;j++)for(let i=0;i<=R.nx;i++){const e=Math.min(i,j,R.nx-i,R.ny-j);if(e>=ring)continue;const t=e/ring,g=grid(H,dad,R.x0+(R.x1-R.x0)*i/R.nx,R.y0+(R.y1-R.y0)*j/R.ny);a[j*(R.nx+1)+i]=mixn(g,a[j*(R.nx+1)+i],t*t*(3-2*t));}};
  sew('core','world',14);sew('uk','world',10);sew('tx','core',12);return H;}).catch(e=>{heights=null;throw e;}));}
function grid(H,k,gx,gy){const R=REG[k],u=clamp((gx-R.x0)/(R.x1-R.x0)*R.nx,0,R.nx-.001),v=clamp((gy-R.y0)/(R.y1-R.y0)*R.ny,0,R.ny-.001),i=u|0,j=v|0,f=u-i,g=v-j,w=R.nx+1,a=H[k],q=j*w+i;return(a[q]*(1-f)+a[q+1]*f)*(1-g)+(a[q+w]*(1-f)+a[q+w+1]*f)*g;}
const inside=(R,x,y)=>x>=R.x0&&x<=R.x1&&y>=R.y0&&y<=R.y1;
function ground(H,x,y){const gx=x+OX,gy=OY-y;return grid(H,inside(REG.tx,gx,gy)?'tx':inside(REG.core,gx,gy)?'core':inside(REG.uk,gx,gy)?'uk':'world',gx,gy);}

/* ---------- shaders ---------- */
const COMMON=`#version 300 es
precision highp float;precision highp int;
uniform mat4 uVP;uniform vec2 uT;uniform vec3 uE;uniform float uK,uHz;
vec3 bend(vec3 p){p.xy-=uT;p.z-=dot(p.xy,p.xy)*uK;return p;}
/* is a point hidden behind the curve of the earth? */
float seen(vec3 p){vec3 D=p-uE;float A=uK*dot(D.xy,D.xy),B=D.z+2.*uK*dot(uE.xy,D.xy),C=uE.z+uK*dot(uE.xy,uE.xy);float t=-B/(2.*A);if(t<=0.||t>=1.)return 1.;return step(-6.,C-B*B/(4.*A));}
/* how much air lies between the eye and a point: thick near the horizon, thin when looking down */
float mist(vec3 p){float d=distance(p,uE)/uHz;float c=max(0.,dot(normalize(uE-p),normalize(vec3(2.*uK*p.xy,1.))));return .94*min(min(1.,.92*pow(d,3.6)),exp(-pow(c*4.4,1.4)));}
`;
const FOG=`
uniform float uNight,uSnow,uAir;
vec3 haze(){if(uAir>.5){/* the wagon trip has weather and hours of its own */vec3 c=mix(mix(vec3(.62,.735,.79),vec3(.74,.82,.88),uSnow),mix(vec3(.93,.66,.45),vec3(.80,.72,.70),uSnow*.6),smoothstep(.10,.36,uNight));return mix(c,vec3(.205,.225,.350),smoothstep(.42,.86,uNight));}return mix(vec3(.335,.500,.552),vec3(.130,.172,.300),uNight);}
`;
const SEA='const vec3 SEA=vec3(.000,.105,.190);\n';
const SRC={
land:[COMMON+`in float aH;uniform vec4 uR;uniform vec2 uN;uniform vec2 uO;out vec2 vG;out float vD,vF;
void main(){float w=uN.x+1.;float id=float(gl_VertexID);float j=floor(id/w),i=id-j*w;vG=mix(uR.xy,uR.zw,vec2(i,j)/uN);vec3 p=bend(vec3(vG.x-uO.x,uO.y-vG.y,aH));vD=mist(p);vF=distance(p,uE)/uHz;gl_Position=uVP*vec4(p,1.);}`,
COMMON.replace(/vec3 bend[\s\S]*$/,'')+FOG+SEA+`in vec2 vG;in float vD,vF;out vec4 o;uniform sampler2D tW,tC,tX,tB;uniform vec4 rW,rC,rX,rB;uniform vec4 uHole,uHole2;uniform vec4 uHave,uFire;uniform float uAlpha;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
vec2 at(vec4 r){return(vG-r.xy)/(r.zw-r.xy);}
float edge(vec4 r,float f){vec2 a=min(vG-r.xy,r.zw-vG);return smoothstep(0.,f,min(a.x,a.y));}
void main(){if(all(greaterThan(vG,uHole.xy))&&all(lessThan(vG,uHole.zw)))discard;if(all(greaterThan(vG,uHole2.xy))&&all(lessThan(vG,uHole2.zw)))discard;
 vec3 c=texture(tW,at(rW)).rgb;vec3 q=texture(tC,at(rC)).rgb,x=texture(tX,at(rX)).rgb,b=texture(tB,at(rB)).rgb;
 c=mix(c,q,edge(rC,150.)*uHave.y);c=mix(c,b,edge(rB,110.)*uHave.w);c=mix(c,x,edge(rX,70.)*uHave.z);
 float l=dot(c,vec3(.3,.59,.11));
 vec3 day=pow(max(c,0.),vec3(.86));day=mix(vec3(dot(day,vec3(.3,.59,.11))),day,1.14);day=mix(day,day*day*(3.-2.*day),.30)*1.07;
 if(uSnow+uNight>0.){/* winter: snow lies on the ground, the shadows go blue; then night comes down over all of it */
  float s=smoothstep(.12,.74,l),g=ns(vG*vec2(1.7,4.2))*.5+ns(vG*vec2(5.,11.)+7.)*.3+ns(vG*vec2(17.,31.))*.2;vec3 sn=mix(vec3(.33,.41,.58),vec3(.90,.94,.98),clamp(.16+s*.84+(g-.5)*.20,0.,1.));sn+=vec3(.10,.07,.01)*smoothstep(.5,1.,s)*(1.-uNight);day=mix(day,sn,uSnow*.94);
  day=mix(day,day*vec3(.345,.395,.520)+vec3(.010,.022,.052),uNight);float fd=distance(vG,uFire.xy)/uFire.z;day+=vec3(1.,.50,.20)*uFire.w*exp(-fd*fd*1.6)*(.10+dot(day,vec3(.333))*1.5);}
 c=day;c=mix(SEA*(1.-.5*uNight),c,edge(rW,240.)*smoothstep(-60.,1240.,rW.w-vG.y));/* the data stops short of the equator, so the south sinks into the dark */c=mix(c,haze(),max(vD,uAir*.97*pow(smoothstep(.10,.86,vF),.85)));o=vec4(c*uAlpha,1.);}`],
sky:[`#version 300 es
precision highp float;out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p;gl_Position=vec4(p,1.,1.);}`,
`#version 300 es
precision highp float;uniform vec3 uE,uF,uRt,uU;uniform vec2 uTan;uniform float uOy,uK,uHz,uAlpha;`+FOG+SEA+`in vec2 v;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 D=normalize(uF+uRt*v.x*uTan.x+uU*(v.y-uOy)*uTan.y);float A=uK*dot(D.xy,D.xy)+1e-12,B=D.z+2.*uK*dot(uE.xy,D.xy),C=uE.z+uK*dot(uE.xy,uE.xy);float m=C-(B<0.?B*B/(4.*A):0.);
 vec3 top=mix(vec3(.030,.036,.044),mix(mix(vec3(.10,.29,.46),vec3(.13,.19,.34),smoothstep(.10,.36,uNight)),vec3(.036,.052,.120),smoothstep(.36,.80,uNight)),uAir);vec3 c;
 if(m<0.&&B<0.){float t=(-B-sqrt(B*B-4.*A*C))/(2.*A);vec3 P=uE+D*t;float cs=max(0.,dot(-D,normalize(vec3(2.*uK*P.xy,1.))));float fg=.94*min(min(1.,.92*pow(t/uHz,3.6)),exp(-pow(cs*4.4,1.4)));c=mix(SEA*(1.-.5*uNight),haze(),fg);}
 else{float s=max(m,0.)/(uE.z*.16+30.);float s2=max(m,0.)/(uE.z*.035+8.);c=mix(top+haze()*(.62*exp(-s*1.35)+.34*exp(-s2)),mix(top,haze(),exp(-max(0.,D.z+2.*sqrt(max(C,0.)*uK))*mix(8.,5.2,smoothstep(.36,.8,uNight)))),uAir);
  if(uAir*uNight>.4){vec2 q=vec2(atan(D.x,D.y)*90.,D.z*110.);vec2 i=floor(q);float r=h2(i);if(r>.965){vec2 w=fract(q)-.5-(vec2(h2(i+3.),h2(i+9.))-.5)*.6;c+=vec3(.9,.93,1.)*(1.-smoothstep(0.,.11,length(w)))*(r-.965)*22.*smoothstep(.03,.2,D.z)*(uNight-.4);}}}
 o=vec4(c*uAlpha,1.);}`],
line:[COMMON+`in vec3 aP;in vec3 aQ;in float aS;in vec4 aT;in vec4 aL;uniform vec2 uPx;uniform float uW,uD,uYear,uOnly,uFlat,uAll;out float vS,vT,vP,vA,vLen,vD,vDash;flat out vec3 vC;
uniform vec3 uCol[5];
void main(){vec3 P=aP,Q=aQ;if(uFlat>.5){P.z=aL.z+1.5;Q.z=aL.w+1.5;}vec3 a=bend(P),b=bend(Q);vec4 p=uVP*vec4(a,1.),q=uVP*vec4(b,1.);vec2 d=(q.xy/max(q.w,1.)-p.xy/max(p.w,1.))*uPx;float n=length(d);d=n>1e-4?d/n:vec2(1.,0.);
 float y0=aT.y,y1=aT.z;vP=clamp((uYear-y0)/max(1.,y1-y0),-1.,1.);if(uYear<=y0)vP=-1.;vT=aT.x;vLen=aT.w;
 float hd=vP<1.?smoothstep(.10,0.,abs(vP-vT)):0.;float dim=(uOnly>.5&&abs(aL.x-uOnly)>.5)?1.:0.;
 float w=uW*clamp(uD/p.w,.5,1.45)*(1.+hd*.32)*(1.-.45*dim);vDash=aL.y;vD=mist(vec3(a.xy,min(a.z,-dot(a.xy,a.xy)*uK+2.)));
 vA=mix(1.,.075,dim)*mix(mix(1.,.62,smoothstep(8.,70.,uYear-y1)),1.,uAll);vC=uCol[int(aL.x<.5?0.:aL.x-3.)];vS=aS;
 float ww=w*.5+1.8;p.xy+=vec2(-d.y,d.x)*aS*ww/uPx*p.w;vS=aS*ww;gl_Position=p;gl_Position.z-=.0004*p.w;vLen=aT.w/max(uD/uPx.y,.001);
 vC=mix(vC,vec3(1.),hd*.7);vA*=step(0.,vP);vT=vP<0.?2.:vT;vS=vS;vA=vA;gl_PointSize=1.;vDash=vDash*1.;vLen=vLen;vP=vP;hw=w*.5;}`.replace('flat out vec3 vC;','flat out vec3 vC;out float hw;'),
`#version 300 es
precision highp float;uniform float uFlat;`+FOG+`in float vS,vT,vP,vA,vLen,vD,vDash,hw;flat in vec3 vC;out vec4 o;
void main(){if(vT>vP)discard;float a=abs(vS);float f=vD;
 if(uFlat>.5){float k=smoothstep(hw+1.8,0.,a);o=vec4(0.,.02,.04,1.)*0.+vec4(0.,0.,0.,k*.34*vA*(1.-f));return;}
 float core=1.-smoothstep(hw-.6,hw+.4,a),cas=1.-smoothstep(hw,hw+1.8,a);
 if(vDash>.5){float m=mod(vLen,13.);float g=smoothstep(0.,1.,m)*(1.-smoothstep(7.,8.,m));core*=g;cas*=g;}
 vec3 c=mix(vC,vec3(1.),.22*(1.-smoothstep(0.,hw,a)));float al=max(core,cas*.42)*vA*(1.-f*.9);c=mix(vec3(.01,.05,.07),c,core/max(.001,max(core,cas*.42)));o=vec4(c*al,al);}`],
edge:[COMMON+`in vec3 aP;in vec3 aQ;in float aS;uniform vec2 uPx;uniform float uW;out float vS,vD;
void main(){vec3 a=bend(aP),b=bend(aQ);vec4 p=uVP*vec4(a,1.),q=uVP*vec4(b,1.);vec2 d=(q.xy/max(q.w,1.)-p.xy/max(p.w,1.))*uPx;float n=length(d);d=n>1e-4?d/n:vec2(1.,0.);float w=uW*.5+1.;p.xy+=vec2(-d.y,d.x)*aS*w/uPx*p.w;vS=aS*w;vD=mist(a);gl_Position=p;gl_Position.z-=.0012*p.w;}`,
`#version 300 es
precision highp float;uniform float uW,uAl;`+FOG+`in float vS,vD;out vec4 o;void main(){float a=(1.-smoothstep(uW*.5-.5,uW*.5+.7,abs(vS)))*uAl*(1.-vD);o=vec4(vec3(.97,.98,.94)*a,a);}`],
dots:[COMMON+`in vec4 aP;in vec3 aB;uniform float uYear,uStep,uPt,uD,uOnly,uAl;out vec4 vC;out float vR;
void main(){float n=aB.x;vec3 q=aP.xyz;q.xy+=uStep*sqrt(n+.5)*vec2(cos(n*2.399963),sin(n*2.399963));q.z+=1.;vec3 p=bend(q);vec4 c=uVP*vec4(p,1.);float fresh=1.-smoothstep(1.,9.,uYear-aB.y);float vague=aB.z;
 float on=step(aB.y,uYear)*seen(p);float d=mist(p);float s=uPt*clamp(uD/c.w,.45,1.5)*(vague>.5?.82:1.)*(1.+fresh*.75);vR=s;gl_PointSize=s+2.;
 vec3 col=mix(vec3(1.,.985,.93),vec3(1.,.83,.36),fresh);float a=(vague>.5?.30:.92);a=mix(a,1.,fresh*(1.-.45*vague));a*=1.-d;vC=vec4(col,a*uAl*(uOnly>.5?.45:1.));if(on<.5)c=vec4(2.,2.,2.,1.);gl_Position=c;}`,
`#version 300 es
precision highp float;in vec4 vC;in float vR;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*(vR+2.);float h=vR*.5;float a=1.-smoothstep(h-.7,h+.3,r);float k=1.-smoothstep(h-1.6,h-.4,r);vec3 c=mix(vec3(.02,.07,.09),vC.rgb,k);o=vec4(c,1.)*a*vC.a;}`],
glow:[COMMON+`in vec3 aP;in vec4 aC;uniform float uPt;out vec4 vC;void main(){vec3 p=bend(aP);vec4 c=uVP*vec4(p,1.);gl_PointSize=uPt;vC=aC;if(seen(p)<.5)c=vec4(2.,2.,2.,1.);gl_Position=c;}`,
`#version 300 es
precision highp float;in vec4 vC;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-r),2.2)*.75,k=1.-smoothstep(.20,.27,r);vec3 c=mix(vC.rgb,vec3(1.),k);float a=max(g,k);o=vec4(c*a,a*mix(.35,1.,k));}`],
word:[COMMON+`in vec4 aP;in vec2 aUV;in vec4 aZ;in float aI;uniform float uTurn,uF,uAl;uniform float uSee[40];out vec2 vU;out float vA;flat out float vSea;
void main(){vec2 o=aP.xy;float s=sin(uTurn),c=cos(uTurn);vec2 l=aZ.xy;vec3 q=vec3(o+vec2(l.x*c+l.y*s,-l.x*s+l.y*c),aP.z);vec3 m=bend(vec3(o,aP.z));vec4 cc=uVP*vec4(m,1.);float px=aP.w*uF/cc.w;vec3 p=bend(q);gl_Position=uVP*vec4(p,1.);vU=aUV;vSea=aZ.z;
 float hi=aZ.w>.5?130.:84.;vA=smoothstep(14.5,17.,px)*(1.-smoothstep(hi*.7,hi,px))*seen(m)*(1.-mist(m))*uAl*uSee[int(aI)];}`,
`#version 300 es
precision highp float;uniform sampler2D tA;in vec2 vU;in float vA;flat in float vSea;out vec4 o;void main(){vec2 t=texture(tA,vU).ra;/* red holds the letter, alpha the soft edge around it */float a=t.x,e=max(0.,t.y-a);vec3 c=mix(vec3(1.,.99,.95),vec3(.80,.94,.98),vSea);float al=(vSea>.5?.88:1.)*vA;o=vec4(c*a*al,(a+min(1.,e*1.25)*.78)*al);}`],
way:[COMMON+`in vec3 aP;in vec3 aQ;in float aS;in float aL;uniform vec2 uPx;uniform float uW,uD;out float vS,vL,vWd;
void main(){vec3 a=bend(aP),b=bend(aQ);vec4 p=uVP*vec4(a,1.),q=uVP*vec4(b,1.);vec2 d=(q.xy/max(q.w,1.)-p.xy/max(p.w,1.))*uPx;float n=length(d);d=n>1e-4?d/n:vec2(1.,0.);float k=clamp(uD/p.w,.5,1.6);float w=uW*k*.5;vWd=w;w+=2.;p.xy+=vec2(-d.y,d.x)*aS*w/uPx*p.w;vS=aS*w;vL=aL;gl_Position=p;gl_Position.z-=.003*p.w;}`,
`#version 300 es
precision highp float;uniform float uGo,uGap,uAl;in float vS,vL,vWd;out vec4 o;void main(){float a=abs(vS);if(vL<uGo){float k=1.-smoothstep(vWd-.6,vWd+.5,a),c=1.-smoothstep(vWd,vWd+2.,a);float al=max(k,c*.5);o=vec4(mix(vec3(.03,.05,.12),vec3(1.,.77,.30),k/max(al,.001))*al,al)*uAl;}
 else{float m=(fract(vL/uGap)-.5)*uGap;float px=vWd/ (uGap*.17);float r=length(vec2(m*px,vS));float k=1.-smoothstep(vWd*.86-.6,vWd*.86+.5,r);if(k<.01)discard;o=vec4(vec3(1.)*k*.9,k*.9)*uAl;}}`]
};

/* ---------- the engine: one canvas, one camera ---------- */
function Engine(cv,o){
  const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!o.keep});if(!gl)return null;
  const made=[],P={};let dead=false;
  const keep=(k,x)=>{made.push([k,x]);return x;};
  const compile=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error('shader: '+gl.getShaderInfoLog(h));return h;};
  const prog=n=>{if(P[n])return P[n];const p=keep('Program',gl.createProgram()),a=compile(gl.VERTEX_SHADER,SRC[n][0]),b=compile(gl.FRAGMENT_SHADER,SRC[n][1]);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(n+' link: '+gl.getProgramInfoLog(p));gl.deleteShader(a);gl.deleteShader(b);
    const u={},c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<c;i++){const x=gl.getActiveUniform(p,i),nm=x.name.replace(/\[0\]$/,'');u[nm]=gl.getUniformLocation(p,x.name);}return P[n]={p,u,at:q=>gl.getAttribLocation(p,q)};};
  const buf=(d,t=gl.ARRAY_BUFFER,use=gl.STATIC_DRAW)=>{const b=keep('Buffer',gl.createBuffer());gl.bindBuffer(t,b);gl.bufferData(t,d,use);return b;};
  /* list = [[name,size],...] interleaved floats */
  const mesh=(pr,data,list,index)=>{const v=keep('VertexArray',gl.createVertexArray());gl.bindVertexArray(v);const b=buf(data,gl.ARRAY_BUFFER,index===undefined?gl.STATIC_DRAW:gl.STATIC_DRAW);const st=list.reduce((s,l)=>s+l[1],0)*4;let q=0;for(const[n,s]of list){const l=prog(pr).at(n);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,st,q);}q+=s*4;}let cnt=data.length/(st/4);if(index){buf(index,gl.ELEMENT_ARRAY_BUFFER);cnt=index.length;}gl.bindVertexArray(null);return{v,b,n:cnt,st:st/4};};
  const E={gl,prog,buf,mesh,keep,H:null,W:0,Hh:0,dpr:1,have:[0,0,0,0],night:0,snow:0,air:0,fire:[0,0,1,0],alpha:0,q:1};
  const tex=[];const px=(i,c)=>{const t=keep('Texture',gl.createTexture());gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(c));tex[i]=t;};
  KEYS.forEach((k,i)=>px(i,[20,40,54]));
  const an=gl.getExtension('EXT_texture_filter_anisotropic');
  const put=(t,img,fmt)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,fmt||gl.RGB,fmt||gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));};
  E.put=put;
  const pic=(k,i)=>new Promise((ok,no)=>{const m=new Image();m.decoding='async';m.onload=()=>{const go=()=>{if(dead||gl.isContextLost())return ok();put(tex[i],m);E.have[i]=1;ok();};let did=0;const once=()=>{if(!did){did=1;go();}};if(m.decode){m.decode().then(once,once);setTimeout(once,1800);}else once();};m.onerror=()=>no(Error('picture '+k));m.src=BASE+REG[k].f+'.webp';});
  const lands={};
  E.load=want=>Promise.all([loadHeights().then(H=>{if(dead)return;E.H=H;for(const k of want){const R=REG[k],w=R.nx+1;const ix=new Uint32Array(R.nx*R.ny*6);let q=0;
      for(let j=0;j<R.ny;j++)for(let i=0;i<R.nx;i++){const a=j*w+i,b=a+1,c=a+w,d=c+1;ix[q++]=a;ix[q++]=c;ix[q++]=b;ix[q++]=b;ix[q++]=c;ix[q++]=d;}
      lands[k]=mesh('land',H[k],[['aH',1]],ix);}}),...KEYS.map((k,i)=>want.includes(k)?(k==='uk'||k==='tx'?(pic(k,i).then(()=>E.onpic&&E.onpic()),0):pic(k,i)):0)]);
  E.size=(w,h)=>{E.W=w;E.Hh=h;E.dpr=Math.min(2,window.devicePixelRatio||1);E.dpr*=E.q;cv.width=Math.round(w*E.dpr);cv.height=Math.round(h*E.dpr);};
  /* camera: target x,y on the ground, d away, h = the way it faces, p = how steeply it looks down, cy = where the target sits on the screen */
  const M=new Float32Array(16);const C=E.C={};
  E.cam=(c,cy)=>{const W=E.W,Hh=E.Hh;const F=C.F=(o.focal||1.12)*Hh;const sh=Math.sin(c.h),ch=Math.cos(c.h),cp=Math.cos(c.p),sp=Math.sin(c.p);const tz=E.H?ground(E.H,c.x,c.y)*clamp(1500/c.d,0,1):0;
    C.tx=c.x;C.ty=c.y;C.d=c.d;C.f=[sh*cp,ch*cp,-sp];C.r=[ch,-sh,0];C.u=[sh*sp,ch*sp,cp];C.e=[-C.f[0]*c.d,-C.f[1]*c.d,tz-C.f[2]*c.d];C.oy=1-2*cy;C.hz=Math.sqrt(Math.max(400,C.e[2])/CURVE);
    const n=c.d*.06,f=C.hz*2.2+c.d*2,a=2*F/W,b=2*F/Hh,A=(f+n)/(f-n),B=-2*f*n/(f-n);const r=C.r,u=C.u,w=C.f,e=C.e;const dr=-(r[0]*e[0]+r[1]*e[1]+r[2]*e[2]),du=-(u[0]*e[0]+u[1]*e[1]+u[2]*e[2]),dw=-(w[0]*e[0]+w[1]*e[1]+w[2]*e[2]);
    for(let i=0;i<3;i++){M[i*4]=a*r[i];M[i*4+1]=b*u[i]+C.oy*w[i];M[i*4+2]=A*w[i];M[i*4+3]=w[i];}M[12]=a*dr;M[13]=b*du+C.oy*dw;M[14]=A*dw+B;M[15]=dw;};
  /* ground point -> [screen x, y, depth, seen] */
  E.at=(x,y,z)=>{const X=x-C.tx,Y=y-C.ty,Z=z-(X*X+Y*Y)*CURVE,e=C.e;const a=X-e[0],b=Y-e[1],c=Z-e[2];const w=a*C.f[0]+b*C.f[1]+c*C.f[2];if(w<C.d*.06)return null;const s=C.F/w;
    const A=CURVE*(a*a+b*b),B=c+2*CURVE*(e[0]*a+e[1]*b),K=e[2]+CURVE*(e[0]*e[0]+e[1]*e[1]),t=-B/(2*A);const ok=!(t>0&&t<1&&K-B*B/(4*A)<-4);
    return[E.W/2+s*(a*C.r[0]+b*C.r[1]),E.Hh*(1-C.oy)/2-s*(a*C.u[0]+b*C.u[1]+c*C.u[2]),w,ok];};
  /* screen point -> ground, on the curved earth at height z */
  E.pick=(sx,sy)=>{const e=C.e,vx=(sx-E.W/2)/C.F,vy=(E.Hh*(1-C.oy)/2-sy)/C.F;const D=[0,1,2].map(i=>C.f[i]+C.r[i]*vx+C.u[i]*vy);const z0=E.H?ground(E.H,C.tx,C.ty):0;const A=CURVE*(D[0]*D[0]+D[1]*D[1]),B=D[2]+2*CURVE*(e[0]*D[0]+e[1]*D[1]),K=e[2]-z0+CURVE*(e[0]*e[0]+e[1]*e[1]);const q=B*B-4*A*K;if(q<0||B>=0)return null;const t=2*K/(-B+Math.sqrt(q));return[C.tx+e[0]+D[0]*t,C.ty+e[1]+D[1]*t];};
  E.base=pr=>{gl.useProgram(pr.p);const u=pr.u;gl.uniformMatrix4fv(u.uVP,false,M);gl.uniform2f(u.uT,C.tx,C.ty);gl.uniform3f(u.uE,C.e[0],C.e[1],C.e[2]);gl.uniform1f(u.uK,CURVE);gl.uniform1f(u.uHz,C.hz);if(u.uNight)gl.uniform1f(u.uNight,E.night);if(u.uSnow)gl.uniform1f(u.uSnow,E.snow);if(u.uAir)gl.uniform1f(u.uAir,E.air);if(u.uPx)gl.uniform2f(u.uPx,E.W/2,E.Hh/2);if(u.uD)gl.uniform1f(u.uD,C.d);return u;};
  const hole=(k,m)=>{const R=REG[k];return lands[k]?[R.x0+m,R.y0+m,R.x1-m,R.y1-m]:[1,1,0,0];};
  E.landscape=()=>{gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.clearColor(.04,.045,.05,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(!E.H)return;
    const s=prog('sky');gl.useProgram(s.p);gl.uniform3fv(s.u.uE,C.e);gl.uniform3fv(s.u.uF,C.f);gl.uniform3fv(s.u.uRt,C.r);gl.uniform3fv(s.u.uU,C.u);gl.uniform2f(s.u.uTan,E.W/2/C.F,E.Hh/2/C.F);gl.uniform1f(s.u.uOy,C.oy);gl.uniform1f(s.u.uK,CURVE);gl.uniform1f(s.u.uHz,C.hz);gl.uniform1f(s.u.uNight,E.night);gl.uniform1f(s.u.uSnow,E.snow);gl.uniform1f(s.u.uAir,E.air);gl.uniform1f(s.u.uAlpha,E.alpha);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);const L=prog('land'),u=E.base(L);tex.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);});gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.tW,0);gl.uniform1i(u.tC,1);gl.uniform1i(u.tX,2);gl.uniform1i(u.tB,3);
    [['rW','world'],['rC','core'],['rX','tx'],['rB','uk']].forEach(([n,k])=>{const R=REG[k];gl.uniform4f(u[n],R.x0,R.y0,R.x1,R.y1);});gl.uniform4fv(u.uHave,E.have);gl.uniform2f(u.uO,OX,OY);gl.uniform1f(u.uAlpha,E.alpha);gl.uniform4fv(u.uFire,E.fire);gl.enable(gl.POLYGON_OFFSET_FILL);
    for(const k of KEYS){const m=lands[k];if(!m)continue;const R=REG[k];const cx=clamp(C.tx+OX,R.x0,R.x1)-OX-C.tx,cy=OY-clamp(OY-C.ty,R.y0,R.y1)-C.ty;if(k!=='world'&&Math.hypot(cx,cy)>C.hz*1.5)continue;gl.uniform4f(u.uR,R.x0,R.y0,R.x1,R.y1);gl.uniform2f(u.uN,R.nx,R.ny);gl.uniform4fv(u.uHole,k==='world'?hole('core',70):k==='core'?hole('tx',12):[1,1,0,0]);gl.uniform4fv(u.uHole2,k==='world'?hole('uk',70):[1,1,0,0]);const b=k==='world'?2:k==='core'?1:0;gl.polygonOffset(b,b*2);gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0);}
    gl.disable(gl.POLYGON_OFFSET_FILL);};
  E.blend=()=>{gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);};
  E.free=()=>{if(dead)return;dead=true;for(const[k,x]of made)gl['delete'+k](x);made.length=0;const l=gl.getExtension('WEBGL_lose_context');cv.width=cv.height=1;if(l)l.loseContext();};
  return E;
}
/* ribbon vertices along a 3D line; extra(i) adds per-point numbers */
function ribbon(out,ix,pts,extra){const n=pts.length;let b=out.count;for(let i=0;i<n;i++){const p=pts[i],q=i<n-1?pts[i+1]:[2*p[0]-pts[i-1][0],2*p[1]-pts[i-1][1],2*p[2]-pts[i-1][2]];for(const s of[-1,1]){out.a.push(p[0],p[1],p[2],q[0],q[1],q[2],s);if(extra)extra(i,out.a);}if(i<n-1){const k=b+i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2);}}out.count+=n*2;}

/* ---------- words and pictures ---------- */
/* c = where the camera looks, s = degrees of longitude across the screen, h = facing (0 north, 90 east), p = looking down by */
const BEATS=[
{y:1689,c:[-3.6,55.95],s:10.5,h:-14,p:44,t:'<b>East Lothian, Scotland.</b> William Purves is born in this county by the sea, just east of Edinburgh. Your tree has him as the grandfather of Captain John Purves.',pins:[{c:[-2.52,56.0],t:'Dunbar'}]},
{y:1745,c:[-45,40.5],s:88,h:39,p:56,t:'<b>John Purves is born</b> in Scotland. As a young man he will cross this ocean to South Carolina.',pins:[{c:[-2.52,56.0],t:'Scotland'},{c:[-79.93,32.78],t:'Charleston'}]},
{y:1778,c:[-78.3,37.0],s:16,h:24,p:44,t:'<b>The family is mostly on the Atlantic side.</b> Isaac Shinn, seventeen, is keeping watch in a fort in western Virginia.',pins:[]},
{y:1800,c:[-82.6,36.7],s:15,h:36,p:42,t:'<b>Over the mountains.</b> Crabbs, Ferriers, Gores and Williamses are settling in Tennessee.',pins:[{c:[-85.3,36.35],t:'Overton County'}]},
{y:1826,c:[-88.7,34.9],s:14.5,h:28,p:42,t:'<b>Still going west.</b> The Purvises have left South Carolina for Alabama, and Mississippi is next. LaRues and Blands settle in McNairy County, Tennessee.',pins:[{c:[-88.56,35.18],t:'McNairy County'}]},
{y:1836,c:[-91.6,36.7],s:13.5,h:30,p:41,t:'<b>Arkansas becomes a state</b>, and Newt Williams is born in Benton County the same year.',pins:[]},
{y:1852,c:[-94.6,33.4],s:13,h:36,p:41,t:'<b>The first Texan.</b> Nancy Amanda Turney, born in Rusk, is the first person in your direct line born in Texas.',pins:[{c:[-95.15,31.83],t:'Rusk'}]},
{y:1868,c:[-95.8,33.5],s:12,h:42,p:42,t:'<b>After the war, Texas fills up.</b> Packs come from Missouri, Purvises from Mississippi and LaRues from Tennessee.',pins:[{c:[-98.22,32.24],t:'Erath County'},{c:[-94.42,33.45],t:'Bowie County'}]},
{y:1890,c:[-96.6,32.9],s:10,h:34,p:43,t:'<b>Two corners of Texas.</b> Purvises and Packs are in Erath County. The LaRues are in Bowie County, more than two hundred miles away.',pins:[{c:[-98.22,32.24],t:'Erath County'},{c:[-94.42,33.45],t:'Bowie County'}]},
{y:1907,c:[-101.2,33.2],s:8.2,h:-12,p:42,t:'<b>Hamlin, Texas.</b> Robert and Frances Williams are home after a terrible winter. Both die within the year. Beulah is seven.',pins:[{c:[-104.52,33.39],t:'Roswell',low:1},{c:[-100.13,32.88],t:'Hamlin'}]},
{y:1920,c:[-100.6,33.05],s:6.6,h:-18,p:43,t:'<b>The railroad pulls them in.</b> Will Berkley works in the Santa Fe roundhouse at Slaton. John Franklin Stone will work for the Santa Fe too.',pins:[{c:[-100.41,32.47],t:'Sweetwater'}]},
{y:1938,c:[-100.30,32.71],s:2.7,h:-60,p:44,t:'<b>Twenty-five miles apart.</b> Donald Stone is born in McCaulley in 1936, and LuJean Purvis in Sweetwater in 1938.',pins:[{c:[-100.41,32.47],t:'Sweetwater',pair:1,side:'l'},{c:[-100.2,32.78],t:'McCaulley',pair:1}]},
{y:1957,c:[-91.4,35.9],s:27,h:50,p:39,t:'<b>And then you.</b> It took four families more than two hundred years. Every line on the map leads to you.',pins:[]}
];
const Y0=1689,Y1=1960;
/* k = always kept large when there is room; n opens a person, s opens a story */
const PINS=[
{y:1775,c:[-79.93,32.78],i:'purves',l:6,s:'portrait',t:'John and Eliza Purves',u:'Charleston, 1775',k:1},
{y:1778,c:[-80.34,39.28],i:'shinn',l:7,s:'pension',t:'Isaac Shinn, scout',u:'Powers Fort, Virginia, 1778'},
{y:1787,c:[-80.34,39.28],i:'court',l:7,s:'courthouse',t:'The courthouse on stilts',u:'Harrison County, Va., 1787'},
{y:1826,c:[-92.29,34.75],i:'bricks',l:5,s:'bricks',t:'Benjamin Clemens',u:'Brick mason, Little Rock, 1826'},
{y:1831,c:[-81.92,35.40],i:'fraud',l:5,s:'fraud',t:'“A very foul fraud”',u:'Rutherford County, N.C., 1831'},
{y:1836,c:[-89.65,39.95],i:'lincoln',l:6,s:'lincoln',t:'Isaac Teter and A. Lincoln',u:'Sangamon County, Ill., 1836',k:1},
{y:1836,c:[-94.254,36.339],i:'newt',l:7,s:'newt',t:'Newt Williams',u:'Benton County, Arkansas',k:1},
{y:1841,c:[-96.45,33.62],i:'kate',l:7,s:'kate',t:'Kate Dugan',u:'Choctaw Creek, Texas, 1841'},
{y:1863,c:[-94.2,35.17],i:'luther',l:7,s:'backbone',t:'Luther Berkley’s company',u:'Devil’s Backbone, Ark., 1863'},
{y:1880,c:[-95.30,32.35],i:'bettie',l:4,s:'bettie',t:'Bettie Case, later Stone',u:'Smith County, Texas, 1880',k:1},
{y:1887,c:[-97.73,31.12],i:'feud',l:5,s:'feud',t:'Shot from ambush',u:'Near Killeen, Texas, 1887'},
{y:1894,c:[-89.84,31.25],i:'will',l:6,s:'rope',t:'Will Purvis',u:'Columbia, Miss., 1894',k:1},
{y:1906.9,c:[-102.985,33.245],i:'beulah',l:7,s:'windmills',t:'Beulah, six, in a blizzard',u:'East of Bronco, Texas, 1906',k:1},
{y:1914,c:[-99.72,33.98],i:'lewis',l:7,s:'lewis-ruth',t:'Lewis and Ruth Berkley',u:'Near Crowell, Texas, 1914'},
{y:1920,c:[-101.64,33.44],i:'wilselma',l:7,s:'wilselma',t:'The Wilselma Theatre',u:'Slaton, Texas, 1920'},
{y:1936,c:[-100.2,32.78],i:'don',l:4,n:2,t:'Don Stone',u:'McCaulley, Texas, 1936',k:2,m:1},
{y:1938,c:[-100.41,32.47],i:'lujean',l:6,s:'sweetwater',t:'LuJean Purvis',u:'Sweetwater, Texas, 1938',k:2,m:1},
{y:1938,c:[-100.33,32.6],i:'lujean',i2:'don',l:0,s:'sweetwater',t:'LuJean and Don',u:'Born twenty-five miles apart',k:2,pair:1},
{y:1957,c:[-93.29,37.21],i:'sheryl',l:0,n:1,t:'You',u:'Springfield, Mo., 1957',k:3}
];
const WORDS=[['TEXAS',-98.7,30.35,66],['OKLAHOMA',-97.0,35.9,25],['ARKANSAS',-92.35,35.72,26],['LOUISIANA',-92.5,30.75,25],['MISSISSIPPI',-89.6,33.55,20],['ALABAMA',-86.8,33.75,23],['GEORGIA',-83.3,32.1,26],['FLORIDA',-81.7,28.4,23],['SOUTH CAROLINA',-80.75,33.62,17],['NORTH CAROLINA',-78.6,35.35,20],['TENNESSEE',-87.0,35.3,22],['KENTUCKY',-84.9,37.75,25],['VIRGINIA',-78.3,37.0,25],['WEST VIRGINIA',-80.9,38.45,15],['MARYLAND',-76.8,39.3,11],['PENNSYLVANIA',-77.7,40.95,27],['NEW YORK',-75.2,42.9,28],['NEW JERSEY',-74.45,39.95,10],['OHIO',-82.8,40.35,30],['INDIANA',-86.2,40.3,24],['ILLINOIS',-89.2,39.3,25],['MISSOURI',-92.7,38.0,29],['IOWA',-93.5,42.0,30],['KANSAS',-98.4,38.45,36],['NEBRASKA',-99.7,41.5,34],['COLORADO',-105.4,39.1,38],['NEW MEXICO',-105.9,34.6,34],['MICHIGAN',-84.7,43.6,22],['WISCONSIN',-89.8,44.5,26],['MASSACHUSETTS',-71.95,42.38,9],['SCOTLAND',-4.35,57.0,30],['ENGLAND',-1.5,52.6,34],['IRELAND',-7.9,53.15,32],['WALES',-3.75,52.35,18],['GERMANY',10.2,51.2,44],
['Atlantic Ocean',-70.5,31.2,58,1],['Gulf of Mexico',-91.2,26.9,40,1],['Atlantic Ocean',-38,45.5,190,1],['North Sea',2.6,56.6,36,1]];
/* draws the words once into a picture that is then laid on the ground */
function atlas(){const cv=document.createElement('canvas');cv.width=2048;cv.height=1536;const x=cv.getContext('2d');x.fillStyle='#000';const out=[];let X=0,Y=0;const S=52,LH=88;x.textBaseline='alphabetic';
  for(const w of WORDS){const sea=w[4],str=w[0],gap=sea?S*.10:S*.17;x.font=`${sea?600:720} ${S}px "LM Archivo",sans-serif`;const wd=[...str].map(c=>x.measureText(c).width);const tw=wd.reduce((a,b)=>a+b,0)+gap*(str.length-1),W=Math.ceil(tw+40);if(X+W>2048){X=0;Y+=LH;}
    for(const pass of[0,1]){let q=X+20;if(pass){x.shadowBlur=0;x.fillStyle='#fff';}else{x.shadowColor='#000';x.shadowBlur=13;x.fillStyle='#000';}[...str].forEach((c,i)=>{if(pass||c!==' ')x.fillText(c,q,Y+62);if(!pass)x.fillText(c,q,Y+62);q+=wd[i]+gap;});}
    x.shadowBlur=0;out.push({w,u0:X/2048,v0:Y/1536,u1:(X+W)/2048,v1:(Y+LH)/1536,W,H:LH});X+=W;}
  return{cv,out,S};}

/* ---------- the family map ---------- */
window.LivingMap=function(root,opts){
  opts=opts||{};const calm=calmQ();
  const nyr=[1700,1750,1800,1850,1900,1950];
  root.classList.add('lm');
  root.innerHTML=`<canvas class="lm-c" tabindex="0" aria-label="A map of the country in three dimensions. Drag to move it. Use the timeline below to change the year."></canvas><div class="lm-sky"></div>
  <div class="lm-pins"></div>
  <h1 class="lm-h">How everyone got<br>to Sweetwater</h1>
  <div class="lm-zoom"><button type="button" class="lm-in" aria-label="Closer"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="lm-out" aria-label="Farther away"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button></div>
  <button type="button" class="lm-follow" hidden><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5"/></svg>Follow the family</button>
  <div class="lm-chips" role="group" aria-label="Show one family">${[[4,'Stone'],[5,'LaRue'],[6,'Purvis'],[7,'Berkley']].map(([k,t])=>`<button type="button" data-line="${k}" aria-pressed="false"><i style="background:${HEX[k]}"></i>${t}</button>`).join('')}<button type="button" class="lm-about">What am I seeing?</button></div>
  <div class="lm-bar"><div class="lm-now"><div class="lm-yr" aria-hidden="true"></div><p class="lm-t"></p><button type="button" class="lm-play" aria-label="Play"></button></div>
  <div class="lm-track" role="slider" tabindex="0" aria-label="Year" aria-valuemin="${Y0}" aria-valuemax="${Y1}"><svg aria-hidden="true"></svg><b></b></div></div>`;
  const $=s=>root.querySelector(s),cv=$('.lm-c'),elY=$('.lm-yr'),elT=$('.lm-t'),play=$('.lm-play'),track=$('.lm-track'),knob=$('.lm-track b'),foll=$('.lm-follow'),pinBox=$('.lm-pins'),title=$('.lm-h');
  let E=null,alive=true,raf=0,last=0,year=clamp(+opts.year||Y0,Y0,Y1),playing=false,free=null,only=+opts.line||0,beat=-1,ready=false,vel=null,quiet=0,W=0,H=0,cyT=.42,barH=170,small=false,fade=0,hits=[];
  const cur={x:0,y:0,d:3000,h:0,p:.8};
  /* tells the page what just happened, so it can add sound: start, stop, beat, arrive, open. Nothing here makes a noise. */
  const say=(what,d)=>window.tell&&window.tell('map',Object.assign({what},d));
  let heard=0,was=null;
  function landed(now){const a=was;was=playing?year:null;if(a===null||!playing||year<=a||now-heard<360)return;const hit=y=>y>a&&y<=year;let q=pins.find(p=>p.p&&hit(p.p.y)&&(!only||!p.p.l||p.p.l===only));if(q)q={kind:'pin',year:Math.floor(q.p.y),line:q.p.l};else{q=arcList.find(e=>hit(e.y1)&&(!only||e.l===only));if(q)q={kind:'line',year:q.y1,line:q.l};}if(q){heard=now;say('arrive',q);}}
  const off=[];const on=(el,ev,fn,o)=>{el.addEventListener(ev,fn,o);off.push(()=>el.removeEventListener(ev,fn,o));};
  const fail=e=>{if(!alive)return;if(e&&window.console)console.warn('Living map:',e.message||e);destroy();opts.onFail&&opts.onFail();};
  try{E=Engine(cv,{keep:opts.keep});}catch(e){E=null;}
  if(!E){/* no 3D here: hand over to the flat map */setTimeout(()=>{if(!alive)return;alive=false;root.innerHTML='';opts.onFail&&opts.onFail();},0);return{destroy(){alive=false;},start(){},stop(){},go(){},line(){}};}
  on(cv,'webglcontextlost',e=>{e.preventDefault();if(alive)fail('context lost');});

  /* --- camera --- */
  const useW=()=>Math.min(W,(H-barH-58)*1.26),ppuOf=s=>useW()/(s*DEG),dOf=s=>1.12*H/ppuOf(s),sOf=d=>useW()/(1.12*H/d)/DEG;
  function auto(y){let i=0;while(i<BEATS.length-2&&y>=BEATS[i+1].y)i++;const a=BEATS[i],b=BEATS[i+1],t=ease(clamp((y-a.y)/(b.y-a.y),0,1));const ax=wx(a.c[0]),ay=wy(a.c[1]),bx=wx(b.c[0]),by=wy(b.c[1]);
    const far=Math.hypot(bx-ax,by-ay)/DEG,s=Math.exp(mixn(Math.log(a.s),Math.log(b.s),t))*(1+Math.min(.55,far/60)*Math.sin(Math.PI*t)*(a.s<40&&b.s<40?1:0));
    return{x:mixn(ax,bx,t),y:mixn(ay,by,t),d:dOf(s),h:mixn(a.h,b.h,t)*RAD,p:mixn(a.p,b.p,t)*RAD};}
  /* how close the camera may come (in degrees across): close where the picture is sharp, further off over open water */
  function near(x,y){const gx=x+OX,gy=OY-y,from=(R,s,m)=>s+1.6*Math.hypot(Math.max(0,R.x0+m-gx,gx-R.x1+m),Math.max(0,R.y0+m-gy,gy-R.y1+m))/DEG;
    const ay=wy(31),by=wy(41),cx=mixn(wx(-80.6),wx(-71.4),clamp((y-ay)/(by-ay),0,1.35)),gulf=x>wx(-97.2)&&x<wx(-83)?(wy(29.4)-y)/DEG:0,sea=x<wx(-30)?Math.max(0,(x-cx)/DEG,gulf):0;
    return Math.min(30,from(REG.uk,5,60),Math.max(Math.min(from(REG.tx,2.2,40),from(REG.core,5,90)),5*Math.min(1,sea)+sea*3));}
  function limit(c){for(let i=0;i<2;i++)c.d=clamp(c.d,dOf(near(c.x,c.y)),dOf(90));c.p=clamp(c.p,24*RAD,80*RAD);const s=sOf(c.d);
    // near the ground stay over country that has real detail; from high up the whole ocean is open
    const k=smooth(16,42,s),x0=wx(mixn(-109+Math.min(9,s*.42),-106,k)),x1=wx(4);c.x=clamp(c.x,x0,x1);const sea=smooth(wx(-64),wx(-50),c.x);c.y=clamp(c.y,wy(mixn(25.6+Math.min(5,s*.36),30,k)),wy(mixn(mixn(45.6-Math.min(3,s*.2),58,k),61,sea)));if(c.x>wx(-20))c.y=Math.max(c.y,wy(mixn(52.2,30,k)));
    const el=E.H?ground(E.H,c.x,c.y):0;c.p=Math.max(c.p,Math.asin(clamp((el*.5+70)/c.d,0,.96)));return c;}
  const sync=()=>{foll.hidden=!free;root.classList.toggle('lm-free',!!free);};
  const loose=()=>{if(!free){free={...cur};stop();sync();}};

  /* --- what goes on the ground --- */
  const wl=[],see=new Float32Array(40);let arcs=null,edges=null,dots=null,words=null,heads=null,arcList=[],places=[];
  function build(){const gl=E.gl,G=(x,y)=>ground(E.H,x,y),PED=window.PED;
    /* lines from a parent's birthplace to a child's */
    const out={a:[],count:0},ix=[];for(const k in PED){const kid=PED[k];for(const q of[kid.n*2,kid.n*2+1]){const par=PED[q];if(!par||!par.b||!kid.b||!par.by||!kid.by)continue;if(Math.abs(par.b[0]-kid.b[0])+Math.abs(par.b[1]-kid.b[1])<.05)continue;
      const A=[wx(par.b[0]),wy(par.b[1])],B=[wx(kid.b[0]),wy(kid.b[1])],dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy),z0=G(...A)+1,z1=G(...B)+1;const lift=len>3200?len*.075:Math.min(300,18+len*.26),bnd=len>3200?-Math.sign(dx)*(.07+(par.n*7%5)*.012):((par.n*7)%5-2)*.05+(par.n%2?.03:-.03);const l=par.l||kid.l||0;const n=len>3200?110:Math.max(18,Math.min(64,Math.round(len/14)));const pts=[],gz=[];
      for(let i=0;i<=n;i++){const t=i/n,k4=4*t*(1-t),x=A[0]+dx*t+dy*bnd*k4,y=A[1]+dy*t-dx*bnd*k4,g=G(x,y);pts.push([x,y,Math.max(mixn(z0,z1,t)+lift*Math.pow(k4,.86),g+1)]);gz.push(g);}
      let L=0;const run=pts.map((p,i)=>i?L+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1],p[2]-pts[i-1][2]):0);
      ribbon(out,ix,pts,(i,a)=>a.push(i/n,par.by,kid.by,run[i],l,par.cert==='C'?1:0,gz[i],gz[Math.min(n,i+1)]));arcList.push({pts,y0:par.by,y1:kid.by,l,n});}}
    arcs=E.mesh('line',new Float32Array(out.a),[['aP',3],['aQ',3],['aS',1],['aT',4],['aL',4]],new Uint32Array(ix));
    /* state borders, once each, and not along the shore where the picture already shows it */
    {const o2={a:[],count:0},i2=[],did=new Set();const dry=(x,y)=>{for(const[a,b]of[[0,0],[11,0],[-11,0],[0,11],[0,-11],[8,8],[-8,-8],[8,-8],[-8,8]])if(ground(E.H,x+a,y+b)<.02)return false;return true;};
     for(const s of window.STATES)for(const r of s.r){let run=[];const flush=()=>{if(run.length>1)ribbon(o2,i2,run);run=[];};for(let i=0;i<r.length-2;i+=2){const a=[r[i],r[i+1]],b=[r[i+2],r[i+3]];if(a[0]<-112&&b[0]<-112){flush();continue;}const k1=a.map(v=>v.toFixed(2)).join()+'|'+b.map(v=>v.toFixed(2)).join(),k2=b.map(v=>v.toFixed(2)).join()+'|'+a.map(v=>v.toFixed(2)).join();if(did.has(k1)||did.has(k2)){flush();continue;}did.add(k1);
       const x0=wx(a[0]),y0=wy(a[1]),x1=wx(b[0]),y1=wy(b[1]),n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/9));for(let j=run.length?1:0;j<=n;j++){const x=mixn(x0,x1,j/n),y=mixn(y0,y1,j/n);if(!dry(x,y)){flush();continue;}run.push([x,y,G(x,y)+1.2]);}}flush();}
     edges=E.mesh('edge',new Float32Array(o2.a),[['aP',3],['aQ',3],['aS',1]],new Uint32Array(i2));}
    /* one dot for every birth */
    {const a=[];places=window.PLACES.map(p=>{const x=wx(p[0]),y=wy(p[1]),z=G(x,y);p[4].forEach((yr,i)=>a.push(x,y,z,0,i,yr,p[2]?1:0));return{x,y,z,vague:p[2],name:p[3],yrs:p[4],who:p[5],lon:p[0],lat:p[1]};});dots=E.mesh('dots',new Float32Array(a),[['aP',4],['aB',3]]);}
    /* bright heads of the lines still on their way */
    heads=E.mesh('glow',new Float32Array(7*160),[['aP',3],['aC',4]]);
  }
  function buildWords(){const gl=E.gl,A=atlas();const t=E.keep('Texture',gl.createTexture());E.put(t,A.cv,gl.RGBA);const a=[],ix=[];let k=0;wl.length=0;
    for(const q of A.out){const[nm,lo,la,z0,sea]=q.w,sz=sea?z0*1.2:Math.min(z0*1.6,560/(1.21*nm.length)),x=wx(lo),y=wy(la);let z=0;for(let i=-2;i<=2;i++)z=Math.max(z,ground(E.H,x+i*sz*2,y));const sc=sz/(A.S*.72),w=q.W*sc/2,h=q.H*sc/2;for(const[u,v]of[[0,0],[1,0],[0,1],[1,1]])a.push(x,y,z+2,sz,u?q.u1:q.u0,v?q.v1:q.v0,(u*2-1)*w,(1-v*2)*h,sea?1:0,sea?1:0,wl.length);wl.push({x,y,z,w:w*.94,h:h*.42,px:sz,sea,a:0,to:0,first:sz>60||sea});ix.push(k,k+2,k+1,k+1,k+2,k+3);k+=4;}
    words=E.mesh('word',new Float32Array(a),[['aP',4],['aUV',2],['aZ',4],['aI',1]],new Uint32Array(ix));words.t=t;}

  /* --- pins: ordinary buttons that ride on the ground --- */
  const pins=[];const q0=(b,p)=>{if(p.pair)b.dataset.two='1';};
  function buildPins(){PINS.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='lm-pin';q0(b,p);b.style.setProperty('--c',HEX[p.l]);b.innerHTML=`<i></i>${p.i2?`<img class="two" src="${BASE}pin-${p.i2}.webp" alt="" width="108" height="108">`:''}<img src="${BASE}pin-${p.i}.webp" alt="" width="108" height="108"><span><b>${esc(p.t)}</b>${esc(p.u)}</span>`;b.setAttribute('aria-label',p.t+', '+p.u);b.onclick=()=>{stop();say('open',{kind:p.s?'story':'person',year:Math.floor(p.y),line:p.l});p.s?opts.onStory&&opts.onStory(p.s):opts.onPerson&&opts.onPerson(p.n);};pinBox.appendChild(b);pins.push({p,el:b,x:wx(p.c[0]),y:wy(p.c[1]),mode:'',w:0});});
    BEATS.forEach((b,bi)=>b.pins.forEach(q=>{const e=document.createElement('div');e.className='lm-town';e.innerHTML=`<i></i><span>${esc(q.t)}</span>`;pinBox.appendChild(e);pins.push({town:bi,side:q.side,pair:q.pair,low:q.low,el:e,x:wx(q.c[0]),y:wy(q.c[1]),mode:'',w:0});}));
    pins.forEach(q=>q.z=ground(E.H,q.x,q.y));measure();}
  function measure(){for(const q of pins){const s=q.el.querySelector('span');q.w=s.offsetWidth;q.h=s.offsetHeight;}}
  const setMode=(q,m)=>{if(q.mode===m)return;q.mode=m;q.el.className=(q.p?'lm-pin ':'lm-town ')+m;if(q.p){const o=!m;q.el.tabIndex=o?-1:0;q.el.setAttribute('aria-hidden',String(o));}};
  let boxT=null,boxes=[],topY=80;
  let placed=[];const fresh=q=>q.p.k>1||year<1950&&year-q.p.y<(q.p.k?12:3);
  function pinsNow(){placed=[];const hit=(a)=>placed.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);const add=a=>{placed.push(a);};
    if(!free&&boxT)add(boxT);if(free)add([W/2-142,topY-4,W/2+142,topY+78]);boxes.forEach(add);let big=0;
    const all=year>=1950,L=[],near=(()=>{const a=pins.filter(q=>q.p&&q.p.m).map(q=>E.at(q.x,q.y,q.z));const ok=a[0]&&a[1]&&Math.abs(a[0][0]-a[1][0])>(small?70:104);const m=pins.filter(q=>q.p&&q.p.m);if(ok){const f=a[0][0]<a[1][0];m[0].side=f?'l':'r';m[1].side=f?'r':'l';/* the one on the left needs room for the name beside the title */for(let i=0;i<2;i++){const x=a[i][0],y=a[i][1]-(small?84:120),e=m[i].side==='l'?[x-m[i].w-4,y-37,x,y+37]:[x,y-37,x+m[i].w+4,y+37];if(hit(e)||e[0]<8||e[2]>W-8)return true;}}return!ok;})();for(const q of pins){let sc=-1;if(q.p){if(year>=q.p.y-.3){const age=year-q.p.y;const fresh=age<(q.p.k?26:15)&&!all;sc=(q.p.k||0)*10+(fresh?60-age+(age<2?6:0):0);if(only&&q.p.l&&q.p.l!==only||q.p.pair&&!near||q.p.m&&near&&year>=1938)sc=-1;else if(q.p.pair&&!all)sc=99;q.big=(fresh||q.p.k&&(all||age<60))&&(!small||sc>=20);}}else if(q.town===beat&&!all&&(!q.pair||near))sc=q.low?50:90;if(sc<0){setMode(q,'');continue;}const s=E.at(q.x,q.y,q.z+1);if(!s||!s[3]||s[0]<-30||s[0]>W+30||s[1]<60||s[1]>H-barH-4||s[2]>E.C.hz*1.6){setMode(q,'');continue;}q.s=s;q.sc=sc;L.push(q);}
    L.sort((a,b)=>b.sc-a.sc||a.s[1]-b.s[1]);
    for(const q of L){const x=q.s[0],y=q.s[1];let tries;
      if(!q.p){tries=[['on r',[[x-9,y-19,x+16+q.w,y+19]]],['on l',[[x-16-q.w,y-19,x+9,y+19]]],['on t',[[x-q.w/2-2,y-52,x+q.w/2+2,y+9]]],['on b',[[x-q.w/2-2,y-9,x+q.w/2+2,y+52]]]];if(q.side==='l')[tries[0],tries[1]]=[tries[1],tries[0]];}
      else{const R=small?30:42,st=small?54:78,cy=y-st-R;const X=q.p.pair?R*.62:0,stem=[x-9,cy+R,x+9,y+4],hh=(q.h||64)/2+3,bigs=[['big r',[[x-R-X-2,cy-R,x+R+X+2,cy+R],[x,cy-hh,x+q.w+4,cy+hh],stem]],['big l',[[x-R-X-2,cy-R,x+R+X+2,cy+R],[x-q.w-4,cy-hh,x,cy+hh],stem]],['big',[[x-R-X-2,cy-R,x+R+X+2,cy+R],stem]]];const mini=['mini',[[x-29,y-64,x+29,y+5]]];if(q.side?q.side==='l':x<W*.5&&x-q.w-10>0)[bigs[0],bigs[1]]=[bigs[1],bigs[0]];tries=q.big&&big<(all?4:3)?[bigs[0],bigs[1],mini]:[mini];}
      // keep what it had if that still fits, so nothing flickers as the map moves
      if(!q.side)tries.sort((a,b)=>(b[0]===q.mode)-(a[0]===q.mode)&&(q.mode!=='mini'?(b[0]===q.mode)-(a[0]===q.mode):0));
      let done=false;for(const[m,b]of tries){if(b.some(o=>o[1]<topY-14||m!=='mini'&&(o[0]<8||o[2]>W-8)||hit(o)))continue;b.forEach(add);if(m[0]==='b')big++;setMode(q,m);done=true;break;}
      if(!done){setMode(q,'');continue;}q.el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;q.el.style.zIndex=String(Math.round(2000+y));}
  }

  const turn=()=>{let h=cur.h/RAD;h=((h+180)%360+360)%360-180;return(h-clamp(h,-17,17))*RAD;};
  /* which names on the ground can be read right now; they fade rather than blink */
  let wt=0;
  function wordsNow(now){const dt=wt?Math.min(80,now-wt):999;wt=now;let nw=0;const s=Math.sin(turn()),c=Math.cos(turn()),took=[...placed],L=[];for(const q of wl){q.to=0;const m=E.at(q.x,q.y,q.z);if(!m||!m[3])continue;const px=q.px*E.C.F/m[2];if(px<16||px>130)continue;/* and how tall the letters really look, lying down */const up=E.at(q.x+q.px*.5*s,q.y+q.px*.5*c,q.z),dn=E.at(q.x-q.px*.5*s,q.y-q.px*.5*c,q.z);if(!up||!dn||Math.hypot(up[0]-dn[0],up[1]-dn[1])<(small?13.7:15))continue;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,bad=false;for(const[i,j]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const lx=i*q.w,ly=j*q.h,p=E.at(q.x+lx*c+ly*s,q.y-lx*s+ly*c,q.z);if(!p){bad=true;break;}x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}if(bad||x1<20||x0>W-20||y0<topY-10||y0>H)continue;const sl=(y1-y0)*.12;L.push([q,[x0-9,y0+sl,x1+9,y1-sl],px]);}
    L.sort((a,b)=>(b[0].a>.5)-(a[0].a>.5)||b[0].first-a[0].first||b[2]-a[2]);for(const[q,b]of L){if(b[0]<-7||b[2]>W+7){const vis=(Math.min(W,b[2])-Math.max(0,b[0]))/(b[2]-b[0]);if(vis<.94)continue;}if(took.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))continue;took.push(b);q.to=1;if(++nw>=(small?3:6))break;}
    let busy=false;wl.forEach((q,i)=>{const k=calm?1:Math.min(1,dt/260);if(q.a<q.to)q.a=Math.min(q.to,q.a+k);else if(q.a>q.to)q.a=Math.max(q.to,q.a-k);if(q.a!==q.to)busy=true;see[i]=q.a*q.a*(3-2*q.a);});return busy;}

  /* --- one frame --- */
  function paint(now){const gl=E.gl;E.cam(cur,cyT);let busy=false;if(ready){pinsNow();busy=wordsNow(now);}E.landscape();if(!ready)return false;E.blend();const C=E.C,dp=E.dpr,s=sOf(cur.d);
    let p=E.prog('edge'),u=E.base(p);gl.uniform1f(u.uW,1.15);gl.uniform1f(u.uAl,.40*smooth(70,24,s));gl.bindVertexArray(edges.v);gl.drawElements(gl.TRIANGLES,edges.n,gl.UNSIGNED_INT,0);
    /* births */
    gl.disable(gl.DEPTH_TEST);p=E.prog('dots');u=E.base(p);const pt=clamp(2.2+26/s,2.7,6.2);dotStep=pt*.98*cur.d/C.F;gl.uniform1f(u.uYear,year);gl.uniform1f(u.uStep,dotStep);gl.uniform1f(u.uPt,pt*dp);gl.uniform1f(u.uOnly,only);gl.uniform1f(u.uAl,s>40?.75:1);gl.bindVertexArray(dots.v);gl.drawArrays(gl.POINTS,0,dots.n);
    /* shadows of the lines on the ground, then the lines */
    gl.enable(gl.DEPTH_TEST);p=E.prog('line');u=E.base(p);const lw=clamp(1.5+13/s,2,3.6);gl.uniform1f(u.uYear,year);gl.uniform1f(u.uOnly,only);gl.uniform1f(u.uAll,year>=1938?1:0);gl.uniform3fv(u.uCol,[...LINE[0],...LINE[4],...LINE[5],...LINE[6],...LINE[7]].slice(0,3).concat(LINE[4],LINE[5],LINE[6],LINE[7]));gl.bindVertexArray(arcs.v);
    gl.uniform1f(u.uFlat,1);gl.uniform1f(u.uW,lw*1.5);gl.drawElements(gl.TRIANGLES,arcs.n,gl.UNSIGNED_INT,0);gl.uniform1f(u.uFlat,0);gl.uniform1f(u.uW,lw);gl.drawElements(gl.TRIANGLES,arcs.n,gl.UNSIGNED_INT,0);
    /* the names on the ground go over the lines, so no letter is ever cut through */
    if(words){gl.disable(gl.DEPTH_TEST);p=E.prog('word');u=E.base(p);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,words.t);gl.uniform1i(u.tA,4);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(u.uTurn,turn());gl.uniform1fv(u.uSee,see);gl.uniform1f(u.uF,C.F);gl.uniform1f(u.uAl,1);gl.bindVertexArray(words.v);gl.drawElements(gl.TRIANGLES,words.n,gl.UNSIGNED_INT,0);}
    /* heads */
    gl.enable(gl.DEPTH_TEST);
    const h=[];for(const e of arcList){if(year<=e.y0||year>=e.y1||h.length>=7*160||only&&e.l!==only)continue;const q=(year-e.y0)/(e.y1-e.y0)*e.n,i=Math.min(e.n-1,q|0),f=q-i,a=e.pts[i],b=e.pts[i+1];h.push(mixn(a[0],b[0],f),mixn(a[1],b[1],f),mixn(a[2],b[2],f),...LINE[e.l],1);}
    if(h.length){gl.bindBuffer(gl.ARRAY_BUFFER,heads.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(h));p=E.prog('glow');u=E.base(p);gl.uniform1f(u.uPt,(small?20:25)*dp);gl.bindVertexArray(heads.v);gl.drawArrays(gl.POINTS,0,h.length/7);}
    gl.bindVertexArray(null);gl.depthMask(true);return busy;
  }
  let dotStep=1,leg=0,legT=0,held='',busy=false;const HOLD=2600;
  function words2(){const y=Math.floor(year+.001);if(elY.textContent!==String(y)){elY.textContent=y;track.setAttribute('aria-valuenow',y);}let b=0;for(let i=0;i<BEATS.length;i++)if(year>=BEATS[i].y-.5)b=i;if(b!==beat){if(beat>=0)say('beat',{year:BEATS[b].y,playing});beat=b;elT.innerHTML='<em></em>'+BEATS[b].t;elT.classList.remove('lm-inn');void elT.offsetWidth;elT.classList.add('lm-inn');}const tag=y-BEATS[b].y>3&&b<BEATS.length-1?BEATS[b].y+'':'',em=elT.firstChild;if(em&&em.textContent!==tag)em.textContent=tag;track.setAttribute('aria-valuetext',y+'. '+elT.textContent);
    const k=(year-Y0)/(Y1-Y0);knob.style.transform=`translateX(${(k*tw).toFixed(1)}px)`;track.style.setProperty('--k',(k*100).toFixed(2)+'%');}
  const upright=window.matchMedia('(orientation:portrait)'),rest=()=>document.hidden||upright.matches;
  const wake=()=>{if(!raf&&alive&&!rest()){last=0;raf=requestAnimationFrame(frame);}};
  function frame(t){raf=0;if(!alive)return;const dt=last?Math.min(64,t-last):16;last=t;let more=false;
    let idle=false;if(playing){const a=BEATS[leg].y,b=BEATS[leg+1].y,go=leg<2?5200:3900;legT+=dt;if(legT<HOLD){year=a;idle=true;}else{year=Math.min(b,a+(b-a)*(legT-HOLD)/go);if(year>=b){leg++;legT=0;if(leg>=BEATS.length-1)stop();}}more=playing;}
    if(!free){const g=auto(year);if(calm||!ready)Object.assign(cur,g);else{const k=1-Math.exp(-dt/(playing?260:420));let dh=g.h-cur.h;while(dh>Math.PI)dh-=2*Math.PI;while(dh<-Math.PI)dh+=2*Math.PI;cur.x+=(g.x-cur.x)*k;cur.y+=(g.y-cur.y)*k;cur.d*=Math.exp(Math.log(g.d/cur.d)*k);cur.h+=dh*k;cur.p+=(g.p-cur.p)*k;if(Math.hypot(g.x-cur.x,g.y-cur.y)>cur.d*.0004||Math.abs(Math.log(g.d/cur.d))>.0006||Math.abs(dh)>.0006)more=true;}}
    else{if(vel){free.x+=vel.x*dt;free.y+=vel.y*dt;if(vel.z)free.d*=Math.exp(vel.z*dt);if(vel.h)free.h+=vel.h*dt;const q=Math.exp(-dt/(vel.t||260));vel.x*=q;vel.y*=q;if(vel.z)vel.z*=q;if(vel.h)vel.h*=q;if(Math.hypot(vel.x,vel.y)/cur.d<2e-6&&Math.abs(vel.z||0)<2e-5&&Math.abs(vel.h||0)<2e-5)vel=null;else more=true;}limit(free);Object.assign(cur,free);}
    if(fade<1&&ready){fade=calm?1:Math.min(1,fade+dt/900);E.alpha=ease(fade);root.style.setProperty('--in',E.alpha);if(fade<1)more=true;}
    const key=year+'|'+cur.x+'|'+cur.y+'|'+cur.d+'|'+cur.h;if(!(idle&&key===held&&fade>=1))try{words2();busy=paint(t);if(busy)more=true;else if(idle)held=key;landed(t);}catch(e){return fail(e);}
    if(more&&dt>0&&ready&&fade>=1){slow=slow*.95+dt*.05;if(++seenN>45&&slow>25&&E.q>.55){E.q*=.8;seenN=0;slow=16;E.size(W,H);}}
    if(more&&!rest())raf=requestAnimationFrame(frame);else last=0;}
  let slow=16,seenN=0;

  /* --- the timeline --- */
  let tw=1;const hist=()=>{const c={};for(const p of window.PLACES)for(const y of p[4])c[y]=(c[y]||0)+1;const o=[];for(let y=Y0;y<Y1;y+=3){let s=0;for(let k=0;k<3;k++)s+=c[y+k]||0;o.push(s/3);}return o;};const bars=hist(),mx=Math.max(...bars);
  function drawTrack(){const w=tw,X=y=>(y-Y0)/(Y1-Y0)*w,s=$('.lm-track svg');s.setAttribute('viewBox',`0 0 ${w} 78`);s.setAttribute('width',w);s.setAttribute('height',78);let h='';const bw=w/bars.length;bars.forEach((b,i)=>{const hh=b?Math.max(1.5,Math.sqrt(b/mx)*27):0;if(hh)h+=`<rect x="${(i*bw+.5).toFixed(1)}" y="${(32-hh).toFixed(1)}" width="${Math.max(1,bw-1.2).toFixed(1)}" height="${hh.toFixed(1)}"/>`;});
    let k='',l='';for(let y=1690;y<=Y1;y+=10)k+=`<path d="M${X(y).toFixed(1)} ${38}v${nyr.includes(y)?9:5}"/>`;for(const y of nyr)l+=`<text x="${X(y).toFixed(1)}" y="69" text-anchor="middle">${y}</text>`;
    s.innerHTML=`<g class="b0">${h}</g><g class="tk">${k}</g><g class="lb">${l}</g>`;}
  const yAt=e=>{const r=track.getBoundingClientRect(),pad=parseFloat(getComputedStyle(track).paddingLeft)||0;return clamp(Y0+(e.clientX-r.left-pad)/tw*(Y1-Y0),Y0,Y1);};
  let sc=false;const scrub=e=>{stop();free=null;vel=null;sync();year=Math.round(yAt(e));wake();};
  on(track,'pointerdown',e=>{sc=true;track.setPointerCapture(e.pointerId);scrub(e);});on(track,'pointermove',e=>sc&&scrub(e));on(track,'pointerup',()=>sc=false);on(track,'pointercancel',()=>sc=false);
  on(track,'keydown',e=>{const d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5,PageUp:25,PageDown:-25}[e.key];let y=year;if(e.key==='Home')y=Y0;else if(e.key==='End')y=Y1;else if(d)y=clamp(year+d,Y0,Y1);else return;e.preventDefault();stop();free=null;sync();year=y;wake();});
  const icon=p=>{play.innerHTML=p?'<svg viewBox="0 0 24 24"><path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M7.5 4v16l13-8z"/></svg>';play.setAttribute('aria-label',p?'Pause':'Play');};
  function start(){if(!alive)return;held='';if(year>=BEATS[BEATS.length-1].y-.5){year=Y0;fade=0;Object.assign(cur,auto(year));}free=null;vel=null;sync();
    if(calm){/* no flying: step from scene to scene */const n=BEATS.find(b=>b.y>year+.5)||BEATS[0];year=n.y;wake();return;}leg=0;while(leg<BEATS.length-2&&year>=BEATS[leg+1].y)leg++;{const a=BEATS[leg].y,b=BEATS[leg+1].y;legT=year-a<.5?(fade<1?-700:900):HOLD+(year-a)/(b-a)*(leg<2?5200:3900);}playing=true;icon(1);say('start',{year:Math.floor(year)});wake();}
  function stop(){if(!playing)return;playing=false;icon(0);say('stop',{year:Math.floor(year)});}
  play.onclick=()=>playing?stop():start();if(calm)play.setAttribute('aria-label','Next scene');
  foll.onclick=()=>{free=null;vel=null;sync();wake();};
  const zoom=k=>{loose();if(calm)free.d*=Math.exp(k);else vel={x:0,y:0,z:k/200,t:200};wake();};$('.lm-in').onclick=()=>zoom(-.5);$('.lm-out').onclick=()=>zoom(.5);
  root.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>{const l=+b.dataset.line;only=only===l?0:l;chips();wake();});
  const chips=()=>root.querySelectorAll('[data-line]').forEach(c=>c.setAttribute('aria-pressed',String(+c.dataset.line===only)));chips();
  $('.lm-about').onclick=()=>{stop();say('open',{kind:'about'});opts.onAbout&&opts.onAbout();};

  /* --- hands on the map --- */
  const pts=new Map();let moved=0,two=null,trail=[],spin=false,tap0=0,tapX=0,tapY=0;
  const loc=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
  /* move so that ground under a finger stays under it */
  const drag=(a,b)=>{E.cam(free,cyT);const p=E.pick(a[0],a[1]),q=E.pick(b[0],b[1]);if(!p||!q){const m=cur.d/E.C.F;const dx=(a[0]-b[0])*m,dy=(b[1]-a[1])*m*1.6;free.x+=dx*Math.cos(free.h)+dy*Math.sin(free.h);free.y+=-dx*Math.sin(free.h)+dy*Math.cos(free.h);return;}let dx=p[0]-q[0],dy=p[1]-q[1];const l=Math.hypot(dx,dy),mx=cur.d*.35;if(l>mx){dx*=mx/l;dy*=mx/l;}free.x+=dx;free.y+=dy;};
  on(cv,'pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,loc(e));if(pts.size===1){moved=0;trail=[];}two=null;vel=null;spin=e.button===2||e.shiftKey||e.ctrlKey;});
  on(cv,'pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const q=loc(e),dx=q[0]-p[0],dy=q[1]-p[1];if(pts.size===1&&moved+Math.abs(dx)+Math.abs(dy)<7){moved+=0;if(Math.abs(dx)+Math.abs(dy)<7)return;}moved+=Math.abs(dx)+Math.abs(dy);loose();stop();
    if(pts.size===1){pts.set(e.pointerId,q);if(spin){free.h+=dx*.005;free.p+=dy*.004;}else{const x=free.x,y=free.y;drag(p,q);trail.push([e.timeStamp,free.x-x,free.y-y]);if(trail.length>8)trail.shift();}}
    else{const ids=[...pts.keys()].slice(0,2),A=ids.map(i=>pts.get(i));pts.set(e.pointerId,q);const B=ids.map(i=>pts.get(i));const mid=v=>[(v[0][0]+v[1][0])/2,(v[0][1]+v[1][1])/2],dist=v=>Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]),ang=v=>Math.atan2(v[1][1]-v[0][1],v[1][0]-v[0][0]);
      const m0=mid(A),m1=mid(B),d0=dist(A),d1=dist(B);let da=ang(B)-ang(A);if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;
      if(!two)two={a0:ang(A),d0,my:m0[1],tilt:false,turn:false};const both=Math.abs(m1[1]-two.my)>34&&Math.abs(d1/two.d0-1)<.09&&Math.abs(ang(B)-two.a0)<.09;if(both)two.tilt=true;
      if(two.tilt&&Math.abs(d1/two.d0-1)<.16){free.p+=(m1[1]-m0[1])*.0042;}
      else{const under=()=>{E.cam(free,cyT);return E.pick(m1[0],m1[1]);};const g=under();if(d1>20)free.d*=clamp(d0/d1,.8,1.25);if(Math.abs(ang(B)-two.a0)>.13)two.turn=true;if(two.turn)free.h-=da;limit(free);const g2=under();if(g&&g2){free.x+=clamp(g[0]-g2[0],-cur.d,cur.d);free.y+=clamp(g[1]-g2[1],-cur.d,cur.d);}drag(m0,m1);}}
    limit(free);wake();});
  const up=e=>{if(!pts.has(e.pointerId))return;const q=loc(e);pts.delete(e.pointerId);two=null;if(pts.size)return;if(e.type==='pointerup'&&moved<7){const now=e.timeStamp;if(now-tap0<330&&Math.hypot(q[0]-tapX,q[1]-tapY)<30){tap0=0;zoom(-.7);return;}tap0=now;tapX=q[0];tapY=q[1];tap(q);return;}
    if(free&&!spin&&trail.length>2&&!calm){const t=trail.filter(v=>e.timeStamp-v[0]<110);if(t.length>1){const T=Math.max(16,t[t.length-1][0]-t[0][0]+12);vel={x:t.reduce((s,v)=>s+v[1],0)/T*.8,y:t.reduce((s,v)=>s+v[2],0)/T*.8,t:190};const v=Math.hypot(vel.x,vel.y),m=cur.d*.0022;if(v>m){vel.x*=m/v;vel.y*=m/v;}wake();}}};
  on(cv,'pointerup',up);on(cv,'pointercancel',up);on(cv,'contextmenu',e=>e.preventDefault());
  on(cv,'wheel',e=>{e.preventDefault();loose();vel=null;const q=loc(e);E.cam(free,cyT);const g=E.pick(...q);free.d*=Math.exp(clamp(e.deltaY,-120,120)*(e.ctrlKey?.008:.0016));limit(free);E.cam(free,cyT);const g2=E.pick(...q);if(g&&g2){free.x+=g[0]-g2[0];free.y+=g[1]-g2[1];}limit(free);wake();},{passive:false});
  on(cv,'keydown',e=>{const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(m){e.preventDefault();loose();const k=cur.d*.14,s=Math.sin(free.h),c=Math.cos(free.h);free.x+=k*(m[0]*c+m[1]*s);free.y+=k*(-m[0]*s+m[1]*c);limit(free);wake();}else if(e.key==='+'||e.key==='=')zoom(-.4);else if(e.key==='-')zoom(.4);});
  const upTo=(a,y)=>{let lo=0,hi=a.length;while(lo<hi){const m=lo+hi>>1;if(a[m]<=y)lo=m+1;else hi=m;}return lo;};
  function tap(q){let best=null,bd=1e9;for(const p of places){const n=upTo(p.yrs,year);if(!n)continue;const s=E.at(p.x,p.y,p.z);if(!s||!s[3])continue;const ext=dotStep*Math.sqrt(n)*E.C.F/s[2],d=Math.hypot(s[0]-q[0],s[1]-q[1]);if(d>Math.max(30,ext+10))continue;const k=d/Math.max(20,ext)*(p.vague?1.5:1);if(k<bd){bd=k;best=[p,n];}}if(best){stop();say('open',{kind:'place',year:Math.floor(year)});opts.onPlace&&opts.onPlace(best[0],Math.floor(year),best[1]);}}

  /* --- sizes, start, end --- */
  function size(){const r=root.getBoundingClientRect();if(!r.width||!r.height)return;W=r.width;H=r.height;small=H<480;E.size(W,H);const t=track,cs=getComputedStyle(t);tw=t.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);const b=$('.lm-bar').getBoundingClientRect();barH=b.height;topY=$('.lm-zoom').getBoundingClientRect().top-r.top;cyT=clamp((topY+10+H-barH)/2/H,.3,.56);
    const box=(el,m)=>{const q=el.getBoundingClientRect();return q.width?[q.left-r.left-m,q.top-r.top-m,q.right-r.left+m,q.bottom-r.top+m]:null;};boxT=box(title,12);boxes=[[0,H-barH-4,W,H],...[...root.querySelectorAll('.lm-zoom button,.lm-chips button')].map(e=>box(e,5)).filter(Boolean)];drawTrack();if(pins.length)measure();if(free)limit(free);wake();}
  const ro=new ResizeObserver(size);ro.observe(root);let resume=false,late=0;
  const turned=()=>{if(!alive)return;clearTimeout(late);if(rest()){if(playing){stop();resume=true;}cancelAnimationFrame(raf);raf=0;last=0;return;}size();late=setTimeout(()=>alive&&size(),350);if(resume){resume=false;start();}};on(document,'visibilitychange',turned);on(upright,'change',turned);
  icon(0);size();words2();
  let autoplay=false;
  const fonts=document.fonts?Promise.race([Promise.all([document.fonts.load('650 52px "LM Archivo"'),document.fonts.load('400 90px "LM League"')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>0):Promise.resolve();
  E.onpic=()=>wake();
  Promise.all([E.load(KEYS),fonts]).then(()=>{if(!alive)return;build();buildWords();buildPins();ready=true;root.classList.add('lm-on');size();Object.assign(cur,auto(year));wake();if(autoplay)start();}).catch(fail);
  function destroy(){if(!alive)return;stop();alive=false;clearTimeout(late);cancelAnimationFrame(raf);raf=0;ro&&ro.disconnect();off.forEach(f=>f());off.length=0;pins.length=0;if(E)E.free();root.innerHTML='';root.classList.remove('lm-on','lm-free');}
  return{destroy,start(){ready?start():autoplay=true;},stop,go(y){stop();free=null;vel=null;sync();year=clamp(+y,Y0,Y1);wake();},line(l){only=l;chips();wake();},get state(){return{year,ready,free:!!free,playing,cur:{...cur},raf:!!raf};},look(c){free={...cur,...c};limit(free);sync();wake();}};
};
window.LivingMap.colors=HEX;window.LivingMap.beats=BEATS;window.LivingMap.pins=PINS;
/*ROUTE-START*/
/* ---------- the wagon trip of 1906, on the same ground ---------- */
const PL={hamlin:[-100.126,32.885,'Hamlin'],snyder:[-100.918,32.718,'Snyder'],gail:[-101.445,32.770,'Gail'],elida:[-103.654,33.946,'Elida'],roswell:[-104.523,33.394,'Roswell'],sands:[-103.93,33.36,'The Sand Hills'],caprock:[-103.709,33.393,'Caprock'],bronco:[-103.063,33.256,'Bronco'],twin:[-102.985,33.245,''],gomez:[-102.38,33.19,'Gomez'],brownfield:[-102.274,33.181,'Brownfield'],tahoka:[-101.794,33.167,'Tahoka'],roby:[-100.378,32.744,'Roby']};
const PATH=['hamlin','snyder','gail','elida','roswell','sands','caprock','bronco','twin','gomez','brownfield','tahoka','snyder','roby','hamlin'];
/* one view for each entry of window.ROUTE. w = snow on the ground, n = night, f = snow falling, b = the fire, d = windmills down, fit = places that must be in the picture whatever its shape */
const VIEW=[
{c:[-102.15,33.12],s:5.0,h:-64,p:40,w:0,n:.12,f:0,b:0,d:0,show:['hamlin','roswell','gail'],fit:['hamlin','roswell']},
{c:[-101.75,32.98],s:3.2,h:-58,p:36,w:0,n:.22,f:0,b:0,d:0,show:['gail','snyder','hamlin','roswell'],fit:['gail','snyder','roswell']},
{c:[-104.0,33.5],s:2.7,h:-68,p:30,w:.18,n:.5,f:0,b:0,d:0,show:['roswell','elida','caprock'],fit:['roswell','elida','caprock','twin']},
{c:[-103.82,33.37],s:1.7,h:62,p:30,w:.32,n:.42,f:0,b:0,d:0,show:['sands','caprock','bronco'],fit:['sands','bronco']},
{c:[-102.985,33.262],s:.86,h:38,p:15,w:1,n:.80,f:1,b:0,d:0,show:[]},
{c:[-102.985,33.255],s:.70,h:44,p:13,w:1,n:1,f:.8,b:1,d:1,show:[]},
{c:[-102.96,33.25],s:1.15,h:58,p:20,w:1,n:0,f:0,b:0,d:2,show:['bronco','gomez']},
{c:[-102.42,33.19],s:1.5,h:70,p:30,w:.85,n:.06,f:0,b:0,d:2,show:['gomez','brownfield','bronco'],fit:['gomez','bronco']},
{c:[-101.85,33.13],s:2.0,h:82,p:33,w:.42,n:.16,f:0,b:0,d:2,show:['tahoka','brownfield','gail','snyder'],fit:['tahoka','snyder','brownfield']},
{c:[-101.75,33.05],s:4.9,h:104,p:39,w:.22,n:.30,f:0,b:0,d:2,show:['hamlin','roby','snyder','tahoka','gomez','roswell','gail'],fit:['hamlin','gomez']}];
window.LivingRoute=function(box,o){
  o=o||{};const calm=calmQ();let E=null,alive=true,raf=0,idx=0,W=0,H=0,D=1,ready=false,shown=true,fb=null,fade=0,last=0,due=-1,fbT=0;const upright=window.matchMedia('(orientation:portrait)'),rest=()=>document.hidden||upright.matches;const off=[];const on=(el,ev,fn)=>{el.addEventListener(ev,fn);off.push(()=>el.removeEventListener(ev,fn));};
  /* tells the page when the wagon pulls up somewhere */
  const tell=i=>window.tell&&window.tell('wagon',{stop:i+1});
  const had=box.classList.contains('lm');box.classList.add('lm','lm-way');const shell=document.createElement('div');shell.className='lm-shell';shell.innerHTML='<canvas class="lm-c" role="img" aria-label="The country between Hamlin, Texas, and Roswell, New Mexico, with the wagon route drawn on it"></canvas><canvas class="lm-2" aria-hidden="true"></canvas><div class="lm-pins"></div>';box.appendChild(shell);
  const cv=shell.firstChild,c2=shell.children[1],x=c2.getContext('2d'),pinBox=shell.lastChild;
  const clean=()=>{if(!alive)return;alive=false;cancelAnimationFrame(raf);raf=0;ro.disconnect();io.disconnect();off.forEach(f=>f());if(E)E.free();shell.remove();if(!had)box.classList.remove('lm');box.classList.remove('lm-way');};
  const fail=e=>{if(!alive)return;if(e&&window.console)console.warn('Living route:',e.message||e);clean();if(o.onFail)o.onFail();else if(window.RouteMap){fb=window.RouteMap(box,o);fb.go(idx,1);}};
  const ro=new ResizeObserver(()=>size()),io=new IntersectionObserver(q=>{shown=q[q.length-1].isIntersecting;if(shown)kick();});
  const api={go,get i(){return idx;},destroy(){clearTimeout(fbT);fb?fb.destroy():clean();},get busy(){return ready&&fade>=1&&k01()>=1?'false':'true';},get state(){return{ready};}};
  try{E=Engine(cv,{focal:1.05,keep:o.keep});}catch(e){E=null;}
  if(!E){setTimeout(()=>fail('no WebGL'),0);return api;}
  on(cv,'webglcontextlost',()=>fail('context lost'));
  const tx=wx(PL.twin[0]),ty=wy(PL.twin[1]);const lens3=c=>{const sp=Math.exp(c.s),ppu=Math.min(W,H*1.25)/(sp*DEG);E.cam({x:c.x,y:c.y,d:1.05*H/ppu,h:c.h,p:c.p},mixn(.56,.70,smooth(26*RAD,14*RAD,c.p)));return sp;};
  /* pull back until every place this view needs is inside the frame */
  const pose=i=>{const c=pose0(i),f=VIEW[i].fit;if(f&&W&&H&&E.H)for(let n=0;n<22;n++){lens3(c);const mx=Math.min(70,W*.12);if(f.every(k=>{const a=wx(PL[k][0]),b=wy(PL[k][1]),q=E.at(a,b,ground(E.H,a,b));return q&&q[0]>mx&&q[0]<W-mx&&q[1]>Math.min(64,H*.13)&&q[1]<H-Math.min(54,H*.12);}))break;c.s+=.06;}return c;};
  const pose0=i=>{const v=VIEW[i];return{x:wx(v.c[0]),y:wy(v.c[1]),s:Math.log(v.s),h:v.h*RAD,p:v.p*RAD,leg:window.ROUTE?window.ROUTE[i].leg:0,w:v.w,n:v.n,f:v.f,b:v.b,d:v.d};};
  const cur=pose0(0);let from={...cur},to={...cur},t0=-1e9,dur=1;const k01=()=>calm?1:Math.min(1,(performance.now()-t0)/dur);
  /* route */
  let way=null,lens=[],towns=[];
  function build(){const pts=[],out={a:[],count:0},ix=[];lens=[0];let L=0;PATH.forEach((k,i)=>{const a=[wx(PL[k][0]),wy(PL[k][1])];if(!i){pts.push(a);return;}const b=pts[pts.length-1],n=Math.max(2,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.4));for(let j=1;j<=n;j++)pts.push([mixn(b[0],a[0],j/n),mixn(b[1],a[1],j/n)]);L+=Math.hypot(a[0]-b[0],a[1]-b[1]);lens.push(L);});
    const p3=pts.map(p=>[p[0],p[1],ground(E.H,p[0],p[1])+.5]),far=[0];for(let i=1;i<p3.length;i++)far.push(far[i-1]+Math.hypot(p3[i][0]-p3[i-1][0],p3[i][1]-p3[i-1][1]));ribbon(out,ix,p3,(i,a)=>a.push(far[i]));
    way=E.mesh('way',new Float32Array(out.a),[['aP',3],['aQ',3],['aS',1],['aL',1]],new Uint32Array(ix));
    for(const k in PL){if(!PL[k][2])continue;const e=document.createElement('div');e.className='lm-town';e.innerHTML=(k==='sands'?'':'<i></i>')+`<span>${PL[k][2]}</span>`;pinBox.appendChild(e);const X=wx(PL[k][0]),Y=wy(PL[k][1]);towns.push({k,e,x:X,y:Y,z:ground(E.H,X,Y),w:0,m:''});}
    towns.forEach(t=>t.w=t.e.lastChild.offsetWidth);}
  const along=g=>{const i=Math.min(PATH.length-2,Math.max(0,Math.floor(g))),f=clamp(g-i,0,1),a=PL[PATH[i]],b=PL[PATH[i+1]];return{x:mixn(wx(a[0]),wx(b[0]),f),y:mixn(wy(a[1]),wy(b[1]),f),l:mixn(lens[i],lens[i+1],f)};};
  /* --- drawn things --- */
  let seed=1906;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647,rnd=Array.from({length:640},rand),flakes=Array.from({length:300},()=>{const d=rand();return{x:rand(),y:rand(),s:.6+d*d*2.6,v:.05+d*.15,w:rand()*6};});
  const puff=(r,g,b,k=.42)=>{const c=document.createElement('canvas');c.width=c.height=64;const y=c.getContext('2d'),q=y.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,`rgba(${r},${g},${b},.95)`);q.addColorStop(.45,`rgba(${r},${g},${b},${k})`);q.addColorStop(1,`rgba(${r},${g},${b},0)`);y.fillStyle=q;y.fillRect(0,0,64,64);return c;};
  const HOT=puff(255,226,130),MID=puff(255,140,40),RED=puff(196,44,20),FLK=puff(250,252,255,.8),SHD=puff(6,10,26,.5);
  const mill=(mx,my,s,spin,fall,dir,c)=>{x.save();x.translate(mx,my);x.rotate(dir*fall*1.40);x.lineJoin='round';x.strokeStyle=c;x.fillStyle=c;const ln=(w,...p)=>{x.lineWidth=Math.max(.9,s*w);x.beginPath();for(let i=0;i<p.length;i+=4){x.moveTo(p[i]*s,p[i+1]*s);x.lineTo(p[i+2]*s,p[i+3]*s);}x.stroke();},hw=h=>.2-.145*h;x.lineCap='butt';
    ln(.022,-.075,0,-.03,-.96,.075,0,.03,-.96);ln(.046,-.2,.01,-.055,-1,.2,.01,.055,-1);for(let k=0;k<3;k++){const a=.05+k*.3,b=a+.3,p=hw(a),q=hw(b);ln(.02,-p,-a,q,-b,p,-a,-q,-b);ln(.034,-p-.03,-a,p+.03,-a);}ln(.034,-hw(.95)-.05,-.95,hw(.95)+.05,-.95);x.fillRect(-s*.012,-s*.95,s*.024,s*.95);x.lineCap='round';
    x.translate(0,-s*1.04);ln(.026,0,0,.4,0);for(let k=0;k<5;k++)x.fillRect(s*.36,s*(-.105+k*.043),s*(.19+k%2*.012),s*.036);x.rotate(spin*(1-fall));for(let g=0;g<6;g++)for(let k=0;k<6;k++){x.save();x.rotate(g*Math.PI/3+(k-2.5)*.147);x.fillRect(s*.11,-s*.012,s*.2,s*.024);x.restore();}
    for(let g=0;g<6;g++){const q=g*Math.PI/3+Math.PI/6;ln(.018,0,0,Math.cos(q)*.27,Math.sin(q)*.27);}x.lineWidth=Math.max(.9,s*.016);x.beginPath();x.arc(0,0,s*.15,0,7);x.moveTo(s*.265,0);x.arc(0,0,s*.265,0,7);x.stroke();x.beginPath();x.arc(0,0,s*.035,0,7);x.fill();x.restore();};
  const blaze=(cx,cy,s,ts,a)=>{x.save();x.globalCompositeOperation='lighter';for(let i=0;i<150;i++){const u=(ts*.00046*(.7+rnd[i]*.6)+rnd[i+200])%1,side=(rnd[i+400]-.5)*1.7,k=1-Math.abs(side)*.62,px=cx+side*s*(.52-u*.34)+Math.sin(ts*.0026+i*1.7)*s*.05*u,py=cy-s*.03-u*s*(.5+rnd[i+300]*.75)*k,r=s*(.15-.115*u)*(.6+k*.5);x.globalAlpha=a*Math.pow(1-u,1.3)*(u<.12?u*8:1)*(u<.2?.13:.26);x.drawImage(u<.2?HOT:u<.52?MID:RED,px-r,py-r*2.1,r*2,r*3.6);}
    x.fillStyle='#FFD98A';for(let i=0;i<30;i++){const u=(ts*.00028*(.6+rnd[i+90])+rnd[i+60])%1;x.globalAlpha=a*(1-u)*.9;x.fillRect(cx+(rnd[i+30]-.5)*s*1.3+Math.sin(ts*.0016+i*2)*s*.12,cy-u*s*2.1,2.2,2.2);}x.restore();};
  const Q={top:new Path2D('M-86-44C-96-104-72-122-48-118-30-128 6-128 24-118 48-124 78-106 76-44Z'),end:new Path2D('M36-121C58-120 78-104 76-44H50C54-78 52-104 36-121Z'),rib:new Path2D('M-46-117C-54-96-54-70-50-44M-10-124C-14-100-14-70-12-44M24-118C32-96 32-70 28-44'),bed:new Path2D('M-96-46H90L80-16H-84ZM88-26L148-6 146 0 86-18Z')};
  /* a covered wagon seen from the side; s is its length in pixels */
  const wagon=(mx,my,s,cloth,shade,wood)=>{x.save();x.translate(mx,my-s*.085);x.scale(s/200,s/200);x.drawImage(SHD,-130,4,270,44);x.fillStyle=cloth;x.fill(Q.top);x.fillStyle=shade;x.fill(Q.end);x.strokeStyle=wood;const ga=x.globalAlpha;x.globalAlpha=ga*.3;x.lineWidth=3;x.stroke(Q.rib);x.globalAlpha=ga;x.fillStyle=wood;x.fill(Q.bed);for(const[a,b,r]of[[-54,-8,28],[54,-3,23]]){x.lineWidth=7;x.beginPath();x.arc(a,b,r,0,7);x.stroke();x.lineWidth=3.6;x.beginPath();for(let i=0;i<6;i++){const q=i*Math.PI/6+.2;x.moveTo(a+r*Math.cos(q),b+r*Math.sin(q));x.lineTo(a-r*Math.cos(q),b-r*Math.sin(q));}x.stroke();}x.restore();};
  const tent=(mx,my,s,lit,shade)=>{x.drawImage(SHD,mx-s*.8,my-s*.12,s*1.8,s*.3);x.fillStyle=lit;x.beginPath();x.moveTo(mx-s*.62,my);x.lineTo(mx-s*.05,my-s*.72);x.lineTo(mx+s*.3,my+s*.05);x.fill();x.fillStyle=shade;x.beginPath();x.moveTo(mx-s*.05,my-s*.72);x.lineTo(mx+s*.62,my-s*.70);x.lineTo(mx+s*.95,my-s*.02);x.lineTo(mx+s*.3,my+s*.05);x.fill();x.fillStyle='rgba(10,10,24,.55)';x.beginPath();x.moveTo(mx-s*.05,my-s*.72);x.lineTo(mx+s*.05,my+s*.02);x.lineTo(mx-s*.16,my+s*.008);x.fill();};
  const rgb=(a,b,t)=>`rgb(${a.map((v,i)=>Math.round(mixn(v,b[i],clamp(t,0,1)))).join()})`;
  function size(){W=shell.clientWidth;H=shell.clientHeight;if(!W||!H)return;E.size(W,H);D=E.dpr;c2.width=Math.round(W*D);c2.height=Math.round(H*D);refit();}
  function refit(){if(!W||fb)return;const was=k01()>=1;to=pose(idx);while(to.h-cur.h>Math.PI)to.h-=2*Math.PI;while(to.h-cur.h<-Math.PI)to.h+=2*Math.PI;if(was){Object.assign(cur,to);from={...to};}kick();}
  function frame(ts){raf=0;if(!alive||!W)return;const dt=last?Math.min(60,ts-last):16;last=ts;const k=k01(),e=ease(k);for(const q in cur)cur[q]=mixn(from[q],to[q],e);
    if(k>=1&&due>=0&&ready){const i=due;due=-1;tell(i);if(!alive)return;}
    if(ready&&fade<1)fade=calm?1:Math.min(1,fade+dt/800);E.alpha=ease(fade);
    const gl=E.gl,sp=Math.exp(cur.s);
    E.night=cur.n;E.snow=cur.w;E.air=1;const flick=calm?1:.86+.14*Math.sin(ts*.011)*Math.sin(ts*.0047+1);E.fire=[tx+OX,OY-ty,16,cur.b*flick*1.25];
    try{lens3(cur);E.landscape();}catch(er){return fail(er);}
    x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);
    if(ready){const A0=ease(fade),g=along(cur.leg);E.blend();gl.disable(gl.DEPTH_TEST);const p=E.prog('way'),u=E.base(p),ww=clamp(W*.0062,3.6,5.6);gl.uniform1f(u.uW,ww);gl.uniform1f(u.uGo,g.l);gl.uniform1f(u.uAl,A0*mixn(1,.42,smooth(1.5,.8,sp)));gl.uniform1f(u.uGap,Math.pow(2,Math.round(Math.log2(ww*2.4*E.C.d/E.C.F)*2)/2));gl.bindVertexArray(way.v);gl.drawElements(gl.TRIANGLES,way.n,gl.UNSIGNED_INT,0);gl.bindVertexArray(null);gl.depthMask(true);things(g,ts,sp,dt);x.globalAlpha=1;}
    const live=shown&&!rest();if(live&&(k<1||due>=0&&!ready||ready&&fade<1||!calm&&(cur.f>.02||cur.b>.02||sp<1.3&&cur.d<.5)))raf=requestAnimationFrame(frame);else last=0;}
  function things(g,ts,sp,dt){const A=ease(fade);x.globalAlpha=A;const boxes=[],t=E.at(tx,ty,ground(E.H,tx,ty)),near=smooth(1.7,1.0,sp),atTwin=Math.abs(cur.leg-8)<.02;
    const wood=rgb([74,54,38],[20,14,26],cur.n*1.1+cur.b*.2),burnt=rgb([38,28,26],[14,9,16],cur.n),dark=rgb([58,42,32],[18,14,28],cur.n),warm=cur.b,cl=warm>.1?rgb([116,132,176],[236,190,140],warm*.75):rgb([240,232,214],[116,132,176],cur.n*.9),sh=warm>.1?rgb([70,84,128],[150,96,82],warm*.75):rgb([196,184,162],[70,84,128],cur.n*.9);
    if(t&&t[3]){const s=Math.min(H*.42,W*.46,17*E.C.F/t[2]);if(s>18){const f=Math.min(1,cur.d*cur.d),gone=clamp(cur.d-1,0,1),a=t[0],b=t[1],sw=calm?0:ts*.0017,gap=.47,col=f>.3?burnt:wood,al=A*smooth(18,30,s);x.globalAlpha=al;
      if(warm>.02){const r=s*2.7,q=x.createRadialGradient(a,b-s*.25,0,a,b-s*.25,r);q.addColorStop(0,`rgba(255,168,72,${.50*warm})`);q.addColorStop(.35,`rgba(255,128,52,${.20*warm})`);q.addColorStop(1,'rgba(255,120,50,0)');x.fillStyle=q;x.fillRect(a-r,b-s*.25-r,r*2,r*2);}
      if(atTwin&&near>.05){x.globalAlpha=al*near;tent(a+s*1.24,b+s*.10,s*.36,cl,sh);x.globalAlpha=al;}
      if(gone>0&&near>.55){/* what was left in the morning: ash, and the stubs of the timbers */x.globalAlpha=al*gone*smooth(.55,.9,near);boxes.push([a-s*.5,b-s*.12,a+s*.5,b+s*.12]);for(let i=0;i<3;i++)x.drawImage(SHD,a-s*.62,b-s*.13,s*1.24,s*.27);x.strokeStyle=burnt;x.lineCap='round';for(let i=0;i<13;i++){const q=(rnd[i]-.5)*s*.8,z=(rnd[i+20]-.5)*s*.1,l=s*(.05+rnd[i+40]*.12),w=(rnd[i+60]-.5)*1.9;x.lineWidth=s*.026;x.beginPath();x.moveTo(a+q,b+z);x.lineTo(a+q+Math.sin(w)*l,b+z-Math.abs(Math.cos(w))*l);x.stroke();}x.globalAlpha=al;}
      x.globalAlpha=al*(1-gone);x.drawImage(SHD,a-s*(gap+.4),b-s*.05,s*.8,s*.12);x.drawImage(SHD,a+s*(gap-.4),b-s*.02,s*.8,s*.12);
      mill(a-s*gap,b,s,sw,f,1,col);mill(a+s*gap,b+s*.03,s*.92,sw*1.13+1,f,-1,col);if(warm>.02){x.globalAlpha=1;const h=Math.max(0,warm*1.6-.6);blaze(a-s*.34,b+s*.03,s*.95,ts+900,h*.9);blaze(a+s*.36,b+s*.05,s*.85,ts+2300,h*.8);blaze(a,b+s*.06,s*1.55,ts,h);}x.globalAlpha=al;
      if(gone<.6)boxes.push(f>.5?[a-s*1.1,b-s*.3,a+s*1.1,b+s*.1]:[a-s*.85,b-s*1.4,a+s*.95,b+s*.1]);}}
    /* the wagon: beside the windmills when it stops there, otherwise standing on the road */
    x.globalAlpha=A;{const m=t&&t[3]?Math.min(H*.42,W*.46,17*E.C.F/t[2]):0,q=E.at(g.x,g.y,ground(E.H,g.x,g.y));if(q&&q[3]){const L=clamp(4.6*E.C.F/q[2],46,Math.min(W*.17,150)),shift=near*(1-smooth(0,1.2,Math.abs(cur.leg-8))),X=mixn(q[0],t?t[0]-m*1.45:q[0],shift),Y=mixn(q[1],t?t[1]+m*.13:q[1],shift);const Z=mixn(L,m*.50,shift);wagon(X,Y,Z,cl,sh,dark);boxes.push([X-Z*.55,Y-Z*.75,X+Z*.75,Y+3]);}}
    /* names */
    const show=VIEW[idx].show,took=boxes.slice(),hit=a=>took.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]),rank=k=>{const i=show.indexOf(k);return i<0?99:i;};towns.sort((a,b)=>rank(a.k)-rank(b.k));
    for(const n of towns){let m='';const s=show.includes(n.k)&&E.at(n.x,n.y,n.z);if(s&&s[3]&&s[0]>-10&&s[0]<W+10&&s[1]>30&&s[1]<H-14){const a=s[0],b=s[1],w=n.w;const L=[['on r',[a-9,b-19,a+16+w,b+19]],['on l',[a-16-w,b-19,a+9,b+19]],['on t',[a-w/2,b-52,a+w/2,b+9]],['on b',[a-w/2,b+9,a+w/2,b+52]]];if(n.k==='sands')L.splice(0,2);L.sort((p,q)=>(q[0]===n.m)-(p[0]===n.m));for(const[c,r]of L)if(r[0]>8&&r[2]<W-8&&r[1]>8&&r[3]<H-4&&!hit(r)){m=c;took.push(r);break;}if(m)n.e.style.transform=`translate3d(${a.toFixed(1)}px,${b.toFixed(1)}px,0)`;}if(m!==n.m){n.m=m;n.e.className='lm-town '+m;}}
    if(cur.f>.02){for(const f of flakes){if(!calm){f.y=(f.y+f.v*dt*.0022)%1;f.x=(f.x+(f.v*.0019+Math.sin(ts*.0007+f.w)*.00006)*dt+1)%1;}const r=f.s*(W<560?1.3:1.75);x.globalAlpha=Math.min(1,.35+f.s*.24)*cur.f*A;x.drawImage(FLK,f.x*(W+20)-10-r,f.y*(H+20)-10-r,r*2,r*2);}}
  }
  function kick(){if(!raf&&alive&&W&&!rest())raf=requestAnimationFrame(frame);}
  function go(i,fast){i=clamp(i|0,0,VIEW.length-1);if(fb){const was=idx;idx=i;fb.go(i,fast);clearTimeout(fbT);if(!fast)fbT=setTimeout(()=>tell(i),clamp(Math.abs(VIEW[i].c&&window.ROUTE[i].leg-window.ROUTE[was].leg)*900,1500,3400));return;}
    if(!alive){idx=i;return;}from={...cur};idx=i;to=pose(i);while(to.h-from.h>Math.PI)to.h-=2*Math.PI;while(to.h-from.h<-Math.PI)to.h+=2*Math.PI;t0=performance.now();dur=fast||!ready?1:clamp(Math.abs(to.leg-from.leg)*900+Math.abs(to.h-from.h)*700,1900,4000);due=fast?-1:i;kick();}
  const turned=()=>{if(rest()){cancelAnimationFrame(raf);raf=0;last=0;}else{size();setTimeout(()=>alive&&size(),350);}};on(document,'visibilitychange',turned);on(upright,'change',turned);
  E.onpic=kick;ro.observe(shell);io.observe(shell);size();go(0,1);
  const fonts=document.fonts?Promise.race([document.fonts.load('650 17px "LM Archivo"'),new Promise(r=>setTimeout(r,2000))]).catch(()=>0):0;
  Promise.all([E.load(['world','core','tx']),fonts]).then(()=>{if(!alive)return;build();ready=true;refit();}).catch(fail);
  return api;
};
/*ROUTE-END*/
})();
