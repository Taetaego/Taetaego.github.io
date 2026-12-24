(()=>{
'use strict';
const $=s=>document.querySelector(s);
const hero=$('.hero'),cv=$('#sea'),roomA=$('#roomA'),roomB=$('#roomB'),words=$('.words'),bar=$('.bar'),knob=$('.knob'),tag=$('.tag'),veil=hero.querySelector('.veil'),topEl=$('.top'),curA=$('#curA'),curB=$('#curB'),fin=$('#finale'),cv2=$('#sea2'),timeEl=$('.time'),hint=$('.hint'),note=$('.after'),card=hero.querySelector('.card'),cta=$('.cta'),toast=$('.toast'),fb=$('.fallback');
const still=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, sm=t=>t*t*(3-2*t);

/* ───── 하늘과 방 그림 ───── */
const SKY={night:'assets/sky-night.webp',dawn:'assets/sky-dawn.webp',sunrise:'assets/sky-sunrise.webp',morning:'assets/sky-morning.webp',noon:'assets/sky-noon.webp',late:'assets/sky-late.webp',sunset:'assets/sky-sunset.webp',dusk:'assets/sky-dusk.webp'};
const ROOM={
 l:{dawn:'assets/room-l-dawn.webp',morning:'assets/room-l-morning.webp',noon:'assets/room-l-noon.webp',sunset:'assets/room-l-sunset.webp',night:'assets/room-l-night.webp'},
 p:{dawn:'assets/room-p-dawn.webp',morning:'assets/room-p-morning.webp',noon:'assets/room-p-noon.webp',sunset:'assets/room-p-sunset.webp',night:'assets/room-p-night.webp'}};
const CUR={
 l:{dawn:'assets/curtain-l-dawn.webp',morning:'assets/curtain-l-morning.webp',noon:'assets/curtain-l-noon.webp',sunset:'assets/curtain-l-sunset.webp',night:'assets/curtain-l-night.webp'},
 p:{dawn:'assets/curtain-p-dawn.webp',morning:'assets/curtain-p-morning.webp',noon:'assets/curtain-p-noon.webp',sunset:'assets/curtain-p-sunset.webp',night:'assets/curtain-p-night.webp'}};
/* w,h: 그림 크기, bw: 화면을 맞추는 가운데 폭. card: 창턱 카드(가운데 폭 기준 좌표), cur: 커튼 자리(전체 그림 좌표) */
const GEO={l:{w:2400,h:1200,bw:1920,hz:.54,fov:75,xl:.124,xr:.896,yt:.1444,beam:.0473,card:[335,975.2,360,92],cur:[0,0,338,1200]},
 p:{w:1300,h:1690,bw:780,hz:.62,fov:42,xl:.124,xr:.884,yt:.1354,beam:.0425,card:[90,1416.8,356,104],cur:[111,0,184,1690]}};
/* 분: 240(새벽 4시) ~ 1680(다음 날 새벽 4시) */
const SKYKEY=[[240,'night'],[300,'night'],[350,'dawn'],[395,'sunrise'],[540,'morning'],[750,'noon'],[960,'late'],[1110,'sunset'],[1165,'dusk'],[1270,'night'],[1680,'night']];
const ROOMKEY=[[240,'night'],[300,'night'],[360,'dawn'],[410,'dawn'],[540,'morning'],[750,'noon'],[900,'noon'],[1050,'sunset'],[1140,'sunset'],[1270,'night'],[1680,'night']];
const pick=(K,T)=>{let i=0;while(i<K.length-2&&T>K[i+1][0])i++;const [a,n]=K[i],[b,m]=K[i+1];return[n,m,n===m?0:sm(clamp((T-a)/(b-a),0,1))]};
/* 수평선 위 시각 → 가로 자리 */
const XK0=[[240,0],[385,.16],[750,.5],[1125,.84],[1680,1]];
let XK=XK0,txt=null,txtEnd=null,free=false;
const lerpK=(K,x,i,o)=>{let k=0;while(k<K.length-2&&x>K[k+1][i])k++;const a=K[k],b=K[k+1];return mix(a[o],b[o],clamp((x-a[i])/(b[i]-a[i]),0,1))};
const RISE=382,SET=1130;

let W=0,H=0,L='l',G,hz=0,F=1,barL=0,barW=1,apex=70,winTop=0,pic={s:1,il:0,it:0};
let T,shown,dragging=false,used=false,introStart=0;
const now=new Date();T=now.getHours()*60+now.getMinutes();if(T<240)T+=1440;
const qs=new URLSearchParams(location.search),bare=qs.has('bare');if(qs.has('t')){const[h,m]=qs.get('t').split(':').map(Number);T=h*60+(m||0);if(T<240)T+=1440}
shown=T;

/* 해 또는 달의 자리(화면 px) */
function body(t){
  const x=barL+barW*lerpK(XK,t,0,1);let moon=false,e=0;
  if(t>=RISE&&t<=SET)e=Math.sin(Math.PI*(t-RISE)/(SET-RISE));
  else{moon=t>SET+25||t<RISE-25;
    if(moon){const u=t<RISE?t+1440:t;e=clamp(Math.sin(Math.PI*(u-(SET+25))/(RISE+1440-25-SET-25)),0,1)}}
  e=Math.pow(Math.max(e,0),.8);
  /* 글자 아래에서는 낮게 지나가고, 글자가 없는 하늘에서만 높이 뜬다 */
  let ap=apex;
  if(txt&&!bare){const under=Math.max(14,hz-5-(txt[3]+38)),w=free?sm(clamp((x-txt[2]-8)/64,0,1)):0;ap=mix(Math.min(apex,under),apex,w)}
  return{x,y:hz-5-e*ap*(moon&&ap===apex?.62:1),e,moon};
}

/* ───── 배치 ───── */
const imgCache={};
const load=src=>imgCache[src]||(imgCache[src]=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src}));
const box=(el,x,y,w,h)=>{const s=el.style;s.left=x+'px';s.top=y+'px';s.width=w+'px';s.height=h+'px'};
function layout(){
  W=hero.clientWidth;H=hero.clientHeight;L=W/H<.85?'p':'l';G=GEO[L];
  const s=Math.max(W/G.w,H/G.h),iw=G.w*s,ih=G.h*s,il=(W-iw)/2,it=H-ih,bl=il+(G.w-G.bw)/2*s,bw=G.bw*s;
  pic={s,il,it};
  for(const r of[roomA,roomB,fb,...document.querySelectorAll('.lamp')])box(r,il,it,iw,ih);
  const[ux,uy,uw,uh]=G.cur;for(const r of[curA,curB,...document.querySelectorAll('.lampc')])box(r,il+ux*s,it+uy*s,uw*s,uh*s);
  hz=it+G.hz*ih;F=bw/(2*Math.tan(G.fov*Math.PI/360));winTop=it+ih*G.yt;
  barL=Math.max(0,bl+bw*G.xl);const barR=Math.min(W,bl+bw*G.xr);barW=barR-barL;
  const roots=[hero,fin],set=(k,v)=>roots.forEach(r=>r.style.setProperty(k,v));
  set('--hz',hz+'px');set('--bl',barL+'px');set('--bw',barW+'px');set('--wt',winTop+'px');
  let wx,wy;
  if(L==='p'){
    wx=barL+Math.max(14,W*.04);const fs=Math.min((barW-32)/4.8,W>=600?70:60,(hz-winTop)*(W>=600?.15:.14));
    wy=winTop+H*.026;set('--fs',Math.max(42,fs)+'px');set('--ls','17px');
  }else{
    const fs=clamp(Math.min(barW*.094,H*.112),52,148);
    wx=barL+Math.max(24,barW*.06);wy=winTop+H*.022;set('--fs',fs+'px');set('--ls',clamp(W*.0135,16,20)+'px');
  }
  set('--wx',wx+'px');set('--wy',wy+'px');
  /* 창턱 카드 위에 단추 */
  const[cx,cy,cw,ch]=G.card,off=(G.w-G.bw)/2,h=Math.max(44,ch*s),w=Math.max(150,cw*s);
  const cl=il+(off+cx+cw/2)*s-w/2,ct=it+(cy+ch/2)*s-h/2;
  if(L==='p'){set('--ax',barL+10+'px');set('--ay',ct-70+'px');set('--aw',barW-20+'px')}
  else{set('--ax',cl+w+18+'px');set('--ay',ct+h/2-30+'px');set('--aw',Math.min(310,barL+barW-cl-w-30)+'px')}
  set('--cx',il+(off+cx+cw/2)*s-w/2+'px');set('--cy',it+(cy+ch/2)*s-h/2+'px');set('--cw',w+'px');set('--ch',h+'px');set('--cf',clamp(ch*s*.27,15,20)+'px');
  /* 머리글은 창 윗보에 */
  const tl=Math.max(12,barL-20);set('--tl',tl+'px');set('--tw',Math.min(W-tl*2,barW+40)+'px');set('--ty',Math.max(0,it+ih*G.beam-22)+'px');
  words.querySelectorAll('.br').forEach(e=>e.style.display=L==='p'?'block':'inline');
  words.querySelectorAll('.lede span').forEach(e=>e.style.display=L==='p'?'block':'inline');
  const wr=words.getBoundingClientRect(),hr=hero.getBoundingClientRect();
  box(veil,wr.left-hr.left-wr.width*.55,wr.top-hr.top-wr.height*.55,wr.width*2.1,wr.height*2.1);
  apex=Math.max(20,hz-winTop-(L==='p'?50:46));
  txt=[wr.left-hr.left,wr.top-hr.top,wr.right-hr.left,wr.bottom-hr.top];
  const fw=fin.querySelector('.words').getBoundingClientRect(),fr=fin.getBoundingClientRect();
  txtEnd=[fw.left-fr.left,fw.top-fr.top,fw.right-fr.left,fw.bottom-fr.top];
  free=L==='l'&&barL+barW-txt[2]>150;XK=XK0;
  if(free&&!bare){const u=clamp((txt[2]+72-barL)/barW,.5,.74),v=k=>u+(1-u)*k;XK=[[240,0],[385,.07],[540,u],[750,v(.34)],[1125,v(.7)],[1350,v(.8)],[1680,1]]}
  const dpr=Math.min(devicePixelRatio||1,L==='p'?2:1.5);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv2.width=cv.width;cv2.height=cv.height;
  const tk=$('.ticks');tk.innerHTML='';
  for(const[t,n]of[[360,'새벽'],[540,'아침'],[750,'한낮'],[1110,'해 질 녘'],[1380,'밤']]){const x=lerpK(XK,t,0,1)*100;tk.insertAdjacentHTML('beforeend',`<i style="left:${x}%"></i><b style="left:${x}%">${n}</b>`)}
  spread();
  roomKeyShown='';lampShown='';dirty=true;
}
/* 눈금 글자가 붙으면 옆으로만 벌린다(눈금 선은 시각 그대로) */
function spread(){
  const b=[...document.querySelectorAll('.ticks b')];b.forEach(e=>e.style.marginLeft='');
  for(let k=b.length-1;k>0;k--){
    const l=b[k-1],r=b[k],d=10-(r.getBoundingClientRect().left-l.getBoundingClientRect().right);
    if(d>0){l.style.marginLeft=-d*2/3+'px';r.style.marginLeft=d/3+'px'}
  }
}

