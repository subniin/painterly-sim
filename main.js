'use strict';
const $ = i => document.getElementById(i);
const S = { obj: 'lemon', paint: 1, size: 1, stroke: 1, line: 1, light: '#ffffff', bg: '#888888', zoom: 1, L: V.norm([-.62, .72, .62]), q: I4, w: [0, 0, 0], idle: 9, t: 0, hold: false };
let W = 1, H = 1, FB = {}, P = {}, bgTex, quad;

const sceneVS = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 d;layout(location=3)in vec3 c;
uniform mat4 VP,M;out vec3 wp,vn,vd,vc,op;void main(){vec4 w=M*vec4(p,1);wp=w.xyz;vn=n;vd=d;vc=c;op=p;gl_Position=VP*w;}`;
// 그림 속 빛: 터치마다 하나뿐인 법선으로 밝기를 정하고 몇 단계로 끊는다. 단계마다 색상이 다르다.
const PAINT = NOISE + `
uniform mat4 M;uniform vec3 eye,L,lightCol,shadowT,deepT,bounceC,bgC;uniform float paint,stroke,spec;uniform samplerCube T0,T1,T2;
struct Surf{vec3 a,N,Ng,V;float h,g,r,one;};
Surf surf(vec3 wp,vec3 vn,vec3 vd,vec3 vc){
 Surf s;mat3 R=mat3(M);float sc=length(R[0]);R/=sc;s.V=normalize(eye-wp);s.Ng=normalize(R*vn);
 vec4 t0=texture(T0,vd),t1=texture(T1,vd),t2=texture(T2,vd);
 vec3 ns=t1.xyz*2.-1.;s.one=smoothstep(.90,.985,length(ns));ns=normalize(ns);vec3 g=normalize(vn);
 // 붓털 결의 도드라짐(표면 좌표에서 계산해 물체와 함께 돈다)
 vec3 d=normalize(vd),e1=normalize(cross(abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0),d)),e2=cross(d,e1);float e=1.6/float(textureSize(T2,0).x);
 float hx=texture(T2,d+e1*e*2.).r-texture(T2,d-e1*e*2.).r,hy=texture(T2,d+e2*e*2.).r-texture(T2,d-e2*e*2.).r;
 vec3 b=-(e1*hx+e2*hy);b-=g*dot(b,g);
 float k=paint*stroke;
 s.N=normalize(R*normalize(mix(g,ns,min(k,1.25))+b*.62*k));
 s.a=mix(vc,mix(vc,t0.rgb,min(1.,.35+stroke*.65)),paint);s.h=mix(.5,t2.r,min(k,1.5));s.g=t2.g;s.r=mix(.5,t2.b,k);return s;}
vec3 shade(Surf s,float ao){
 float nl=dot(s.N,L),nv=max(dot(s.N,s.V),0.),gv=max(dot(s.Ng,s.V),0.);
 // 평범한 3D
 vec3 Hf=normalize(L+s.V);vec3 plain=s.a*(.30+.80*max(dot(s.Ng,L),0.)*lightCol)*ao+lightCol*spec*.55*pow(max(dot(s.Ng,Hf),0.),46.);
 // 그림
 float d=nl*.5+.5+(s.h-.5)*.16+(s.r-.5)*.10;d*=mix(1.,ao,.6);
 vec3 a=s.a,lum=vec3(dot(a,vec3(.3,.6,.1)));
 vec3 deep=a*deepT,sh=a*shadowT,mid=mix(lum,a,1.12)*vec3(.90,.84,.82),lit=a*mix(vec3(1),lightCol,.75)*1.07,hi=mix(lit,lightCol*1.06,.40);
 vec3 c=mix(deep,sh,smoothstep(.20,.29,d));c=mix(c,mid,smoothstep(.43,.50,d));c=mix(c,lit,smoothstep(.62,.70,d));c=mix(c,hi,smoothstep(.875,.94,d));
 // 그늘 쪽으로 돌아 들어오는 차가운 반사광
 vec3 B=normalize(-L*vec3(1,.75,.2)+s.V*.15);float rb=smoothstep(.30,.62,dot(s.N,B)+(s.h-.5)*.3)*smoothstep(.52,.42,gv*.6+nv*.4+(s.r-.5)*.24);
 c=mix(c,bounceC*(.62+.34*lum),rb*.72);
 // 빛 받는 쪽 가장자리의 얇은 빛
 c+=lightCol*a*.22*smoothstep(.45,.2,gv)*smoothstep(.2,.6,nl);
 // 터치 모양으로 끊긴 반짝임
 float sp=dot(s.N,Hf)+(s.h-.5)*.035;c=mix(c,lightCol*1.10,spec*smoothstep(.962,.978,sp)*smoothstep(.35,.7,s.g+.2)*.85*s.one);
 return mix(plain,c,paint);}
