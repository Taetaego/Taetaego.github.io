(function(){
"use strict";
var P=window.P, KD=window.KEYS;
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
document.documentElement.classList.add("js");
var SRC={pc:"assets/pc_base.webp",m:"assets/m_base.webp",s:"assets/s_base.webp",t:"assets/t_base.webp"};
var NS="http://www.w3.org/2000/svg";

function pos(e,r){e.style.left=r[0]*100+"%"; e.style.top=r[1]*100+"%"; e.style.width=r[2]*100+"%"; e.style.height=r[3]*100+"%"}
/* 렌더한 건반 한 벌. crop은 그림에서 보여 줄 부분 [x0,y0,x1,y1] */
function board(v,crop,play,filter){
  var m=KD[v], w=crop[2]-crop[0], h=crop[3]-crop[1];
  var box=document.createElement("div"); box.className="kb"; box.style.aspectRatio=(w*m.w)+"/"+(h*m.h);
  var inner=document.createElement("div"); box.appendChild(inner);
  pos(inner,[-crop[0]/w,-crop[1]/h,1/w,1/h]);
  var base=document.createElement("img"); base.className="base base0"; base.dataset.s=SRC[v]; base.alt=""; inner.appendChild(base);
  var K={}, glows={};
  m.keys.forEach(function(k){
    if(!k.down)return;
    if(k.lit&&filter){var g=document.createElement("img"); g.className="glow"; g.dataset.s=k.litsrc; g.alt=""; pos(g,k.lit); inner.appendChild(g); glows[k.n]=g}
  });
  m.keys.forEach(function(k){
    if(!k.down)return;
    var im=document.createElement("img"); im.className="down"; im.alt=""; im.dataset.s=k.src; pos(im,k.down); inner.appendChild(im); K[k.n]={d:k,img:im};
  });
  if(play){
    var svg=document.createElementNS(NS,"svg"); svg.setAttribute("viewBox","0 0 "+m.w+" "+m.h); svg.setAttribute("preserveAspectRatio","none");
    svg.setAttribute("role","group"); svg.setAttribute("aria-label","피아노 건반");
    m.keys.forEach(function(k){
      if(!k.down)return;
      var cx=k.label[0]; if(cx<crop[0]||cx>crop[2])return;
      var p=document.createElementNS(NS,"polygon");
      p.setAttribute("points",k.poly.map(function(q){return (q[0]*m.w).toFixed(1)+","+(q[1]*m.h).toFixed(1)}).join(" "));
      p.setAttribute("data-key",k.n); p.setAttribute("tabindex","0"); p.setAttribute("role","button"); p.setAttribute("aria-label",play.label(k.n));
      p.addEventListener("pointerdown",function(e){if(e.button>0)return; e.preventDefault(); play.press(k.n)});
      p.addEventListener("keydown",function(e){if(e.code==="Enter"||e.code==="Space"){e.preventDefault(); e.stopPropagation(); if(!e.repeat)play.press(k.n)}});
      svg.appendChild(p);
    });
    inner.appendChild(svg);
  }
  return {el:box,inner:inner,keys:K,glows:glows,set:function(n,on){if(K[n])K[n].img.classList.toggle("on",on); if(glows[n])glows[n].classList.toggle("off",on)}};
}
/* 자리는 처음부터 잡아 두고(화면이 밀리지 않게), 그림은 가까워질 때 받는다 */
function fill(host){$$("img[data-s]",host).forEach(function(i){i.src=i.getAttribute("data-s"); i.removeAttribute("data-s")})}
function near(el,host){
  var go=function(){host._seen=true; fill(host)};
  if(!window.IntersectionObserver){go(); return}
  var o=new IntersectionObserver(function(es){if(es[0].isIntersecting){o.disconnect(); go()}},{rootMargin:"120px 0px 500px 0px"}); o.observe(el);
}

/* ---------- 같은 첫 줄, 1주 6주 12주 ---------- */
var MEL=[64,64,65,67,67,65,64,62,60,60,62,64,64,62,62], LEN=[1,1,1,1,1,1,1,1,1,1,1,1,1.5,.5,2];
function melody(vel,legato){var t=0; return MEL.map(function(m,i){var e={t:t,d:LEN[i]*legato,m:m,v:vel,h:"r"}; t+=LEN[i]; return e})}
function ev(t,d,m,v,h){return {t:t,d:d,m:m,v:v,h:h}}
var PARTS=[
  {beat:.92,ev:melody(.7,.62)},
  {beat:.62,ev:melody(.8,.95).concat([ev(0,3.8,48,.42,"l"),ev(4,3.8,55,.42,"l"),ev(8,3.8,48,.42,"l"),ev(12,3.8,55,.42,"l")])},
  {beat:.5,ev:(function(){
    var e=melody(.9,1.05);
    [[0,60],[4,59],[8,55],[12,60],[14,59]].forEach(function(c){e.push(ev(c[0],1.6,c[1],.34,"r"))});
    [[48,55,52,55],[50,59,55,59],[48,55,52,55]].forEach(function(p,bar){for(var i=0;i<8;i++)e.push(ev(bar*4+i*.5,.8,p[i%4],i%4?.26:.4,"l"))});
    [48,55,52,55,50,59,55,59].forEach(function(n,i){e.push(ev(12+i*.5,i===7?1.6:.8,n,i%4?.26:.4,"l"))});
    return e;
  })()}
];
function name(m){return ["C","Cs","D","Ds","E","F","Fs","G","Gs","A","As","B"][m%12]+(Math.floor(m/12)-1)}
var KO={C:"도",D:"레",E:"미",F:"파",G:"솔",A:"라",B:"시"};
function label(n){var o=n.slice(-1); return (o==="3"?"낮은 ":o==="4"?"가운데 ":"높은 ")+KO[n[0]]+(n[1]==="s"?" 샵":"")}

var hear=$("#hear"), hb=null, bars=[], cur=0, timers=[], rels=[], raf=0, playing=false, head=document.createElement("i");
head.className="head"; $(".roll",hear).appendChild(head);
function draw(i){
  cur=i; bars=[];
  var lanes={r:$(".lane.r>div",hear),l:$(".lane.l>div",hear)}, range={r:[55,67],l:[48,59]};
  lanes.r.textContent=""; lanes.l.textContent="";
  PARTS[i].ev.forEach(function(e){
    var b=document.createElement("i"), r=range[e.h];
    b.style.left=e.t/16*100+"%"; b.style.width="calc("+Math.min(e.d,16-e.t)/16*100+"% - 2px)";
    b.style.top=(8+(r[1]-e.m)/(r[1]-r[0])*76)+"%";
    lanes[e.h].appendChild(b); bars.push({e:e,b:b});
  });
  $$("[data-play]",hear).forEach(function(x,j){x.setAttribute("aria-pressed",j===i)});
}
function stop(){
  playing=false; timers.forEach(clearTimeout); timers=[]; cancelAnimationFrame(raf); head.style.opacity=0;
  rels.forEach(function(r){r(0.01)}); rels=[];
  if(hb)Object.keys(hb.keys).forEach(function(n){hb.set(n,false)});
  bars.forEach(function(x){x.b.classList.remove("on")});
  $$("[data-play]",hear).forEach(function(x){x.classList.remove("playing"); $("em",x).textContent="듣기"});
}
var hTwo=null;
/* 좁은 화면에서는 낮은 도~시, 가운데 도~시 두 줄로 나눠 흰 건반을 40px 넘게 둔다. 연주에 나오는 음은 모두 이 안에 있다 */
function buildHear(){
  var host=$("#kb-hear"), narrow=host.clientWidth<600; if(hTwo===narrow){if(host._seen)fill(host); return} hTwo=narrow;
  host.textContent="";
  var keys={}; KD.s.keys.forEach(function(k){keys[k.n]=k});
  var right=function(n){return Math.max.apply(null,keys[n].poly.map(function(q){return q[0]}))};
  var left=function(n){return Math.min.apply(null,keys[n].poly.map(function(q){return q[0]}))};
  var mid=(right("B3")+left("C4"))/2;
  var crops=narrow?[[left("C3")-.002,.45,mid,.955],[mid,.45,right("B4")+.002,.955]]:[[0,.25,1,.955]];
  var bs=crops.map(function(c){
    var b=board("s",c,{label:label,press:function(n){P.hush(); P.wake(); var r=P.tone(P.midi(n),.8); r(.9); hb.set(n,true); setTimeout(function(){hb.set(n,false)},220)}});
    host.appendChild(b.el); return b;
  });
  var all={}; bs.forEach(function(b){Object.keys(b.keys).forEach(function(n){all[n]=1})});
  hb={keys:all,set:function(n,on){bs.forEach(function(b){b.set(n,on)})}};
  if(host._seen)fill(host);
}
function playPart(i){
  stop(); P.hush(); P.wake(); fill($("#kb-hear")); draw(i); playing=true;
  var p=PARTS[i], btn=$$("[data-play]",hear)[i]; btn.classList.add("playing"); $("em",btn).textContent="멈추기";
  var beat=p.beat*1000, lead=80, held={};
  p.ev.forEach(function(e){
    timers.push(setTimeout(function(){
      var r=P.tone(e.m,e.v); r(e.d*p.beat); rels.push(r);
      var n=name(e.m); held[n]=(held[n]||0)+1; hb.set(n,true);
      bars.forEach(function(x){if(x.e===e)x.b.classList.add("on")});
      timers.push(setTimeout(function(){if(!--held[n])hb.set(n,false); bars.forEach(function(x){if(x.e===e)x.b.classList.remove("on")})},Math.max(110,e.d*beat*.86)));
    },lead+e.t*beat));
  });
  var t0=performance.now()+lead, lane=$(".lane>div",hear);
  if(!P.calm){head.style.opacity=.7; (function tick(){
    var f=Math.max(0,Math.min(1,(performance.now()-t0)/(16*beat)));
    head.style.left=(lane.offsetLeft+f*lane.offsetWidth)+"px";
    if(playing&&f<1)raf=requestAnimationFrame(tick); else head.style.opacity=0;
  })()}
  timers.push(setTimeout(stop,lead+16*beat+900));
}
$$("[data-play]",hear).forEach(function(b,i){b.addEventListener("click",function(){if(playing&&cur===i)stop(); else playPart(i)})});
draw(0); buildHear(); near($("#kb-hear"),$("#kb-hear"));
if(window.IntersectionObserver) new IntersectionObserver(function(es){if(playing&&!es[0].isIntersecting)stop()}).observe(hear);
document.addEventListener("visibilitychange",function(){if(document.hidden&&playing)stop()});

/* ---------- 열두 주 ---------- */
var weeks=$$(".list li"), wkHost=$("#kb-weeks"), WN=["C4","D4","E4","F4","G4","A4","B4","C5","D5","E5","F5","G5"], boards=[], week=0, two=null;
function pick(i){
  week=i; weeks.forEach(function(li,j){li.classList.toggle("sel",i===j)});
  $$(".wk",wkHost).forEach(function(s){s.classList.toggle("sel",+s.getAttribute("data-w")===i)});
}
function weekPress(n){
  var i=WN.indexOf(n); if(i<0)return;
  P.hush(); P.wake(); P.tone(P.midi(n),.85)(1.1); pick(i);
  boards.forEach(function(b){b.set(n,true); setTimeout(function(){b.set(n,false)},260)});
}
function buildWeeks(){
  var narrow=wkHost.clientWidth<700; if(two===narrow)return; two=narrow;
  wkHost.textContent=""; boards=[];
  var keys={}; KD.t.keys.forEach(function(k){keys[k.n]=k});
  var right=function(n){return Math.max.apply(null,keys[n].poly.map(function(q){return q[0]}))};
  var left=function(n){return Math.min.apply(null,keys[n].poly.map(function(q){return q[0]}))};
  var mid=(right("A4")+left("B4"))/2;
  var crops=narrow?[[left("C4")-.004,.42,mid,.945],[mid,.42,right("G5")+.004,.945]]:[[0,.24,1,.945]];
  crops.forEach(function(c){
    var b=board("t",c,{press:weekPress,label:function(n){return (WN.indexOf(n)+1)+"주"}}); boards.push(b); wkHost.appendChild(b.el);
    WN.forEach(function(n,i){
      var l=keys[n].label; if(l[0]<c[0]||l[0]>c[2])return;
      var s=document.createElement("span"); s.className="wk"; s.textContent=(i+1)+"주"; s.setAttribute("data-w",i); s.style.left=l[0]*100+"%"; s.style.top=l[1]*100+"%"; b.inner.appendChild(s);
    });
  });
  pick(week); if(wkHost._seen)fill(wkHost);
}
pick(0); buildWeeks(); near(wkHost,wkHost);

/* ---------- 값과 돌려받는 돈 ---------- */
var range=$("#done"), ticks=$(".ticks"), plan={n:12,total:540000,name:"12주 과정"};
var won=function(v){return v.toLocaleString("ko-KR")+"원"};
function refund(){
  var u=+range.value, one=plan.total/plan.n;
  $("#back").textContent=won(plan.total-one*u);
  $("#eq").textContent=u?won(plan.total)+"에서 들은 "+u+"번의 값 "+won(one*u)+"을 뺀 금액":"한 번도 듣지 않으셨으면 낸 돈 "+won(plan.total)+" 그대로";
  $$("i",ticks).forEach(function(t,i){t.classList.toggle("used",i<u)});
}
function setPlan(b){
  $$("[data-plan]").forEach(function(x){x.setAttribute("aria-pressed",x===b)});
  plan={n:+b.getAttribute("data-n"),total:+b.getAttribute("data-total"),name:$("span",b).textContent};
  range.max=plan.n; range.value=plan.n===12?4:plan.n===4?2:0;
  $("#planname").textContent=plan.name;
  ticks.textContent=""; for(var i=0;i<plan.n;i++)ticks.appendChild(document.createElement("i"));
  refund();
}
$$("[data-plan]").forEach(function(b,i){b.addEventListener("click",function(){P.hush(); P.wake(); P.tone([60,64,67][i],.6)(.8); setPlan(b)})});
range.addEventListener("input",refund);
setPlan($('[data-plan="twelve"]'));
/* 신청 단추: 보내지 않고, 실제 가게라면 표에 어떻게 쌓이는지 보여 준다. 아무것도 저장하거나 전송하지 않는다 */
var dlg=$(".send"), opener=null;
function cell(tr,text,cls){var c=document.createElement("td"); c.textContent=text; if(cls)c.className=cls; tr.appendChild(c)}
function sheet(b){
  var p=b.getAttribute("data-send")==="one"?$('[data-plan="one"]'):$('[data-plan][aria-pressed="true"]');
  var d=new Date(), h=d.getHours(), min=("0"+d.getMinutes()).slice(-2);
  var row=[["받은 때",(h<12?"오전 ":"오후 ")+(h%12||12)+":"+min],["연락처","010-0000-0000"],["고른 과정",$("span",p).textContent],["원하는 요일과 시간","안 고름"],["수업료",$("b",p).textContent]];
  if(P.sang)row.push(["첫 줄을 쳐 봄","끝까지"]);
  var two=window.matchMedia("(max-width:599px)").matches, t=$("table",dlg), tr;
  dlg.classList.toggle("two",two); t.textContent="";
  function line(n){tr=t.insertRow(); cell(tr,n,"num"); return tr}
  tr=t.insertRow(); cell(tr,"","col");
  (two?["A","B"]:row.map(function(_,i){return "ABCDEF"[i]})).forEach(function(x){cell(tr,x,"col")});
  if(two){
    row.forEach(function(r,i){line(i+1); cell(tr,r[0],"name"); cell(tr,r[1],"mine")});
    for(var i=1;i<=2;i++){line(row.length+i); cell(tr,""); cell(tr,"")}
  }else{
    line(1); row.forEach(function(r){cell(tr,r[0],"name")});
    line(2); row.forEach(function(r,i){cell(tr,r[1],"mine"+(i===0?" a":i===row.length-1?" z":""))});
    for(var n=3;n<=4;n++){line(n); row.forEach(function(){cell(tr,"")})}
  }
}
$$("[data-send]").forEach(function(b){b.addEventListener("click",function(){opener=b; sheet(b); dlg.showModal(); dlg.scrollTop=0})});
$(".sendback").addEventListener("click",function(){dlg.close()});
dlg.addEventListener("click",function(e){if(e.target===dlg)dlg.close()});
dlg.addEventListener("close",function(){if(opener)opener.focus({preventScroll:true})});

/* ---------- 마지막 음 ---------- */
var end=$(".end"), eb=null, ev_=null, word=null;
function finishSong(){
  [48,52,55,60,64,67,72].forEach(function(m,i){P.tone(m,i===3?.95:.42,i*.028)(3.2)});
  end.classList.add("fin");
  $("#endh").innerHTML="곡이<br>끝났습니다"; $("#endp").textContent="첫 수업에서는 진짜 건반으로 처음부터 끝까지 쳐 봅니다.";
  if(word)word.style.display="none";
  if(eb.glows.C4)eb.glows.C4.classList.remove("lit");
}
function buildEnd(){
  var v=document.documentElement.clientWidth<700?"m":"pc"; if(ev_===v)return; ev_=v;
  var m=KD[v], low=0; m.keys.forEach(function(k){k.poly.forEach(function(q){if(q[1]>low)low=q[1]})});
  var host=$("#kb-end"); host.textContent="";
  eb=board(v,[0,m.felt-(v==="m"?.07:.11),1,low+(v==="m"?.022:.04)],{label:label,press:function(n){
    P.hush(); P.wake();
    if(n==="C4"&&!end.classList.contains("fin"))finishSong(); else P.tone(P.midi(n),.85)(1);
    eb.set(n,true); setTimeout(function(){eb.set(n,false)},n==="C4"?420:240);
  }},true);
  host.appendChild(eb.el);
  var c=m.keys.filter(function(k){return k.n==="C4"})[0];
  word=document.createElement("span"); word.className="endword"; word.textContent="도"; word.style.left=c.label[0]*100+"%"; word.style.top=c.label[1]*100+"%"; eb.inner.appendChild(word);
  if(end.classList.contains("fin"))word.style.display="none"; else if(eb.glows.C4)eb.glows.C4.classList.add("lit");
  if(host._seen)fill(host);
}
buildEnd(); near($("#kb-end"),$("#kb-end"));
var t; window.addEventListener("resize",function(){clearTimeout(t); t=setTimeout(function(){buildHear(); buildWeeks(); buildEnd()},150)});
})();
