(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion: reduce)');

/* ───── 예약 달력: 여는 날을 기준으로 두 달 ───── */
const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const id=d=>(d.getMonth()+1)+'-'+d.getDate();
/* 예시로 찬 날: 오늘부터 센 날수 */
const full=new Set([2,3,6,11,12,17,20,21,25,30,31,37,41,42,48,53,54].map(n=>id(add(today,n))));
const fix=new Set([9,34].map(n=>id(add(today,n))));
const DOW='일월화수목금토';
const say=d=>`${d.getMonth()+1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;
const taken=d=>full.has(id(d))||fix.has(id(d));
const price=d=>d.getDay()===5||d.getDay()===6?230000:180000;
const won=n=>n.toLocaleString('ko-KR')+'원';
let start=null,end=null,cur=today,shownMonth=0;
/* 이번 달에 남은 날이 열흘보다 적으면 다음 달부터 보여 준다 */
const skip=new Date(today.getFullYear(),today.getMonth()+1,0).getDate()-today.getDate()+1<10?1:0;
const months=$('.months'),first=new Date(today.getFullYear(),today.getMonth()+skip,1),second=new Date(today.getFullYear(),today.getMonth()+skip+1,1),last=new Date(today.getFullYear(),today.getMonth()+skip+2,0);
const open=skip?first:today;cur=open;
const cells=new Map();
for(const m of[first,second]){
  const box=document.createElement('div');box.className='month';
  const name=(m.getMonth()+1)+'월';
  box.innerHTML=`<h3>${name}</h3>`;
  const g=document.createElement('div');g.className='grid';g.setAttribute('role','grid');g.setAttribute('aria-label',name);
  let row=document.createElement('div');row.className='row';row.setAttribute('role','row');
  for(const w of DOW)row.insertAdjacentHTML('beforeend',`<span class="dow" role="columnheader">${w}</span>`);
  g.append(row);
  const days=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),lead=m.getDay();
  for(let i=0;i<Math.ceil((lead+days)/7)*7;i++){
    if(i%7===0){row=document.createElement('div');row.className='row';row.setAttribute('role','row');g.append(row)}
    const n=i-lead+1;
    if(n<1||n>days){row.insertAdjacentHTML('beforeend','<span role="gridcell"></span>');continue}
    const d=new Date(m.getFullYear(),m.getMonth(),n),b=document.createElement('button');
    b.type='button';b.className='d';b.textContent=n;b.setAttribute('role','gridcell');b.tabIndex=-1;
    b.addEventListener('click',()=>{cur=d;choose(d);paint()});
    cells.set(id(d),{b,d});row.append(b);
  }
  box.append(g);months.append(box);
}
const freeBetween=(a,b)=>{for(let d=a;d<b;d=add(d,1))if(taken(d))return false;return true};
const asEnd=d=>start&&!end&&d>start&&freeBetween(start,d);
function reason(d){
  if(d<today)return'지난 날입니다.';
  if(asEnd(d))return'';
  if(full.has(id(d)))return'다른 팀이 묵는 날입니다.';
  if(fix.has(id(d)))return'방을 손보는 날입니다.';
  return'';
}
function choose(d){
  const why=reason(d),out=$('.why-not');
  if(why){out.textContent=`${say(d)}: ${why}`;return}
  out.textContent='\u00a0';$('.said').textContent='\u00a0';
  if(asEnd(d))end=d;
  else{
    if(start&&!end&&d>start)out.textContent='사이에 찬 날이 있어 들어오는 날을 새로 골랐습니다.';
    start=d;end=null;
  }
}
function paint(){
  for(const{b,d}of cells.values()){
    const why=reason(d),isStart=start&&+d===+start,isEnd=end&&+d===+end,inside=start&&end&&d>start&&d<end;
    b.setAttribute('aria-disabled',why?'true':'false');
    b.classList.toggle('end',!!(isStart||isEnd));b.classList.toggle('in',!!inside);b.classList.toggle('today',+d===+today);
    b.setAttribute('aria-selected',isStart||isEnd||inside?'true':'false');
    b.setAttribute('aria-label',say(d)+(isStart?', 들어오는 날':isEnd?', 나가는 날':'')+(why?', '+why:', '+won(price(d))));
    b.tabIndex=+d===+cur?0:-1;
  }
  let n=0,t=0;if(start&&end)for(let d=start;d<end;d=add(d,1)){n++;t+=price(d)}
  $('.s-in').textContent=start?say(start):'고르기 전';
  $('.s-out').textContent=end?say(end):'고르기 전';
  $('.s-n').textContent=n+'밤';$('.s-t').textContent=won(t);
  $$('.month').forEach((m,i)=>m.classList.toggle('show',i===shownMonth));
  $('.prev').disabled=shownMonth===0;$('.next').disabled=shownMonth===1;
}
months.addEventListener('keydown',e=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];let to;
  if(step)to=add(cur,step);
  else if(e.key==='Home')to=add(cur,-cur.getDay());
  else if(e.key==='End')to=add(cur,6-cur.getDay());
  else if(e.key==='PageDown')to=new Date(cur.getFullYear(),cur.getMonth()+1,1);
  else if(e.key==='PageUp')to=new Date(cur.getFullYear(),cur.getMonth()-1,1);
  else return;
  e.preventDefault();
  if(to<first)to=first;if(to>last)to=last;
  cur=to;shownMonth=cur<second?0:1;paint();
  cells.get(id(cur)).b.focus();
  $('.why-not').textContent=reason(cur)?`${say(cur)}: ${reason(cur)}`:'\u00a0';
});
$('.prev').addEventListener('click',()=>{shownMonth=0;cur=open;paint()});
$('.next').addEventListener('click',()=>{shownMonth=1;cur=second;paint()});
$('.ask').addEventListener('click',()=>{if(!(start&&end)){$('.said').textContent='들어오는 날과 나가는 날을 먼저 골라 주세요.';return}$('.said').textContent='\u00a0';sheet()});
$('.clear').addEventListener('click',()=>{start=end=null;$('.why-not').textContent=$('.said').textContent='\u00a0';paint()});
paint();

/* ───── 문의 창: 가게 표에 쌓이는 모양 ───── */
const got=$('.got');
function sheet(){
  const t=new Date(),h=t.getHours(),ppl=$('.ppl [aria-pressed=true]');
  const names=['받은 때','연락처','들어오는 날','나가는 날','인원','합계'],vals=[`${h<12?'오전':'오후'} ${h%12||12}:${String(t.getMinutes()).padStart(2,'0')}`,'<span style="white-space:nowrap">010-0000-0000</span>',say(start),say(end),ppl?ppl.textContent:'안 고름',$('.s-t').textContent];
  const tr=(cells,cls)=>'<tr'+(cls?' class="'+cls+'"':'')+'>'+cells.join('')+'</tr>',ax=v=>'<th class="ax">'+v+'</th>',th=v=>'<th>'+v+'</th>',td=v=>'<td>'+v+'</td>';
  const abc=n=>[...'ABCDEF'.slice(0,n)].map(ax);
  const wide='<table class="wide">'+tr([ax(''),...abc(6)])+tr([ax(1),...names.map(th)])+tr([ax(2),...vals.map(td)],'me')+[3,4].map(i=>tr([ax(i),...names.map(()=>td(''))])).join('')+'</table>';
  const tall='<table class="tall">'+tr([ax(''),...abc(2)])+names.map((x,i)=>tr([ax(i+1),th(x),td(vals[i])],'me')).join('')+[7,8].map(i=>tr([ax(i),td(''),td('')])).join('')+'</table>';
  $('.got-t').innerHTML=wide+tall;got.showModal();
}
$$('.ppl button').forEach(b=>b.addEventListener('click',()=>$$('.ppl button').forEach(o=>o.setAttribute('aria-pressed',o===b))));
$('.got-x').addEventListener('click',()=>got.close());
got.addEventListener('close',()=>$('.ask').focus({preventScroll:true}));
new IntersectionObserver(e=>document.body.classList.toggle('foot',e[0].isIntersecting)).observe($('footer'));

/* ───── 파도 소리: 잡음을 걸러 밀려오고 빠지게 만든다 ───── */
const btn=$('.snd'),hourBtns=$$('.hours button');
let ac=null,master,low,swellGain,foam,on=false,picked=null,timer=0,nextWave=0;
/* 시각별 [전체 크기, 파도 사이(초), 밝기(Hz), 거품] */
const MOOD=[[240,.45,9.5,420,.10],[360,.42,10,480,.08],[750,.62,7.5,900,.20],[1110,.85,7,760,.28],[1270,.6,8.5,520,.14],[1680,.45,9.5,420,.10]];
function mood(t){let i=0;while(i<MOOD.length-2&&t>MOOD[i+1][0])i++;const a=MOOD[i],b=MOOD[i+1],k=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0])));return a.map((v,j)=>v+(b[j]-v)*k)}
const nowMin=()=>picked??(window.__sea?window.__sea.time():750);
function noise(sec,brown){
  const n=ac.sampleRate*sec|0,buf=ac.createBuffer(2,n,ac.sampleRate);
  for(let c=0;c<2;c++){const d=buf.getChannelData(c);let v=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;if(brown){v=(v+.02*w)/1.02;d[i]=v*3.2}else d[i]=w*.5}
    const f=ac.sampleRate/2|0;for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k)}}
  const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=0;s.loopEnd=(n-(ac.sampleRate/2|0))/ac.sampleRate;s.start();return s;
}
function build(){
  ac=new(window.AudioContext||window.webkitAudioContext)();
  master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
  low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=600;
  swellGain=ac.createGain();swellGain.gain.value=.25;noise(7,true).connect(low).connect(swellGain).connect(master);
  const hp=ac.createBiquadFilter();hp.type='bandpass';hp.frequency.value=2600;hp.Q.value=.5;
  foam=ac.createGain();foam.gain.value=0;noise(5,false).connect(hp).connect(foam).connect(master);
}
/* 파도 하나: 부풀었다가 부서지고 빠진다 */
function wave(){
  if(!on)return;
  const t=ac.currentTime;
  if(t+1>nextWave){
    const[,vol,gap,bright,fz]=mood(nowMin()),len=gap*(.8+Math.random()*.4),s=Math.max(t,nextWave),top=s+len*.42,h=.7+Math.random()*.5;
    swellGain.gain.setTargetAtTime(.75*h,s,len*.16);swellGain.gain.setTargetAtTime(.2,top,len*.2);
    low.frequency.setTargetAtTime(bright*(1.4+h*.5),s,len*.18);low.frequency.setTargetAtTime(bright*.6,top,len*.2);
    foam.gain.setTargetAtTime(fz*h,top-.4,.35);foam.gain.setTargetAtTime(0,top+.7,len*.16);
    master.gain.setTargetAtTime(vol*.8,t,1.2);
    nextWave=s+len;
  }
}
function sound(v){
  on=v;
  if(v){if(!ac)build();ac.resume();nextWave=0;wave();timer=setInterval(wave,400)}
  else if(ac){clearInterval(timer);master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(0,ac.currentTime,.12);setTimeout(()=>{if(!on)ac.suspend()},700)}
  btn.setAttribute('aria-pressed',v);btn.innerHTML=v?'<span class="w">파도 </span>소리 끄기':'<span class="w">파도 </span>소리 켜기';
  draw();
}
btn.addEventListener('click',()=>sound(!on));
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else if(on){nextWave=0;ac.resume()}});
hourBtns.forEach(b=>b.addEventListener('click',()=>{
  picked=+b.dataset.min;hourBtns.forEach(o=>o.setAttribute('aria-pressed',o===b));
  nextWave=0;if(!on)sound(true);else{wave();draw()}
}));

/* 파도 모양 선: 고른 시각의 크기와 간격을 그대로 그린다 */
const cv=$('.wave'),cx=cv.getContext('2d');let see=false,raf=0;
function draw(ts=0){
  raf=0;const w=cv.clientWidth,h=cv.clientHeight,r=Math.min(2,devicePixelRatio||1);
  if(cv.width!==Math.round(w*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
  cx.setTransform(r,0,0,r,0,0);cx.clearRect(0,0,w,h);
  const[,vol,gap]=mood(picked??960),t=still.matches?0:ts/1000;
  for(let k=0;k<5;k++){
    cx.beginPath();
    for(let x=0;x<=w;x+=4){
      const p=x/(gap*16)-t*(.5+k*.07)+k*1.3,sw=Math.pow(.5+.5*Math.sin(p),3);
      const y=h*(.24+k*.15)-sw*vol*h*.2+Math.sin(x/23+t*1.4+k*2)*2*vol;
      x?cx.lineTo(x,y):cx.moveTo(x,y);
    }
    cx.strokeStyle=`rgba(16,26,40,${.25+k*.13})`;cx.lineWidth=1.4;cx.stroke();
  }
  if(see&&!still.matches&&!document.hidden)raf=requestAnimationFrame(draw);
}
new IntersectionObserver(e=>{see=e[0].isIntersecting;if(see&&!raf)draw()}).observe(cv);
addEventListener('resize',()=>{if(!raf)draw()});

/* 휴대폰: 첫 화면을 벗어나면 위 메뉴 줄이 나오고 소리 단추가 그 안으로 간다 */
/* 마지막 부름 제목이 보이기 시작하면 띠를 걷는다 */
const endTitle=$('#h-end');
const past=()=>document.body.classList.toggle('past',scrollY>$('.hero').offsetTop+24&&endTitle.getBoundingClientRect().top>=innerHeight);
addEventListener('scroll',past,{passive:true});past();

/* 별은 빈 밤하늘에만: 글, 표, 단추 둘레는 비운다 */
const night=$('.night'),st=$('.stars');
function stars(){
  const W=night.clientWidth,H=night.clientHeight,r=Math.min(2,devicePixelRatio||1),g=st.getContext('2d');
  st.width=W*r;st.height=H*r;g.setTransform(r,0,0,r,0,0);
  const o=night.getBoundingClientRect(),boxes=[],rg=document.createRange();
  const w=document.createTreeWalker(night,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){if(!n.textContent.trim())continue;rg.selectNodeContents(n);boxes.push(...rg.getClientRects())}
  night.querySelectorAll('table,.cal,.rates>div,.qs,button').forEach(e=>boxes.push(e.getBoundingClientRect()));
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0,n_=W*H/5200;i<n_;i++){
    const x=rnd()*W,y=rnd()*H,s=rnd(),a=.25+rnd()*.6;
    if(boxes.some(b=>x>b.left-o.left-28&&x<b.right-o.left+28&&y>b.top-o.top-24&&y<b.bottom-o.top+24))continue;
    g.fillStyle=`rgba(228,232,255,${a})`;g.beginPath();g.arc(x,y,s>.93?1.1:.6,0,7);g.fill();
  }
}
new ResizeObserver(stars).observe(night);document.fonts.ready.then(stars);
})();