/* ───── 방 안 빛 섞기 ───── */
let roomKeyShown='',roomSeq=0;
function room(t){
  const[a,b,k]=pick(ROOMKEY,t),key=L+a+b;
  if(key!==roomKeyShown){
    roomKeyShown=key;const seq=++roomSeq,l=L,src=[ROOM[l][a],ROOM[l][b],CUR[l][a],CUR[l][b]],els=[roomA,roomB,curA,curB];
    Promise.all(src.map(load)).then(()=>{if(seq!==roomSeq)return;
      els.forEach((e,i)=>{if(e.getAttribute('src')!==src[i])e.src=src[i]});
      Promise.all(els.map(e=>e.decode())).catch(()=>{}).then(()=>{els.forEach(e=>e.classList.add('on'));const m=pick(ROOMKEY,shown)[2];roomB.style.opacity=curB.style.opacity=m})});
  }else roomB.style.opacity=curB.style.opacity=k;
}

/* ───── 글자색: 지금 하늘을 읽어 대비를 맞춘다 ───── */
const probe={};
const PW=180,PH=49;
function probeOf(n){
  if(probe[n]!==undefined)return probe[n];probe[n]=null;
  load(SKY[n]).then(im=>{if(!im)return;const c=document.createElement('canvas');c.width=PW;c.height=PH;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,PW,PH);probe[n]=x.getImageData(0,0,PW,PH).data;dirty=true;lastInk=-1;kick()});
  return null;
}
const lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
const lum=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);
let inkDark=null,inkAt=0;
const INK={true:[17,28,42],false:[251,247,239]},HALO={true:[255,246,234],false:[8,16,28]};
const seen=document.createElement('canvas'),sx2=seen.getContext('2d',{willReadFrequently:true});
function ink(t){
  /* 지금 그려진 바다와 하늘을 작게 떠서 글 뒤의 색을 잰다. WebGL이 없으면 하늘 그림에서 잰다 */
  let D,A,B,k;
  if(ok){seen.width=Math.ceil(W/4);seen.height=Math.ceil(H/4);sx2.drawImage(cv,0,0,seen.width,seen.height);D=sx2.getImageData(0,0,seen.width,seen.height).data}
  else{const q=pick(SKYKEY,t);A=probeOf(q[0]);B=probeOf(q[1]);k=q[2];if(!A||!B)return false}
  const at=(x,y)=>{
    if(D){const p=(clamp(y/4|0,0,seen.height-1)*seen.width+clamp(x/4|0,0,seen.width-1))*4;return[D[p],D[p+1],D[p+2]]}
    const dx=(x-W/2)/F,dy=(hz-y)/F,n=Math.hypot(dx,dy,1);
    const u=clamp(Math.atan(dx)*180/Math.PI/180+.5,0,1),v=clamp(1-Math.asin(dy/n)*180/Math.PI/48,0,1);
    const p=(Math.min(PH-1,v*PH|0)*PW+Math.min(PW-1,u*PW|0))*4;
    return[mix(A[p],B[p],k),mix(A[p+1],B[p+1],k),mix(A[p+2],B[p+2],k)];
  };
  const hr=hero.getBoundingClientRect(),big=[],small=[];
  const take=(el,list)=>{const rg=document.createRange();rg.selectNodeContents(el);
    for(const r of rg.getClientRects())for(let i=0;i<=28;i++)for(let j=0;j<=4;j++)list.push(at(r.left-hr.left+r.width*i/28,r.top-hr.top+r.height*(.14+.18*j)))};
  for(const el of words.querySelectorAll('h1>span'))take(el,big);
  for(const el of words.querySelectorAll('.lede span'))take(el,small);
  const ratio=(c,dark,v)=>{const fg=lum(...INK[dark]),h=HALO[dark],l=lum(mix(c[0],h[0],v),mix(c[1],h[1],v),mix(c[2],h[2],v));return(Math.max(l,fg)+.05)/(Math.min(l,fg)+.05)};
  const need=(dark,a,b)=>{for(let v=0;v<=.84;v+=.04)if(a.every(c=>ratio(c,dark,v)>=4.6)&&b.every(c=>ratio(c,dark,v)>=4.9))return v;return .88};
  const vd=need(true,big,small),vl=need(false,big,small);
  /* 어두운 하늘에서는 흰 글자를 먼저 쓴다 */
  const ls=big.map(c=>lum(...c)).sort((a,b)=>a-b),dim=ls[ls.length>>1]<.3?.24:0;
  const want=vd+dim<vl+.16;
  if(inkDark===null||(want!==inkDark&&Math.abs(vd+dim-vl)>.08))inkDark=want;
  if((inkDark?vd:vl)>.84)inkDark=!inkDark;
  hero.style.setProperty('--ink',`rgb(${INK[inkDark]})`);
  hero.style.setProperty('--halo',`rgb(${HALO[inkDark]})`);
  hero.style.setProperty('--veil',Math.min(.9,inkDark?vd:vl).toFixed(2));
  /* 수평선 옆 시각 글 */
  const tg=[];take(timeEl,tg);
  const tv={true:need(true,[],tg),false:need(false,[],tg)},td=tv[true]<=tv[false]+.16;
  tag.style.color=`rgb(${INK[td]})`;tag.style.setProperty('--th',`rgb(${HALO[td]})`);
  tag.style.setProperty('--tb',`rgba(${HALO[td]},${Math.min(.9,tv[td]?tv[td]+.06:0).toFixed(2)})`);
  return true;
}

