/* 꾹 누르면 병에 꿀이 차고, 손을 떼면 가장 가까운 병이 골라진다.
   병 그림은 따른 양 16칸을 미리 뽑아 둔 것(fill.webp)을 이어서 넘긴다. 줄기는 honey.js가 POUR를 보고 그린다. */
(() => {
'use strict';
const hero = document.querySelector('.hero'), jar = hero.querySelector('.jar');
const go = hero.querySelector('.go'), zone = hero.querySelector('.pour'), guide = hero.querySelector('.guide');
const amt = hero.querySelector('.amt'), said = hero.querySelector('.said');
const cv = hero.querySelector('.fill-cv'), cx = cv.getContext('2d');
const sheet = new Image();
/* 누른 시간(초)과 따른 양(g). 작은 병 2초, 가운데 4.5초, 큰 병 7.6초 */
const CURVE = [[.25, 0], [2, 250], [4.5, 500], [7.6, 1000]];
const gram = t => {
  if (t <= CURVE[0][0]) return 0;
  for (let i = 1; i < CURVE.length; i++) {
    const [t1, g1] = CURVE[i], [t0, g0] = CURVE[i - 1];
    if (t < t1) return g0 + (g1 - g0) * (t - t0) / (t1 - t0);
  }
  return 1000;
};
const nearest = g => g < 375 ? '250g' : g < 750 ? '500g' : '1kg';
/* 병 그림 안 꿀 높이(그림 높이에 대한 비율) */
const P = window.POUR = { on: false, g: 0, canvas: null, surf: () => .752 - .461 * P.g / 1000, changed: () => {}, settled: () => {} };
let t0 = 0, raf = 0, before = null;

function paint() {
  if (!jar.complete || !jar.naturalWidth) return;
  cx.clearRect(0, 0, 1000, 770);
  cx.drawImage(jar, 0, 0, 1000, 770);
  const l = P.g / 1000 * 16;
  if (l > 0 && sheet.complete && sheet.naturalWidth) {
    const i = Math.floor(l), f = l - i;
    const draw = (n, a) => { cx.globalAlpha = a; cx.drawImage(sheet, (n - 1) % 4 * 458, Math.floor((n - 1) / 4) * 470, 458, 470, 271, 163, 458, 470); };
    cx.clearRect(271, 163, 458, 470);
    if (i) draw(i, 1); else { cx.drawImage(jar, 271, 163, 458, 470, 271, 163, 458, 470); }
    if (f > .001 && i < 16) draw(i + 1, f);
    cx.globalAlpha = 1;
  }
  P.canvas = cv; jar.style.visibility = 'hidden';
}
function place() {
  const x = jar.offsetLeft, y = jar.offsetTop, w = jar.offsetWidth, h = jar.offsetHeight;
  /* 자리는 transform으로 옮긴다(화면 밀림으로 잡히지 않게) */
  const to = (a, b) => `translate(${Math.round(a)}px,${Math.round(b)}px)`;
  Object.assign(cv.style, { transform: to(x, y), width: w + 'px', height: h + 'px' });
  const zw = Math.max(150, w * .5), top = y - Math.min(110, h * .25);
  Object.assign(zone.style, { transform: to(x + w / 2 - zw / 2, top), width: zw + 'px', height: y + h - top + 'px' });
  const gw = guide.offsetWidth;
  guide.style.transform = to(Math.max(8, Math.min(hero.clientWidth - gw - 8, x + w / 2 - gw / 2)), y + h * .5 - guide.offsetHeight / 2);
  guide.style.visibility = 'visible';
}
function show() { amt.textContent = Math.round(P.g / 10) * 10 + 'g'; }
function tick(now) {
  raf = 0;
  if (!P.on) return;
  const t = (now - t0) / 1000;
  P.g = gram(t); show(); paint();
  if (P.g >= 1000) { stop(); return; }
  raf = requestAnimationFrame(tick);
}
function start() {
  if (P.on) return;
  before = { g: P.g, label: go.textContent, picked: go.classList.contains('picked'), hidden: guide.hidden };
  P.on = true; P.g = 0; t0 = performance.now();
  go.style.visibility = 'hidden'; guide.hidden = true; said.textContent = '';
  show(); paint(); P.changed();
  raf = requestAnimationFrame(tick);
}
function pick(g) {
  const name = nearest(g), r = document.querySelector(`input[name=size][data-name="${name}"]`);
  r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
  go.textContent = name + ' 병으로 고르기'; go.classList.add('picked');
  said.textContent = `${amt.textContent} 따랐습니다. ${name} 병이 골라졌습니다.`;
}
/* cancel: 화면을 밀려다 스친 것은 없던 일로 */
function stop(cancel) {
  if (!P.on) return;
  P.on = false; cancelAnimationFrame(raf); raf = 0;
  if (cancel && performance.now() - t0 < 350) {
    P.g = before.g; go.textContent = before.label; go.classList.toggle('picked', before.picked); guide.hidden = before.hidden;
  } else {
    P.g = Math.max(P.g, Math.min(1000, gram((performance.now() - t0) / 1000)));
    P.g = Math.max(10, Math.round(P.g / 10) * 10);
    pick(P.g);
  }
  show(); paint(); go.style.visibility = ''; P.settled();
}
/* 손가락과 마우스 */
let sx = 0, sy = 0, id = null;
hero.addEventListener('pointerdown', e => {
  if (e.button || id !== null || e.target.closest('a, button:not(.pour)')) return;
  id = e.pointerId; sx = e.clientX; sy = e.clientY; start();
});
addEventListener('pointermove', e => {
  if (e.pointerId === id && e.pointerType === 'touch' && Math.hypot(e.clientX - sx, e.clientY - sy) > 16) { id = null; stop(true); }
});
addEventListener('pointerup', e => { if (e.pointerId === id) { id = null; stop(); } });
addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; stop(true); } });
/* 자판: 누르고 있는 동안 따른다 */
const key = e => e.key === ' ' || e.key === 'Enter';
let held = false;
zone.addEventListener('keydown', e => { if (!key(e)) return; e.preventDefault(); if (!e.repeat) { held = true; start(); } });
zone.addEventListener('keyup', e => { if (!key(e)) return; e.preventDefault(); held = false; stop(); });
zone.addEventListener('blur', () => { if (held) { held = false; stop(); } });
/* 화면 낭독기처럼 누르고 있을 수 없는 도구는 다 찰 때까지 따른다 */
zone.addEventListener('click', e => { if (e.detail === 0 && !held) start(); });
addEventListener('blur', () => { id = null; held = false; stop(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { id = null; held = false; stop(); } });

new ResizeObserver(() => { place(); paint(); }).observe(hero);
new MutationObserver(place).observe(jar, { attributes: true, attributeFilter: ['style'] });
jar.decode().then(() => { place(); paint(); }).catch(() => {});
document.fonts.ready.then(place);
const load = () => { sheet.src = 'assets/fill.webp'; sheet.onload = paint; };
if (document.readyState === 'complete') load(); else addEventListener('load', load);
})();