`;
const matFS = PAINT + `in vec3 wp,vn,vd,vc,op;out vec4 o;void main(){Surf s=surf(wp,vn,vd,vc);o=vec4(shade(s,1.),1);}`;
const lineVS = NOISE + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float s;
uniform mat4 VP,M;uniform vec2 res;uniform vec4 k;uniform float line;out float e,al;out vec3 op;
void main(){vec4 w=M*vec4(p,1);vec3 N=normalize(mat3(M)*n);vec4 a=VP*w,b=VP*(w+vec4(N*.01,0));vec2 q=(b.xy/b.w-a.xy/a.w)*res;q/=max(length(q),1e-5);
 float g=n3(p*k.z+k.w),h=n3(p*k.z*2.3+k.w*2.);float on=smoothstep(k.y,k.y+.22,g*.7+h*.3);
 float wd=k.x*on*(.25+1.5*h*h+.5*g)*min(line,1.5)*res.y/1080.;float off=fract(k.w)*24.*(h-.12)*res.y/1080.;
 al=on*min(line*1.6,1.);e=s;op=p;a.xy+=q*(off+s*(wd+.7))/res*2.*a.w;a.z-=.004*a.w;gl_Position=a;if(line<.01||on<.01)gl_Position=vec4(2,2,2,1);}`;
