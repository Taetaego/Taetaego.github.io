/* 화면 위의 꿀.
   두께 그림 두 장을 번갈아 쓰며 흘러내림을 계산한다(WebGL2).
   - 두꺼운 곳일수록 빨리 흐른다(속도는 두께의 제곱).
   - 앞쪽의 둥근 방울은 따로 움직이며 지나간 자리에 꿀을 남긴다.
   - 두께를 흐려서 가장자리를 잡으면 표면이 당긴 것처럼 모서리가 둥글어진다.
   - 그릴 때는 두께의 기울기만큼 뒤의 글자를 비껴 읽고, 두꺼울수록 붉고 짙게 흡수한다. */
(() => {
'use strict';
const hero = document.querySelector('.hero');
const cv = document.getElementById('honey');
const jar = hero.querySelector('.jar');
const still = hero.querySelector('.still');
const btn = hero.querySelector('button');
btn.addEventListener('click', () => { document.getElementById('price')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });

const phone = matchMedia('(pointer: coarse)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
window.HONEY = { reduce };

function fallback() {
  cv.style.display = 'none';
  still.src = innerWidth <= 700 ? 'assets/still-phone.webp' : 'assets/still-wide.webp';
  still.style.display = 'block';
  hero.classList.add('nogl');
}
const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
if (!gl || !gl.getExtension('EXT_color_buffer_float')) { fallback(); return; }

const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o;
`;
/* 꿀의 빛깔. 첫 화면과 아래 구역이 같이 쓴다.
   bg 뒤 그림, N 표면이 향한 쪽, th 두께(0.05 맑음 ~ 3.6 고임), m 글자 위인지(1이면 글자가 읽혀야 함) */
const LOOK = `
uniform sampler2D E;
vec3 honeyLook(vec3 bg, vec3 N, float th, float m){
  vec3 tr = exp(-th*vec3(.12,.36,1.65));
  vec3 col = bg*tr*vec3(1.13,1.06,1.0);
  float lum = dot(bg, vec3(.3,.6,.1));
  col += vec3(.10,.048,0.)*(1.-exp(-th*1.1))*lum*(1.-m);
  float rim = 1.-N.z;
  col *= mix(vec3(1.), vec3(.98,.88,.62), smoothstep(.30,.95,rim)*(1.-.7*m));
  /* 방 안 창이 비친다. 가장자리로 갈수록 세다 */
  vec3 R = vec3(2.*N.z*N.x, 2.*N.z*N.y, 2.*N.z*N.z-1.);
  vec2 uv = vec2(.665 + atan(R.x, R.z+.0001)*.23, .36 + asin(clamp(R.y,-1.,1.))*.36);
  vec3 env = textureLod(E, uv, 6.*m).rgb;
  float F = (.03 + .42*rim*rim)*(1.-.75*m);
  col = mix(col, max(env*env*1.25 + vec3(.04,.02,0.), col*.9), F);
  float hot = max(dot(env, vec3(.333))-.62, 0.)*2.6;
  col += vec3(1.,.97,.88)*hot*hot*(.14+.8*rim)*(1.-.85*m);
  vec3 L = vec3(-.268,-.394,.879);
  float sd = max(dot(N,L),0.);
  col += (vec3(1.,.96,.82)*exp((sd-1.)*320.)*.9 + vec3(.16,.11,.03)*exp((sd-1.)*24.))*smoothstep(.02,.2,rim)*(1.-.7*m);
  return col;
}
`;
/* 흘러내림 한 걸음. 좌표는 화면 px, y는 아래로 */
const SIM = HEAD + `
uniform sampler2D F; uniform vec2 g; uniform float cell,dt,flow,time; uniform int n;
uniform vec4 seg[40]; uniform vec2 wid[40];
float at(ivec2 p){ivec2 s=textureSize(F,0); if(p.y<0) p.y=0; p.x=clamp(p.x,0,s.x-1); if(p.y>=s.y) return 0.; return texelFetch(F,p,0).r;}
/* 벽에 붙은 얇은 겹(0.7)은 남고 그 위의 두꺼운 몫만 흐른다. 그래서 줄기가 끊기지 않는다 */
float run(float h){float e=max(h-.7,0.); return e*min(.45, flow*h*h*dt/cell);}
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);
  float h=at(c);
  float ax=abs(g.x), ay=abs(g.y); ivec2 sx=ivec2(g.x>0.?1:-1,0), sy=ivec2(0,g.y>0.?1:-1);
  float ux=at(c-sx), uy=at(c-sy);
  float k=1./max(1.,ax+ay);
  h += k*(ax*(run(ux)-run(h)) + ay*(run(uy)-run(h)));
  vec2 p=gl_FragCoord.xy*cell;
  for(int i=0;i<n;i++){
    vec2 a=seg[i].xy,b=seg[i].zw,pa=p-a,ba=b-a;
    float t=clamp(dot(pa,ba)/max(dot(ba,ba),1e-3),0.,1.);
    float d=length(pa-ba*t)/wid[i].x;
    if(d<1.) h=max(h, wid[i].y*sqrt(1.-d*d));
  }
  o=vec4(min(h,2.2),0,0,1);
}`;
/* 방울 머리를 얹는다(남기지 않음) */
const DOME = HEAD + `
uniform sampler2D F; uniform float cell; uniform int n; uniform vec4 hd[40]; uniform float ht[40]; uniform vec2 g;
void main(){
  float h=texelFetch(F,ivec2(gl_FragCoord.xy),0).r;
  vec2 p=gl_FragCoord.xy*cell;
  vec2 dn=normalize(g), sd=vec2(dn.y,-dn.x);
  for(int i=0;i<n;i++){
    vec2 q=p-hd[i].xy; float r=hd[i].z;
    float u=dot(q,dn), v=dot(q,sd);
    float ry = u<0. ? r*hd[i].w : r*1.04;
    float rx = u<0. ? r*mix(1.,.62,clamp(-u/(r*hd[i].w),0.,1.)) : r;
    float d=length(vec2(v/rx,u/ry));
    if(d<1.){ float dome=1.55*ht[i]*pow(1.-d*d,.5); float m=max(h,dome); h = m + .12*min(h,dome)*(1.-d); }
  }
  o=vec4(h,0,0,1);
}`;
const BLUR = HEAD + `
uniform sampler2D F; uniform ivec2 dir; uniform float sig;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy), s=textureSize(F,0)-1; float a=0.,w=0.;
  for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/(2.*sig*sig)); ivec2 p=clamp(c+dir*i,ivec2(0),s); a+=k*texelFetch(F,p,0).r; w+=k; }
  o=vec4(a/w,0,0,1);
}`;
/* 병으로 떨어지는 가는 줄기와, 닿은 자리에 겹겹이 접히는 꿀. 흐린 뒤에 얹어 또렷하게 남긴다 */
const FALL = HEAD + `
uniform sampler2D F; uniform float cell, time; uniform vec4 line; uniform vec2 rad; uniform vec4 fold[8]; uniform float fh[8];
void main(){
  float h=texelFetch(F,ivec2(gl_FragCoord.xy),0).r;
  vec2 p=gl_FragCoord.xy*cell;
  float x=line.x, y0=line.y, y1=line.z, ys=line.w;
  if(p.y>y0-30. && p.y<y1+rad.y*2.){
    float k=clamp((p.y-y0)/max(ys-y0,1.),0.,1.);
    float r=mix(rad.x, rad.y, sqrt(k)) + rad.x*.9*exp(-(p.y-y0)*(p.y-y0)/900.);
    float sway=sin(p.y*.028-time*2.3)*2.2*k*k;
    vec2 q=vec2(p.x-x-sway, p.y-clamp(p.y,y0,y1));
    float d=length(q)/r;
    if(d<1.) h=max(h, 1.05*sqrt(1.-d*d));
  }
  for(int i=0;i<8;i++){
    if(fh[i]<=0.) continue;
    vec2 q=(p-fold[i].xy)/fold[i].zw; float d=length(q);
    if(d<1.){ float ring=sqrt(1.-d*d)*fh[i]; h=max(h,ring)+.10*min(h,ring); }
  }
  o=vec4(h,0,0,1);
}`;
const DRAW = HEAD + LOOK + `
uniform sampler2D S, T, M; uniform vec2 res, size, sim; uniform float cell, time, base;
uniform vec4 bub[12];
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
/* 고인 꿀의 크고 느린 일렁임 */
float wave(vec2 p){
  vec2 q=p+vec2(50.*nz(p/190.)+12.*nz(p/80.), 26.*nz(p/130.+7.));
  return .82*nz(vec2(q.x/170., q.y/150.-time*.022)) + .18*nz(vec2(q.x/70., q.y/130.-time*.04));
}
float H(vec2 p){
  vec2 x=p/cell-.5, i=floor(x), f=x-i;
  vec2 f2=f*f,f3=f2*f;
  vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(3.*f3-6.*f2+4.)/6., w3=f3/6., w2=1.-w0-w1-w3;
  vec2 g0=w0+w1, g1=w2+w3;
  vec2 h0=(i-1.+w1/g0+.5)/sim, h1=(i+1.+w3/g1+.5)/sim;
  return g0.y*(g0.x*textureLod(S,vec2(h0.x,h0.y),0.).r+g1.x*textureLod(S,vec2(h1.x,h0.y),0.).r)
        +g1.y*(g0.x*textureLod(S,vec2(h0.x,h1.y),0.).r+g1.x*textureLod(S,vec2(h1.x,h1.y),0.).r);
}
const float TH=.30;
float wide(vec2 p){ return textureLod(S, p/(sim*cell), 3.8).r; }
float surf(float b, vec2 p){
  float t=clamp((b-TH)/.62,0.,1.);
  float deep=smoothstep(.45,1.0,wide(p));
  return 13.*sqrt(t*(2.-t)) + 3.*max(b-TH,0.) + (7.*wave(p)-1.)*deep*smoothstep(.3,1.,t);
}
/* 창살 있는 창 하나 (고인 면에 비친 것) */
float pane(vec2 q, vec2 half_){
  vec2 d=abs(q)-half_+vec2(9.); float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-9.;
  float in_=1.-smoothstep(-5.,3.,sd);
  float bars=smoothstep(2.,4.,abs(q.x))*smoothstep(2.,4.,abs(q.y+half_.y*.12));
  return in_*(.18+.82*bars)*(.25+.75*(1.-smoothstep(-half_.y,half_.y*1.2,q.y)));
}
void main(){
  vec2 p=vec2(gl_FragCoord.x, res.y-gl_FragCoord.y)/res*size;
  float b=H(p);
  float aa=max(fwidth(b),.004);
  float cov=smoothstep(TH-aa,TH+aa,b);
  float m=texture(M, p/size).r;
  vec4 sh=vec4(0);
  if(cov<1.){ float a_=.30*smoothstep(.02,.85, textureLod(S, (p-vec2(8.,15.))/(sim*cell), 3.0).r); sh=vec4(vec3(.86,.58,.14)*a_, a_); }
  float front=1.-smoothstep(.04,.45,m);
  cov*=front; sh*=front;
  if(cov<=0.){ o=sh; return; }
  float e=1.6;
  vec2 dx=vec2(e,0), dy=vec2(0,e);
  vec2 gr=vec2(surf(H(p+dx),p+dx)-surf(H(p-dx),p-dx), surf(H(p+dy),p+dy)-surf(H(p-dy),p-dy))/(2.*e);
  /* 고인 면은 잔잔하게: 기울기와 비침을 눌러 무늬가 생기지 않게 */
  float pool=1.-smoothstep(base*1.7, base*2.5, p.y), calm=1.-smoothstep(base*.8, base*1.4, p.y);
  gr*=mix(1.,.3,calm);
  vec3 N=normalize(vec3(-gr,1.));
  float t=clamp((b-TH)/.62,0.,1.);
  float wd=wide(p), deep=smoothstep(.40,1.02,wd), wv=wave(p);
  float top=1.-smoothstep(base*.12, base*1.05, p.y);
  float lip=(1.-smoothstep(TH,TH+.42,H(p+vec2(0,24.))))*smoothstep(.1,.6,t);
  /* 가장자리는 거의 맑고, 위에 고인 곳은 붉은 호박빛 */
  float th = .05 + .30*t + .34*t*t + .50*mix(deep,1.,calm) + 1.75*top*mix(deep,1.,calm) + 0.3*(wv-.45)*deep*(1.-calm) + .45*lip*(1.-deep);
  th=clamp(th,.05,3.7);
  th=mix(th, min(th,.62), m);
  vec2 off=gr*(7.+9.*th)*mix(1.,.3,top*deep);
  float lim=mix(mix(26.,6.,pool),2.2,m); float ol=length(off); if(ol>lim) off*=lim/ol;
  vec2 q=p+off;
  float ca=.05*(1.-m);
  vec3 bg=vec3(texture(T,(p+off*(1.-ca))/size).r, texture(T,q/size).g, texture(T,(p+off*(1.+ca))/size).b);
  vec3 col=honeyLook(bg,N,th,max(m,.85*pool));
  /* 아래쪽 안에 모인 빛 */
  float caus=smoothstep(.15,.75,N.y)*smoothstep(.10,.45,t)*(1.-smoothstep(.45,.95,t));
  col += vec3(.9,.64,.14)*caus*.16*(1.-.6*m);
  /* 고인 면에 비친 창. 면의 기울기를 따라 휜다 */
  if(deep>.01 && p.y<base*1.3){
    vec2 w=p+N.xy*34.+vec2(4.*sin(p.y*.09), 4.*sin(p.x*.045));
    float big=size.x>700.?1.:.6;
    vec2 a=w-vec2(size.x*.165, base*.57); a=mat2(.985,-.17,.17,.985)*a; a.y+=a.x*a.x*.0022/big;
    vec2 c=w-vec2(size.x*.715, base*.52); c=mat2(.99,.12,-.12,.99)*c; c.y+=c.x*c.x*.003/big;
    float win=pane(a,vec2(78.,27.)*big)+pane(c,vec2(46.,22.)*big)*.8;
    col=mix(col, vec3(1.,.975,.9), clamp(win,0.,1.)*.86*deep*(1.-m));
  }
  /* 꿀 속 공기 방울 */
  for(int i=0;i<12;i++){
    float r=bub[i].z; vec2 v=p-bub[i].xy; float d=length(v)/r;
    if(d<1.35 && deep>.2){
      float k=deep*(1.-m);
      if(d<1.) col=mix(col, honeyLook(texture(T,(p-v*.6)/size).rgb, normalize(vec3(v/r*.7,1.)), th*.55, 0.), k*.85);
      col*=1.-.30*k*smoothstep(1.3,1.05,d)*smoothstep(.9,1.02,d);
      float ring=smoothstep(.62,.88,d)*(1.-smoothstep(.92,1.02,d));
      col=mix(col, vec3(1.,.90,.55), ring*k*(.55+.35*clamp(-v.y/r,0.,1.)));
      col+=vec3(1.,.98,.9)*(1.-smoothstep(.12,.24,length(v/r-vec2(-.34,-.38))))*k;
    }
  }
  col=clamp(col,0.,1.);
  o=vec4(col*cov, cov)+sh*(1.-cov);
}`;

function prog(fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm.replace('[0]', '')] = gl.getUniformLocation(p, nm); }
  return { p, u };
}
let P;
function tex(w, h, filter) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, f };
}

let W, H, cell, SW, SH, dpr, A, B, C, D, S, F2, textTex, maskTex, envTex, base = 110, boxes = [], fall = null;
const envImg = new Image(); envImg.src = 'assets/env.webp';
const wallCv = hero.querySelector('.wall');
let heads = [], clock = 0, grav = [0, 1], gravTo = [0, 1], lastTouch = 0;
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* 뒤 벽: 빛이 드는 창 모양과 아까시 잎 그림자. 꿀 너머로 이것이 휘어 보인다 */
function paintWall() {
  const k = Math.min(devicePixelRatio || 1, 2);
  wallCv.width = Math.round(W * k); wallCv.height = Math.round(H * k);
  const x = wallCv.getContext('2d'); x.scale(k, k);
  drawWall(x, W, H, W <= 700);
}
function drawWall(x, W, H, narrow) {
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#D3E3E9'); bg.addColorStop(.5, '#DCE8EC'); bg.addColorStop(1, '#E8EFEE');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  /* 창으로 든 빛: 비스듬한 네 칸 */
  const u = narrow ? W / 390 : Math.min(W / 1440, 1.2);
  const patch = (ox, oy, w, h, skew, a) => {
    x.save(); x.filter = 'blur(' + 9 * u + 'px)'; x.transform(1, .05, skew, 1, ox, oy);
    x.fillStyle = `rgba(255,247,219,${a})`;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) x.fillRect(i * (w / 2 + 9 * u), j * (h / 2 + 9 * u), w / 2 - 4 * u, h / 2 - 4 * u);
    x.restore();
  };
  if (narrow) { patch(46, -40, 210, 300, -.34, .85); patch(250, 430, 200, 300, -.34, .42); }
  else { patch(150 * u, -90, 420 * u, 420, -.42, .9); patch(820 * u, -60, 360 * u, 380, -.42, .72); patch(1090 * u, 330, 330 * u, 420, -.42, .5); }
  /* 아까시 잎 그림자: 작은 잎이 줄기 양옆에 마주 난다 */
  const leaf = (px, py, ang, len, size, a, blur) => {
    x.save(); x.filter = `blur(${blur}px)`; x.translate(px, py); x.rotate(ang);
    x.strokeStyle = x.fillStyle = `rgba(74,104,96,${a})`; x.lineWidth = size * .09;
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .5, -len * .12, len, len * .05); x.stroke();
    for (let i = 0; i < 7; i++) {
      const t = (i + .6) / 7.4, lx = len * t, ly = -2 * len * .12 * t * (1 - t) + len * .05 * t * t;
      for (const sd of [-1, 1]) {
        x.save(); x.translate(lx, ly); x.rotate(sd * 1.12 - .1); x.beginPath(); x.ellipse(size * .62, 0, size * .56 * (1 - t * .25), size * .25 * (1 - t * .2), 0, 0, 6.29); x.fill(); x.restore();
      }
    }
    x.beginPath(); x.ellipse(len + size * .5, len * .06, size * .46, size * .22, .1, 0, 6.29); x.fill();
    x.restore();
  };
  if (narrow) {
    leaf(410, -6, 2.62, 190, 25, .34, 2.5); leaf(-20, 30, .16, 150, 22, .28, 2); leaf(420, 150, 2.9, 130, 22, .13, 5);
    leaf(-30, 640, -.5, 150, 26, .10, 6);
  } else {
    leaf(W + 20, -20, 2.72, 430 * u, 46 * u, .30, 3); leaf(W * .50, -46, 1.95, 190 * u, 30 * u, .34, 2.5);
    leaf(-40, 6, .28, 330 * u, 36 * u, .30, 2.5); leaf(W + 10, H * .30, 3.34, 300 * u, 44 * u, .11, 8);
  }
  x.filter = 'none';
}

/* 글과 단추가 차지한 자리 */
function textBoxes() {
  const hr = hero.getBoundingClientRect(), range = document.createRange(), out = [];
  for (const el of hero.querySelectorAll('h1 span, .copy p:not(.said), .cap, .amt, .go')) {
    range.selectNodeContents(el);
    for (const r of el === btn ? [el.getBoundingClientRect()] : range.getClientRects()) {
      if (!r.width) continue;
      const pad = el.tagName === 'SPAN' ? r.height * .1 : 0;
      out.push({ l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top + pad, b: r.bottom - hr.top - pad });
    }
  }
  return out;
}

/* 뒤 그림: 벽, 병, 글자를 화면과 같은 자리에 그린다. 꿀이 이것을 비껴 읽는다.
   글자 자리 그림(M)은 글자 둘레에서 굴절과 두께를 줄이는 데 쓴다 */
function paintBack() {
  const k = dpr, c = document.createElement('canvas'), mc = document.createElement('canvas');
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  mc.width = Math.ceil(W / 2); mc.height = Math.ceil(H / 2);
  const x = c.getContext('2d'), mx = mc.getContext('2d'); x.scale(k, k); mx.scale(.5, .5);
  const hr = hero.getBoundingClientRect();
  drawWall(x, W, H, W <= 700);
  mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H);
  mx.filter = 'blur(3px)'; mx.fillStyle = mx.strokeStyle = '#fff'; mx.lineJoin = 'round';
  const box = el => { const r = el.getBoundingClientRect(); return [r.left - hr.left, r.top - hr.top, r.width, r.height]; };
  if (jar.complete && jar.naturalWidth) x.drawImage(window.POUR?.canvas || jar, ...box(jar));
  if (btn.offsetParent) {
    const [bx, by, bw, bh] = box(btn); mx.fillRect(bx - 6, by - 6, bw + 12, bh + 12);
  }
  const walker = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT), range = document.createRange();
  x.textBaseline = mx.textBaseline = 'middle';
  for (let n; (n = walker.nextNode());) {
    const el = n.parentElement;
    if (!n.textContent.trim() || el.closest('.guide, .said') || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
    const cs = getComputedStyle(el);
    x.font = mx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; x.letterSpacing = mx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    mx.lineWidth = Math.max(8, parseFloat(cs.fontSize) * .09);
    let line = '', rect = null;
    const put = () => {
      if (!line.trim()) return;
      const a = [line.trimEnd(), rect.left - hr.left, rect.top - hr.top + rect.height / 2];
      mx.fillText(...a); mx.strokeText(...a);
    };
    for (let i = 0; i < n.length; i++) {
      range.setStart(n, i); range.setEnd(n, i + 1);
      const r = range.getBoundingClientRect();
      if (!rect || Math.abs(r.top - rect.top) > 4) { if (rect) put(); line = ''; rect = r; }
      line += n.textContent[i];
    }
    put();
  }
  gl.bindTexture(gl.TEXTURE_2D, textTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.bindTexture(gl.TEXTURE_2D, maskTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc);
}

/* 병 속 꿀 표면(화면 좌표). 높이는 따른 양에 따라 올라온다 */
function surface() {
  const jb = jar.getBoundingClientRect(), hr = hero.getBoundingClientRect();
  return jb.top - hr.top + jb.height * (window.POUR ? window.POUR.surf() : .752);
}

function imgTex(t) {
  t = t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
function setup() {
  W = hero.clientWidth; H = hero.clientHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cell = W <= 700 ? 2 : 3; SW = Math.ceil(W / cell); SH = Math.ceil(H / cell);
  P = P || { sim: prog(SIM), dome: prog(DOME), blur: prog(BLUR), fall: prog(FALL), draw: prog(DRAW) };
  A = tex(SW, SH, gl.NEAREST); B = tex(SW, SH, gl.NEAREST); C = tex(SW, SH, gl.NEAREST); D = tex(SW, SH, gl.NEAREST); F2 = tex(SW, SH, gl.NEAREST); S = tex(SW, SH, gl.LINEAR);
  gl.bindTexture(gl.TEXTURE_2D, S.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  textTex = imgTex(textTex); maskTex = imgTex(maskTex);
  envTex = imgTex(envTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, envImg);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  place();
  paintWall();
  paintBack();
  pour();
}
/* 줄기가 글자 오른쪽의 빈 자리로 내려오게 병을 둔다 */
function place() {
  jar.style.left = ''; jar.style.right = '';
  boxes = textBoxes();
  const hr = hero.getBoundingClientRect(), jb = jar.getBoundingClientRect();
  const clear_ = Math.max(...boxes.map(b => b.r)) + (W <= 700 ? 30 : 48);
  const x = W <= 700 ? Math.max(clear_, W * .7) : Math.max(clear_, jb.left - hr.left + jb.width / 2);
  jar.style.left = Math.round(x - jb.width / 2) + 'px'; jar.style.right = 'auto';
}

/* 처음 모양: 위에 고인 꿀띠와 거기서 나오는 줄기들 */
function pour() {
  const narrow = W <= 700;
  const jb = jar.getBoundingClientRect(), hr = hero.getBoundingClientRect();
  const dx = jb.left - hr.left + jb.width * .5, mouth = jb.top - hr.top + jb.height * .2;
  base = narrow ? 46 : Math.max(56, Math.min(114, boxes[0].t * .5 - 14));
  /* [x, 반지름, 빠르기, 처음 길이(화면 y), 멈출 곳] */
  const want = narrow ? [
    [.035 * W, 8, 9, 84, 240], [.34 * W, 9, 13, 84, 200], [.935 * W, 11, 12, 130, 330], [.62 * W, 8, 9, 70, 120], [.82 * W, 7, 8, 80, 190]
  ] : [
    [.022 * W, 15, 18, .24 * H, .50 * H], [.20 * W, 21, 26, .26 * H, .62 * H], [.30 * W, 13, 13, .17 * H, .39 * H],
    [.49 * W, 30, 9, .24 * H, .34 * H], [.60 * W, 17, 20, .27 * H, .46 * H], [.715 * W, 11, 10, .18 * H, .30 * H], [.87 * W, 10, 9, .15 * H, .25 * H],
    [.945 * W, 15, 17, .22 * H, .40 * H]
  ];
  /* 글자 위아래에 걸리는 가로 자리의 방울은 첫 글자보다 위에서 멈춘다. 줄기 곁에는 두지 않는다 */
  const first = Math.min(...boxes.map(b => b.t));
  const list = want.filter(d => Math.abs(d[0] - dx) > (narrow ? 26 : 56)).map(d => {
    const over = boxes.some(b => d[0] > b.l - d[1] - 10 && d[0] < b.r + d[1] + 10);
    const stop = over ? Math.min(d[4], first - d[1] * 1.1 - 8) : d[4];
    return [d[0], d[1], d[2], Math.min(stop - 4, d[3]), stop];
  });
  const top = narrow ? 15 : 22;
  heads = list.map(d => ({ x0: d[0], x: d[0], y: base, r: d[1], v: d[2], stop: Math.max(d[4], base + 4), start: Math.max(14, d[3] - base), ph: rnd() * 6.28 }));
  const rest = base + (mouth - base) * .5;
  fall = { x: dx, top: base - (narrow ? 6 : 14), y0: base - (narrow ? 6 : 14), rest, tip: rest, end: surface(), k: 0, mound: 0, spread: 0, half: jb.width * .19 };
  /* 위쪽 띠 */
  const curtain = [];
  const N = 39;
  for (let i = 0; i <= N; i++) {
    const x = i / N * (W + 80) - 40;
    let y = base + top * .22 * Math.sin(i * 2.3) + top * .14 * Math.sin(i * 5.1 + 1);
    let lobe = 0; for (const h of heads) lobe = Math.max(lobe, Math.exp(-(((x - h.x0) / (h.r * (narrow ? 1.7 : 2.6))) ** 2)));
    lobe = Math.max(lobe, Math.exp(-(((x - dx) / (narrow ? 22 : 40)) ** 2)) * 1.2);
    y += lobe * top * (narrow ? .6 : .8);
    curtain.push([x, y]);
  }
  const segs = [], wids = [];
  for (let i = 0; i < N; i++) {
    const [x1, y1] = curtain[i], [x2, y2] = curtain[i + 1];
    segs.push([x1, y1 - (narrow ? 14 : 22), x2, y2 - (narrow ? 14 : 22)]); wids.push([narrow ? 18 : 34, 1.15]);
  }
  clear(A); simStep(0, segs, wids);
  const fill = [];
  for (let i = 0; i <= N; i++) fill.push([curtain[i][0], -40, curtain[i][0], curtain[i][1] - (narrow ? 18 : 30)]);
  simStep(0, fill, fill.map(() => [W / N * 3.4, 1.15]));
  clock = 0;
  for (const h of heads) h.v0 = h.v, h.v = h.start / 2.2;
  for (let i = 0; i < 132; i++) step(1 / 60, true);
  for (const h of heads) h.v = h.v0;
  clock = 0;
}
function clear(t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
function pass(pr, src, dst, w, h) {
  gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, w, h);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const htBuf = new Float32Array(40), segBuf = new Float32Array(160), widBuf = new Float32Array(80), hdBuf = new Float32Array(160);
function simStep(dt, segs, wids) {
  const s = P.sim; gl.useProgram(s.p);
  segs.forEach((v, i) => segBuf.set(v, i * 4)); wids.forEach((v, i) => widBuf.set(v, i * 2));
  gl.uniform1i(s.u.F, 0); gl.uniform2f(s.u.g, grav[0], grav[1]); gl.uniform1f(s.u.cell, cell);
  gl.uniform1f(s.u.dt, dt); gl.uniform1f(s.u.flow, 5.); gl.uniform1i(s.u.n, segs.length);
  gl.uniform4fv(s.u.seg, segBuf); gl.uniform2fv(s.u.wid, widBuf);
  pass(s, A, B, SW, SH); [A, B] = [B, A];
}

/* 따르는 줄기: 누르면 끈끈하게 내려와 병에 닿고, 떼면 위에서 끊겨 마저 떨어진다.
   닿은 자리에는 잠깐 쌓였다가(mound) 옆으로 퍼진다(spread) */
function flowStep(dt) {
  const f = fall, on = !!window.POUR?.on;
  f.end = surface();
  if (on) {
    if (f.y0 > f.top) { f.y0 = f.top; f.tip = f.rest; }
    f.k = Math.min(1, f.k + dt * 4);
    f.tip = Math.min(f.end, f.tip + dt * (500 + (f.tip - f.rest) * 6));
    if (f.tip >= f.end - 1) { f.mound = Math.min(1, f.mound + dt * 2.2); f.spread = 0; }
    return 1;
  }
  let busy = 0;
  if (f.k > 0) {
    /* 끊긴 꼬리가 떨어진다 */
    f.y0 += dt * (260 + (f.y0 - f.top) * 3); f.tip = Math.min(f.end, f.tip + dt * 600); busy = 1;
    if (f.y0 >= f.end - 4) { f.k = 0; f.y0 = f.top; f.tip = f.top; }
  } else if (f.tip < f.rest) { f.tip = Math.min(f.rest, f.tip + dt * (50 + (f.rest - f.tip) * .9)); busy = 1; }
  if (f.mound > 0) {
    f.spread = Math.min(1, f.spread + dt * .7);
    f.mound = Math.max(0, f.mound - dt * (.25 + .75 * f.spread)); busy = 1;
  }
  return busy;
}

/* 방울 하나를 dt초 움직이고 지나간 자리를 남긴다 */
function step(dt, pre) {
  clock += dt;
  const segs = [], wids = [];
  const gx = grav[0], gy = grav[1];
  let moving = 0;
  for (const h of heads) {
    if (h.gone) continue;
    const left = h.free ? 1e4 : h.stop - h.y;
    const ease = Math.min(1, left / 90);
    /* 꿀은 일정하지 않게, 느리게 간다 */
    const v = h.v * (.82 + .18 * Math.sin(clock * .7 + h.ph)) * (pre ? 1 : ease);
    const px = h.x, py = h.y;
    h.y += v * gy * dt;
    h.x += v * gx * dt;
    const wob = y => Math.sin(y * .021 + h.ph) * h.r * .07 + Math.sin(y * .058 + h.ph * 3) * h.r * .03;
    h.x += wob(h.y) - wob(py);
    const sp = Math.abs(h.y - py) + Math.abs(h.x - px);
    if (sp > .045) moving++;
    if (h.y > H + 80 || h.x < -80 || h.x > W + 80 || h.y < -40) h.gone = true;
    if (segs.length < 40 && sp > .002) {
      const neck = .46 + .12 * Math.sin(h.y * .033 + h.ph * 2);
      segs.push([px, py - 2, h.x, h.y - h.r * .5]); wids.push([Math.max(W <= 700 ? 5 : 7, h.r * neck), .92]);
    }
  }
  if (fall) moving += flowStep(dt);
  simStep(dt, segs, wids);
  return moving;
}

const foldBuf = new Float32Array(32), fhBuf = new Float32Array(8), bubBuf = new Float32Array(48);
function render() {
  const narrow = W <= 700;
  const hs = heads.filter(h => !h.gone).slice(0, 39).map(h => [h.x, h.y, h.r, 1.75]);
  if (fall && fall.tip < fall.end - 2 && fall.tip > fall.y0) hs.push([fall.x, fall.tip, (narrow ? 7 : 10) + fall.k * (narrow ? 1 : 2), 2.2]);
  hs.forEach((v, i) => { hdBuf.set(v, i * 4); htBuf[i] = 1; });
  const d = P.dome; gl.useProgram(d.p);
  gl.uniform1i(d.u.F, 0); gl.uniform1f(d.u.cell, cell); gl.uniform1i(d.u.n, hs.length); gl.uniform4fv(d.u.hd, hdBuf); gl.uniform1fv(d.u.ht, htBuf); gl.uniform2f(d.u.g, grav[0], grav[1]);
  pass(d, A, C, SW, SH);
  const b = P.blur; gl.useProgram(b.p); gl.uniform1i(b.u.F, 0); gl.uniform1f(b.u.sig, cell === 2 ? 2.3 : 1.9);
  gl.uniform2i(b.u.dir, 1, 0); pass(b, C, D, SW, SH);
  gl.uniform2i(b.u.dir, 0, 1); pass(b, D, F2, SW, SH);
  /* 줄기와 접힘 */
  const f = P.fall; gl.useProgram(f.p);
  fhBuf.fill(0); foldBuf.fill(0);
  if (fall.mound > 0) {
    const m = fall.mound, sp = fall.spread, u = Math.max(.55, Math.min(1, fall.half / 112)), t = clock * 5.5;
    const rx = (46 * u + 4 * Math.sin(t * .7)) * (.6 + .4 * m) + Math.max(0, fall.half - 46 * u) * sp;
    const y = fall.end - 2;
    /* 병이 거의 차면 입구 위로 솟지 않게 쌓이는 높이를 낮춘다 */
    const room = 1 - Math.max(0, Math.min(1, ((window.POUR?.g || 0) - 650) / 300));
    /* 넓게 고인 자리, 그 위에 접혀 쌓이는 두 겹 */
    foldBuf.set([fall.x, y, rx, rx * .32], 0); fhBuf[0] = 1.25 * m * (1 - .5 * sp);
    foldBuf.set([fall.x + Math.sin(t) * 7 * u * (1 - sp), y - (3 + 7 * room) * u * m * (1 - sp), rx * .58, rx * .23], 4); fhBuf[1] = 1.45 * m * (1 - sp) * (.45 + .55 * room);
    foldBuf.set([fall.x - Math.sin(t) * 4 * u * (1 - sp), y - (4 + 16 * room) * u * m * (1 - sp), rx * .32, rx * .17], 8); fhBuf[2] = 1.6 * m * (1 - sp) * room;
  }
  gl.uniform1i(f.u.F, 0); gl.uniform1f(f.u.cell, cell); gl.uniform1f(f.u.time, clock);
  const k = fall.k, r0 = narrow ? 6.5 + 2 * k : 12 + 4 * k, r1 = narrow ? 3.4 + 1.6 * k : 5 + 3 * k;
  const low = Math.max(fall.y0, Math.min(fall.tip, fall.end - 5));
  gl.uniform4f(f.u.line, fall.x, fall.y0, low, fall.end); gl.uniform2f(f.u.rad, r0, low > fall.y0 + 8 ? r1 : 0.01);
  gl.uniform4fv(f.u.fold, foldBuf); gl.uniform1fv(f.u.fh, fhBuf);
  pass(f, F2, S, SW, SH);
  gl.bindTexture(gl.TEXTURE_2D, S.t); gl.generateMipmap(gl.TEXTURE_2D);
  /* 공기 방울은 아주 천천히 떠오른다 */
  for (let i = 0; i < 12; i++) {
    const a = ((i * .618 + .07) % 1), r = (narrow ? 2.4 : 3) + ((i * 7) % 5) * (narrow ? 1.1 : 1.9);
    const rise = (((i * .37 + .2) - clock * .004 * (1 + (i % 3) * .5)) % 1 + 1) % 1;
    bubBuf.set([a * W + Math.sin(clock * .3 + i) * 3, 8 + rise * (base - 20), r, 0], i * 4);
  }
  const r = P.draw; gl.useProgram(r.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
  [S.t, textTex, maskTex, envTex].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(r.u.S, 0); gl.uniform1i(r.u.T, 1); gl.uniform1i(r.u.M, 2); gl.uniform1i(r.u.E, 3);
  gl.uniform2f(r.u.res, cv.width, cv.height); gl.uniform2f(r.u.size, W, H);
  gl.uniform2f(r.u.sim, SW, SH); gl.uniform1f(r.u.cell, cell); gl.uniform1f(r.u.time, clock); gl.uniform1f(r.u.base, base + 10);
  gl.uniform4fv(r.u.bub, bubBuf);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

let raf = 0, prev = 0, seen = true, quiet = 0, acc = 0;
function frame(t) {
  raf = 0;
  if (!seen || document.hidden) return;
  acc += Math.min(.05, (t - (prev || t)) / 1000); prev = t;
  let moving = 1;
  if (acc >= 1 / 60) {
    grav[0] += (gravTo[0] - grav[0]) * .08; grav[1] += (gravTo[1] - grav[1]) * .08;
    while (acc >= 1 / 60) { moving = step(1 / 60); acc -= 1 / 60; }
    render();
    quiet = moving ? 0 : quiet + 1;
  }
  /* 방울이 모두 멈추고 남은 흘러내림까지 잦아들면 계산을 멈춘다 */
  if (quiet < 240) raf = requestAnimationFrame(frame);
}
function wake() { if (!P) return; quiet = 0; if (!raf && (!reduce || window.POUR?.on || fall?.k || fall?.mound)) { prev = 0; raf = requestAnimationFrame(frame); } }

/* 누르기는 pour.js가 받는다. 여기서는 그에 맞춰 줄기를 깨우고, 끝나면 뒤 그림을 새로 그린다 */
function hook() {
  if (!window.POUR) return;
  window.POUR.changed = wake;
  window.POUR.settled = () => { if (P) { paintBack(); wake(); } };
}
/* iOS는 손을 뗀 뒤의 click에서만 기울기 권한을 물을 수 있다 */
hero.addEventListener('click', askTilt);
hero.addEventListener('contextmenu', e => { if (phone) e.preventDefault(); });

/* 휴대폰 기울이기 */
let asked = false, tilted = false; // eslint-disable-line
function onTilt(e) {
  if (e.gamma == null || e.beta == null) return;
  tilted = true;
  const x = Math.max(-1, Math.min(1, e.gamma / 35)), y = Math.max(-.5, Math.min(1, e.beta / 40));
  const l = Math.hypot(x, y) || 1;
  const nx = x / Math.max(1, l), ny = y / Math.max(1, l);
  if (Math.hypot(nx - gravTo[0], ny - gravTo[1]) > .05) {
    gravTo = [nx, ny];
    for (const h of heads) h.free = true, h.v = Math.max(h.v, h.r * 1.2);
    wake();
  }
}
function askTilt() {
  if (asked || !phone) return; asked = true;
  const D = window.DeviceOrientationEvent; if (!D) return;
  if (!D.requestPermission) return;
  D.requestPermission().then(s => { if (s === 'granted') addEventListener('deviceorientation', onTilt); }).catch(() => {});
}
if (phone && window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission && !reduce) addEventListener('deviceorientation', onTilt);

function start() {
  setup(); hook();
  if (reduce) {
    for (let i = 0; i < 540; i++) step(1 / 60);
    render(); paintBack(); render();
    return;
  }
  render(); wake();
}
new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) wake(); }).observe(hero);
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
let rw = 0, rt;
addEventListener('resize', () => {
  clearTimeout(rt); rt = setTimeout(() => {
    if (hero.clientWidth !== rw) { rw = hero.clientWidth; start(); }
    else if (hero.clientHeight !== H) start();
  }, 200);
});
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); fallback(); });
Object.assign(window.HONEY, { VS, HEAD, LOOK, envImg, drawWall });
Promise.all([document.fonts.load('100px SM', '기울이면'), document.fonts.load('18px GB', '아까시'), document.fonts.load('700 18px GB', '용량'), jar.decode().catch(() => {}), envImg.decode().catch(() => {})])
  .then(() => { rw = hero.clientWidth; start(); });
})();
