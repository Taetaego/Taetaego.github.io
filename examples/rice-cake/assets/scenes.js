/* 내리거나 누를 때 넘기는 장면들. 그림은 모두 원본/anim.py 로 뽑았다 */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var 적게=matchMedia('(prefers-reduced-motion: reduce)').matches;
function 조임(x){return x<0?0:x>1?1:x}
function 부드(a,b,x){var t=조임((x-a)/(b-a));return t*t*(3-2*t)}

/* 그림은 쓰는 곳이 화면에 가까워질 때만 받는다 */
function 받기(list,다){
  var a=list.map(function(u){var im=new Image();im.decoding='async';return im});
  var 일=null;
  return {그림:a,받아:function(){
    if(!일)일=Promise.all(a.map(function(im,i){im.src=list[i];return im.decode().catch(function(){})}));
    return 일;
  }};
}
function 가까우면(el,fn,여유){
  new IntersectionObserver(function(a,o){if(a[0].isIntersecting){o.disconnect();fn()}},{rootMargin:여유||'700px 0px'}).observe(el);
}

/* ───── 02 누르는 절편 ───── */
var 새것=받기(['assets/press_f00.webp','assets/press_f01.webp','assets/press_f02.webp','assets/press_f03.webp','assets/press_f04.webp','assets/press_f05.webp','assets/press_f06.webp','assets/press_f07.webp','assets/press_f08.webp','assets/press_f09.webp']);
var 묵은=받기(['assets/press_s0.webp','assets/press_s1.webp','assets/press_s2.webp']);
$$('.눌러').forEach(function(btn){
  var 말랑=btn.dataset.말랑==='1', 벌=말랑?새것:묵은, 몸=$('.몸',btn), cv=$('canvas',btn), g=cv.getContext('2d'), 손=$('.손끝',btn);
  var s=0,v=0,목=0,raf=0,지난=0,손댐=false;
  function 그림(){
    var n=벌.그림.length-1, x=조임(s)*n, i=Math.floor(x), f=x-i;
    g.clearRect(0,0,cv.width,cv.height);
    if(!벌.그림[i].naturalWidth)return;
    g.globalAlpha=1;g.drawImage(벌.그림[i],0,0,cv.width,cv.height);
    if(f>.01&&i<n&&벌.그림[i+1].naturalWidth){g.globalAlpha=f;g.drawImage(벌.그림[i+1],0,0,cv.width,cv.height);g.globalAlpha=1}
    if(말랑)몸.style.transform='scale('+(1+s*.035).toFixed(4)+','+(1-s*.045).toFixed(4)+')';
    else 몸.style.transform='translateY('+(-(s<0?s:0)*60-s*2).toFixed(2)+'px)';
  }
  function 돌(t){
    var dt=지난?Math.min(3,(t-지난)/16.7):1;지난=t;
    for(var k=0;k<dt-.5||k<1;k++){
      if(말랑){
        if(목){v+=(1-s)*.11;v*=.68;s+=v}
        else{v=0;s+=(0-s)*.038;if(s<.004)s=0}   /* 천천히 돌아온다 */
      }else{v+=(목-s)*.34;v*=.74;s+=v}           /* 톡 튕긴다 */
    }
    그림();
    if(Math.abs(목-s)<.004&&Math.abs(v)<.003){s=목;v=0;그림();raf=0;지난=0;return}
    raf=requestAnimationFrame(돌);
  }
  function 누름(x){
    목=x;btn.setAttribute('aria-pressed',x?'true':'false');
    손.style.transition='opacity .25s,transform .25s';손.style.opacity=0;
    벌.받아().then(function(){
      if(적게){s=x;그림();return}
      if(!raf)raf=requestAnimationFrame(돌);
    });
  }
  btn.addEventListener('pointerdown',function(){손댐=true;누름(1)});
  ['pointerup','pointerleave','pointercancel','blur'].forEach(function(n){btn.addEventListener(n,function(){if(목)누름(0)})});
  btn.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();손댐=true;누름(1)}});
  btn.addEventListener('keyup',function(e){if(e.key===' '||e.key==='Enter')누름(0)});
  가까우면(btn,function(){벌.받아().then(그림)},'300px 0px');
  if(!적게)new IntersectionObserver(function(a,o){
    if(a[0].intersectionRatio<.7)return;o.disconnect();
    /* 화면에 들어온 뒤 한 번, 손가락이 눌렀다 떼는 모습 */
    setTimeout(function(){
      if(손댐)return;
      손.style.transition='opacity .3s,transform .3s';손.style.transform='scale(1.5)';
      requestAnimationFrame(function(){손.style.opacity=1;손.style.transform='scale(1)'});
      setTimeout(function(){
        if(손댐)return;누름(1);손.style.opacity=1;손.style.transform='scale(.8)';
        setTimeout(function(){if(!손댐)누름(0)},750);
      },380);
    },말랑?350:1900);
  },{threshold:.7}).observe(몸);
});

