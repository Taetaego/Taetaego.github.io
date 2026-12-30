/* 구역 뒤 움직이는 장면의 틀. index.html(97-bg.js)이 iframe으로 부르고 글 자리, 켜고 끄기, 마우스를 postMessage로 보낸다.
   받는 말: {r:{h,p,b,g,w,n,t}} 글 자리 [왼쪽,위,너비,높이], {run:true|false}, {m:[x,y]}  보내는 말: {bg:번호, on:'gl'|'film'} */
(function(){
const NO=location.pathname.split("/").pop().slice(0,2);
const parse=()=>{try{return JSON.parse(decodeURIComponent(location.hash.slice(1)))}catch(e){return{}}};
window.SIAN=function(o){
  let R0=parse(),run=!top||window.parent===window||!R0.wait;
  if(o.css){const s=document.createElement("style");s.textContent=o.css;document.head.append(s)}
  document.body.insertAdjacentHTML("beforeend",`<div id="stage" aria-hidden="true"></div><header class="top"><a class="who"><b></b><span></span></a><nav><a></a></nav></header><main class="copy"><h1></h1><p></p><div class="btns"><a></a><a class="gh"></a></div></main><p class="note"></p>`);
  /* 보이지 않는 네모를 바깥 글 자리에 놓는다. 장면은 이 네모를 읽어 글 뒤를 어둡게 하고 물체를 비켜 놓는다 */
  const put=(s,b)=>{const e=document.querySelector(s);if(!e)return;b=b||[-9999,-9999,1,1];e.style.cssText=`position:fixed;margin:0;padding:0;left:${b[0]}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px`;e.innerHTML=`<u style="display:block;width:100%;height:100%"></u>`};
  const lay=()=>{const r=R0.r||{},h=r.h||[40,80,innerWidth-80,120],p=r.p||[h[0],h[1]+h[3],h[2],2],b=r.b||[p[0],p[1]+p[3],Math.min(p[2],300),2];put(".copy h1",h);put(".copy p",p);
    const B=document.querySelector(".btns");B.style.cssText=`position:fixed;margin:0;display:block;left:${b[0]}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px`;put(".btns a",b);document.querySelectorAll(".btns a").forEach((e,i)=>{e.style.cssText=`position:absolute;margin:0;left:${i&&r.g?r.g[0]-b[0]:0}px;top:${i&&r.g?r.g[1]-b[1]:0}px;width:${i&&r.g?r.g[2]:b[2]}px;height:${b[3]}px`});
    put(".who b",r.w);put(".who span",r.w);put(".top nav a",r.t);put(".note",r.n)};lay();
  const stage=document.getElementById("stage"),k={stage,mouse:{x:0,y:0,px:-1,py:-1,down:false,tx:0,ty:0}};
  let low=1;const size=()=>{k.w=innerWidth;k.h=innerHeight;k.mobile=k.w<=860;k.dpr=Math.min(devicePixelRatio||1,o.dpr||(k.mobile?2:1.5))*low};size();
  const I={},C={};
  k.src=n=>(window.SCREENS&&SCREENS[n])||(window.ICONS&&ICONS[n]&&ICONS[n].src);
  k.img=n=>{if(!I[n]){I[n]=new Image;I[n].src=k.src(n)}return I[n]};
  k.clip=n=>{if(!C[n]){const v=document.createElement("video");Object.assign(v,{muted:true,loop:true,playsInline:true,src:CLIPS[n]});v.setAttribute("muted","");if(run)v.play().catch(()=>{});C[n]=v}return C[n]};
  k.tex=n=>{const t=new THREE.Texture(k.img(n));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const f=()=>{t.needsUpdate=true};k.img(n).complete&&k.img(n).naturalWidth?f():k.img(n).addEventListener("load",f);return t};
  k.clipTex=n=>{const t=new THREE.VideoTexture(k.clip(n));t.colorSpace=THREE.SRGBColorSpace;return t};
  k.rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const R=[];
  k.canvas=(type="2d",a)=>{const c=document.createElement("canvas");stage.append(c);const f=()=>{c.width=Math.round(k.w*k.dpr);c.height=Math.round(k.h*k.dpr)};f();R.push(f);return{c,g:c.getContext(type,a)}};
  k.three=(a={})=>{const r=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance",...a});r.setPixelRatio(k.dpr);r.setSize(k.w,k.h);stage.append(r.domElement);r.domElement.style.cssText="width:100%;height:100%";
    const scene=new THREE.Scene,cam=new THREE.PerspectiveCamera(a.fov||50,k.w/k.h,.1,a.far||4000);R.push(()=>{r.setPixelRatio(k.dpr);r.setSize(k.w,k.h,false);cam.aspect=k.w/k.h;cam.updateProjectionMatrix()});return{r,scene,cam}};
  let a,film=null,fr=0,t=0,p=0,busy=false;const say=on=>parent.postMessage({bg:NO,on},"*");
  /* 3D가 안 켜지는 브라우저와 아주 느린 기기에서는 미리 찍은 영상이 대신 나온다 */
  const toFilm=()=>{if(film)return;film=document.createElement("video");Object.assign(film,{muted:true,loop:true,playsInline:true,src:NO+".mp4"});film.setAttribute("muted","");film.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover";film.addEventListener("playing",()=>say("film"),{once:true});stage.replaceChildren(film);Object.values(C).forEach(v=>v.pause());a={};window.__film=true;if(run)film.play().catch(()=>{})};
  const F=window.__F=[];let warm=0,slow=0;
  const loop=n=>{fr=0;if(!run||film)return;const d=n-p,dt=Math.min(.05,Math.max(0,d/1000));p=n;t+=dt;F.push(d);if(F.length>600)F.shift();
    const m=k.mouse,e=1-Math.exp(-dt*5);m.x+=(m.tx-m.x)*e;m.y+=(m.ty-m.y)*e;a.frame&&a.frame(t,dt);
    if(++warm===2)say("gl");
    if(warm>90&&d<400){slow=slow*.98+d*.02;if(warm>210&&slow>25){warm=30;slow=0;if(low>.55){low*=.72;fit()}else{toFilm();return}}}
    fr=requestAnimationFrame(loop)};
  const go=()=>{if(film){run?film.play().catch(()=>{}):film.pause();return}if(!a)return;Object.values(C).forEach(v=>run?v.play().catch(()=>{}):v.pause());if(run&&!fr){p=performance.now();fr=requestAnimationFrame(loop)}};
  const fit=()=>{size();lay();if(a){R.forEach(f=>f());a.resize&&a.resize(k.w,k.h)}};
  addEventListener("resize",()=>{if(!busy){busy=true;requestAnimationFrame(()=>{busy=false;fit()})}});
  addEventListener("message",e=>{const d=e.data||{};if(d.r){R0.r=d.r;fit()}if(d.m){k.mouse.tx=d.m[0];k.mouse.ty=d.m[1];k.mouse.px=(d.m[0]+1)/2*k.w;k.mouse.py=(d.m[1]+1)/2*k.h}if("run"in d&&d.run!==run){run=d.run;go()}});
  const wait=[document.fonts.load("800 40px Pv","가A").catch(()=>{}),document.fonts.load("500 20px Pv","가A").catch(()=>{}),...(o.need||[]).map(n=>k.img(n).decode().catch(()=>{}))];
  Promise.all(wait).then(()=>{
    try{a=o.start(stage,k)||{}}catch(e){console.warn("3D가 안 켜져 영상으로 바꿈",e.message);toFilm()}
    stage.addEventListener("webglcontextlost",toFilm,true);window.__ready=true;go()});
};
})();
