/* 첫 화면 아래 구역: 굳은 꿀 녹이기, 한 병이 되기까지의 줄기, 용량과 개수, 마지막 숟갈 */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const { reduce } = window.HONEY;
const still = () => reduce;

/* ---------- 값 ---------- */
const won = n => n.toLocaleString('ko-KR') + '원';
let count = 1;
function total() {
  const price = +$('input[name=size]:checked').value, sub = price * count, ship = sub >= 50000 ? 0 : 3500;
  $('#cnt').textContent = count + '병'; $('#sub').textContent = won(sub); $('#ship').textContent = won(ship);
  $('#sum').textContent = won(sub + ship + ($('#wrap').checked ? 3000 : 0));
  $('#less').disabled = count <= 1; $('#more').disabled = count >= 10;
}
$('#less').onclick = () => { count = Math.max(1, count - 1); total(); };
$('#more').onclick = () => { count = Math.min(10, count + 1); total(); };
$('#price').addEventListener('change', total);
/* 주문하기: 가게 주인의 표에 어떻게 쌓이는지 보여 준다. 어디에도 저장하거나 보내지 않는다 */
const done = $('#done');
$('#buy').onclick = () => {
  const d = new Date(), h = d.getHours();
  const v = [`${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`, $('input[name=size]:checked').dataset.name, $('#cnt').textContent, $('#sum').textContent];
  done.querySelectorAll('[data-v]').forEach(c => c.textContent = v[c.dataset.v]);
  done.showModal();
};
$('#back').onclick = () => done.close();
done.addEventListener('close', () => $('#buy').focus({ preventScroll: true }));
$('#again').onclick = () => $('#price').scrollIntoView({ behavior: still() ? 'auto' : 'smooth' });
total();

/* ---------- 만드는 차례: 꿀 줄기 하나가 네 자리를 지난다 ---------- */
const path = $('.path'), flow = $('.flow');
let lines = [], len = 0;
function layStream() {
  const box = path.getBoundingClientRect(), arts = [...path.querySelectorAll('.art')], narrow = innerWidth <= 860;
  const PORT = [[.41, .5, .76], [.5, .06, .95], [.32, .1, .9], [.684, .095, .5]];
  const pts = arts.map((a, i) => { const r = a.getBoundingClientRect(), [fx, fi, fo] = PORT[i]; return { x: r.left - box.left + r.width * fx, top: r.top - box.top + r.height * fi, bot: r.top - box.top + r.height * fo, end: r.bottom - box.top }; });
  let d = `M${pts[0].x} ${pts[0].bot}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], y0 = a.bot, y1 = b.top;
    if (narrow) {
      /* 좁은 화면에서는 글을 왼쪽 가장자리로 돌아 내려간다 */
      const t = arts[i - 1].nextElementSibling.getBoundingClientRect(), ty = t.top - box.top, by = t.bottom - box.top, x = -9;
      d += ` L${a.x} ${y0} C${a.x} ${ty + 6} ${x} ${a.end - 14} ${x} ${ty + 40} L${x} ${by - 24} C${x} ${y1} ${b.x} ${by} ${b.x} ${y1}`;
    } else {
      const side = (i % 2 ? 1 : -1) * 16, m = (y1 - y0) / 2;
      d += ` L${a.x} ${y0} C${a.x + side} ${y0 + m} ${b.x - side} ${y1 - m} ${b.x} ${y1}`;
    }
    if (i < pts.length - 1) d += ` M${b.x} ${b.bot}`;
  }
  flow.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  flow.innerHTML = [['#D9930F', 11], ['#F7BE35', 7.5], ['#FFEBA8', 2.2]].map(([c, w]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
  lines = [...flow.children]; len = lines[0].getTotalLength();
  lines.forEach(l => l.style.strokeDasharray = len + ' ' + len);
  reveal();
}
function reveal() {
  if (!len) return;
  const r = path.getBoundingClientRect(), k = still() ? 1 : Math.max(0, Math.min(1, (innerHeight * .9 - r.top) / (r.height - 80)));
  lines.forEach(l => l.style.strokeDashoffset = len * (1 - k));
  if (k > .93) path.querySelector('.fill').parentNode.classList.add('on');
}
let tick = 0;
addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; reveal(); }); }, { passive: true });
new ResizeObserver(layStream).observe(path);

/* ---------- 굳은 꿀 녹이기 ---------- */
const deg = $('#deg'), say = $('#say');
const words = t => t < 24 ? '굳은 채입니다. 상한 것이 아니라 알갱이가 모인 것입니다.'
  : t < 34 ? '가장자리부터 조금씩 풀립니다. 오래 담가 두어야 합니다.'
  : t < 46 ? '손을 담가 따뜻한 정도입니다. 이 온도에서 천천히 맑아집니다.'
  : '더 뜨겁게 할 필요가 없습니다. 끓이면 향이 줄고 색이 짙어집니다.';
const target = () => { const x = Math.max(0, Math.min(1, (+deg.value - 20) / 24)); return x * x * (3 - 2 * x); };
const shots = [...document.querySelectorAll('#melt img')];
/* 온도 단계별로 뽑은 병 다섯 장을 겹쳐 넘긴다 */
function paintJar() {
  const k = target() * (shots.length - 1), i = Math.floor(k), f = k - i;
  shots.forEach((m, n) => { m.style.opacity = n === i ? 1 : n === i + 1 ? f : 0; });
  const hot = Math.max(0, Math.min(1, (+deg.value - 46) / 14));
  shots[shots.length - 1].style.filter = hot ? `hue-rotate(${-9 * hot}deg) saturate(${1 + hot * .25}) brightness(${1 - hot * .16})` : '';
}
function onDeg() {
  $('#degv').textContent = deg.value + '도'; deg.setAttribute('aria-valuetext', deg.value + '도'); say.textContent = words(+deg.value);
  paintJar();
}
deg.addEventListener('input', onDeg);
onDeg();
})();