/* ───── 03 새벽 시간표 ───── */
var 방=$('.새벽'), 판=$('.새벽판',방), 때=$$('.시',방), 점=$$('.시계 i',방);

/* 4시: 흰쌀이 쏟아져 쌓인다. 내린 만큼으로만 정해지니 올리면 되감긴다 */
var 쌀=(function(){
  var cv=$('.쌀판'), g=cv.getContext('2d'), 씨=11;
  function 난(){씨=(씨*16807)%2147483647;return 씨/2147483647}
  var 알=[1,.0].map(function(_,k){
    var c=document.createElement('canvas');c.width=60;c.height=32;var x=c.getContext('2d');
    var r=x.createRadialGradient(24,11,2,30,16,30);
    r.addColorStop(0,'#FFFFFF');r.addColorStop(.55,k?'#F4EEE2':'#FBF7EE');r.addColorStop(1,k?'#C9BBA4':'#D8CCB8');
    x.fillStyle=r;x.beginPath();x.ellipse(30,16,28,14,0,0,7);x.fill();
    x.strokeStyle='rgba(130,108,80,.35)';x.lineWidth=1.5;x.stroke();
    return c;
  });
  var N=1500, 칸=10, 높=new Array(100).fill(0), 목록=[], 바닥=560;
  for(var i=0;i<N;i++){
    var u=Math.max(1e-6,난()), gx=Math.sqrt(-2*Math.log(u))*Math.cos(6.283*난());
    var b=Math.max(12,Math.min(77,Math.round((450+gx*70)/칸)));
    for(var t=0;t<60;t++){           /* 모래처럼 낮은 쪽으로 굴러 내린다 */
      var 옆=높[b-1]<높[b+1]?b-1:높[b+1]<높[b-1]?b+1:(난()<.5?b-1:b+1);
      if(높[b]-높[옆]>6&&옆>7&&옆<82)b=옆;else break;
    }
    var 깊=난()*2-1, 끝x=b*칸+(난()-.5)*13, 퍼=Math.max(.15,1-Math.abs(끝x-450)/390);
    목록.push({x:끝x,y:바닥+깊*46*퍼-높[b],r:(난()-.5)*1.1,k:난()<.72?0:1,w:26+난()*7,f:(난()-.5)*90});
    높[b]+=3.1;높[b-1]+=1.5;높[b+1]+=1.5;
  }
  var 마=-1;
  return function(q){
    if(Math.abs(q-마)<.0015)return;마=q;
    g.clearRect(0,0,900,640);
    var 첫=150, 낙=.07, 쌓=첫+(N-첫)*q;
    var 넓=130+230*Math.sqrt(조임(쌓/N));
    var r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,'rgba(8,8,30,.6)');r.addColorStop(.65,'rgba(8,8,30,.34)');r.addColorStop(1,'rgba(8,8,30,0)');
    g.save();g.translate(450,바닥+14);g.scale(넓+70,86);g.fillStyle=r;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
    function 놓(a,x,y,각){g.save();g.translate(x,y);g.rotate(각);g.drawImage(알[a.k],-a.w/2,-a.w/3.7,a.w,a.w/1.85);g.restore()}
    var 날=[];
    for(var i=0;i<N;i++){
      var a=목록[i], 닿=(i-첫)/(N-첫)*(1-낙)+낙;
      if(i<첫||q>=닿){놓(a,a.x,a.y,a.r);continue}
      var t=(q-(닿-낙))/낙;
      if(t>0&&i%3===0)날.push([a,t]);
    }
    날.forEach(function(n){var a=n[0],t=n[1];놓(a,450+(a.x-450)*(.12+.88*t*t)+a.f*(1-t)*.4,-20+(a.y+20)*t*t,a.r+(1-t)*a.f*.09)});
  };
})();

