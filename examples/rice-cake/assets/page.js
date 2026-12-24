(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var 적게=matchMedia('(prefers-reduced-motion: reduce)').matches;
var 부드럽게=적게?'auto':'smooth';

/* 떡이 떨어지는 두 마당. [떡, 가로 자리, 처음 각도, 글자에 앉을 떡, 앞 떡보다 늦게(ms), 글자 위 높이(떡 크기 배수)] */
var 첫=window.떡마당($('.hero'),
 [['song_green',.085,.12,1],['song_yellow',.232,-.18,1,60],['jeol',.93,-.55,1,0],['honey_pink',.158,.9,1,420,1.75],['wind',.62,.38,1,0],
  ['kong',.045,0,0],['song_green',.955,-.2,0],['honey_white',.075,0,0],['jeol',.93,.3,0],
  ['wind',.035,.15,0],['sesame',.965,0,0],['honey_pink',.085,0,0],['song_yellow',.915,.1,0],['honey_green',.05,0,0]],
 [['song_green',.11,.14,1],['song_yellow',.355,-.18,1,60],['jeol',.85,-.5,1],['honey_pink',.232,.8,1,420,1.8],
  ['jeol',.13,.2,0],['kong',.84,0,0],['wind',.37,-.15,0],['honey_white',.62,0,0],['sesame',.5,0,0]]);
첫();
var 끝방=$('.끝');
var 끝=window.떡마당(끝방,
 [['honey_green',.94,.3,1],['honey_white',.09,0,1,200],['song_yellow',.43,-.3,1],
  ['jeol',.04,.1,0],['wind',.11,0,0],['honey_pink',.18,.2,0],['jeol',.96,-.1,0],['wind',.89,0,0],['kong',.82,0,0],
  ['song_green',.07,-.2,0],['honey_white',.01,0,0],['honey_green',.93,.2,0],['sesame',.98,0,0],['wind',.15,0,0],['song_yellow',.85,.2,0],
  ['honey_pink',.05,0,0],['wind',.95,0,0],['kong',.12,0,0],['song_green',.9,-.1,0]],
 [['honey_green',.82,.3,1],['song_yellow',.2,-.2,1,200],
  ['jeol',.1,.1,0],['wind',.34,0,0],['honey_pink',.62,0,0],['jeol',.88,-.1,0],['kong',.5,0,0],['song_green',.2,-.1,0],['wind',.74,0,0],['honey_white',.95,0,0],['sesame',.03,0,0]]);
window.제목크기(끝방);
new IntersectionObserver(function(a,o){if(a[0].intersectionRatio>=.45){o.disconnect();끝()}},{threshold:.45}).observe(끝방);

var 알림=$('.알림'),t0;
function 알리기(글){알림.textContent=글;알림.classList.add('on');clearTimeout(t0);t0=setTimeout(function(){알림.classList.remove('on')},2600)}
$$('[data-상자로]').forEach(function(b){b.addEventListener('click',function(){
  $('#상자').scrollIntoView({behavior:부드럽게,block:'start'});
  $('#상자 h2').focus({preventScroll:true});
})});
/* 받는 날: 사흘 뒤부터 고른다. 고르면 열려 있는 표의 '받는 날' 칸이 바로 바뀐다 */
var 받는날=$('#받는날');
(function(){for(var i=3;i<=30;i++){var d=new Date();d.setDate(d.getDate()+i);var o=document.createElement('option');o.textContent=o.value=(d.getMonth()+1)+'월 '+d.getDate()+'일 ('+'일월화수목금토'[d.getDay()]+')';받는날.appendChild(o)}})();
받는날.addEventListener('change',function(){
  var v=받는날.value||'골라 주세요';
  $('.창 .넓표').rows[2].cells[2].textContent=v;$('.창 .좁표').rows[2].cells[2].textContent=v;
});
/* 주문, 문의 뒤에 뜨는 창. 고른 값은 화면에 보여 주기만 하고 저장하거나 보내지 않는다 */
var 창=$('.창'), 눌렀던=null;
function 지금시각(){var d=new Date(),h=d.getHours(),m=d.getMinutes();return (h<12?'오전 ':'오후 ')+(h%12||12)+':'+(m<10?'0':'')+m}
function 창열기(단추,값){
  var 이름=['받은 때','받는 날','연락처','담은 떡','상자 수','띠지 문구','합계'];
  값=[값[0],받는날.value||'골라 주세요','010-0000-0000'].concat(값.slice(1));
  var 표=$('.표',창); 표.textContent='';
  function 칸(줄,태그,글,반){var e=document.createElement(태그);e.textContent=글;if(반)e.className=반;줄.appendChild(e);return e}
  function 새표(반){var t=document.createElement('table');t.className=반;표.appendChild(t);return t}
  var t=새표('넓표'), 폭=['11%','14%','17%','22%','9%','14%','13%'], cg=document.createElement('colgroup');
  ['34px'].concat(폭).forEach(function(w){var c=document.createElement('col');c.style.width=w;cg.appendChild(c)});t.appendChild(cg);
  var r=t.insertRow();칸(r,'td','','번');'ABCDEFG'.split('').forEach(function(a){칸(r,'td',a,'열')});
  [1,2,3,4].forEach(function(n){
    var r=t.insertRow();칸(r,'td',n,'번');
    이름.forEach(function(x,i){if(n===1)칸(r,'th',x,'이름').scope='col';else 칸(r,'td',n===2?값[i]:'',n===2?(i===0||i===2||i===6?'값칸 한줄':'값칸'):'')});
  });
  var u=새표('좁표'), g=document.createElement('colgroup');
  ['34px','6.4em',''].forEach(function(w){var c=document.createElement('col');c.style.width=w;g.appendChild(c)});u.appendChild(g);
  var h=u.insertRow();칸(h,'td','','번');칸(h,'td','A','열');칸(h,'td','B','열');
  이름.forEach(function(x,i){var r=u.insertRow();칸(r,'td',i+1,'번');칸(r,'th',x,'이름').scope='row';칸(r,'td',값[i],'값칸')});
  알림.classList.remove('on');눌렀던=단추;창.showModal();창.scrollTop=0;
}
$('.닫기',창).addEventListener('click',function(){창.close()});
창.addEventListener('close',function(){if(눌렀던)눌렀던.focus({preventScroll:true})});

/* 내 상자 채우기 */
(function(){
  var 이름={honey_pink:'분홍 꿀떡',honey_green:'쑥 꿀떡',honey_white:'흰 꿀떡',song_green:'쑥 송편',song_yellow:'치자 송편',wind:'바람떡',kong:'콩고물 경단',sesame:'흑임자 경단',jeol:'절편'};
  var 그림={honey_pink:'assets/honey_pink_top.webp',honey_green:'assets/honey_green_top.webp',honey_white:'assets/honey_white_top.webp',song_green:'assets/song_green_top.webp',song_yellow:'assets/song_yellow_top.webp',wind:'assets/wind_top.webp',kong:'assets/kong_top.webp',sesame:'assets/sesame_top.webp',jeol:'assets/jeol_top.webp'};
  var 방=$('#상자'), 상자=$('.상자',방), 칸=$$('.칸',방), 채움=[null,null,null,null,null,null];
  var 띠=$('.띠지',방), 띠글=$('span',띠), 입력=$('#문구'), 주문=$('.주문',방), 말=$('.말',방);
  function 갱신(){
    var n=채움.filter(Boolean).length;
    칸.forEach(function(c,i){c.setAttribute('aria-label',(i+1)+'번 칸, '+(채움[i]?이름[채움[i]]+'. 누르면 뺍니다':'비어 있음'))});
    주문.textContent=n===0?'떡을 골라 주세요':n<6?(6-n)+'칸 더 채워 주세요':'이 상자로 주문하기';
    주문.classList.toggle('다',n===6);
  }
  function 넣기(k,i){
    if(i==null)i=채움.indexOf(null);
    if(i<0){알리기('여섯 칸이 다 찼습니다. 빼고 싶은 떡을 눌러 주세요.');return}
    채움[i]=k;
    var im=new Image();im.src=그림[k];im.alt='';im.draggable=false;
    im.style.transform='rotate('+[-8,6,-3,9,-6,4][i]+'deg)';
    칸[i].textContent='';칸[i].appendChild(im);
    if(!적게&&칸[i].animate)칸[i].animate([
      {transform:'translateY(-22%) scale(1.14)'},{transform:'translateY(2%) scale(1.13,.84)',offset:.45},
      {transform:'scale(.95,1.06)',offset:.72},{transform:'none'}],{duration:430,easing:'ease-out'});
    갱신();말.textContent=(i+1)+'번 칸에 '+이름[k]+'을 담았습니다.';
  }
  function 빼기(i){
    if(!채움[i])return;var k=채움[i];채움[i]=null;칸[i].textContent='';갱신();말.textContent=(i+1)+'번 칸에서 '+이름[k]+'을 뺐습니다.';
  }
  칸.forEach(function(c,i){c.addEventListener('click',function(){빼기(i)})});
  $$('.고를 button',방).forEach(function(b){
    var k=b.dataset.떡, 끌=null, 끌었=false;
    b.addEventListener('pointerdown',function(e){
      if(e.button)return;끌었=false;끌={x:e.clientX,y:e.clientY,그림:null};
      try{b.setPointerCapture(e.pointerId)}catch(_){}
    });
    b.addEventListener('pointermove',function(e){
      if(!끌)return;
      if(!끌.그림){
        if(Math.hypot(e.clientX-끌.x,e.clientY-끌.y)<8)return;
        끌.그림=new Image();끌.그림.src=그림[k];끌.그림.className='끄는';끌.그림.alt='';
        끌.그림.style.width=칸[0].offsetWidth+'px';document.body.appendChild(끌.그림);끌었=true;
      }
      끌.그림.style.left=e.clientX+'px';끌.그림.style.top=e.clientY+'px';
    });
    function 놓(e){
      if(!끌)return;
      if(끌.그림){
        끌.그림.remove();
        var r=상자.getBoundingClientRect();
        if(e.type==='pointerup'&&e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom){
          var 가=-1,멀=1e9;
          칸.forEach(function(c,i){var q=c.getBoundingClientRect(),d=Math.hypot(q.left+q.width/2-e.clientX,q.top+q.height/2-e.clientY);if(d<멀){멀=d;가=i}});
          넣기(k,가);
        }
      }
      끌=null;
    }
    b.addEventListener('pointerup',놓);b.addEventListener('pointercancel',놓);
    b.addEventListener('click',function(){if(끌었){끌었=false;return}넣기(k)});
  });
  $('.알아서',방).addEventListener('click',function(){
    var 순=['honey_pink','song_green','honey_white','song_yellow','honey_green','jeol'], j=0;
    채움.forEach(function(v,i){if(!v){var k=순[i];setTimeout(function(){if(!채움[i])넣기(k,i)},적게?0:j++*110)}});
  });
  $('.비우기',방).addEventListener('click',function(){채움.forEach(function(v,i){빼기(i)})});

  function 맞춤(){
    띠글.textContent=입력.value.trim()||'여기에 문구가 찍힙니다';
    띠.classList.toggle('빔',!입력.value.trim());
    var 기=Math.max(13,띠.clientHeight*.56);
    띠글.style.fontSize=기+'px';띠글.style.transform='';
    var 폭=띠.clientWidth-16, w=띠글.offsetWidth;
    if(w>폭){var f=Math.max(13,기*폭/w);띠글.style.fontSize=f+'px';w=띠글.offsetWidth;if(w>폭)띠글.style.transform='scaleX('+(폭/w).toFixed(3)+')'}
  }
  입력.addEventListener('input',맞춤);
  $$('input[name=글씨]',방).forEach(function(r){r.addEventListener('change',function(){
    띠.dataset.글씨=r.value;
    document.fonts.load('20px '+r.value,띠글.textContent).then(맞춤);맞춤();
  })});
  addEventListener('resize',맞춤);
  var 값={30:6900,50:6500,100:6200};
  var 수고름=false, 글고름=false;
  $$('input[name=수]',방).forEach(function(r){r.addEventListener('click',function(){수고름=true});r.addEventListener('change',function(){수고름=true})});
  입력.addEventListener('input',function(){글고름=true});
  /* 창에 넣을 한 줄. 손대지 않은 칸은 '안 고름'. 주문할 때는 화면에 고른 채 보이는 값을 그대로 쓴다 */
  function 고른줄(주문임){
    var 센={},순=[];
    채움.forEach(function(k){if(!k)return;if(!센[k]){센[k]=0;순.push(k)}센[k]++});
    var 수=+$('input[name=수]:checked',방).value, 담음=순.length>0;
    return [지금시각(),
      담음?순.map(function(k){return 이름[k]+' '+센[k]}).join(', '):'안 고름',
      주문임||수고름||담음?수+'상자':'안 고름',
      (주문임||글고름||담음)&&입력.value.trim()?입력.value.trim():'안 고름',
      주문임||수고름||담음?(값[수]*수).toLocaleString('ko-KR')+'원':'안 고름'];
  }
  $$('[data-문의]').forEach(function(b){b.addEventListener('click',function(){창열기(b,고른줄(false))})});
  $$('input[name=수]',방).forEach(function(r){r.addEventListener('change',function(){
    var n=+r.value;$('.한값',방).textContent=값[n].toLocaleString('ko-KR');$('.합',방).textContent=(값[n]*n).toLocaleString('ko-KR');
  })});
  주문.addEventListener('click',function(){
    if(채움.indexOf(null)<0){창열기(주문,고른줄(true));return}
    알리기('빈칸에 떡을 먼저 담아 주세요.');
    var b=$('.고를 button',방);b.focus({preventScroll:true});b.scrollIntoView({behavior:부드럽게,block:'nearest'});
  });
  new IntersectionObserver(function(a,o){if(a[0].isIntersecting){o.disconnect();document.fonts.load('20px Dodum',띠글.textContent).then(맞춤);맞춤()}},{rootMargin:'300px'}).observe(방);
  갱신();맞춤();
})();
})();
