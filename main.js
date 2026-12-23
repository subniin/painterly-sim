'use strict';
const $ = i => document.getElementById(i);
const S = { obj: '', paint: 1, soft: 1, size: 1, stroke: 1, line: 1, light: '#ffffff', bg: '#888888', zoom: 1, L: V.norm([-.62, .72, .62]), q: I4, w: [0, 0, 0], idle: 9, t: 0, hold: false };
let W = 1, H = 1, FB = {}, P = {}, bgTex, quad;

const matFS = PAINT + `in vec3 wp,vn,vd,vc,op;out vec4 o;void main(){Surf s=surf(wp,vn,vd,vc);o=vec4(shade(s,1.),1);}`;
const lineVS = NOISE + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float s;
uniform mat4 VP,M;uniform vec2 res;uniform vec4 k;uniform float line,zb;out float e,al;out vec3 op;
void main(){vec4 w=M*vec4(p,1);vec3 N=normalize(mat3(M)*n);vec4 a=VP*w,b=VP*(w+vec4(N*.01,0));vec2 q=(b.xy/b.w-a.xy/a.w)*res;q/=max(length(q),1e-5);
 float g=n3(p*k.z+k.w),h=n3(p*k.z*2.3+k.w*2.);float on=smoothstep(k.y,k.y+.22,g*.7+h*.3);
 float wd=k.x*on*(.25+1.5*h*h+.5*g)*min(line,1.5)*res.y/1080.;float off=fract(k.w)*24.*(h-.12)*res.y/1080.;
 al=on*min(line*1.6,1.);e=s;op=p;a.xy+=q*(off+s*(wd+.7))/res*2.*a.w;a.z-=zb*a.w;gl_Position=a;}`;
const lineFS = NOISE + `in float e,al;in vec3 op;uniform vec4 col;out vec4 o;void main(){float g=n3(op*90.);o=vec4(col.rgb,col.a*al*smoothstep(1.,.45,abs(e))*(.74+.3*g));}`;
const fsVS = `out vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const bgFS = NOISE + `in vec2 uv;uniform sampler2D T0,T2;uniform vec3 bgC,L,lightCol;uniform vec2 res;uniform vec3 gc;uniform vec4 gp;uniform float paint,stroke,soft;out vec4 o;
void main(){vec2 a=vec2(res.x/res.y,1.)/max(res.x/res.y,16./9.)*vec2(1.,16./9.);vec2 t=(uv-.5)*vec2(a.x,a.y)+.5;
 vec4 c=mix(texture(T0,t),texture(T0,t,4.2),soft*.55);float h=texture(T2,t).r;vec2 e=1.5/vec2(textureSize(T2,0));float dx=texture(T2,t+vec2(e.x,0)).r-h,dy=texture(T2,t+vec2(0,e.y)).r-h;
 vec2 q=(uv-.5)*vec2(res.x/res.y,1.);float glow=dot(q,L.xy)*.30-dot(q,q)*.34;
 float v=(c.r-.5)*.55*stroke+glow+.04;vec3 dk=bgC*bgC*vec3(.55,.52,.72),lt=mix(bgC,vec3(1),.42)*mix(vec3(1),lightCol,.5);
 vec3 p=v<0.?mix(bgC,dk,min(-v*2.1,1.)):mix(bgC,lt,min(v*1.7,1.));p*=1.+(c.g-.5)*.28*stroke*vec3(1,.1,-1);p+=dot(vec2(dx,dy),L.xy)*-.16*stroke*(1.-soft*.6);
 float gd=length((uv-gp.xy)*vec2(res.x/res.y,1.))/gp.z,gs=gd+(.5-c.r)*.9*paint*stroke,gw=mix(exp(-gd*gd*1.6),smoothstep(1.25,1.0,gs)*.18+smoothstep(.85,.62,gs)*.26+smoothstep(.5,.3,gs)*.34,paint)*gp.w;
 vec3 q0=mix(bgC*(1.+glow*.5),p,paint);o=vec4(q0+gc*gw*(.35+q0*1.3),0);}`;