/* 5시: 김은 시루 틈에서 겹겹이 올라가 큰 숫자 앞을 스친다 */
var 김=(function(){
  var 글=$('.시5'), cv=$('canvas.김',글), g=cv.getContext('2d'), 루=$('.시루',글), 뚜=$('.뚜껑',글);
  var 덩=[0,1,2].map(function(k){
    var c=document.createElement('canvas');c.width=c.height=200;var x=c.getContext('2d'), 씨=31+k*17;
    function 난(){씨=(씨*16807)%2147483647;return 씨/2147483647}
    for(var i=0;i<46;i++){
      var a=난()*6.283,d=Math.sqrt(난())*62,r=14+난()*30,px=100+Math.cos(a)*d*.8,py=100+Math.sin(a)*d;
      r=Math.min(r,99-Math.max(Math.abs(px-100),Math.abs(py-100)));
      var gr=x.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,'rgba(255,251,247,.17)');gr.addColorStop(1,'rgba(255,251,247,0)');
      x.fillStyle=gr;x.fillRect(px-r,py-r,r*2,r*2);
    }
    return c;
  });
  /* 시루 안의 자리 [x, y] */
  var 틈=[[.14,.42],[.3,.55],[.5,.16],[.7,.55],[.86,.42],[.46,.56]];
  return function(q,t){
    var W=글.clientWidth,H=글.clientHeight,d=Math.min(1.5,window.devicePixelRatio||1);
    if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
    var 센=.16+.84*부드(0,1,q);
    var 들=Math.pow(Math.max(0,Math.sin(t*8.3)),2)*(Math.sin(t*1.9)>-.3?1:.15)*(2+10*q);
    뚜.style.transform='translateY('+(-들).toFixed(2)+'px) rotate('+(Math.sin(t*5.1)*들*.11).toFixed(3)+'deg)';
    var hr=글.getBoundingClientRect(), r=루.getBoundingClientRect();
    /* 글이 차지한 자리. 넓은 화면은 왼쪽, 좁은 화면은 위쪽이다 */
    var 글끝=0, 글옆=0;
    $$('.시각,h3,p',글).forEach(function(e){var 범=document.createRange();범.selectNodeContents(e);var 끝칸=범.getBoundingClientRect();글옆=Math.max(글옆,끝칸.right-hr.left);글끝=Math.max(글끝,끝칸.bottom-hr.top)});
    /* 시루가 글 아래에 놓인 화면이면 좁은 판으로 친다 */
    var 좁=r.top-hr.top>=글끝-8;
    var 꼭=좁?글끝+6:-80, 가운=r.left-hr.left+r.width/2;
    틈.forEach(function(p,s){
      var ox=r.left-hr.left+r.width*p[0], oy=r.top-hr.top+r.height*p[1], 수개=14;
      for(var j=0;j<수개;j++){
        var ph=(t*(.085+.012*(s%3))+j/수개+s*.137)%1;
        /* 위로만 오른다. 옆으로는 시루 가운데에서 바깥으로 조금씩 벌어진다 */
        var x=ox+(ox-가운)*.3*ph+Math.sin(ph*6+s*2.3+t*.5)*r.width*.06*ph;
        var y=oy-ph*(oy-꼭);
        var 크=r.width*(.12+ph*(좁?.55:.8));
        var a=센*부드(0,.09,ph)*(1-부드(.25,.95,ph))*(1-.45*부드(.1,.6,ph));
        g.globalAlpha=Math.min(1,a*1.3);
        g.save();g.translate(x,y);g.rotate(Math.sin(t*.3+j+s)*.4);g.drawImage(덩[(j+s)%3],-크/2,-크*.72,크,크*1.44);g.restore();
      }
    });
    g.globalAlpha=1;
    /* 숫자와 글 위로는 김이 한 점도 지나가지 않게 그 자리를 지운다 */
    g.globalCompositeOperation='destination-out';
    var 흐=좁?g.createLinearGradient(0,글끝,0,글끝+50):g.createLinearGradient(글옆+24,0,글옆+150,0);
    흐.addColorStop(0,'rgba(0,0,0,1)');흐.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=흐;g.fillRect(0,0,좁?W:글옆+150,좁?글끝+50:H);
    /* 위로 갈수록 옅어져 화면 위 끝에서는 사라진다 */
    if(!좁){
      var 위=g.createLinearGradient(0,0,0,r.top-hr.top);
      위.addColorStop(0,'rgba(0,0,0,1)');위.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=위;g.fillRect(0,0,W,r.top-hr.top);
    }
    g.globalCompositeOperation='source-over';
  };
})();

