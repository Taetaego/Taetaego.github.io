(function(){
'use strict';
var M=window.Matter;
window.떡마당=function(hero,넓은,좁은){
var cv=hero.querySelector('canvas'), cx=cv.getContext('2d');
var 적게=matchMedia('(prefers-reduced-motion: reduce)').matches;
var 그림={
  honey_pink:['assets/honey_pink.webp','assets/honey_pink_gloss.webp',1],
  honey_green:['assets/honey_green.webp','assets/honey_green_gloss.webp',1],
  honey_white:['assets/honey_white.webp','assets/honey_white_gloss.webp',.98],
  song_green:['assets/song_green.webp','assets/song_green_gloss.webp',1.2],
  song_yellow:['assets/song_yellow.webp','assets/song_yellow_gloss.webp',1.17],
  wind:['assets/wind.webp','assets/wind_gloss.webp',1.2],
  kong:['assets/kong.webp','assets/kong_gloss.webp',.95],
  sesame:['assets/sesame.webp','assets/sesame_gloss.webp',.95],
  jeol:['assets/jeol.webp','assets/jeol_gloss.webp',1.04]
};
var 씨=7; function 난(){씨=(씨*16807)%2147483647;return 씨/2147483647}

var 사진={};
var 불러옴=Promise.all(Object.keys(그림).map(function(k){
  return Promise.all([0,1].map(function(i){var im=new Image();im.src=그림[k][i];return im.decode().then(function(){return im})}))
   .then(function(a){사진[k]=a});
}));
var 그림자=document.createElement('canvas');그림자.width=그림자.height=128;
(function(){var g=그림자.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
 r.addColorStop(0,'rgba(120,40,55,.42)');r.addColorStop(.55,'rgba(120,40,55,.2)');r.addColorStop(1,'rgba(120,40,55,0)');
 g.fillStyle=r;g.fillRect(0,0,128,128)})();
var 판=document.createElement('canvas'), pg=판.getContext('2d');

var 마지막=hero.classList.contains('끝'), 좁음=false, 바닥벽=0;
var W=0,H=0,D=0,DPR=1,engine,떡=[],글=[],대기=[],시각=0,raf=0,지난=0,쌓=0,보임=true,잡은=null,손={x:0,y:0};

function 글자잡기(){
  var 자들=hero.querySelectorAll('.큰 .자'), h1=hero.querySelector('.큰');
  var fs=parseFloat(getComputedStyle(h1).fontSize), m=document.createElement('canvas').getContext('2d');
  m.font=fs+'px Bagel';
  var hr=hero.getBoundingClientRect();
  var 밑={};
  h1.querySelectorAll('.줄').forEach(function(z,i){밑[i]=z.querySelector('i').getBoundingClientRect().top-hr.top});
  return Array.prototype.map.call(자들,function(el){
    el.style.transform='';
    var r=el.getBoundingClientRect(), t=m.measureText(el.textContent), 줄=Array.prototype.indexOf.call(h1.children,el.parentNode);
    var x0=r.left-hr.left-t.actualBoundingBoxLeft, x1=r.left-hr.left+t.actualBoundingBoxRight;
    var y0=밑[줄]-t.actualBoundingBoxAscent, y1=밑[줄]+t.actualBoundingBoxDescent;
    el.style.transformOrigin=((x0+x1)/2-(r.left-hr.left))+'px '+(y1-(r.top-hr.top))+'px';
    return {el:el,줄:줄,x0:x0,x1:x1,y0:y0,y1:y1,s:0,v:0,기:0};
  });
}

function 글옆(){
  return [Math.min.apply(null,글.map(function(g){return g.x0})),Math.max.apply(null,글.map(function(g){return g.x1}))];
}
function 세우기(){
  cancelAnimationFrame(raf);raf=0;
  W=hero.clientWidth;H=hero.clientHeight;DPR=Math.min(2,window.devicePixelRatio||1);
  cv.width=W*DPR;cv.height=H*DPR;
  var 폰=W<700;
  D=폰?Math.min(W*.21,H*.1):Math.min(W*.09,H*.125);
  if(!폰&&H>W)D=W*.125;
  판.width=판.height=Math.ceil(D*1.75*DPR);
  engine=M.Engine.create({enableSleeping:true,positionIterations:8,velocityIterations:6});
  engine.gravity.y=1.15;
  글=글자잡기();
  /* 마지막 구역은 떡이 제목, 안내 글, 단추를 가리면 안 된다.
     제목 옆에 떡이 설 자리가 있으면 옆에서 떨어뜨리고, 없으면 글 뒤를 지나 단추 아래 칸에 쌓는다 */
  좁음=마지막&&Math.min(글옆()[0],W-글옆()[1])<D*1.25;
  바닥벽=0;
  var 벽={isStatic:true,friction:.6,restitution:.1}, B=[];
  B.push(M.Bodies.rectangle(W/2,H+200-(폰?14:18),W+800,400,벽),
         M.Bodies.rectangle(-200,H/2-1000,400,H+2400,벽),
         M.Bodies.rectangle(W+200,H/2-1000,400,H+2400,벽));
  var 글벽={isStatic:true,friction:.9,frictionStatic:2,restitution:.12,collisionFilter:{category:2}};
  글.forEach(function(g){
    var b=M.Bodies.rectangle((g.x0+g.x1)/2,(g.y0+g.y1)/2,g.x1-g.x0,g.y1-g.y0,Object.assign({chamfer:{radius:Math.min(14,D*.12)}},글벽));
    b.글=g;B.push(b);
  });
  /* 바닥에 쌓이는 떡은 마지막 구역에서 글자에 닿지도 않게 둘레를 조금 넓혀 둔다 */
  if(마지막&&!좁음)글.forEach(function(g){B.push(M.Bodies.rectangle((g.x0+g.x1)/2,(g.y0+g.y1)/2+2,g.x1-g.x0+10,g.y1-g.y0+6,{isStatic:true,friction:.6,collisionFilter:{category:32}}))});
  /* 낱말 사이 틈으로 떡이 끼지 않게 */
  hero.querySelectorAll('.틈').forEach(function(t){
    var i=Array.prototype.indexOf.call(hero.querySelectorAll('.큰 .자'),t.previousElementSibling);
    var a=글[i],b=글[i+1];
    B.push(M.Bodies.rectangle((a.x1+b.x0)/2,Math.max(a.y0,b.y0)+D*.3,b.x0-a.x1+8,D*.3,글벽));
  });
  if(좁음){
    var hr0=hero.getBoundingClientRect(), 아래=0;
    hero.querySelectorAll('.foot p,.foot .go').forEach(function(e){아래=Math.max(아래,e.getBoundingClientRect().bottom-hr0.top)});
    바닥벽=아래+D*.06+4;
    var 위=Math.min.apply(null,글.map(function(g){return g.y0}));
    B.push(M.Bodies.rectangle(W/2,(위+바닥벽)/2,W+40,바닥벽-위,{isStatic:true,friction:.4,collisionFilter:{category:16}}));
  }else if(getComputedStyle(hero.querySelector('.foot')).display==='flex'){ /* 아래 한 줄과 단추 위에는 눈에 안 보이는 지붕: 떡이 양옆으로 흘러내린다 */
    var f=hero.querySelector('.foot'), fr=f.getBoundingClientRect(), hr=hero.getBoundingClientRect();
    var 틈새=마지막?D*.08+10:0, l=fr.left-hr.left-24-틈새, r=fr.right-hr.left+24+틈새, t=fr.top-hr.top-6-(마지막?6:0);
    var pts=[{x:l,y:H},{x:l,y:t+20},{x:(l+r)/2,y:t-14},{x:r,y:t+20},{x:r,y:H}];
    var c=M.Vertices.centre(pts);
    B.push(M.Bodies.fromVertices(c.x,c.y,[pts],벽));
  }
  M.Composite.add(engine.world,B);
  M.Events.on(engine,'collisionStart',부딪힘);
  M.Events.on(engine,'collisionActive',닿는중);
  씨=7;
  떡=[];var 때=250;대기=(폰?좁은:넓은).map(function(p){때+=(폰?150:125)+(p[4]||0);return {p:p,때:때}});
  시각=0;지난=0;쌓=0;
  if(적게){for(var i=0;i<700;i++)한걸음();떡.forEach(function(o){o.s=o.v=0});글.forEach(function(g){g.s=g.v=0})}
  그리기();깨우기();
}

hero.글상자=function(){return 글.map(function(g){return [g.x0,g.y0,g.x1,g.y1]})};
/* 점검용: 멈춘 떡의 바깥선을 구역 좌표로 돌려준다 */
hero.떡꼴=function(){
  return 떡.map(function(o){
    var b=o.b,a=b.angle,c=Math.cos(a),s=Math.sin(a), x=b.position.x+o.ox*c-o.oy*s, y=b.position.y+o.ox*s+o.oy*c;
    return {종:o.k,앉음:!(o.막&16),꼴:window.SHAPES[o.k].map(function(v){return [x+(v[0]*c-v[1]*s)*o.크,y+(v[0]*s+v[1]*c)*o.크]})};
  });
};
function 만들기(p){
  var 첫줄,왼,오, k=p[0], 크=D*그림[k][2]*(W<700?(p[3]?.95:1.2):1), /* 글자에 앉을 떡은 화면이 아니라 첫 줄 글자 폭을 기준으로 놓는다 */
    첫줄=글.filter(function(g){return g.줄===0}), 왼=첫줄[0].x0, 오=첫줄[첫줄.length-1].x1,
    x=Math.max(크/2+4,Math.min(W-크/2-4,p[3]?왼+p[1]*(오-왼):p[1]*W));
  if(좁음&&!p[3])크*=.9;
  if(마지막&&!좁음&&!p[3]){
    /* 제목 바깥 양옆에서만 떨어진다 */
    var 옆=글옆(), 왼끝=크/2+4, 오른=W-크/2-4, u=p[1]<.5?p[1]*2:(1-p[1])*2;
    x=p[1]<.5?왼끝+u*Math.max(0,옆[0]-크*.62-왼끝):오른-u*Math.max(0,오른-옆[1]-크*.62);
  }
  /* 마지막 구역의 좁은 화면에서는 바닥 떡이 단추 아래에서 나타나 글 자리를 지나지 않는다 */
  var 통과=!마지막&&!p[3];
  var 막=p[3]?0xFFFFFFFF&~(16|32):(통과?~(2|8|16):0xFFFFFFFF);
  var v=window.SHAPES[k].map(function(a){return {x:a[0]*크*.97,y:a[1]*크*.97}});
  var c=M.Vertices.centre(v);
  var b=M.Bodies.fromVertices(x,-크,[v],{restitution:.22,friction:.75,frictionStatic:1.4,frictionAir:.012,density:.0012,sleepThreshold:40,collisionFilter:{category:p[3]?8:4,mask:막}});
  var o={b:b,태:시각,막:p[3]?0xFFFFFFFF&~(16|32):0xFFFFFFFF,통과:통과,k:k,크:크,ox:-c.x,oy:-c.y,s:0,v:0,n:Math.PI/2,밑:null,밑때:0};
  /* 앉을 떡은 제목 바로 위에서 놓아 튀지 않게 한다 */
  var 높=p[3]?Math.max(크*.3,글[0].y0-크*(p[5]||1.2)):좁음?Math.min(바닥벽+크*.56,H-크*.6):-크;
  M.Body.setPosition(b,{x:x,y:높});M.Body.setAngle(b,p[2]);
  M.Body.setVelocity(b,{x:(난()-.5)*.6,y:p[5]?1:p[3]?3:5});
  /* 바닥이 평평한 바람떡과 절편은 바닥면으로 앉는다: 서지 않게 돌림을 막는다 */
  if(!p[3]&&k==='wind'){M.Body.setInertia(b,Infinity);M.Body.setAngle(b,p[2]*.5)}
  b.떡=o;떡.push(o);M.Composite.add(engine.world,b);
}

function 치기(o,세기,nx,ny){
  if(적게)return;
  var a=Math.atan2(ny,nx);
  if(Math.abs(o.s)<.04||세기>2)o.n=a;
  o.v+=Math.min(.085,세기*.0075);
}
function 부딪힘(e){
  e.pairs.forEach(function(p){
    var A=p.bodyA.parent,B=p.bodyB.parent, n=p.collision.normal;
    var 세=Math.abs((A.velocity.x-B.velocity.x)*n.x+(A.velocity.y-B.velocity.y)*n.y);
    if(세<1.1)return;
    [A,B].forEach(function(b){
      var 남=b===A?B:A;
      if(b.떡){
        var dx=남.떡||남.글?남.position.x-b.position.x:0, dy=남.떡||남.글?남.position.y-b.position.y:1;
        if(!남.떡){var nn=Math.abs(n.x)>Math.abs(n.y)?[b.position.x<W/2?-1:1,0]:[0,1];dx=nn[0];dy=nn[1]}
        치기(b.떡,세,dx,dy);
      }
      if(b.글&&남.떡&&!적게){
        var g=b.글;
        g.v+=Math.min(.075,.012+세*.0062);
        g.기=Math.max(-1,Math.min(1,(남.position.x-b.position.x)/(g.x1-g.x0)*2));
      }
    });
  });
}
function 닿는중(e){
  e.pairs.forEach(function(p){
    var A=p.bodyA.parent,B=p.bodyB.parent;
    [[A,B],[B,A]].forEach(function(q){
      var b=q[0],남=q[1];
      if(b.떡&&남.position.y>b.position.y+b.떡.크*.2){b.떡.밑=남;b.떡.밑때=시각}
    });
  });
}

function 용수철(o,k,c){o.v+=-k*o.s;o.v*=c;o.s+=o.v;if(Math.abs(o.s)<.0015&&Math.abs(o.v)<.0015){o.s=o.v=0;return false}return true}

function 한걸음(){
  시각+=1000/60;
  while(대기.length&&대기[0].때<=시각)만들기(대기.shift().p);
  if(잡은){
    var b=잡은.o.b, vx=(손.x-잡은.dx-b.position.x)*.32, vy=(손.y-잡은.dy-b.position.y)*.32, v=Math.hypot(vx,vy);
    if(v>38){vx*=38/v;vy*=38/v}
    M.Sleeping.set(b,false);M.Body.setVelocity(b,{x:vx,y:vy});M.Body.setAngularVelocity(b,b.angularVelocity*.85);
  }
  M.Engine.update(engine,1000/60);
  var 살=대기.length>0||!!잡은;
  떡.forEach(function(o){
    if(용수철(o,.11,.86))살=true;
    var b=o.b;
    if(o.통과&&b.bounds.min.y>(좁음?바닥벽:글[글.length-1].y1)){o.통과=false;b.collisionFilter.mask=o.막}
    if(!b.isSleeping)살=true;
    if(b.position.y>H+300||b.position.x<-200||b.position.x>W+200){M.Body.setPosition(b,{x:W*.06,y:-o.크});M.Body.setVelocity(b,{x:0,y:2})}
  });
  글.forEach(function(g){if(g.s>.17){g.s=.17;g.v=0}if(용수철(g,.085,.875))살=true});
  return 살;
}

function 그리기(){
  글.forEach(function(g){
    g.el.style.transform=g.s?'skewX('+(-g.기*g.s*26).toFixed(2)+'deg) scale('+(1+g.s*.6).toFixed(4)+','+(1-g.s).toFixed(4)+')':'';
  });
  cx.setTransform(DPR,0,0,DPR,0,0);cx.clearRect(0,0,W,H);cx.imageSmoothingQuality='high';
  var 자리=떡.map(function(o){
    var b=o.b, a=b.angle, x=b.position.x+o.ox*Math.cos(a)-o.oy*Math.sin(a), y=b.position.y+o.ox*Math.sin(a)+o.oy*Math.cos(a);
    if(o.밑&&o.밑.글&&시각-o.밑때<400){var g=o.밑.글;y+=g.s*(g.y1-g.y0)}
    return [x,y,a];
  });
  떡.forEach(function(o,i){
    var p=자리[i], 닿=o.b.isSleeping||(o.밑&&시각-o.밑때<90)?1:0;
    o.그=적게?1:(o.그||0)+(닿-(o.그||0))*.25;
    if(o.그<.02)return;
    cx.globalAlpha=o.그;
    cx.drawImage(그림자,p[0]-o.크*.5,p[1]+o.크*.14,o.크,o.크*.46);
  });
  cx.globalAlpha=1;
  떡.forEach(function(o,i){
    if(!사진[o.k])return;
    var p=자리[i], s=판.width, d=o.크*DPR;
    pg.setTransform(1,0,0,1,0,0);pg.globalCompositeOperation='source-over';pg.clearRect(0,0,s,s);
    pg.imageSmoothingQuality='high';pg.translate(s/2,s/2);pg.rotate(p[2]);pg.drawImage(사진[o.k][0],-d/2,-d/2,d,d);
    pg.setTransform(1,0,0,1,0,0);pg.globalCompositeOperation='source-atop';
    /* 빛은 늘 왼쪽 위에서: 굴러도 위가 밝고 아래가 그늘진다 */
    var gr=pg.createLinearGradient(s*.35,s/2-d/2,s*.62,s/2+d/2);
    gr.addColorStop(0,'rgba(255,248,240,.07)');gr.addColorStop(.5,'rgba(255,248,240,0)');gr.addColorStop(1,'rgba(95,25,45,.24)');
    pg.fillStyle=gr;pg.fillRect(0,0,s,s);
    var 가루=o.k==='kong'||o.k==='sesame', 바로=가루?1:Math.pow(Math.max(0,Math.cos(p[2])),12);
    if(바로>.01){pg.globalAlpha=바로*.9;pg.drawImage(사진[o.k][1],(s-d)/2,(s-d)/2,d,d)}
    if(바로<.99){pg.globalAlpha=(1-바로)*.8;pg.drawImage(사진.honey_white[1],(s-d)/2,(s-d)/2,d,d)}
    pg.globalAlpha=1;
    var sq=Math.max(-.2,Math.min(.24,o.s))+(o.b.isSleeping||(o.밑&&시각-o.밑때<100)?.028:0);
    var n=o.s?o.n:Math.PI/2, r=o.크*.4, qx=p[0]+Math.cos(n)*r, qy=p[1]+Math.sin(n)*r;
    cx.save();if(좁음&&!적게&&!o.b.isSleeping)cx.globalAlpha=Math.min(1,(시각-o.태)/260);cx.translate(qx,qy);cx.rotate(n);cx.scale(1-sq,1+sq*.75);cx.rotate(-n);cx.translate(-qx,-qy);
    cx.drawImage(판,p[0]-s/DPR/2,p[1]-s/DPR/2,s/DPR,s/DPR);
    cx.restore();
  });
}

function 돌기(t){
  raf=0;
  if(!보임||document.hidden){지난=0;return}
  쌓+=지난?Math.min(50,t-지난):1000/60;지난=t;
  var 살=true,걸=0;
  while(쌓>=1000/60-.5&&걸<3){살=한걸음();쌓-=1000/60;걸++}
  if(쌓<0)쌓=0;
  그리기();
  if(살)raf=requestAnimationFrame(돌기);else{지난=0;쌓=0;떡.forEach(function(o){M.Sleeping.set(o.b,true)});hero.dataset.멈춤='1'}
}
function 깨우기(){if(!raf&&engine){delete hero.dataset.멈춤;raf=requestAnimationFrame(돌기)}}

/* 잡아서 던지기. 떡을 잡을 때만 화면 넘김을 막는다 */
function 자리잡기(e){var r=hero.getBoundingClientRect();손.x=e.clientX-r.left;손.y=e.clientY-r.top}
function 찾기(){
  for(var i=떡.length-1;i>=0;i--){var b=떡[i].b;if(Math.hypot(b.position.x-손.x,b.position.y-손.y)<떡[i].크*.5)return 떡[i]}
  return null;
}
function 잡기(){
  var o=찾기();if(!o)return false;
  잡은={o:o,dx:손.x-o.b.position.x,dy:손.y-o.b.position.y};
  o.b.collisionFilter.mask=0xFFFFFFFF&~(2|16); /* 손에 든 동안은 글자를 지나간다 */
  치기(o,6,0,1);hero.classList.add('잡음');
  떡.forEach(function(q){M.Sleeping.set(q.b,false)});깨우기();return true;
}
function 놓기(){
  if(!잡은)return;
  var o=잡은.o,b=o.b,v=b.velocity,s=Math.hypot(v.x,v.y);
  if(s>30)M.Body.setVelocity(b,{x:v.x*30/s,y:v.y*30/s});
  /* 글자와 겹친 채 놓으면 튕겨 나가지 않게, 벗어난 뒤에 다시 부딪힌다 */
  var 다시=function(){
    var 겹=글.some(function(g){return b.bounds.max.x>g.x0&&b.bounds.min.x<g.x1&&b.bounds.max.y>g.y0&&b.bounds.min.y<g.y1});
    if(겹&&!b.isSleeping)setTimeout(다시,80);else b.collisionFilter.mask=겹?o.막&~2:o.막;
  };
  다시();잡은=null;hero.classList.remove('잡음');깨우기();
}
hero.addEventListener('mousedown',function(e){if(e.button)return;자리잡기(e);if(잡기())e.preventDefault()});
addEventListener('mousemove',function(e){자리잡기(e);if(!잡은)hero.classList.toggle('손',!!찾기())});
addEventListener('mouseup',놓기);addEventListener('blur',놓기);
hero.addEventListener('touchstart',function(e){if(잡은)return;var t=e.changedTouches[0];자리잡기(t);if(잡기()){잡은.id=t.identifier;e.preventDefault()}},{passive:false});
hero.addEventListener('touchmove',function(e){if(!잡은)return;e.preventDefault();for(var i=0;i<e.changedTouches.length;i++)if(e.changedTouches[i].identifier===잡은.id)자리잡기(e.changedTouches[i])},{passive:false});
hero.addEventListener('touchend',놓기);hero.addEventListener('touchcancel',놓기);

new IntersectionObserver(function(a){보임=a[0].isIntersecting;if(보임&&!hero.dataset.멈춤)깨우기()}).observe(hero);
document.addEventListener('visibilitychange',function(){if(!document.hidden&&!hero.dataset.멈춤)깨우기()});

var 시작됨=false;
function 시작(){
  if(시작됨)return;시작됨=true;
  Promise.all([document.fonts.load('100px Bagel','말랑할때보냅니다받으세요'),불러옴]).then(function(){
    window.제목크기(hero);세우기();
    var 폭=hero.clientWidth,높=hero.clientHeight,t;
    addEventListener('resize',function(){
      clearTimeout(t);t=setTimeout(function(){
        var w=hero.clientWidth,h=hero.clientHeight;
        if(w===폭&&Math.abs(h-높)<120)return;
        폭=w;높=h;잡은=null;window.제목크기(hero);세우기();
      },250);
    });
  });
}
return 시작;
};
})();