// 부드러움: 붓결 방향을 찾아(tensor) 그 방향으로 길쭉하게 색을 뭉치는 비등방 Kuwahara. 배경은 빼고 물체 둘레에만 쓴다
const tensorFS = `in vec2 uv;uniform sampler2D T0;uniform vec2 e;out vec4 o;vec3 s(float x,float y){return min(texture(T0,uv+vec2(x,y)*e).rgb,1.4);}
void main(){vec3 a=s(-1.,-1.),b=s(0.,-1.),c=s(1.,-1.),d=s(-1.,0.),f=s(1.,0.),g=s(-1.,1.),h=s(0.,1.),i=s(1.,1.);vec3 x=(c+i-a-g+2.*(f-d))*.25,y=(g+i-a-c+2.*(h-b))*.25;o=vec4(dot(x,x),dot(x,y),dot(y,y),texture(T0,uv).a);}`;
const kuwaFS = `in vec2 uv;uniform sampler2D T0,T1;uniform vec2 e;uniform float soft;out vec4 o;
void main(){vec4 t=texture(T1,uv);vec4 src=texture(T0,uv);if(t.w<.004||soft<.01){o=src;return;}
 float q=sqrt((t.x-t.z)*(t.x-t.z)+4.*t.y*t.y),l1=.5*(t.x+t.z+q),l2=.5*(t.x+t.z-q);vec2 d=vec2(l1-t.x,-t.y);d=dot(d,d)>1e-10?normalize(d):vec2(0,1);float A=l1+l2>1e-7?(l1-l2)/(l1+l2):0.;
 float r=4.,a=r*(1.+A*.9),b=r/(1.+A*.9);mat2 SR=mat2(.5/a,0,0,.5/b)*mat2(d.x,-d.y,d.y,d.x);int X=int(sqrt(a*a*d.x*d.x+b*b*d.y*d.y)),Y=int(sqrt(a*a*d.y*d.y+b*b*d.x*d.x));
 vec4 m[8];vec3 v2[8];for(int k=0;k<8;k++){m[k]=vec4(0);v2[k]=vec3(0);}
 for(int j=-Y;j<=Y;j++)for(int i=-X;i<=X;i++){vec2 v=SR*vec2(i,j);if(dot(v,v)>.25)continue;vec3 c=texture(T0,uv+vec2(i,j)*e).rgb;v*=2.;float w[8];float z=.84,n=.58,sum=0.,vx=z-n*v.x*v.x,vy=z-n*v.y*v.y,p;vx=.33-3.77*v.x*v.x;vy=.33-3.77*v.y*v.y;
  p=max(0.,v.y+vx);sum+=w[0]=p*p;p=max(0.,-v.x+vy);sum+=w[2]=p*p;p=max(0.,-v.y+vx);sum+=w[4]=p*p;p=max(0.,v.x+vy);sum+=w[6]=p*p;
  v=.70710678*vec2(v.x-v.y,v.x+v.y);vx=.33-3.77*v.x*v.x;vy=.33-3.77*v.y*v.y;p=max(0.,v.y+vx);sum+=w[1]=p*p;p=max(0.,-v.x+vy);sum+=w[3]=p*p;p=max(0.,-v.y+vx);sum+=w[5]=p*p;p=max(0.,v.x+vy);sum+=w[7]=p*p;
  float g=exp(-3.125*dot(v,v))/max(sum,1e-5);for(int k=0;k<8;k++){float u=w[k]*g;m[k]+=vec4(c*u,u);v2[k]+=c*c*u;}}
 vec4 r4=vec4(0);for(int k=0;k<8;k++){if(m[k].w<=1e-6)continue;vec3 c=m[k].rgb/m[k].w,s=abs(v2[k]/m[k].w-c*c);float w=1./(1.+pow(900.*(s.r+s.g+s.b),3.5));r4+=vec4(c*w,w);}
 o=vec4(r4.w>0.?mix(src.rgb,r4.rgb/r4.w,min(soft*1.1,1.)):src.rgb,src.a);}`;
