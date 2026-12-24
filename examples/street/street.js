(function(){
  var 줄임=matchMedia('(prefers-reduced-motion: reduce)').matches, 넓음=matchMedia('(min-width: 861px)'), 손=matchMedia('(hover: hover)');
  var 뿌리=document.currentScript.src.replace(/street\.js.*$/,'');
  var 가게=[].slice.call(document.querySelectorAll('.shop')), 끝=document.querySelector('.last');

  // 그림 위에 소리 없는 영상을 얹는다. 첫 장 그림과 같은 장면에서 시작해 바뀌는 티가 나지 않는다.
  function 영상(칸,주소,되풀이){
    var v=칸.querySelector('video'); if(v||줄임) return v;
    v=document.createElement('video');
    v.muted=true;v.loop=!!되풀이;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.tabIndex=-1;
    v.style.opacity=0;v.src=주소;
    v.addEventListener('playing',function(){v.style.opacity=1},{once:true});
    var 그림=칸.querySelector('picture')||칸.querySelector('img');그림.parentNode.insertBefore(v,그림.nextSibling);
    return v;
  }
  function 틀기(v){var p=v&&v.play();p&&p.catch(function(){})}

  // 거리: 셔터가 차례로 올라가고, 영상은 한 가게씩 돌아가며 나온다.
  function 올림(s){s.classList.add('up')}
  if(가게.length){
    var 지금=-1, 보임=false, 올릴표시='street/';
    var 가게영상=function(i,되풀이){return 영상(가게[i].querySelector('.door'),뿌리+가게[i].dataset.v+'_d.mp4',되풀이)};
    var 차례=function(i){
      if(줄임||!넓음.matches) return;
      if(지금>=0&&지금!==i){var 앞=가게[지금].querySelector('video');앞&&앞.pause()}
      지금=i;var v=가게영상(i);if(!v) return;
      if(!v._끝){v._끝=1;
        v.addEventListener('ended',function(){if(지금===i&&보임) 차례((i+1)%가게.length)});
        v.addEventListener('timeupdate',function(){if(지금===i&&v.duration-v.currentTime<2.5){var n=가게영상((i+1)%가게.length);n&&(n.preload='auto')}});
      }
      if(v.ended||v.currentTime>v.duration-.2) v.currentTime=0;
      if(보임) 틀기(v);
    };
    if(줄임) 가게.forEach(올림);
    else if(넓음.matches){
      setTimeout(function(){가게.forEach(function(s,i){setTimeout(function(){올림(s);if(!i) 차례(0)},i*120)})},700);
      가게.forEach(function(s,i){
        s.addEventListener('pointerenter',function(){if(손.matches){올림(s);차례(i)}});
        s.addEventListener('focus',function(){올림(s);차례(i)});
      });
      new IntersectionObserver(function(es){
        보임=es[es.length-1].isIntersecting;
        var v=지금>=0&&가게[지금].querySelector('video'); if(!v) return;
        if(보임) v.ended?차례((지금+1)%가게.length):틀기(v); else v.pause();
      },{threshold:.2}).observe(document.querySelector('.street'));
    }else{
      // 휴대폰은 내리는 대로 하나씩 올라간다.
      var 도는=new IntersectionObserver(function(es){es.forEach(function(e){
        if(e.isIntersecting) 틀기(e.target); else e.target.pause();
      })},{rootMargin:'40px'});
      var 닿음=new IntersectionObserver(function(es){es.forEach(function(e){
        if(!e.isIntersecting) return; 닿음.unobserve(e.target);
        var s=e.target.parentNode;올림(s);
        var v=영상(e.target,뿌리+s.dataset.v+'_m.mp4',true);v&&도는.observe(v);
      })},{threshold:.3});
      가게.forEach(function(s){닿음.observe(s.querySelector('.door'))});
    }
  }

  // 큰 화면과 프로그램 화면의 영상은 눈에 들어온 뒤에 받는다.
  var 큰것=new IntersectionObserver(function(es){es.forEach(function(e){
    var 칸=e.target, v=칸.querySelector('video');
    if(!e.isIntersecting){v&&v.pause();return}
    if(!v){
      var 주소=칸.querySelector('img').dataset.v;
      if(!/\.mp4$/.test(주소)) 주소+=넓음.matches?'_w.mp4':'_m.mp4';
      v=영상(칸,주소,true);
    }
    틀기(v);
  })},{threshold:.2});
  [].forEach.call(document.querySelectorAll('.pic'),function(p){if(p.offsetWidth) 큰것.observe(p)});

  // 앱 그림 줄을 넘기는 단추
  [].forEach.call(document.querySelectorAll('.app .row'),function(줄){
    var 칸=줄.nextElementSibling, 이름=줄.querySelector('h3').textContent, 묶음=document.createElement('div');
    묶음.className='move';
    묶음.innerHTML='<button type="button" aria-label="'+이름+' 앞 화면"><svg viewBox="0 0 22 22" aria-hidden="true"><path d="M14 3 6 11l8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg></button><button type="button" aria-label="'+이름+' 다음 화면"><svg viewBox="0 0 22 22" aria-hidden="true"><path d="m8 3 8 8-8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg></button>';
    줄.appendChild(묶음);
    var 앞=묶음.firstChild, 뒤=묶음.lastChild;
    function 맞춤(){앞.disabled=칸.scrollLeft<4;뒤.disabled=칸.scrollLeft>칸.scrollWidth-칸.clientWidth-4}
    function 넘김(쪽){칸.scrollBy({left:쪽*Math.max(300,칸.clientWidth*.62),behavior:줄임?'auto':'smooth'})}
    앞.addEventListener('click',function(){넘김(-1)});뒤.addEventListener('click',function(){넘김(1)});
    칸.addEventListener('scroll',맞춤,{passive:true});addEventListener('resize',맞춤);맞춤();
  });

  // 마지막 가게: 셔터가 올라가고, 간판에 자기 가게 이름을 적어 볼 수 있다. 적은 글은 어디에도 보내지 않는다.
  if(끝){
    var 이름칸=document.getElementById('name'), 받음=false;
    if(줄임) 끝.classList.add('up');
    else new IntersectionObserver(function(es,o){if(es[0].isIntersecting){끝.classList.add('up');o.disconnect()}},{threshold:.42}).observe(끝.querySelector('.door'));
    function 글꼴(){if(받음||!window.FontFace) return;받음=true;
      new FontFace('Do2','url('+뿌리+'sign-name.woff2)').load().then(function(f){document.fonts.add(f)}).catch(function(){})}
    이름칸.addEventListener('focus',글꼴);이름칸.addEventListener('pointerenter',글꼴);
    이름칸.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing) 이름칸.blur()});
  }
})();
