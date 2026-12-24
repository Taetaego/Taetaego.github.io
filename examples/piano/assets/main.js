(function(){
"use strict";
var $=function(s){return document.querySelector(s)};
var body=document.body, stage=$(".stage"), piano=$(".piano"), lid=$(".lid"), score=$(".score"), say=$("#say");
var calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(matchMedia("(pointer: coarse)").matches) body.classList.add("touch");

/* ---------- 곡 ---------- */
var KO={C:"도",D:"레",E:"미",F:"파",G:"솔"};
var LINE1="E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4 D4 D4".split(" ");
var LINE2="E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4 C4 C4".split(" ");
var BEATS=[1,1,1,1,1,1,1,1,1,1,1,1,1.5,.5,2];
/* 왼손: 첫 줄의 몇 번째 음에 어떤 화음(미디 번호) */
var LEFT1={0:[48,52,55],2:[55],4:[43,55,59],6:[55],8:[48,52,55],10:[52,55],12:[48,55],13:[43,55,59]};
var LEFT2={0:[48,52,55],2:[55],4:[43,55,59],6:[55],8:[48,52,55],10:[52,55],12:[43,55,59],14:[48,52,55]};
var PC={KeyA:"C4",KeyS:"D4",KeyD:"E4",KeyF:"F4",KeyG:"G4",KeyH:"A4",KeyJ:"B4",KeyK:"C5",KeyW:"Cs4",KeyE:"Ds4",KeyT:"Fs4",KeyY:"Gs4",KeyU:"As4"};
var SEMI={C:0,Cs:1,D:2,Ds:3,E:4,F:5,Fs:6,G:7,Gs:8,A:9,As:10,B:11};
function midi(n){return 12*(+n.slice(-1)+1)+SEMI[n.slice(0,-1)]}
var NAME={C:"도",Cs:"도 샵",D:"레",Ds:"레 샵",E:"미",F:"파",Fs:"파 샵",G:"솔",Gs:"솔 샵",A:"라",As:"라 샵",B:"시"};

/* ---------- 소리 ---------- */
var SND=[[43,"assets/snd/G2.m4a"],[48,"assets/snd/C3.m4a"],[52,"assets/snd/E3.m4a"],[55,"assets/snd/G3.m4a"],[60,"assets/snd/C4.m4a"],[62,"assets/snd/D4.m4a"],[64,"assets/snd/E4.m4a"],[65,"assets/snd/F4.m4a"],[67,"assets/snd/G4.m4a"],[70,"assets/snd/Bb4.m4a"],[72,"assets/snd/C5.m4a"],[76,"assets/snd/E5.m4a"],[79,"assets/snd/G5.m4a"],[84,"assets/snd/C6.m4a"]];
var ac=null, out=null, buf={}, raw={}, muted=false, log=[];
var OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
var dec=OAC?new OAC(1,1,44100):null;
function decode(ctx,data){return new Promise(function(ok,no){ctx.decodeAudioData(data,ok,no)})}
SND.forEach(function(s){
  raw[s[0]]=fetch(s[1]).then(function(r){return r.arrayBuffer()}).then(function(a){return dec?decode(dec,a):a}).then(function(b){buf[s[0]]=b;return b}).catch(function(){});
});
function audio(){
  if(!ac){
    var C=window.AudioContext||window.webkitAudioContext; if(!C)return null;
    ac=new C({latencyHint:"interactive"});
    var comp=ac.createDynamicsCompressor(); comp.threshold.value=-10; comp.ratio.value=4; comp.attack.value=.004; comp.release.value=.25;
    out=ac.createGain(); out.gain.value=muted?0:1;
    var bus=ac.createGain(); bus.gain.value=.95;
    /* 작은 방의 울림 */
    var len=Math.floor(ac.sampleRate*1.7), ir=ac.createBuffer(2,len,ac.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c), lp=0; for(var i=0;i<len;i++){lp+=.32*((Math.random()*2-1)-lp); d[i]=lp*Math.pow(1-i/len,3.2)*(i<400?i/400:1)}}
    var rv=ac.createConvolver(); rv.buffer=ir; var wet=ac.createGain(); wet.gain.value=.2;
    bus.connect(comp); bus.connect(rv); rv.connect(wet); wet.connect(comp); comp.connect(out); out.connect(ac.destination);
    audio.bus=bus;
    ac.onstatechange=flush;
  }
  if(ac.state!=="running") ac.resume();
  return ac;
}
/* 한 음. 돌려주는 함수를 부르면 건반에서 손을 뗀 것처럼 잦아든다.
   소리 장치가 아직 깨어나는 중이면 기억해 두었다가 깨어나자마자 낸다 */
var pend=[];
function nearest(m){var s=SND[0]; SND.forEach(function(x){if(Math.abs(x[0]-m)<Math.abs(s[0]-m))s=x}); return s}
function start(s,b,m,vel,delay){
  var t=ac.currentTime+(delay||0), src=ac.createBufferSource(), g=ac.createGain();
  src.buffer=b; src.playbackRate.value=Math.pow(2,(m-s[0])/12);
  g.gain.setValueAtTime(vel,t); src.connect(g); g.connect(audio.bus); src.start(t);
  log.push({m:m,v:vel}); if(log.length>600)log.shift();
  return function(hold){
    var at=Math.max(ac.currentTime, t+(hold||1.3));
    g.gain.setValueAtTime(vel,at); g.gain.setTargetAtTime(0,at,.28); src.stop(at+1.8);
  };
}
function flush(){
  if(!ac||ac.state!=="running")return;
  var now=performance.now();
  pend=pend.filter(function(p){
    var s=nearest(p.m), b=buf[s[0]];
    if(now-p.t>3000)return false;
    if(!b)return true;
    p.rel=start(s,b,p.m,p.vel,p.delay); if(p.hold!==null)p.rel(p.hold);
    return false;
  });
}
function tone(m,vel,delay){
  if(!audio())return function(){};
  var s=nearest(m), b=buf[s[0]];
  if(b&&ac.state==="running") return start(s,b,m,vel,delay);
  var p={m:m,vel:vel,delay:delay||0,rel:null,hold:null,t:performance.now()};
  pend.push(p); if(pend.length>8)pend.shift();
  if(!b) raw[s[0]].then(flush); else ac.resume().then(flush,function(){});
  return function(hold){if(p.rel)p.rel(hold); else p.hold=hold||1.3};
}
function chord(notes){if(notes)notes.forEach(function(m,i){tone(m,.4,.012+i*.016)(1.7)})}

/* ---------- 화면 ---------- */
var variant=null, meta=null, K={}, word;
var step=0, mode="play", timers=[], idleT=null, touched=false;

function el(tag,cls,parent){var e=document.createElement(tag); if(cls)e.className=cls; (parent||piano).appendChild(e); return e}
function build(v){
  variant=v; meta=window.KEYS[v]; K={};
  piano.textContent="";
  var base=el("img","base"); base.src=v==="pc"?"assets/pc_base.webp":"assets/m_base.webp"; base.alt=""; base.width=meta.w; base.height=meta.h;
  meta.keys.forEach(function(k){
    var im=el("img","down"), r=k.down; im.alt=""; im.src=k.src; im.decoding="sync";
    im.style.left=r[0]*100+"%"; im.style.top=r[1]*100+"%"; im.style.width=r[2]*100+"%"; im.style.height=r[3]*100+"%";
    K[k.n]={d:k,img:im,holds:0,since:0};
    if(k.lit){
      var gl=el("img","glow"), q=k.lit; gl.alt=""; gl.src=k.litsrc;
      gl.style.left=q[0]*100+"%"; gl.style.top=q[1]*100+"%"; gl.style.width=q[2]*100+"%"; gl.style.height=q[3]*100+"%";
      K[k.n].glow=gl;
    }
  });
  word=el("span","word");
  var NS="http://www.w3.org/2000/svg", svg=document.createElementNS(NS,"svg");
  svg.setAttribute("class","hit"); svg.setAttribute("viewBox","0 0 "+meta.w+" "+meta.h); svg.setAttribute("preserveAspectRatio","none");
  svg.setAttribute("role","group"); svg.setAttribute("aria-label","피아노 건반");
  meta.keys.slice().sort(function(a,b){return a.black-b.black}).forEach(function(k){
    var p=document.createElementNS(NS,"polygon"), n=k.n, oct=n.slice(-1);
    p.setAttribute("points",k.poly.map(function(q){return (q[0]*meta.w).toFixed(1)+","+(q[1]*meta.h).toFixed(1)}).join(" "));
    p.setAttribute("data-key",n); p.setAttribute("tabindex","0"); p.setAttribute("role","button");
    p.setAttribute("aria-label",(oct==="4"?"가운데 ":oct==="5"?"높은 ":"더 높은 ")+NAME[n.slice(0,-1)]);
    svg.appendChild(p);
  });
  piano.appendChild(svg);
  light();
}
function layout(){
  var vw=stage.clientWidth, vh=stage.clientHeight, v=vw/vh<.85?"m":"pc";
  body.classList.toggle("phone",v==="m");
  var m=window.KEYS[v], asp=m.w/m.h, W,H,bottom,top,pad;
  var keyBottom=0; m.keys.forEach(function(k){k.poly.forEach(function(q){if(q[1]>keyBottom)keyBottom=q[1]})});
  if(v==="pc"){
    var need=Math.min(400, Math.max(330, vh*.44));
    W=Math.min(vw, (vh-need)/(1-m.felt)*asp); W=Math.max(W,Math.min(vw,900));
    H=W/asp; bottom=0; top=vh-H;
    var felt=top+m.felt*H;
    var h1=Math.min(112, vw*.075, Math.max(64,(felt-150)*.31));
    stage.style.setProperty("--h1",h1+"px");
    stage.style.setProperty("--lidtop",Math.max(72,Math.min(128,(felt-h1*1.22-150)*.62))+"px");
  }else{
    pad=Math.max(80,Math.min(96,vh*.11));
    W=Math.min(vw, (vh-pad-330)/(keyBottom-m.felt)*asp); W=Math.max(W,Math.min(vw,320));
    H=W/asp; bottom=Math.min(0,pad-(1-keyBottom)*H); top=vh-H-bottom;
    stage.style.setProperty("--h1",Math.min(60,vw*.15,vh*.074)+"px");
    stage.style.setProperty("--lidtop",(vh<740?62:Math.min(96,vh*.098))+"px");
    $(".after").style.bottom="";
  }
  piano.style.width=W+"px"; piano.style.height=H+"px"; piano.style.bottom=bottom+"px";
  stage.classList.toggle("narrow",W<vw-2);
  $(".side.l").style.cssText="left:"+(vw-W)/2+"px;width:"+W*.05+"px";
  $(".side.r").style.cssText="right:"+(vw-W)/2+"px;width:"+W*.05+"px";
  if(v!==variant) build(v); else light();
  /* 판 윗모서리와 경첩은 늘 제목 위에 온다 */
  var hy=top+(m.top||0)*H, lt=parseFloat(stage.style.getPropertyValue("--lidtop"));
  if(hy+14>lt) stage.style.setProperty("--lidtop",(hy+14)+"px");
  /* 계이름 줄이 붉은 천에 닿으면 건반을 조금 줄여 아래로 내린다 */
  if(v==="m"){
    var sb=score.getBoundingClientRect().bottom-stage.getBoundingClientRect().top+14;
    if(top+m.felt*H<sb){
      H=Math.max(Math.min(vw,320)/asp,(vh-pad-sb)/(keyBottom-m.felt)); W=H*asp;
      bottom=Math.min(0,pad-(1-keyBottom)*H); top=vh-H-bottom;
      piano.style.width=W+"px"; piano.style.height=H+"px"; piano.style.bottom=bottom+"px";
      stage.classList.toggle("narrow",W<vw-2);
      $(".side.l").style.cssText="left:"+(vw-W)/2+"px;width:"+W*.05+"px";
      $(".side.r").style.cssText="right:"+(vw-W)/2+"px;width:"+W*.05+"px";
      light();
    }
  }
  if(v==="m") $(".after").style.top=(Math.min(top+keyBottom*H+22,vh-68)-lid.offsetTop)+"px";
  stage.classList.toggle("hinge",v==="pc"&&hy>-10&&hy<76);
  shine((vw-W)/2,top,H);
  if(v==="m"){
    var after=$(".after"); after.style.top=(Math.min(top+keyBottom*H+22,vh-68)-lid.offsetTop)+"px";
  }else $(".after").style.top="";
}

/* ---------- 빛 ---------- */
function target(){return mode==="play"&&step<LINE1.length?LINE1[step]:null}
function light(auto){
  if(!word)return;
  var n=auto||target();
  Object.keys(K).forEach(function(x){if(K[x].glow)K[x].glow.classList.toggle("lit",x===n)});
  word.classList.toggle("lit",!!n&&!auto);
  if(!n||auto)return;
  var k=K[n].d, xs=k.poly.map(function(q){return q[0]}), x0=Math.min.apply(null,xs), x1=Math.max.apply(null,xs);
  word.textContent=KO[n[0]];
  word.style.transform="translate("+(k.label[0]*piano.clientWidth).toFixed(1)+"px,"+(k.label[1]*piano.clientHeight).toFixed(1)+"px) translate(-50%,-50%)";
  word.style.fontSize=(x1-x0)*piano.clientWidth*(variant==="m"?.42:.34)+"px";
}
/* 판을 비스듬히 지나가는 창빛이 황동 글씨 위로도 이어진다 (렌더의 빛 띠와 같은 자리) */
function shine(left,top,H){
  var C=variant==="m"?[.80,1.02,.11]:[1.14,1.47,.17];
  document.querySelectorAll("h1 span").forEach(function(s){
    var r=s.getBoundingClientRect(), o=stage.getBoundingClientRect();
    var x=r.left-o.left+r.width/2-left, y=r.top-o.top+r.height/2-top, len=.743*r.width+.669*r.height;
    [0,1].forEach(function(i){s.style.setProperty("--b"+i,(.743*H*(C[i]-.9)-(.743*x-.669*y)+len/2).toFixed(0)+"px")});
    s.style.setProperty("--bw",(C[2]*H*.743).toFixed(0)+"px");
  });
}

/* ---------- 건반 ---------- */
function down(n){var k=K[n]; if(!k)return; k.holds++; k.since=performance.now(); pushed(k,true)}
/* 눌린 동안은 그 건반의 빛 조각을 끈다. 빛 조각은 안 눌린 모양이라 겹치면 어긋난다 */
function pushed(k,on){k.img.classList.toggle("on",on); if(k.glow)k.glow.classList.toggle("off",on)}
function up(n){var k=K[n]; if(!k)return; k.holds=Math.max(0,k.holds-1);
  if(!k.holds){var wait=Math.max(0,130-(performance.now()-k.since)); setTimeout(function(){if(K[n]===k&&!k.holds)pushed(k,false)},wait)}}
function press(n){
  if(!K[n])return function(){};
  touched=true; clearTimeout(idleT); piano.classList.remove("breathe");
  down(n);
  var isNext=n===target();
  var rel=tone(midi(n), isNext||mode!=="play"?.95:.75);
  if(isNext){
    chord(LEFT1[step]);
    mark(step,true); say.textContent=KO[n[0]]+", "+(step+1)+"번째";
    step++;
    mark(step,false,true);
    if(step===LINE1.length) finish();
    light();
  }
  var released=false;
  return function(){if(released)return; released=true; up(n); rel()};
}

/* ---------- 계이름 칸 ---------- */
function drawScore(line){
  score.textContent="";
  [[0,4],[4,8],[8,12],[12,15]].forEach(function(r){
    var li=el("li","",score);
    for(var i=r[0];i<r[1];i++){var s=el("span","",li); s.textContent=KO[line[i][0]]}
  });
}
function mark(i,hit,now){var s=score.querySelectorAll("span")[i]; if(!s)return; s.classList.toggle("hit",!!hit); s.classList.toggle("now",!!now)}

/* ---------- 다 친 뒤 ---------- */
function later(fn,ms){timers.push(setTimeout(fn,ms))}
function finish(){
  mode="done"; window.P.sang=true;
  later(function(){body.classList.add("done"); sub(true); say.textContent="방금 첫 줄을 치셨습니다. 둘째 줄을 이어서 들려 드립니다.";
    $("h1 .a").setAttribute("aria-hidden","true"); $("h1 .b").removeAttribute("aria-hidden")},450);
  later(function(){
    drawScore(LINE2);
    var t=0, beat=520;
    LINE2.forEach(function(n,i){
      later(function(){
        down(n); light(n); var rel=tone(midi(n),.85); chord(LEFT2[i]); mark(i,true,true); if(i)mark(i-1,true);
        later(function(){up(n)},Math.min(360,BEATS[i]*beat*.8)); rel(BEATS[i]*beat/1000+.25);
        if(i===14) later(function(){mark(14,true); light()},900);
      },t);
      t+=BEATS[i]*beat;
    });
  },2100);
}
var SUB=$(".sub").innerHTML;
function sub(done){$(".sub").innerHTML=done?"<span>둘째 줄은 저희가 이어서 칩니다.</span> <span>첫 수업에서는 진짜 건반으로 칩니다.</span>":SUB}
function reset(){
  timers.forEach(clearTimeout); timers=[]; step=0; mode="play";
  Object.keys(K).forEach(function(n){K[n].holds=0; pushed(K[n],false)});
  body.classList.remove("done"); sub(false); $("h1 .b").setAttribute("aria-hidden","true"); $("h1 .a").removeAttribute("aria-hidden");
  drawScore(LINE1); mark(0,false,true); light();
}

/* ---------- 손가락, 마우스, 자판 ---------- */
var pointers={};
function keyAt(x,y){var e=document.elementFromPoint(x,y); return e&&e.getAttribute?e.getAttribute("data-key"):null}
piano.addEventListener("pointerdown",function(e){
  var n=e.target.getAttribute("data-key"); if(!n||e.button>0)return;
  e.preventDefault();
  if(e.target.hasPointerCapture&&e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
  pointers[e.pointerId]={n:n,rel:press(n)};
});
window.addEventListener("pointermove",function(e){
  var p=pointers[e.pointerId]; if(!p)return;
  var n=keyAt(e.clientX,e.clientY);
  if(n!==p.n){if(p.rel)p.rel(); p.n=n; p.rel=n?press(n):null}
});
function lift(e){var p=pointers[e.pointerId]; if(p){if(p.rel)p.rel(); delete pointers[e.pointerId]}}
window.addEventListener("pointerup",lift); window.addEventListener("pointercancel",lift);
/* 손가락 화면은 손을 뗄 때에야 소리를 허락하는 브라우저가 있다 */
["pointerup","touchend","click"].forEach(function(t){window.addEventListener(t,function(){if(ac&&ac.state!=="running"&&!document.hidden)ac.resume()},{passive:true})});
try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch(e){}
piano.addEventListener("contextmenu",function(e){e.preventDefault()});
var held={};
window.addEventListener("keydown",function(e){
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  /* 신청 창이 떠 있으면 자판으로 건반을 울리지 않는다 */
  if(document.querySelector("dialog[open]"))return;
  var n=PC[e.code], code=e.code;
  if(!n&&(code==="Enter"||code==="Space")&&e.target.getAttribute) n=e.target.getAttribute("data-key");
  if(!n)return;
  /* 아래 구역을 보고 있을 때는 첫 화면 자판을 받지 않는다 */
  if(stage.getBoundingClientRect().bottom<80)return;
  e.preventDefault();
  if(!e.repeat&&!held[code]) held[code]=press(n);
});
window.addEventListener("keyup",function(e){if(held[e.code]){held[e.code](); delete held[e.code]}});
window.addEventListener("blur",function(){Object.keys(held).forEach(function(c){held[c](); delete held[c]})});
document.addEventListener("visibilitychange",function(){if(ac){if(document.hidden)ac.suspend(); else ac.resume()}});

$(".mute").addEventListener("click",function(){
  muted=!muted; this.textContent=muted?"소리 켜기":"소리 끄기"; this.setAttribute("aria-pressed",muted);
  if(out) out.gain.setTargetAtTime(muted?0:1,ac.currentTime,.03);
});
function toFirst(){document.getElementById("first").scrollIntoView({behavior:calm?"auto":"smooth",block:"start"})}
$(".cta").addEventListener("click",toFirst); $(".go").addEventListener("click",toFirst);
$(".again").addEventListener("click",reset);
window.addEventListener("pointerdown",function(e){if(e.target.closest&&e.target.closest("[data-key],[data-play]"))audio()},true);
/* 아래 구역에서 소리를 낼 때 첫 화면의 이어 치기를 멈춘다 */
function hush(){
  if(mode!=="done")return;
  timers.forEach(clearTimeout); timers=[];
  body.classList.add("done"); sub(true);
  Object.keys(K).forEach(function(n){K[n].holds=0; pushed(K[n],false)}); light();
}
window.P={tone:tone,wake:audio,hush:hush,sang:false,calm:calm,midi:midi};

/* ---------- 처음 ---------- */
drawScore(LINE1); mark(0,false,true);
layout();
var rt; window.addEventListener("resize",function(){clearTimeout(rt); rt=setTimeout(layout,80)});
if(!calm){
  var base=piano.querySelector(".base");
  piano.style.opacity="0";
  light("없음");
  var go=function(){
    
    piano.animate([{opacity:0,filter:"brightness(.2)"},{opacity:1,filter:"brightness(1)"}],{duration:1100,easing:"cubic-bezier(.3,0,.2,1)"}).onfinish=function(){};
    piano.style.opacity="";
    setTimeout(function(){body.classList.add("sweep")},350);
    setTimeout(light,850);
  };
  (base.decode?base.decode():Promise.resolve()).then(go,go);
}
idleT=setTimeout(function(){if(!touched){piano.classList.add("breathe"); setTimeout(function(){piano.classList.remove("breathe")},2500)}},5000);
/* 글꼴까지 온 뒤에 자리를 다시 잡고 한 번에 보인다 */
function shown(){layout(); document.documentElement.classList.remove("boot")}
if(document.fonts&&document.fonts.load) Promise.all([document.fonts.load("1em T","악"),document.fonts.load("400 1em B","가"),document.fonts.load("600 1em B","가")]).then(shown,shown);
else shown();
/* 시험용으로 상태만 읽는다 */
window.__piano={state:function(){return{step:step,mode:mode,played:log.length,sounds:Object.keys(buf).length,audio:ac&&ac.state,variant:variant}},log:log};
})();