const blurFS = `in vec2 uv;uniform sampler2D T0;uniform vec2 dir;uniform float cut;out vec4 o;void main(){vec3 c=vec3(0);float w=0.,a=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec4 x=texture(T0,uv+dir*float(i));a+=g*x.a;c+=g*(cut>0.?max(x.rgb-cut,0.):x.rgb);w+=g;}o=vec4(c/w,a/w);}`;
const postFS = `in vec2 uv;uniform sampler2D T0,T1,T2;uniform vec2 res;uniform float paint;out vec4 o;void main(){vec2 e=1./res;vec3 c=texture(T0,uv).rgb;
 vec3 n=(texture(T0,uv+vec2(e.x,0)).rgb+texture(T0,uv-vec2(e.x,0)).rgb+texture(T0,uv+vec2(0,e.y)).rgb+texture(T0,uv-vec2(0,e.y)).rgb)*.25;c=max(c+clamp(c-n,-.12,.12)*.45*paint,0.);
 c+=texture(T1,uv).rgb*.9+texture(T2,uv).rgb*1.1;c=mix(c,1.-exp(-(c-.86)*1.4)*.14,step(.86,c));o=vec4(c,1);}`;

function target(w, h, mips) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); } }; }
function resize() {
  const k = Math.min(devicePixelRatio || 1, Math.sqrt(3.7e6 / (innerWidth * innerHeight))), w = Math.max(2, Math.round(innerWidth * k)), h = Math.max(2, Math.round(innerHeight * k)); if (w === W && h === H) return; W = cv.width = w; H = cv.height = h;
  for (const k in FB) FB[k].free();
  const f = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA16F, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
  gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  FB = { ms: { f, free() { gl.deleteFramebuffer(f); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); } }, main: target(W, H), kuwa: target(W, H) }; for (const [n, q] of [['t', 2], ['t2', 2], ['a', 4], ['a2', 4], ['b', 16], ['b2', 16]]) FB[n] = target(Math.ceil(W / q), Math.ceil(H / q));
}
function makeBg() { // 배경 붓질. 색은 그릴 때 입히고 여기에는 밝기와 색 치우침만 칠한다
  bgTex?.forEach(t => gl.deleteTexture(t)); const R = rng(41), out = [], idx = [];
  for (const [n, w, l, amp] of [[300, .62, .8, .5], [520, .36, .6, .62], [300, .16, .4, .6]]) for (let i = 0; i < n / S.size; i++) {
    let x = R() * 2.3 - 1.15, y = R() * 2.3 - 1.15, a = .5 + (noise([x, y, 0], 1.4, 6) - .5) * 5 + (R() - .5), c = .5 + (noise([x * 1.6, y, 3], 1.5, 1) - .5) * amp * 1.5 + (R() - .5) * .10, g = noise([x, y, 9], 1.3, 2) + (R() - .5) * .3; const sd = R() * 97, wd = w * S.size * (.6 + R() * .7), b0 = out.length / SV, tw = (R() - .5) * .3;
    for (let k = 0; k < 7; k++) { for (const s of [-1, 1]) out.push(x - Math.sin(a) * s * wd / 2 * .5625, -(y + Math.cos(a) * s * wd / 2), 1, k / 6, s, c, g, .5, 0, 0, 1, sd, i % 7 ? -1 : .5, .3, .3); if (k) { const b = b0 + k * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } x += Math.cos(a) * l * S.size / 6 * .5625; y += Math.sin(a) * l * S.size / 6; a += tw; }
  }
  bgTex = bake({ v: new Float32Array(out), i: new Uint32Array(idx) }, null, [2048, 1152], false);
}
const cur = () => OBJ[S.obj];
const progSrc = {};
function* prepare(name, size) {
  const o = OBJ[name]; for (const k in o.parts) yield* preparePart(o.parts[k], size); for (const n in o.progs || {}) if (!P[n]) { P[n] = program(...o.progs[n]); yield; }
}
function* ready(name) { yield* prepare(name, S.size); for (const k in OBJ[name].parts) { bakePart(OBJ[name].parts[k]); yield; } } // 굽기도 부품마다 나눈다
const pause = ms => new Promise(r => setTimeout(r, ms));
let job = 0;
async function slowly(gen, budget, alive) { // 한 번에 budget(ms)만 일하고 화면에 양보한다
  for (;;) { const t = performance.now(); while (performance.now() - t < budget) if (gen.next().done) return true; await pause(budget > 6 ? 0 : 12); if (!alive()) return false; }
}
function show(name) { // 텍스처는 지금 물체 것만 들고 있는다
  for (const n in OBJ) if (n !== name) for (const k in OBJ[n].parts) freeTex(OBJ[n].parts[k]);
  const o = OBJ[name]; for (const k in o.parts) bakePart(o.parts[k]); S.obj = name; S.q = o.start; S.w = [0, 0, 0]; S.idle = 9; S.light = o.light; S.bg = o.bg; S.zoom = 1; o.reset(); sync();
}
function pickNow(name) { ++job; for (const _ of prepare(name, S.size)); show(name); } // 검사용: 한 번에
async function pick(name) { const j = ++job; mark(name); if (await slowly(ready(name), 11, () => j === job)) { show(name); warm(j); } }
async function resizeBrush() { const j = ++job, n = S.obj; if (await slowly(prepare(n, S.size), 11, () => j === job)) { for (const k in OBJ[n].parts) bakePart(OBJ[n].parts[k]); makeBg(); warm(j); } }
async function warm(j) { // 놀 때 나머지 물체를 미리 준비한다
  await pause(1200); const names = Object.keys(OBJ), i = names.indexOf(S.obj); for (let k = 1; k < names.length; k++) { if (j !== job || !await slowly(prepare(names[(i + k) % names.length], S.size), 3, () => j === job)) return; }
}