/* 해 곁의 안내: 글, 시각, 머리글, 단추를 피해 해 옆에 놓는다 */
function placeHint(b){
  const hr=hero.getBoundingClientRect(),w=hint.offsetWidth,h=hint.offsetHeight,R=36;
  const no=[words,timeEl,topEl,card].map(e=>{const r=e.getBoundingClientRect();return[r.left-hr.left-6,r.top-hr.top-6,r.right-hr.left+6,r.bottom-hr.top+6]});
  no.push([b.x-28,b.y-28,b.x+28,b.y+28]);
  const L_=[b.x-R-w,b.y-h/2],Rt=[b.x+R,b.y-h/2],Dn=[b.x-w/2,b.y+R],Up=[b.x-w/2,b.y-R-h];
  const list=[...(b.x>barL+barW/2?[L_,Rt]:[Rt,L_]),Dn,Up];
  for(const d of[50,90,130])list.push([b.x-w/2,b.y+R+d],[b.x-w/2,b.y-R-h-d]);
  let best=null,least=1e9;
  for(const[x0,y0]of list){
    const x=clamp(x0,barL+8,barL+barW-8-w),y=clamp(y0,8,H-h-8);
    const hit=no.reduce((s,r)=>s+Math.max(0,Math.min(x+w,r[2])-Math.max(x,r[0]))*Math.max(0,Math.min(y+h,r[3])-Math.max(y,r[1])),0);
    if(hit<least){least=hit;best=[x,y];if(!hit)break}
  }
  hint.style.transform=`translate(${Math.round(best[0])}px,${Math.round(best[1])}px)`;
}
/* 놓은 시각에 창밖에서 보이는 것과 방을 쓰는 시간을 잇는다 */
function after(){
  const m=Math.round(T/5)*5%1440;
  const s=m>=720&&m<900?'이 시간에는 방을 치우고 새로 맞을 준비를 합니다'
    :m>=900&&m<1170?'입실이 오후 3시라 오신 날부터 보실 수 있습니다'
    :m>=390&&m<720?'퇴실이 낮 12시라 이 해를 보고 나가실 수 있습니다'
    :m>=300&&m<390?'퇴실이 낮 12시라 창이 밝아 오는 것까지 보고 나가실 수 있습니다'
    :'입실하면 퇴실하는 낮 12시까지 이 밤바다 앞에서 묵으실 수 있습니다';
  note.innerHTML=`<span>${s}</span>`;card.classList.add('go');
}