/* 6시: 반죽이 송편이 된다 */
var 빚=(function(){
  var cv=$('.빚판'), g=cv.getContext('2d'), 마=-1;
  var 벌=받기(['assets/fold_00.webp','assets/fold_01.webp','assets/fold_02.webp','assets/fold_03.webp','assets/fold_04.webp','assets/fold_05.webp','assets/fold_06.webp','assets/fold_07.webp','assets/fold_08.webp','assets/fold_09.webp','assets/fold_10.webp','assets/fold_11.webp','assets/fold_12.webp','assets/fold_13.webp','assets/fold_14.webp','assets/fold_15.webp','assets/fold_16.webp','assets/fold_17.webp','assets/fold_18.webp','assets/fold_19.webp','assets/fold_20.webp','assets/fold_21.webp','assets/fold_22.webp','assets/fold_23.webp']);
  function f(q,새){
    var i=Math.round(조임(q)*23);
    if(i===마&&!새)return;
    var im=벌.그림[i];if(!im.naturalWidth)return;마=i;
    g.clearRect(0,0,480,388);
    var r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,'rgba(20,8,30,.5)');r.addColorStop(1,'rgba(20,8,30,0)');
    /* 그림마다 반죽의 아래 끝과 폭. 그림자가 늘 바닥에 붙는다 */
    var 밑=[303,306,314,325,336,341,341,341,341,341,295,239,253,275,301,323,333,312,312,312,312,312,312,312][i];
    var 폭=[245,263,306,358,402][i]||420;
    g.save();g.translate(240,밑-14);g.scale(폭*.52,44);g.fillStyle=r;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
    g.drawImage(im,0,0,480,388);
  }
  f.벌=벌;return f;
})();

/* 7시: 띠지에 손님이 적은 문구 */
var 입력=$('#문구'), 띠=$('.띠지');
function 문구(){return 입력.value.trim()||'첫돌을 축하해 주셔서 고맙습니다'}
function 글씨(){return (띠&&띠.dataset.글씨)||'Dodum'}
var 감=$('.시7 em span');
function 띠글(){
  감.textContent=문구();
  var em=감.parentNode; em.style.fontFamily=글씨()+',sans-serif';
  var 기=Math.max(13,em.clientHeight*.6);감.style.fontSize=기+'px';감.style.transform='';
  var 폭=em.clientWidth-12,w=감.offsetWidth;
  if(w>폭&&폭>0){var fs=Math.max(13,기*폭/w);감.style.fontSize=fs+'px';w=감.offsetWidth;if(w>폭)감.style.transform='scaleX('+(폭/w).toFixed(3)+')'}
}