// ───────── 그리기 ─────────
const persp = (f, a, n, z) => new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
let cam = {};
function camera() { const a = W / H, D = cur().dist * Math.max(1, 1.5 / a) / S.zoom, p = persp(3.4, a, .5, 60); /* 눈은 (0,0,D) */ p[14] = p[14] - D * p[10]; p[15] = D; cam = { VP: p, eye: [0, 0, D], D }; }
const proj = p => { const c = [0, 1, 3].map(i => cam.VP[i] * p[0] + cam.VP[4 + i] * p[1] + cam.VP[8 + i] * p[2] + cam.VP[12 + i]); return [(c[0] / c[2] * .5 + .5) * innerWidth, (.5 - c[1] / c[2] * .5) * innerHeight]; };
const full = () => { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const LINES = [[2.7, .40, 2.1, 3.0, 0, .9], [2.1, .45, 1.7, 7.42, 1, .95], [1.1, .47, 1.5, 12.7, 0, .75]]; // 굵기, 끊김 문턱, 노이즈 크기, 씨앗(.소수 = 벗어남), 색, 진하기
function drawLines(it, M) {
  if (S.line < .01 || S.paint < .01 || it.noLine) return;
  const eye = V.mul(Q.rot(Q.conj(it.q), V.sub(cam.eye, it.p)), 1 / it.s), n = outline(it.part, it.cut || 'all', eye); if (!n) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, lineVAO.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lineBuf, 0, n); const m = { ...cur().mat, ...it.mat };
  for (const [w, cut, f, sd, c, al] of LINES) { P.line({ VP: cam.VP, M, zb: it.zb || .004, res: [W, H], k: [w * (1 - .34 * S.soft), cut + .09 * S.soft, f, sd], line: S.line * S.paint, col: [...V.mix(c ? m.line2 : m.line, c ? [1, 1, 1] : m.shadow, c ? 0 : .22 * S.soft), al * (1 - .30 * S.soft)] }); gl.bindVertexArray(lineVAO.a); gl.drawArrays(gl.TRIANGLES, 0, n / 7); if (it.edges) { gl.bindVertexArray(it.edges.a); gl.drawArrays(gl.TRIANGLES, 0, it.edges.n); } }
}
let lineVAO;
const common = it => { const m = { ...cur().mat, ...it.mat }, T = (it.tex || it.part).tex; return { VP: cam.VP, M: it.M, eye: cam.eye, L: S.L, lightCol: hex(S.light), bgC: hex(S.bg), shadowT: m.shadow, deepT: m.deep, bounceC: m.bounce, spec: m.spec ?? 1, bump: (m.bump ?? .62) * (1 - .45 * S.soft), soft: S.soft, morph: it.part.live ? 1 : 0, paint: S.paint, stroke: S.stroke, T0: T?.[0], T1: T?.[1], T2: T?.[2] }; };
const mesh = it => { const c = it.part.cuts[it.cut || 'all']; gl.bindVertexArray(c.vao.a); gl.drawElements(gl.TRIANGLES, c.vao.n, gl.UNSIGNED_INT, 0); };
function resolve() { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, FB.main.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms.f); }
function render() {
  resize(); camera(); const o = cur(), items = o.items(S.q);
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms.f); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  const g = o.glow?.() || { p: [0, 0, 0], c: [0, 0, 0], r: 1, k: 0 }, gp = proj(g.p);
  P.bg({ gc: g.c, gp: [gp[0] / innerWidth, 1 - gp[1] / innerHeight, g.r * S.zoom, g.k], T0: bgTex[0], T2: bgTex[2], bgC: hex(S.bg), L: S.L, lightCol: hex(S.light), res: [W, H], paint: S.paint, stroke: S.stroke, soft: S.soft }); full();
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  for (const it of items) { it.s ??= 1; it.M = model(it.p, it.q, it.s); if (it.sy) for (const k of [4, 5, 6]) it.M[k] *= it.sy; if (it.late) continue; if (it.flip === 1) gl.cullFace(gl.FRONT); if (it.flip === 2) gl.disable(gl.CULL_FACE); if (it.a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); P[it.prog || 'mat']({ ...common(it), flip: it.flip || 0, ...it.u }); mesh(it); gl.cullFace(gl.BACK); gl.enable(gl.CULL_FACE); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
  gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  for (const it of items) if (!it.late) drawLines(it, it.M);
  o.late?.(items);
  gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); resolve();
  const pass = (to, T0, dir, cut = 0) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); P.blur({ T0, dir, cut }); full(); }, { a, a2, b, b2, main } = FB;
  const draw = (to, prog, u) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); P[prog](u); full(); }, { t, t2, kuwa } = FB, sf = S.soft * S.paint, px = Math.max(1, H / 1080); let img = main.t;
  if (sf > .01) { draw(t, 'tensor', { T0: main.t, e: [px / W, px / H] }); pass(t2, t.t, [.5 / t.w, 0]); pass(t, t2.t, [0, .5 / t.h]); draw(kuwa, 'kuwa', { T0: main.t, T1: t.t, e: [px / W, px / H], soft: sf }); img = kuwa.t; }
  pass(a, main.t, [1.5 / a.w, 0], 1.12); pass(a2, a.t, [0, 1.2 / a.h]); pass(b, a2.t, [1.2 / b.w, 0]); pass(b2, b.t, [0, 1.2 / b.h]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); P.post({ T0: img, T1: a2.t, T2: b2.t, res: [W, H], paint: S.paint * (1 - .5 * S.soft) }); full();
}