/* ───── 시각 글 ───── */
function timeText(t){
  const m=Math.round(t/5)*5%1440,h=m/60|0,mm=m%60;
  return`${h===12?'낮':h>=21||h===0?'밤':h<6?'새벽':h<9?'아침':h<12?'오전':h<18?'오후':'저녁'} ${h%12||12}시${mm?` ${mm}분`:''}`;
}

/* ───── 물결: 작은 FFT로 기울기 지도를 만든다 ───── */
function fft(re,im,n,off,step){
  for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j|=b;if(i<j){let a=off+i*step,c=off+j*step,t=re[a];re[a]=re[c];re[c]=t;t=im[a];im[a]=im[c];im[c]=t}}
  for(let len=2;len<=n;len<<=1){const ang=2*Math.PI/len,wr=Math.cos(ang),wi=Math.sin(ang);
    for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const a=off+(i+j)*step,b=off+(i+j+len/2)*step,vr=re[b]*cr-im[b]*ci,vi=re[b]*ci+im[b]*cr;re[b]=re[a]-vr;im[b]=im[a]-vi;re[a]+=vr;im[a]+=vi;const q=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=q}}}
}
function waves(N){
  let seed=20;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const xr=new Float64Array(N*N),xi=new Float64Array(N*N),zr=new Float64Array(N*N),zi=new Float64Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const kx=i<N/2?i:i-N,kz=j<N/2?j:j-N,k=Math.hypot(kx,kz);if(k<2||k>70)continue;
    const c=kz/k,dir=.12+Math.pow(Math.abs(c),4);
    const env=Math.exp(-Math.pow(5/k,2))*Math.exp(-Math.pow(k/44,2));
    const g=Math.sqrt(-2*Math.log(rnd()+1e-9)),ph=rnd()*6.2831853,a=g*env*Math.sqrt(dir)/(k*k),p=j*N+i,hr=a*Math.cos(ph),hi=a*Math.sin(ph);
    xr[p]=-kx*hi;xi[p]=kx*hr;zr[p]=-kz*hi;zi[p]=kz*hr;
  }
  for(const[r,m]of[[xr,xi],[zr,zi]]){for(let j=0;j<N;j++)fft(r,m,N,j*N,1);for(let i=0;i<N;i++)fft(r,m,N,i,N)}
  let v=0;for(let p=0;p<N*N;p++)v+=xr[p]*xr[p]+zr[p]*zr[p];
  const sc=1/Math.sqrt(v/(N*N));
  const d=new Float32Array(N*N*4);for(let p=0;p<N*N;p++){const x=xr[p]*sc,z=zr[p]*sc;d[p*4]=x;d[p*4+1]=z;d[p*4+2]=x*x;d[p*4+3]=z*z}
  return d;
}