/* 8시: 뚜껑이 덮이고, 띠지가 둘리고, 같은 상자가 쌓인다 */
var 상=(function(){
  var cv=$('.상자판'), g=cv.getContext('2d'), 마='';
  var 벌=받기(['assets/box_open.webp','assets/box_closed.webp','assets/box_lid.webp']);
  var 한=document.createElement('canvas');한.width=900;한.height=700;var h=한.getContext('2d');
  /* 렌더한 상자의 모서리 점(원본/렌더/box_corners.json). 띠지는 이 점에 맞춰 면마다 기울여 그린다 */
  var 뒤왼=[226.2,50.4],뒤오=[880.2,245.3],앞왼=[19.8,360.5],앞오=[673.8,555.3],밑왼=[19.8,454.7],밑오=[673.8,649.6],밑뒤오=[880.2,339.5],밑뒤왼=[226.2,144.6];
  var 턱=밑왼[1]-앞왼[1];   /* 상자 하나의 두께(화면 높이) */
  function 면(o,x끝,y끝,폭,깊){h.setTransform((x끝[0]-o[0])/폭,(x끝[1]-o[1])/폭,(y끝[0]-o[0])/깊,(y끝[1]-o[1])/깊,o[0],o[1])}
  function 줄나눔(글,폭){
    if(h.measureText(글).width<=폭)return [글];
    var 낱=글.split(' '),best=null;
    for(var i=1;i<낱.length;i++){var a=낱.slice(0,i).join(' '),b=낱.slice(i).join(' '),m=Math.max(h.measureText(a).width,h.measureText(b).width);if(!best||m<best[0])best=[m,a,b]}
    return best?[best[1],best[2]]:[글];
  }
  /* 닫힌 상자에 띠지를 t 만큼 두른다. 윗면(342x240)을 지나 앞면(342x62)으로 내려온다 */
  function 두름(t){
    h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,900,700);h.drawImage(벌.그림[1],0,0,900,700);
    if(t<=0)return;
    var x=92,w=158,길=302*t;
    function 띠한(깊,바탕,끈){
      h.fillStyle=바탕;h.fillRect(x,0,w,깊);
      h.fillStyle=끈;h.fillRect(x+7,0,7,깊);h.fillRect(x+w-14,0,7,깊);
    }
    면(뒤왼,뒤오,앞왼,342,240);
    h.fillStyle='rgba(91,42,46,.16)';h.fillRect(x-4,0,w+8,Math.min(240,길));
    띠한(Math.min(240,길),'#FBF6EA','#C4503F');
    if(길>240){면(앞왼,앞오,밑왼,342,62);띠한(길-240,'#E9DCC2','#A84033');}
    var a=부드(.75,1,t);
    if(a>0){
      면(뒤왼,뒤오,앞왼,342,240);
      h.globalAlpha=a;h.fillStyle='#5B2A2E';h.textAlign='center';h.textBaseline='middle';
      var 크=25,폭=w-38;h.font=크+'px '+글씨()+',sans-serif';
      var 줄=줄나눔(문구(),폭);
      줄.forEach(function(s,i){
        var m=h.measureText(s).width;
        h.save();h.translate(x+w/2,120+(i-(줄.length-1)/2)*38);h.scale(Math.min(1,폭/m),1.2);h.fillText(s,0,0);h.restore();
      });
      h.globalAlpha=1;
    }
    h.setTransform(1,0,0,1,0,0);
  }
  /* 상자 바닥 모양대로 번지는 그림자. (ox,oy)는 상자 그림의 왼쪽 위, s는 배율 */
  function 그늘(ox,oy,s,진,번){
    g.save();g.shadowColor='rgba(91,42,46,'+진+')';g.shadowBlur=번;g.shadowOffsetX=3000;g.shadowOffsetY=0;
    g.fillStyle='#000';g.beginPath();
    [밑왼,밑오,밑뒤오,밑뒤왼].forEach(function(p,i){g[i?'lineTo':'moveTo'](ox+p[0]*s+12*s-3000,oy+p[1]*s+14*s)});
    g.closePath();g.fill();g.restore();
  }
  function f(q,새){
    var 좁=cv.clientWidth<460, H=좁?1040:880;
    var 열=[q.toFixed(3),H,문구(),글씨()].join('|');
    if(열===마&&!새)return;
    if(벌.그림.some(function(im){return !im.naturalWidth}))return;
    마=열;
    if(cv.height!==H)cv.height=H;
    g.clearRect(0,0,1200,H);g.imageSmoothingQuality='high';
    var s1=1.08, x1=600-450*s1, y1=H-밑오[1]*s1-(좁?130:40);
    if(q<.3){
      var e=조임(q/.27), 떨=(1-e*e)*(y1+뒤왼[1]*s1-6);   /* 뚜껑이 판 위 끝에서 잘리지 않는 높이까지만 */
      그늘(x1,y1,s1,.34,50);
      g.drawImage(벌.그림[0],x1,y1,900*s1,700*s1);
      g.drawImage(벌.그림[2],x1,y1-떨,900*s1,700*s1);
      return;
    }
    두름(부드(.33,.5,q));
    /* 두 묶음으로 쌓는다. 첫 상자는 가운데에서 왼쪽 묶음 자리로 옮겨 간다 */
    var s2=.66, 바닥=H-밑오[1]*s2-(좁?150:50), 옮=부드(.55,.68,q);
    var 더미=[{x:305,n:4},{x:895,n:3}], 상자들=[];
    더미.forEach(function(m,c){for(var l=0;l<m.n;l++)상자들.push({c:c,l:l,순:l*2+c})});
    상자들.sort(function(a,b){return a.순-b.순});
    var 놓=상자들.map(function(b,n){
      var m=더미[b.c];
      if(n===0){
        var s=s1+(s2-s1)*옮;
        return {s:s,x:x1+(m.x-450*s2-x1)*옮,y:y1+(바닥-y1)*옮,t:1,c:b.c,l:0};
      }
      var 시=.66+(n-1)*(.28/상자들.length), t=조임((q-시)/.09);
      return {s:s2,x:m.x-450*s2+[0,-9,8,-5,10,-7,4][n%7],y:바닥-b.l*턱*s2-(1-t*t)*240,t:t,c:b.c,l:b.l};
    });
    /* 묶음마다 아래에서 위로 그린다 */
    [0,1].forEach(function(c){
      놓.filter(function(b){return b.c===c&&b.t>0}).sort(function(a,b){return a.l-b.l}).forEach(function(b){
        g.globalAlpha=Math.min(1,b.t*2.2);
        그늘(b.x,b.y,b.s,b.l?.42*b.t:.34,b.l?22:46);
        g.drawImage(한,b.x,b.y,900*b.s,700*b.s);
        g.globalAlpha=1;
      });
    });
  }
  f.벌=벌;return f;
})();