// 물감 알갱이: 눈, 비, 김, 물방울. 하나하나가 짧은 붓 터치다. [위치3, 길이, 너비, 각도, 색3, 진하기, 씨앗]
const dabVS = `layout(location=0)in vec3 p;layout(location=1)in vec4 q;layout(location=2)in vec4 c;layout(location=3)in vec2 k;uniform mat4 VP;out vec2 uv;out vec4 vc;out float sd;
void main(){float a=q.z;vec2 v=vec2(k.x*q.x,k.y*q.y);vec4 w=VP*vec4(p,1);w.xy+=vec2(VP[0][0]*(v.x*cos(a)-v.y*sin(a)),VP[1][1]*(v.x*sin(a)+v.y*cos(a)));uv=k;vc=c;sd=q.w;gl_Position=w;}`;
const dabFS = NOISE + `in vec2 uv;in vec4 vc;in float sd;uniform float paint;out vec4 o;void main(){float h=n2(vec2(uv.y*3.+sd*9.,uv.x*1.3+sd*5.));float r=length(uv);if(sd>=0.)r+=(h-.5)*.9*paint*smoothstep(.1,.8,r);float a=smoothstep(1.,mix(.25,.62,paint),r)*vc.a;if(a<.003)discard;o=vec4(vc.rgb*(1.+(h-.5)*.16*paint),a);}`;
let dabV, dabA = new Float32Array(900 * 6 * 13);
function dabs(list, add) { // list: {p, l, w, a, c, o, s}. 뒤에서 앞으로 그린다
  if (!list.length) return; dabV ||= vao(dabA.byteLength, [3, 4, 4, 2], null, gl.DYNAMIC_DRAW); P.dab ||= program(dabVS, dabFS); let n = 0; list.sort((a, b) => a.p[2] - b.p[2]);
  for (const d of list) { if (n > 899) break; const h = [...d.p, d.l, d.w, d.a || 0, d.s ?? 0, ...d.c, d.o]; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach((k, i) => { const at = (n * 6 + i) * 13; dabA.set(h, at); dabA[at + 11] = k[0]; dabA[at + 12] = k[1]; }); n++; }
  gl.bindBuffer(gl.ARRAY_BUFFER, dabV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dabA, 0, n * 78); gl.blendFunc(gl.SRC_ALPHA, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); P.dab({ VP: cam.VP, paint: S.paint }); gl.bindVertexArray(dabV.a); gl.drawArrays(gl.TRIANGLES, 0, n * 6); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}