/* ───── WebGL2 ───── */
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:qs.has('still')});
let prog,U={},skyTex={},ok=!!gl;
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;
uniform sampler2D uA,uB,uW;
uniform float uMix,uT,uF,uScale,uHz,uW2,uH,uMoon,uDisk;
uniform vec3 uSun,uSunCol;
uniform float uLow,uHigh;
uniform float uSunI;
uniform float uNear;
uniform vec4 uTxt;
out vec4 o;
const float PI=3.14159265;
vec2 skyUV(vec3 d){return vec2(atan(d.x,-d.z)/PI+.5,1.-asin(clamp(d.y,0.,1.))*180./PI/48.);}
vec3 sky(vec3 d,float lod){vec2 u=skyUV(d);u.y=clamp(u.y,.004,.996);return mix(textureLod(uA,u,lod).rgb,textureLod(uB,u,lod).rgb,uMix);}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
/* 물결 한 겹: 크기(m), 방향(rad), 빠르기, 세기 */
void layer(vec2 P,vec2 dPx,vec2 dPy,float L,float ang,float spd,float amp,inout vec2 s,inout vec2 v){
  float c=cos(ang),n=sin(ang);mat2 R=mat2(c,n,-n,c);
  vec2 uv=(R*P)/L+vec2(.13*L,-spd*uT/L);
  vec4 t=textureGrad(uW,uv,R*dPx/L,R*dPy/L);
  vec2 var_=max(t.zw-t.xy*t.xy,0.);
  s+=transpose(R)*t.xy*amp;
  v+=vec2(c*c*var_.x+n*n*var_.y,n*n*var_.x+c*c*var_.y)*amp*amp;
}
vec3 disk(vec3 d){
  float a=acos(clamp(dot(d,uSun),-1.,1.));
  float r=uDisk;
  if(uMoon>.5){
    float e=1.3/uF,m=smoothstep(r+e,r-e,a);
    vec2 q=vec2(d.x-uSun.x,d.y-uSun.y)/r;
    float n=vn(q*2.6+7.)*.6+vn(q*6.)*.4;
    vec3 col=uSunCol*(.72+.4*smoothstep(.3,.75,n))*(1.-.22*min(dot(q,q),1.));
    float halo=exp(-a/(r*1.3))*.10+exp(-a/(r*6.))*.028;
    return col*halo*uSunI*(1.-m)+vec3(m)*col;
  }
  /* 낮게 뜬 해: 아래가 눌리고 가장자리가 번지고 구름에 가려지고 물 가까이에서 흔들려 끊긴다 */
  vec2 q=d.xy-uSun.xy;
  float near=1.-smoothstep(r*.2,r*1.5,d.y);
  float py=gl_FragCoord.y/uScale;
  q.x+=(vn(vec2(py*.34,uT*1.7))-.5)*r*.9*near*uLow;
  float sq=q.y<0.?1.+.55*uLow:1.+.10*uLow;
  float b=length(vec2(q.x,q.y*sq));
  float soft=mix(1.6/uF,r*.22,uLow);
  float m=smoothstep(r+soft,r-soft,b);
  float cl=vn(vec2(d.x*14.+uT*.015,d.y*150.))*.65+vn(vec2(d.x*40.,d.y*420.))*.35;
  float cloud=smoothstep(.50,.72,cl)*uLow;
  m*=1.-.78*cloud;
  m*=1.-.75*near*uLow*smoothstep(.55,.75,vn(vec2(py*.55,uT*2.3+9.)));
  vec3 low=mix(uSunCol*vec3(1.,.52,.34),uSunCol*vec3(1.08,1.06,1.),smoothstep(-r,r*.8,q.y))*(1.04-.14*min(b/r,1.));
  float halo=exp(-a/(r*1.3))*.40+exp(-a/(r*6.))*.13;
  vec3 hardC=low*m+uSunCol*halo*uSunI*(1.-m)*(1.-.35*cloud);
  /* 높이 뜬 해: 둥근 판이 아니라 눈부신 빛 덩어리 */
  float g=exp(-pow(a/(r*.78),2.))*1.6+exp(-a/(r*1.25))*.62+exp(-a/(r*6.5))*.22;
  vec3 glare=mix(uSunCol,vec3(1.),.45)*g;
  return mix(glare,hardC,smoothstep(0.,.6,uLow));
}
void main(){
  vec2 p=vec2(gl_FragCoord.x/uScale,uH-gl_FragCoord.y/uScale);
  float dx=(p.x-uW2)/uF,dy=(uHz-p.y)/uF;
  vec3 d=normalize(vec3(dx,dy,-1.));
  /* 바다 평면과 만나는 점 (눈높이 8m) */
  float down=max(-dy,.35/uF);
  float z=8./down;
  vec2 P=vec2(dx*z,z);
  float px=1./(uF*uScale);
  vec2 dPx=vec2(z*px,0.),dPy=vec2(dx*z*z/8.*px,z*z/8.*px);
  vec3 col;
  if(dy>0.){
    col=sky(d,0.);
    /* 밤하늘의 별은 글 뒤에서 뺀다 */
    float behind=(1.-smoothstep(8.,72.,length(max(max(uTxt.xy-p,p-uTxt.zw),0.))))*uMoon;
    col=mix(col,sky(d,4.5),behind)+disk(d)*uNear;
    vec3 hz_=sky(normalize(vec3(dx,.012,-1.)),3.);
    col=mix(col,hz_*.92+vec3(.018),exp(-d.y/.014)*.55);
  }else{
    vec2 s=vec2(0),v=vec2(0);
    /* 바람결: 잔잔한 띠와 거친 띠 */
    float patchN=vn(P*vec2(.010,.028)+vec2(uT*.012,0.))*.65+vn(P*vec2(.035,.09)+3.)*.35;
    float wind=mix(.45,1.35,smoothstep(.28,.72,patchN));
    layer(P,dPx,dPy,97.,.31,2.6,.030,s,v);
    layer(P,dPx,dPy,41.,-.47,1.9,.042,s,v);
    layer(P,dPx,dPy,17.,.12,1.25,.052*wind,s,v);
    layer(P,dPx,dPy,7.3,.83,.85,.056*wind,s,v);
    layer(P,dPx,dPy,3.1,-.95,.55,.046*wind,s,v);
    float vv=v.x+v.y+.0006;
    float sg=sqrt(vv*.5+dot(s,s)*.12);
    vec3 n=normalize(vec3(-s.x,1.,-s.y));
    vec3 V=-d;
    vec3 r=reflect(d,n);
    /* 비스듬히 볼수록 앞으로 기운 면만 보여, 먼바다는 조금 위의 하늘을 비춘다 */
    float lift=sqrt(vv)*.85*(1.-smoothstep(0.,.45,-d.y));
    r.y=abs(r.y)+lift; r=normalize(r);
    vec3 refl=sky(r,clamp(log2(1.+sqrt(vv)*900.),0.,6.));
    float nv=max(dot(n,V),0.);
    float ce=max(nv,sg*.9);
    float fres=.02+.98*pow(1.-ce,4.6);
    vec3 zen=sky(vec3(0.,.55,-.83),7.);
    vec3 hor=sky(normalize(vec3(dx,.012,-1.)),3.);
    vec3 deep=zen*vec3(.11,.27,.31)+hor*vec3(.012,.026,.030);
    col=deep*(1.-fres)+refl*fres*.93;
    /* 해와 달의 빛길 */
    vec3 h=normalize(uSun+V);
    vec2 need=-h.xz/max(h.y,.05);
    vec2 var2=v+vec2(mix(.0011,.012,uHigh));
    vec2 q=need-s;
    float D=exp(-.5*(q.x*q.x/var2.x+q.y*q.y/var2.y))/(2.*PI*sqrt(var2.x*var2.y));
    float Fh=.02+.98*pow(1.-max(dot(V,h),0.),5.);
    float spec=D*Fh/(4.*max(nv,.12)*pow(max(h.y,.3),4.));
    vec3 g=uSunCol*spec*uSunI*.0075;
    /* 한낮: 해 아래 길에 잘게 부서지는 빛점. 먼 곳은 가늘고 앞은 조금 크게 */
    float yb=max(p.y-uHz,0.),sx=p.x-(uW2+uSun.x/max(-uSun.z,.2)*uF);
    float way=exp(-pow(sx/(22.+yb*.52),2.));
    float row=floor(log(1.+yb*.012)/.012/3.2),tw=0.;
    for(int k=-1;k<=1;k++){
      float rw=row+float(k),yc=(exp((rw+.5)*3.2*.012)-1.)/.012,ch=3.2*(1.+yc*.012),cw=ch*2.6;
      float cell=floor(p.x/cw+hash(vec2(rw,7.))*9.);
      for(int m=-1;m<=1;m++){
        vec2 id=vec2(cell+float(m),rw);
        float h1=hash(id+.37),h2=hash(id+11.3),h3=hash(id+23.9);
        vec2 c=vec2((id.x+h1-hash(vec2(rw,7.))*9.)*cw,uHz+yc+(h2-.5)*ch);
        float r=.55+yc*.0030;
        vec2 q_=(p-c)/vec2(r*1.9,r*.75);
        float bl=pow(.5+.5*sin(uT*(1.1+h3*2.2)+h3*40.),4.);
        tw+=exp(-dot(q_,q_))*bl*step(h2*.999,way*.92)*(.45+.55*h1);
      }
    }
    g+=mix(uSunCol,vec3(1.),.3)*tw*uHigh*(.35+.65*way)*smoothstep(1.,14.,yb)*.95;
    col+=g;
    /* 수평선의 옅은 안개 */
    float haze=smoothstep(.050,0.,-d.y);
    col=mix(col,hor*.86+g*.6,haze*haze*.62);
  }
  /* 밝은 곳은 부드럽게 눌러 담는다 */
  vec3 k=vec3(.78);
  col=mix(col,k+(1.-k)*tanh((col-k)/(1.-k)),step(k,col));
  col=mix(col*12.92,1.055*pow(max(col,0.),vec3(1./2.4))-.055,step(.0031308,col));
  col+=(hash(p*uScale+fract(uT)*61.)-.5)*(2.2/255.);
  o=vec4(col,1.);
}`;
function initGL(){
  const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  for(const n of['uA','uB','uW','uMix','uT','uF','uScale','uHz','uW2','uH','uMoon','uDisk','uLow','uHigh','uSun','uSunCol','uSunI','uNear','uTxt'])U[n]=gl.getUniformLocation(prog,n);
  gl.uniform1i(U.uA,0);gl.uniform1i(U.uB,1);gl.uniform1i(U.uW,2);
  /* 물결 지도: 거칠기까지 담아 단계별로 직접 줄인다 */
  let N=256,d=waves(N);const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);
  for(let lv=0;N>=1;lv++){
    gl.texImage2D(gl.TEXTURE_2D,lv,gl.RGBA16F,N,N,0,gl.RGBA,gl.FLOAT,d);
    if(N===1)break;const M=N/2,e=new Float32Array(M*M*4);
    for(let j=0;j<M;j++)for(let i=0;i<M;i++)for(let c=0;c<4;c++){const a=(2*j*N+2*i)*4+c;e[(j*M+i)*4+c]=(d[a]+d[a+4]+d[a+N*4]+d[a+N*4+4])/4}
    d=e;N=M;
  }
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,16);
}
function skyOf(n){
  if(skyTex[n]!==undefined)return skyTex[n];skyTex[n]=null;
  load(SKY[n]).then(im=>{if(!im)return;const t=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);
    skyTex[n]=t;dirty=true;kick()});
  return null;
}
let lastPair=null;
function draw(t,sec,b,tr=txt){
  let[a,c,k]=pick(SKYKEY,t);let A=skyOf(a),B=skyOf(c);
  const fresh=!!(A&&B);
  if(!fresh){if(!lastPair)return false;[A,B,k]=lastPair}else lastPair=[A,B,k];
  gl.viewport(0,0,cv.width,cv.height);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B);
  gl.uniform1f(U.uMix,k);gl.uniform1f(U.uT,sec);gl.uniform1f(U.uF,F);gl.uniform1f(U.uScale,cv.width/W);
  gl.uniform1f(U.uHz,hz);gl.uniform1f(U.uW2,W/2);gl.uniform1f(U.uH,H);
  const dx=(b.x-W/2)/F,dy=(hz-b.y)/F,n=Math.hypot(dx,dy,1);
  gl.uniform3f(U.uSun,dx/n,dy/n,-1/n);
  /* 해나 달이 글자에 다가가면 빛을 통째로 옅게 한다 */
  const gap=tr&&!bare?Math.hypot(Math.max(tr[0]-b.x,0,b.x-tr[2]),Math.max(tr[1]-b.y,0,b.y-tr[3])):999;
  if(tr&&!bare)gl.uniform4f(U.uTxt,tr[0],tr[1],tr[2],tr[3]);else gl.uniform4f(U.uTxt,-999,-999,-999,-999);
  gl.uniform1f(U.uNear,mix(.16,1,sm(clamp(gap/40,0,1))));
  const low=1-clamp(b.e/.75,0,1);
  if(b.moon){const dk=clamp(Math.max(t-1150,350-t)/110+.3,.3,1),w=1-clamp(b.e/.6,0,1);
    gl.uniform3f(U.uSunCol,.76*mix(.55,1,dk),.78*mix(.52,1,dk)*mix(1,.9,w),.82*mix(.50,1,dk)*mix(1,.74,w));gl.uniform1f(U.uSunI,.5*dk+.1);gl.uniform1f(U.uMoon,1);gl.uniform1f(U.uDisk,(L==='p'?10:12.5)/F)}
  else{
    gl.uniform3f(U.uSunCol,1,mix(.92,.42,low*low),mix(.80,.16,low));
    gl.uniform1f(U.uSunI,mix(.85,1.25,low));gl.uniform1f(U.uMoon,0);gl.uniform1f(U.uDisk,(L==='p'?12:15)/F);
  }
  gl.uniform1f(U.uLow,1-clamp(b.e/.5,0,1));gl.uniform1f(U.uHigh,b.moon?0:sm(clamp((b.e-.35)/.55,0,1)));
  {
  }
  gl.drawArrays(gl.TRIANGLES,0,3);return fresh;
}
function noGL(){ok=false;hero.classList.add('nogl')}
function fallback(t){fallbackOn(t,fb)}
function fallbackOn(t,fb){
  const[a,b,k]=pick(SKYKEY,t),n=k<.5?a:b,iw=parseFloat(fb.style.width),top=parseFloat(fb.style.top);
  const skyW=Math.PI*F,skyH=skyW*48/180,left=W/2-parseFloat(fb.style.left)-skyW/2;
  const P=probeOf(n),o=(PW>>1)*4,sea=Math.max(iw,(parseFloat(fb.style.height)-hz+top)*3.48);
  const dim=(t<330||t>1180)?.72:(t<480||t>1050)?.34:0,y=hz-top;
  fb.style.background=`linear-gradient(transparent ${y}px,rgba(8,14,30,${dim}) ${y}px), url(assets/sea-still.webp) 50% ${hz-top}px/${sea}px auto no-repeat, url(${SKY[n]}) ${left}px ${hz-top-skyH}px/${skyW}px ${skyH}px no-repeat ${P?`rgb(${P[o]},${P[o+1]},${P[o+2]})`:'#5b6478'}`;
}
if(ok){try{initGL()}catch(e){console.warn(e);noGL()}}else noGL();
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();noGL();dirty=true});

/* ───── 돌리기 ───── */
let dirty=true,visible=true,finOn=false,lampShown='',raf=0,prev=0,clock=37,lastInk=-1,lastLabel='';
function frame(ts){
  raf=0;const dt=prev?Math.min(.05,(ts-prev)/1000):0;prev=ts;
  if(!still.matches)clock+=dt;
  if(finOn&&!visible){finale();return}
  let goal=T;
  if(!used&&!still.matches&&!qs.has('t')){
    if(!introStart)introStart=ts;const u=(ts-introStart-500)/2600;
    if(u>0&&u<1)goal=T+Math.sin(u*Math.PI*2)*Math.sin(u*Math.PI)*46;
    else if(u<=0)goal=T;
  }
  goal=clamp(goal,240,1680);
  const d=goal-shown;shown=Math.abs(d)<.2||still.matches?goal:shown+d*Math.min(1,dt*(dragging?18:8));
  const moved=Math.abs(d)>.01||dirty,b=body(shown);
  let drawn=true;
  if(ok){if(!still.matches||moved){if(!draw(shown,clock,b)){dirty=true;drawn=false;lastInk=-1}}}
  if(moved){
    dirty=false;
    knob.style.translate=(b.x-barL)+'px '+(b.y-winTop)+'px';
    const u=(b.x-barL)/barW,nearR=u>.64&&b.y>hz-150;
    /* 자리를 옮길 때 transform을 써서 밀림으로 세지 않게 한다 */
    tag.style.transform=nearR?`translateX(${-Math.round(barW*.34)}px)`:'';
    const label=timeText(dragging?shown:T);
    if(label!==lastLabel){lastLabel=label;timeEl.textContent=label;bar.setAttribute('aria-valuetext',label);bar.setAttribute('aria-valuenow',Math.round(T))}
    hint.textContent=b.moon?'달을 끌어 보세요':'해를 끌어 보세요';
    if(!used)placeHint(b);
    room(shown);
    if(!ok)fallback(shown);
  }
  if(drawn&&(Math.abs(shown-lastInk)>2||lastInk<0)&&(lastInk<0||ts-inkAt>120||Math.abs(goal-shown)<.3)){inkAt=ts;lastInk=ink(shown)?shown:-1}
  if(visible&&!document.hidden&&(!still.matches||dirty||Math.abs(T-shown)>.2))raf=requestAnimationFrame(frame);else prev=0;
}
/* 마지막 부름: 같은 창이 밤이 되어 다시 나오고 방 안 등이 켜진다 */
const NIGHT=1350,ctx2=cv2.getContext('2d');
function finale(){
  if(lampShown!==L){lampShown=L;fin.querySelector('.lamp').src=L==='p'?'assets/room-p-lamp.webp':'assets/room-l-lamp.webp';fin.querySelector('.lampc').src=L==='p'?'assets/curtain-p-lamp.webp':'assets/curtain-l-lamp.webp';fin.classList.add('ready')}
  if(ok){const fresh=draw(NIGHT,clock,body(NIGHT),txtEnd);if(fresh)ctx2.drawImage(cv,0,0);if(still.matches&&fresh){prev=0;return}}
  else{const f=fin.querySelector('.fallback');f.style.cssText=fb.style.cssText;fallbackOn(NIGHT,f);return}
  if(!document.hidden)raf=requestAnimationFrame(frame);
}
const kick=()=>{if(!raf&&(visible||finOn)&&!document.hidden)raf=requestAnimationFrame(frame)};
function relayout(){layout();lastInk=-1;kick()}
new IntersectionObserver(e=>{visible=e[0].isIntersecting;hero.classList.toggle('off',!visible);if(visible){dirty=true}kick()}).observe(hero);
new IntersectionObserver(e=>{finOn=e[0].isIntersecting;fin.classList.toggle('off',!finOn);kick()},{rootMargin:'300px 0px'}).observe(fin);
document.addEventListener('visibilitychange',kick);
new ResizeObserver(relayout).observe(hero);
still.addEventListener('change',()=>{dirty=true;kick()});
document.fonts.ready.then(()=>{spread();dirty=true;lastInk=-1;kick()});

/* ───── 손 ───── */
function use(){used=true;hero.classList.add('used')}
function fromX(x){
  const r=bar.getBoundingClientRect(),u=clamp((x-r.left)/r.width,0,1);
  T=clamp(Math.round(lerpK(XK,u,1,0)/5)*5,240,1680);dirty=true;kick();
}
let down=null;
const grab=e=>{use();note.textContent='';dragging=true;bar.classList.add('drag');bar.setPointerCapture(e.pointerId);fromX(e.clientX)};
bar.addEventListener('pointerdown',e=>{if(e.button)return;if(e.pointerType==='touch')down={x:e.clientX,y:e.clientY};else grab(e)});
bar.addEventListener('pointermove',e=>{if(dragging)fromX(e.clientX);else if(down&&Math.abs(e.clientX-down.x)>7&&Math.abs(e.clientX-down.x)>Math.abs(e.clientY-down.y))grab(e)});
bar.addEventListener('pointerup',e=>{if(down&&!dragging&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<7){use();fromX(e.clientX);after()}});
for(const n of['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(n,()=>{if(dragging)after();down=null;dragging=false;bar.classList.remove('drag');dirty=true;kick()});
bar.addEventListener('keydown',e=>{
  const step={ArrowRight:15,ArrowUp:15,ArrowLeft:-15,ArrowDown:-15,PageUp:60,PageDown:-60}[e.key];
  if(step)T=clamp(T+step,240,1680);else if(e.key==='Home')T=240;else if(e.key==='End')T=1680;else return;
  e.preventDefault();use();after();dirty=true;kick();
});
window.__sea={time:()=>T,set(t){T=shown=t;use();dirty=true;lastInk=-1;kick()}};
relayout();
/* 글자 자리가 잡히고 글꼴이 온 뒤에 첫 화면 글을 보인다(늦어도 2.5초, index.html 머리) */
document.fonts.ready.then(()=>document.documentElement.classList.remove('wait'));
})();