var 장=['4','5','6','7','8'], 지금=0, 값=0, 보임=false, raf=0, 김때=0;
function 장면(i,q,새){
  if(i===0)쌀(q);
  else if(i===2)빚(q,새);
  else if(i===4)상(q,새);
}
function 새로(){띠글();상(지금===4||적게?값:0,true)}
입력.addEventListener('input',새로);
$$('input[name=글씨]').forEach(function(r){r.addEventListener('change',function(){document.fonts.load('20px '+r.value,문구()).then(새로)})});
가까우면(방,function(){
  빚.벌.받아().then(function(){빚(지금===2||적게?(적게?1:값):0,true)});
  상.벌.받아().then(새로);
  document.fonts.load('20px '+글씨(),문구()).then(새로);
},'300px 0px');

if(적게){
  방.classList.add('줄임');값=1;쌀(1);
  var 굳=function(){김(.45,3.1)};
  가까우면($('.시5'),function(){$$('.시5 img').forEach(function(im){im.loading='eager'});Promise.all($$('.시5 img').map(function(im){return im.decode().catch(function(){})})).then(굳)});
  addEventListener('resize',function(){굳();새로()});
  return;
}

var 색=[[27,30,70],[59,52,112],[110,80,134],[231,155,171],[247,185,196]], 무=[1.2,1.2,1.7,1,1.9], 합=무.reduce(function(a,b){return a+b});
var 이전=-1;
function 그리기(){
  raf=0;
  var r=방.getBoundingClientRect(), 길=r.height-판.offsetHeight;
  var p=조임(-r.top/길)*합, i=0, 앞=0;
  while(i<4&&p>=앞+무[i]){앞+=무[i];i++}
  var f=조임((p-앞)/무[i]);
  var m=i<4?부드(.86,1,f):0;
  var a=색[i],b=색[Math.min(4,i+1)];
  판.style.backgroundColor='rgb('+a.map(function(v,k){return Math.round(v+(b[k]-v)*m)}).join(',')+')';
  지금=m>.5?i+1:i;
  var q=m>.5?0:조임(f/(i===4?.88:.82));
  /* 4시 쌀은 시간표가 화면에 들어오는 동안부터 쏟아진다 */
  if(지금===0){var vh=innerHeight;q=조임((vh*.7-r.top)/(vh*.7+길*무[0]/합*.72))}
  값=q;
  if(지금!==이전){
    이전=지금;
    때.forEach(function(e,k){e.classList.toggle('on',k===지금)});
    판.classList.toggle('밝음',지금>=3);
    if(지금===3)띠글();
  }
  장면(지금,q);
  var 앞2=0;점.forEach(function(e,k){e.style.transform='scaleX('+조임((p-앞2)/무[k]).toFixed(3)+')';앞2+=무[k]});
}
function 김돌(t){
  김때=0;
  if(!보임||document.hidden||지금!==1)return;
  김(값,t/1000);
  김때=requestAnimationFrame(김돌);
}
function 부름(){
  if(!보임)return;
  if(!raf)raf=requestAnimationFrame(function(){그리기();if(지금===1&&!김때)김때=requestAnimationFrame(김돌)});
}
addEventListener('scroll',부름,{passive:true});
addEventListener('resize',function(){이전=-1;부름()});
document.addEventListener('visibilitychange',부름);
new IntersectionObserver(function(a){보임=a[0].isIntersecting;방.classList.toggle('쉼',!보임);부름()}).observe(방);
그리기();
})();