// 유리: 뒷면, 지금까지 그린 장면을 굴절시킨 앞면, 선 순서로 그린다
function glassPass(it, l, brine) {
  const u = { ...common(it), lvl: [...l.n, l.d * it.s + V.dot(l.n, it.p)], res: [W, H], brine };
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); P.glass({ ...u, back: 1, T3: bgTex[0] }); mesh(it); gl.cullFace(gl.BACK); resolve();
  gl.disable(gl.BLEND); gl.depthMask(true); P.glass({ ...u, back: 0, T3: FB.main.t }); mesh(it); gl.depthMask(false); gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); drawLines(it, it.M);
}

// ───────── 움직임 ─────────
function step(dt) {
  S.t += dt; S.idle += dt; const o = cur(), a = V.len(S.w);
  if (!drag) {
    if (a > .002) S.q = Q.norm(Q.mul(Q.axis(S.w, a * dt), S.q)); S.w = V.mul(S.w, Math.exp(-dt * 1.5));
    const k = sstep(o.wait || 2.5, (o.wait || 2.5) + 2, S.idle); // 가만두면 천천히 바로 서며 다시 돈다
    if (k) { S.q = Q.norm(Q.mul(Q.axis(Y, o.spin * k * dt), S.q)); const up = Q.rot(S.q, Y), goal = V.norm(o.lean?.(S.t) || [0, Math.cos(.24), Math.sin(.24)]); S.q = Q.norm(Q.mul(Q.slerp(I4, Q.between(up, goal), 1 - Math.exp(-dt * .9 * k)), S.q)); }
  }
  o.step(dt);
}
let last = 0;
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; if (S.hold) return; step(dt); render(); }