const lineFS = NOISE + `in float e,al;in vec3 op;uniform vec4 col;out vec4 o;void main(){float g=n3(op*90.);o=vec4(col.rgb,col.a*al*smoothstep(1.,.45,abs(e))*(.74+.3*g));}`;
const fsVS = `out vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const bgFS = NOISE + `in vec2 uv;uniform sampler2D T0,T2;uniform vec3 bgC,L,lightCol;uniform vec2 res;uniform float paint,stroke;out vec4 o;
void main(){vec2 a=res/max(res.x,res.y*16./9.);a=vec2(res.x/res.y,1.)/max(res.x/res.y,16./9.)*vec2(1.,16./9.);vec2 t=(uv-.5)*vec2(a.x,a.y)+.5;
 vec4 c=texture(T0,t);float h=texture(T2,t).r;vec2 e=1.5/vec2(textureSize(T2,0));float dx=texture(T2,t+vec2(e.x,0)).r-h,dy=texture(T2,t+vec2(0,e.y)).r-h;
 vec2 q=(uv-.5)*vec2(res.x/res.y,1.);float glow=dot(q,L.xy)*.30-dot(q,q)*.34;
 float v=(c.r-.5)*.55*stroke+glow+.04;vec3 dk=bgC*bgC*vec3(.55,.52,.72),lt=mix(bgC,vec3(1),.42)*mix(vec3(1),lightCol,.5);
 vec3 p=v<0.?mix(bgC,dk,min(-v*2.1,1.)):mix(bgC,lt,min(v*1.7,1.));p*=1.+(c.g-.5)*.28*stroke*vec3(1,.1,-1);p+=dot(vec2(dx,dy),L.xy)*-.16*stroke;
 o=vec4(mix(bgC*(1.+glow*.5),p,paint),1);}`;
const blurFS = `in vec2 uv;uniform sampler2D T0;uniform vec2 dir;uniform float cut;out vec4 o;void main(){vec3 c=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 x=texture(T0,uv+dir*float(i)).rgb;c+=g*(cut>0.?max(x-cut,0.):x);w+=g;}o=vec4(c/w,1);}`;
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
  FB = { ms: { f, free() { gl.deleteFramebuffer(f); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); } }, main: target(W, H) }; for (const [n, q] of [['a', 4], ['a2', 4], ['b', 16], ['b2', 16]]) FB[n] = target(Math.ceil(W / q), Math.ceil(H / q));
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
function rebuild(all) { const o = cur(); for (const k in o.parts) if (all || !o.parts[k].tex) buildPart(o.parts[k], S.size); if (all || !bgTex) makeBg(); }
function pick(name) { // 텍스처는 지금 물체 것만 들고 있는다
  if (cur().parts && name !== S.obj) for (const k in cur().parts) { const p = cur().parts[k]; p.tex?.forEach(t => gl.deleteTexture(t)); p.tex = null; }
  S.obj = name; const o = cur(); o.reset(); S.q = o.start; S.w = [0, 0, 0]; S.idle = 9; S.light = o.light; S.bg = o.bg; S.zoom = 1; rebuild(); sync();
}

// ───────── 그리기 ─────────
const persp = (f, a, n, z) => new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);
let cam = {};
function camera() { const a = W / H, D = cur().dist * Math.max(1, 1.5 / a) / S.zoom, p = persp(3.4, a, .5, 60); /* 눈은 (0,0,D) */ p[14] = p[14] - D * p[10]; p[15] = D; cam = { VP: p, eye: [0, 0, D], D }; }
const full = u => { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const LINES = [[2.7, .40, 2.1, 3.0, 0, .9], [2.1, .45, 1.7, 7.42, 1, .95], [1.1, .47, 1.5, 12.7, 0, .75]]; // 굵기, 끊김 문턱, 노이즈 크기, 씨앗(.소수 = 벗어남), 색, 진하기
function drawLines(it, M) {
  if (S.line < .01 || S.paint < .01 || it.noLine) return;
  const eye = V.mul(Q.rot(Q.conj(it.q), V.sub(cam.eye, it.p)), 1 / it.s), n = outline(it.part, it.cut || 'all', eye); if (!n) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, lineVAO.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lineBuf, 0, n); const m = { ...cur().mat, ...it.mat };
  for (const [w, cut, f, sd, c, al] of LINES) { P.line({ VP: cam.VP, M, res: [W, H], k: [w, cut, f, sd], line: S.line * S.paint, col: [...(c ? m.line2 : m.line), al] }); gl.bindVertexArray(lineVAO.a); gl.drawArrays(gl.TRIANGLES, 0, n / 7); }
}
let lineVAO;
const common = it => { const m = { ...cur().mat, ...it.mat }; return { VP: cam.VP, M: it.M, eye: cam.eye, L: S.L, lightCol: hex(S.light), bgC: hex(S.bg), shadowT: m.shadow, deepT: m.deep, bounceC: m.bounce, spec: m.spec ?? 1, paint: S.paint, stroke: S.stroke, T0: it.part.tex?.[0], T1: it.part.tex?.[1], T2: it.part.tex?.[2] }; };
const mesh = it => { const c = it.part.cuts[it.cut || 'all']; gl.bindVertexArray(c.vao.a); gl.drawElements(gl.TRIANGLES, c.vao.n, gl.UNSIGNED_INT, 0); };
function resolve() { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, FB.main.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms.f); }
function render() {
  resize(); camera(); const o = cur(), items = o.items(S.q);
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB.ms.f); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  P.bg({ T0: bgTex[0], T2: bgTex[2], bgC: hex(S.bg), L: S.L, lightCol: hex(S.light), res: [W, H], paint: S.paint, stroke: S.stroke }); full();
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  for (const it of items) { it.s ??= 1; it.M = model(it.p, it.q, it.s); if (it.late) continue; P[it.prog || 'mat']({ ...common(it), ...it.u }); mesh(it); }
  gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  for (const it of items) if (!it.late) drawLines(it, it.M);
  o.late?.(items);
  gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); resolve();
  const pass = (to, T0, dir, cut = 0) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); P.blur({ T0, dir, cut }); full(); }, { a, a2, b, b2, main } = FB;
  pass(a, main.t, [1.5 / a.w, 0], 1.12); pass(a2, a.t, [0, 1.2 / a.h]); pass(b, a2.t, [1.2 / b.w, 0]); pass(b2, b.t, [0, 1.2 / b.h]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); P.post({ T0: main.t, T1: a2.t, T2: b2.t, res: [W, H], paint: S.paint }); full();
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
function sync() { for (const k of ['paint', 'size', 'stroke', 'line', 'light', 'bg']) $(k).value = S[k]; for (const k in objB) objB[k].setAttribute('aria-pressed', k === S.obj); $('act').textContent = cur().act; }
const toggle = v => { $('panel').hidden = !v; $('show').hidden = v; };
function savePNG() { render(); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `그림-${cur().name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); }
function boot() {
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('이 브라우저에서는 WebGL2를 쓸 수 없습니다. Chrome이나 Edge 최신판으로 열어 주세요.');
  quad = gl.createVertexArray(); lineVAO = vao(lineBuf.byteLength, [3, 3, 1], null, gl.DYNAMIC_DRAW);
  P = { mat: program(sceneVS, matFS), line: program(lineVS, lineFS), bg: program(fsVS, bgFS), blur: program(fsVS, blurFS), post: program(fsVS, postFS) }; for (const k in OBJ) for (const n in OBJ[k].progs || {}) P[n] = program(...OBJ[k].progs[n]);
  for (const k in OBJ) { const b = objB[k] = document.createElement('button'); b.textContent = OBJ[k].name; b.onclick = () => pick(k); $('objs').append(b); }
  for (const k of ['paint', 'stroke', 'line']) $(k).oninput = e => S[k] = +e.target.value; for (const k of ['light', 'bg']) $(k).oninput = e => S[k] = e.target.value;
  let tm; $('size').oninput = e => { S.size = +e.target.value; clearTimeout(tm); tm = setTimeout(() => rebuild(true), 120); };
  $('act').onclick = react; $('png').onclick = savePNG; $('hide').onclick = () => toggle(false); $('show').onclick = () => toggle(true);
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey) toggle($('panel').hidden); });
  cv.addEventListener('webglcontextlost', () => location.reload());
  pick('lemon'); requestAnimationFrame(loop);
}
try { boot(); } catch (e) { $('err').hidden = false; $('err').textContent = e.message; $('panel').hidden = true; console.error(e); }