/* ───── 05 떡살 ───── */
(function(){
  var 적게=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $=function(s){return document.querySelector(s)};
  var btn=$('.떡살'), cv=btn.querySelector('canvas'), g=cv.getContext('2d');
  var 벌=['assets/stamp_00.webp','assets/stamp_01.webp','assets/stamp_02.webp','assets/stamp_03.webp','assets/stamp_04.webp','assets/stamp_05.webp','assets/stamp_06.webp','assets/stamp_07.webp','assets/stamp_08.webp','assets/stamp_09.webp','assets/stamp_10.webp','assets/stamp_11.webp','assets/stamp_12.webp','assets/stamp_13.webp','assets/stamp_14.webp','assets/stamp_15.webp','assets/stamp_16.webp'];
  var 그림=벌.map(function(){return new Image()}), 일=null;
  function 받아(){return 일||(일=Promise.all(그림.map(function(im,i){im.src=벌[i];return im.decode().catch(function(){})})))}
  var 길=[300,80,80,80,80,80,90,90,100,520,110,100,100,100,100,120,0];
  var raf=0,시=0,마=-1;
  function 칠(i){if(i===마||!그림[i].naturalWidth)return;마=i;g.clearRect(0,0,880,760);g.drawImage(그림[i],0,0,880,760);cv.dataset.장=i}
  function 돌(t){
    if(!시)시=t;
    var e=t-시,i=0;
    while(i<16&&e>=길[i]){e-=길[i];i++}
    칠(i);
    raf=i<16?requestAnimationFrame(돌):0;
  }
  function 찍(){받아().then(function(){if(적게){칠(16);return}cancelAnimationFrame(raf);시=0;raf=requestAnimationFrame(돌)})}
  btn.addEventListener('click',찍);
  new IntersectionObserver(function(a,o){if(a[0].isIntersecting){o.disconnect();받아().then(function(){if(!raf)칠(적게?16:0)})}},{rootMargin:'700px 0px'}).observe(btn);
  if(!적게)new IntersectionObserver(function(a,o){if(a[0].intersectionRatio>=.6){o.disconnect();찍()}},{threshold:.6}).observe(cv);
})();