// ───────── 손 ─────────
let drag = null, sunT;
const showSun = () => { const s = $('sun'), r = Math.min(innerWidth, innerHeight) * .40; s.style.transform = `translate(${innerWidth / 2 + S.L[0] * r}px,${innerHeight / 2 - S.L[1] * r}px) scale(${.75 + S.L[2] * .35})`; s.style.setProperty('--c', S.light); s.classList.add('on'); clearTimeout(sunT); sunT = setTimeout(() => s.classList.remove('on'), 700); };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (e.button !== 0 && e.button !== 2) return; cv.setPointerCapture(e.pointerId); drag = { b: e.button, x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 }; S.w = [0, 0, 0]; cv.classList.add('grab'); if (e.button === 2) showSun(); });
cv.addEventListener('pointermove', e => {
  if (!drag) return cur().hover?.(e.clientX, e.clientY, e.movementX, e.movementY);
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(.004, (e.timeStamp - drag.t) / 1000); drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; drag.far += Math.hypot(dx, dy); if (!dx && !dy) return;
  if (drag.b === 0) { if (drag.far < 5) return; S.idle = 0; const k = 3.4 / Math.min(innerHeight, innerWidth), a = Math.hypot(dx, dy) * k; S.q = Q.norm(Q.mul(Q.axis([dy, dx, 0], a), S.q)); S.w = V.mix(S.w, [dy * k / dt, dx * k / dt, 0], .4); const m = V.len(S.w); if (m > 9) S.w = V.mul(S.w, 9 / m); }
  else { const k = 3 / Math.min(innerHeight, innerWidth), l = Q.rot(Q.axis([dy, dx, 0], Math.hypot(dx, dy) * k), S.L); if (l[2] < -.35) { const r = Math.hypot(l[0], l[1]) || 1, m = Math.sqrt(1 - .35 ** 2) / r; l[0] *= m; l[1] *= m; l[2] = -.35; } S.L = V.norm(l); showSun(); }
});
const up = e => { if (!drag) return; const d = drag; drag = null; cv.classList.remove('grab'); if (e.type === 'pointerup' && e.timeStamp - d.t > 80) S.w = [0, 0, 0]; if (e.type === 'pointerup' && d.b === 0 && d.far < 5) { S.w = [0, 0, 0]; react(); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); S.zoom = clamp(S.zoom * Math.exp(-e.deltaY * .0012), .5, 3.2); }, { passive: false });
function react() { cur().react(); sync(); }

// ───────── 조절판 ─────────
const objB = {};
const mark = n => { for (const k in objB) objB[k].setAttribute('aria-pressed', k === n); };
function sync() { for (const k of ['paint', 'soft', 'size', 'stroke', 'line', 'light', 'bg']) $(k).value = S[k]; mark(S.obj); $('act').textContent = cur().act; }
const toggle = v => { $('panel').hidden = !v; $('show').hidden = v; };
function savePNG() { render(); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `그림-${cur().name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); }
function boot() {
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('이 브라우저에서는 WebGL2를 쓸 수 없습니다. Chrome이나 Edge 최신판으로 열어 주세요.');
  quad = gl.createVertexArray(); lineVAO = vao(lineBuf.byteLength, [3, 3, 1], null, gl.DYNAMIC_DRAW);
  P = { mat: program(sceneVS, matFS), line: program(lineVS, lineFS), bg: program(fsVS, bgFS), blur: program(fsVS, blurFS), post: program(fsVS, postFS), tensor: program(fsVS, tensorFS), kuwa: program(fsVS, kuwaFS) };
  for (const k in OBJ) { const b = objB[k] = document.createElement('button'); b.innerHTML = `<i style="background-position:${Object.keys(OBJ).indexOf(k) / (Object.keys(OBJ).length - 1 || 1) * 100}% 0"></i>${OBJ[k].name}`; b.onclick = () => pick(k); $('objs').append(b); }
  for (const k of ['paint', 'soft', 'stroke', 'line']) $(k).oninput = e => S[k] = +e.target.value; for (const k of ['light', 'bg']) $(k).oninput = e => S[k] = e.target.value;
  let tm; $('size').oninput = e => { S.size = +e.target.value; clearTimeout(tm); tm = setTimeout(resizeBrush, 120); };
  $('act').onclick = react; $('png').onclick = savePNG; $('hide').onclick = () => toggle(false); $('show').onclick = () => toggle(true);
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey) toggle($('panel').hidden); });
  cv.addEventListener('webglcontextlost', () => location.reload());
  makeBg(); pickNow('lemon'); warm(job); requestAnimationFrame(loop);
}
try { boot(); } catch (e) { $('err').hidden = false; $('err').textContent = e.message; $('panel').hidden = true; console.error(e); }
