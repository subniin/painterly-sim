'use strict';
// ───────── 수학 ─────────
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const Q = { // [x,y,z,w]
  axis: (a, r) => { const s = Math.sin(r / 2); a = V.norm(a); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(r / 2)]; },
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  conj: q => [-q[0], -q[1], -q[2], q[3]],
  norm: q => { const l = Math.hypot(...q); return q.map(x => x / l); },
  rot: (q, v) => { const u = [q[0], q[1], q[2]], t = V.mul(V.cross(u, v), 2); return V.add(V.mad(v, t, q[3]), V.cross(u, t)); },
  slerp: (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; return Q.norm(a.map((x, i) => x * (1 - t) + b[i] * s * t)); },
  between: (a, b) => { const c = V.cross(a, b), w = 1 + V.dot(a, b); return w < 1e-5 ? [1, 0, 0, 0] : Q.norm([...c, w]); },
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const model = (p, q, s = 1) => { // 열 우선 4x4
  const x = Q.rot(q, [s, 0, 0]), y = Q.rot(q, [0, s, 0]), z = Q.rot(q, [0, 0, s]);
  return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...p, 1]);
};
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(p, f = 1, s = 0) { // 값 노이즈 0~1
  const x = p[0] * f + s * 17.3, y = p[1] * f - s * 9.1, z = p[2] * f + s * 4.7, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w), h = hash3;
  return lerp(lerp(lerp(h(i, j, k), h(i + 1, j, k), a), lerp(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), lerp(lerp(h(i, j, k + 1), h(i + 1, j, k + 1), a), lerp(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c);
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

// ───────── 표면: 단위 구의 방향 d를 물체 표면의 점으로 보내는 함수 map 하나로 모든 부품을 만든다.
// 그래서 붓자국을 큐브맵에 칠할 수 있고, 극점이나 이음매가 없다.
const FACE = [(s, t) => [1, -t, -s], (s, t) => [-1, -t, s], (s, t) => [s, 1, t], (s, t) => [s, -1, -t], (s, t) => [s, -t, 1], (s, t) => [-s, -t, -1]];
const FMAT = FACE.map(f => { const w = f(0, 0), x = V.sub(f(1, 0), w), y = V.sub(f(0, 1), w); return new Float32Array([x[0], y[0], w[0], x[1], y[1], w[1], x[2], y[2], w[2]]); });
function frame(map, d) { // 점, 법선, 매개변수 공간의 두 축과 그 미분
  const e1 = V.norm(Math.abs(d[1]) < .9 ? V.cross([0, 1, 0], d) : V.cross([1, 0, 0], d)), e2 = V.cross(d, e1), h = .004, p = map(d);
  const a = V.mul(V.sub(map(V.norm(V.mad(d, e1, h))), p), 1 / h), b = V.mul(V.sub(map(V.norm(V.mad(d, e2, h))), p), 1 / h);
  return { p, n: V.norm(V.cross(a, b)), e1, e2, a, b };
}
function walk(f, d, v) { // 표면에서 v만큼 간 곳의 방향
  const aa = V.dot(f.a, f.a), bb = V.dot(f.b, f.b), ab = V.dot(f.a, f.b), va = V.dot(v, f.a), vb = V.dot(v, f.b), D = aa * bb - ab * ab + 1e-9;
  let x = (va * bb - vb * ab) / D, y = (vb * aa - va * ab) / D; const m = Math.hypot(x, y); if (m > .5) { x *= .5 / m; y *= .5 / m; }
  return V.norm(V.add(V.mad(d, f.e1, x), V.mul(f.e2, y)));
}
function* buildMesh(part) {
  const n = part.grid || 48, vs = [], idx = [], pos = [], nor = [];
  for (let f = 0; f < 6; f++) {
    const base = pos.length;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const s = Math.tan((i / n * 2 - 1) * Math.PI / 4), t = Math.tan((j / n * 2 - 1) * Math.PI / 4), d = V.norm(FACE[f](s, t)), r = frame(part.map, d);
      pos.push(r.p); nor.push(r.n); vs.push(...r.p, ...r.n, ...d, ...part.color(r.p, r.n, d));
    }
    yield;
    const ccw = V.dot(V.cross(V.sub(FACE[f](1, 0), FACE[f](0, 0)), V.sub(FACE[f](0, 1), FACE[f](0, 0))), FACE[f](0, 0)) > 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = base + j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1;
      ccw ? idx.push(a, b, e, a, e, c) : idx.push(a, e, b, a, c, e);
    }
  }
  return { vs: new Float32Array(vs), idx: new Uint32Array(idx), pos, nor };
}
function refresh(p) { // 움직이는 부품: live()로 모든 점과 법선을 다시 셈해 올린다. 붓자국은 처음 모양에 칠한 것이 그대로 따라온다
  const m = p.mesh, vs = m.vs, B = m.base, h = .01;
  if (p.warp && !m.tan) m.tan = m.pos.map((_, i) => { const k = i * 12, a = [B[k], B[k + 1], B[k + 2]], n = [B[k + 3], B[k + 4], B[k + 5]], e = V.norm(Math.abs(n[1]) < .9 ? V.cross(Y, n) : V.cross(X, n)); return [a, V.mad(a, e, h), V.mad(a, V.cross(n, e), h)]; });
  for (let i = 0; i < m.pos.length; i++) {
    const k = i * 12; let f; if (p.warp) { const [a, e, g] = m.tan[i], q = p.warp(a); f = { p: q, n: V.norm(V.cross(V.sub(p.warp(e), q), V.sub(p.warp(g), q))) }; } // 처음 모양을 휘기만 할 때는 이쪽이 훨씬 싸다
    else f = frame(p.live, [vs[k + 6], vs[k + 7], vs[k + 8]]);
    m.pos[i] = f.p; m.nor[i] = f.n; for (let j = 0; j < 3; j++) { vs[k + j] = f.p[j]; vs[k + 3 + j] = f.n[j]; } }
  gl.bindBuffer(gl.ARRAY_BUFFER, p.cuts.all.vao.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vs);
}

// ───────── 붓 터치 만들기 (CPU) ─────────
// 정점: 방향3, uv2, 색3, 터치의 법선3, 씨앗, 윤기, 마른 정도, 높이
const SV = 15;
function* makeStrokes(part, mesh, size, seed = 7) {
  const R = rng(seed), out = [], idx = [], I = mesh.idx, pos = mesh.base ? Array.from({ length: mesh.pos.length }, (_, i) => mesh.base.subarray(i * 12, i * 12 + 3)) : mesh.pos;
  const cum = new Float64Array(I.length / 3); let A = 0;
  for (let t = 0; t < cum.length; t++) { const a = pos[I[t * 3]], b = pos[I[t * 3 + 1]], c = pos[I[t * 3 + 2]]; A += V.len(V.cross(V.sub(b, a), V.sub(c, a))) / 2; cum[t] = A; }
  const pick = () => { // 넓이에 고르게
    const x = R() * A; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = lo + hi >> 1; cum[m] < x ? lo = m + 1 : hi = m; }
    let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const g = i => { const k = I[lo * 3 + i] * 12; return [mesh.vs[k + 6], mesh.vs[k + 7], mesh.vs[k + 8]]; }, a = g(0), b = g(1), c = g(2);
    return V.norm(V.add(V.mad(V.mul(a, 1 - u - v), b, u), V.mul(c, v)));
  };
  const ribbon = (dirs, width, col, n, o = {}) => {
    const m = dirs.length, base = out.length / SV, seed = R() * 97;
    for (let i = 0; i < m; i++) {
      const f = frame(part.map, dirs[i]), q0 = part.map(dirs[Math.max(0, i - 1)]), q1 = part.map(dirs[Math.min(m - 1, i + 1)]);
      const side = V.norm(V.cross(f.n, V.sub(q1, q0))), w = typeof width === 'function' ? width(i / (m - 1)) : width;
      for (const s of [-1, 1]) out.push(...walk(f, dirs[i], V.mul(side, s * w / 2)), i / (m - 1), s, ...col, ...(n || f.n), seed, o.gloss ?? .5, o.dry ?? .5, o.h ?? .5);
      if (i) { const b = base + i * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); }
    }
  };
  const go = (d, t, len, k, curve) => { // d에서 t 방향으로 걸어간 길
    const dirs = [d]; for (let i = 0; i < k; i++) { const f = frame(part.map, d); t = V.norm(V.sub(t, V.mul(f.n, V.dot(t, f.n)))); d = walk(f, d, V.mul(t, len / k)); t = V.norm(V.mad(t, V.cross(f.n, t), curve / k)); dirs.push(d); } return dirs;
  };
  for (const L of part.layers) {
    const w = L.w * size, l = L.l * size, N = Math.min(9000, Math.round(L.cover * A / (w * l)));
    for (let i = 0; i < N; i++) {
      if (i % 12 === 0) yield;
      const d = pick(), f = frame(part.map, d); if (L.where && R() > L.where(f.p, f.n, d)) continue;
      let t = part.flow(f.p, f.n, d); t = V.norm(V.sub(t, V.mul(f.n, V.dot(t, f.n))));
      const a = (R() - .5) * 2 * (L.turn ?? .5) + (noise(f.p, 1.7, 3) - .5) * (L.sway ?? 1.6), b = V.cross(f.n, t); t = V.add(V.mul(t, Math.cos(a)), V.mul(b, Math.sin(a)));
      const len = l * (.6 + R() * .8), wd = w * (.6 + R() * .8), path = go(d, t, len, L.k || 6, (R() - .5) * (L.curve ?? .9)), mid = path[path.length >> 1], fm = frame(part.map, mid);
      // 터치 하나는 법선 하나. 표면에 붙은 노이즈로 흔들어 큰 빛 조각이 들쭉날쭉해진다
      const amp = L.amp ?? .5, nz = s => (noise(fm.p, L.freq ?? 2.3, s) - .5) * 2 * amp + (R() - .5) * (L.jit ?? .16), nn = V.norm(V.add(fm.n, [nz(11), nz(12), nz(13)]));
      let c = L.color ? L.color(fm.p, fm.n, mid, R) : part.color(fm.p, fm.n, mid, R);
      const v = 1 + (R() - .5) * (L.val ?? .16), h = (R() - .5) * (L.hue ?? .07); c = [c[0] * v + h, c[1] * v, c[2] * v - h];
      const taper = L.taper; ribbon(path, taper ? u => wd * Math.sin(Math.PI * clamp(u * .94 + .03)) : wd, c, nn, { gloss: L.gloss ?? part.gloss ?? .5, dry: L.dry ?? .5, h: L.h ?? .5 });
    }
  }
  part.extra?.({ ribbon, go, R, size, frame: d => frame(part.map, d) });
  return { v: new Float32Array(out), i: new Uint32Array(idx) };
}

// ───────── WebGL ─────────
let gl;
const cv = document.getElementById('c');
function program(vs, fs) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;precision highp samplerCube;\n' + s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o);
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
  let unit; const T = { [gl.FLOAT]: (l, v) => gl.uniform1f(l, v), [gl.INT]: (l, v) => gl.uniform1i(l, v), [gl.FLOAT_VEC2]: (l, v) => gl.uniform2fv(l, v), [gl.FLOAT_VEC3]: (l, v) => gl.uniform3fv(l, v), [gl.FLOAT_VEC4]: (l, v) => gl.uniform4fv(l, v), [gl.FLOAT_MAT3]: (l, v) => gl.uniformMatrix3fv(l, false, v), [gl.FLOAT_MAT4]: (l, v) => gl.uniformMatrix4fv(l, false, v) };
  const tex = k => (l, v) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(k, v); gl.uniform1i(l, unit++); };
  T[gl.SAMPLER_2D] = tex(gl.TEXTURE_2D); T[gl.SAMPLER_CUBE] = tex(gl.TEXTURE_CUBE_MAP);
  return o => { gl.useProgram(p); unit = 0; for (const k in o) if (u[k] && o[k] != null) T[u[k].t](u[k].l, o[k]); };
}
function vao(data, sizes, index, usage) {
  const a = gl.createVertexArray(), b = gl.createBuffer(), st = sizes.reduce((x, y) => x + y) * 4; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW);
  let o = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, st, o); o += s * 4; });
  let e; if (index) { e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); }
  gl.bindVertexArray(null); return { a, b, n: index?.length, free() { gl.deleteVertexArray(a); gl.deleteBuffer(b); e && gl.deleteBuffer(e); } };
}
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+.13);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);
return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z);}
`;
// 터치 한 번: 붓털 결, 마르며 갈라지는 끝, 가장자리에 밀린 물감
const strokeVS = `layout(location=0)in vec3 d;layout(location=1)in vec2 uv;layout(location=2)in vec3 c;layout(location=3)in vec3 n;layout(location=4)in vec4 s;
uniform mat3 face;out vec2 vu;out vec3 vc,vn;out vec4 vs;void main(){vec3 q=face*d;gl_Position=vec4(q.xy,0,q.z);vu=uv;vc=c;vn=n;vs=s;}`;
const strokeFS = NOISE + `in vec2 vu;in vec3 vc,vn;in vec4 vs;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;
void main(){
 if(vs.x<0.){o0=vec4(vc,1);o1=vec4(normalize(vn)*.5+.5,1);o2=vec4(.5,vs.y,.5,1);return;}
 float u=vu.x,v=vu.y,sd=vs.x,dry=vs.z;
 float hair=n2(vec2(v*7.+sd*7.,u*1.3+sd))*.62+n2(vec2(v*21.+sd*3.,u*2.3-sd))*.38;
 float wob=n2(vec2(u*5.+sd,sd*3.))-.5;
 float pr=(.62+.38*smoothstep(0.,.3,u))*(1.-.5*smoothstep(.5,1.,u)*(.6+.8*fract(sd*5.3)));
 float edge=1.-abs(v+wob*.3*u)/pr-.10-.22*n2(vec2(u*9.+sd*5.,sign(v)*3.+sd))*(.4+dry)-wob*.12;
 float head=u*8.-v*v*1.7-hair*.5;
 float tail=(1.-u)*(5.-2.6*dry)-v*v*.5+(hair-.6)*1.1*(.25+dry);
 float so=vs.y<0.?.55:0.;edge+=so*.1;float a=smoothstep(0.,.07+so,edge)*smoothstep(0.,.25+so*4.,head)*smoothstep(0.,.13+so*3.,tail)*(1.-so*.5);
 a*=1.-smoothstep(.66,.86,hair+dry*.25*u)*.7*dry*dry;
 if(a<.004)discard;
 float ridge=smoothstep(.34,.06,edge);
 float ht=.5+((hair-.5)*.75+ridge*.34)*(vs.w*2.);
 vec3 c=vc*(1.+(hair-.5)*.10)+ridge*.01;
 o0=vec4(c,a);o1=vec4(normalize(vn)*.5+.5,a);o2=vec4(clamp(ht,0.,1.),vs.y,fract(sd*3.7),a);
}`;
const sceneVS = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 d;layout(location=3)in vec3 c;layout(location=4)in vec3 r;
uniform mat4 VP,M;out vec3 wp,vn,vd,vc,op,vr;void main(){vec4 w=M*vec4(p,1);wp=w.xyz;vn=n;vd=d;vc=c;op=p;vr=r;gl_Position=VP*w;}`;
// 그림 속 빛: 터치마다 하나뿐인 법선으로 밝기를 정하고 몇 단계로 끊는다. 단계마다 색상이 다르다.
const PAINT = NOISE + `
uniform mat4 M;uniform vec3 eye,L,lightCol,shadowT,deepT,bounceC,bgC;uniform float paint,stroke,spec,bump,soft;uniform samplerCube T0,T1,T2;
in vec3 vr;uniform float morph;
struct Surf{vec3 a,N,Ng,V;float h,g,r,one;};
Surf surf(vec3 wp,vec3 vn,vec3 vd,vec3 vc){
 Surf s;mat3 R=mat3(M);float sc=length(R[0]);R/=sc;s.V=normalize(eye-wp);s.Ng=normalize(R*vn);
 // 부드러움: 터치의 색과 방향을 표면 위에서 이웃 터치와 섞는다(화면이 아니라 물체에 붙은 번짐)
 vec4 t0=texture(T0,vd),t1=texture(T1,vd),t2=texture(T2,vd);if(soft>0.){float k=soft*paint;t0=mix(t0,texture(T0,vd,3.2),k*.62);t1=mix(t1,texture(T1,vd,3.6),k*.70);t2=mix(t2,texture(T2,vd,2.6),k*.55);}
 vec3 ns=t1.xyz*2.-1.;s.one=smoothstep(mix(.90,.72,soft),mix(.985,.93,soft),length(ns));ns=normalize(ns);vec3 g=normalize(vn);
 if(morph>.5){vec3 a=normalize(vr),x=cross(a,g);float c=dot(a,g);ns=c<-.98?-ns:ns*c+cross(x,ns)+x*dot(x,ns)/(1.+c);} // 휘어진 만큼 터치의 방향도 돌린다
 // 붓털 결의 도드라짐(표면 좌표에서 계산해 물체와 함께 돈다)
 vec3 d=normalize(vd),e1=normalize(cross(abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0),d)),e2=cross(d,e1);float e=1.6/float(textureSize(T2,0).x);
 float hx=texture(T2,d+e1*e*2.).r-texture(T2,d-e1*e*2.).r,hy=texture(T2,d+e2*e*2.).r-texture(T2,d-e2*e*2.).r;
 vec3 b=-(e1*hx+e2*hy);b-=g*dot(b,g);
 float k=paint*stroke;
 s.N=normalize(R*normalize(mix(g,ns,min(k,1.25)*mix(1.,.80,soft))+b*bump*k));
 s.a=mix(vc,mix(vc,t0.rgb,min(1.,.35+stroke*.65)),paint);s.h=mix(.5,t2.r,min(k,1.5));s.g=t2.g;s.r=mix(.5,t2.b,k);return s;}
float ss(float a,float b,float x){float w=soft*.06*sign(b-a);return smoothstep(a-w,b+w,x);} // 부드러울수록 넓게 섞이는 단계
vec3 shade(Surf s,float ao){
 float nl=dot(s.N,L),nv=max(dot(s.N,s.V),0.),gv=max(dot(s.Ng,s.V),0.);
 // 평범한 3D
 vec3 Hf=normalize(L+s.V);vec3 plain=s.a*(.30+.80*max(dot(s.Ng,L),0.)*lightCol)*ao+lightCol*spec*.55*pow(max(dot(s.Ng,Hf),0.),46.);
 // 그림
 float d=nl*.5+.5+(s.h-.5)*.16+(s.r-.5)*.10;d*=mix(1.,ao,.6);
 vec3 a=s.a,lum=vec3(dot(a,vec3(.3,.6,.1)));
 vec3 deep=a*mix(deepT,shadowT,soft*.40),sh=a*shadowT,mid=mix(lum,a,1.12)*vec3(.90,.84,.82),lit=a*mix(vec3(1),lightCol,.75)*1.07,hi=mix(lit,lightCol*1.06,.40);
 vec3 c=mix(deep,sh,ss(.20,.29,d));c=mix(c,mid,ss(.43,.50,d));c=mix(c,lit,ss(.62,.70,d));c=mix(c,hi,ss(.875,.94,d));
 // 그늘 쪽으로 돌아 들어오는 차가운 반사광
 vec3 B=normalize(-L*vec3(1,.75,.2)+s.V*.15);float rb=smoothstep(.30,.62,dot(s.N,B)+(s.h-.5)*.3)*ss(.52,.42,gv*.6+nv*.4+(s.r-.5)*.24);
 c=mix(c,bounceC*(.62+.34*lum),rb*mix(.72,.50,soft));
 // 빛 받는 쪽 가장자리의 얇은 빛
 c+=lightCol*a*.22*smoothstep(.45,.2,gv)*smoothstep(.2,.6,nl);
 // 터치 모양으로 끊긴 반짝임
 float sp=dot(s.N,Hf)+(s.h-.5)*.035;c=mix(c,lightCol*1.10,spec*smoothstep(.962,.978,sp)*smoothstep(.35,.7,s.g+.2)*.85*s.one);
 return mix(plain,c,paint);}
`;
let bakeProg, bakeFB;
function bake(strokes, mesh, res, cube = true, clear = [.5, .5, .5]) {
  bakeProg ||= program(strokeVS, strokeFS); bakeFB ||= gl.createFramebuffer();
  const target = cube ? gl.TEXTURE_CUBE_MAP : gl.TEXTURE_2D, [W, H] = Array.isArray(res) ? res : [res, res];
  const tex = [0, 1, 2].map(() => { const t = gl.createTexture(); gl.bindTexture(target, t); gl.texStorage2D(target, Math.floor(Math.log2(Math.max(W, H))) + 1, gl.RGBA8, W, H); gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); an && gl.texParameterf(target, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; });
  const S = vao(strokes.v, [3, 2, 3, 3, 4], strokes.i); let B;
  if (mesh) { // 터치 사이 빈틈을 메울 밑색
    const m = mesh.vs, k = m.length / 12, b = new Float32Array(k * SV); for (let i = 0; i < k; i++) { b.set(m.subarray(i * 12 + 6, i * 12 + 9), i * SV); b.set(m.subarray(i * 12 + 9, i * 12 + 12), i * SV + 5); b.set(m.subarray(i * 12 + 3, i * 12 + 6), i * SV + 8); b[i * SV + 11] = -1; b[i * SV + 12] = .5; } B = vao(b, [3, 2, 3, 3, 4], mesh.idx);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, bakeFB); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (let f = cube ? 0 : 4; f < (cube ? 6 : 5); f++) {
    tex.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, cube ? gl.TEXTURE_CUBE_MAP_POSITIVE_X + f : gl.TEXTURE_2D, t, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
    gl.clearColor(...clear, 1); gl.clear(gl.COLOR_BUFFER_BIT); bakeProg({ face: FMAT[f] });
    for (const g of [B, S]) if (g) { gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); }
  }
  for (const t of tex) { gl.bindTexture(target, t); gl.generateMipmap(target); }
  tex.forEach((_, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, null, 0));
  S.free(); B?.free(); gl.disable(gl.BLEND); return tex;
}
// 준비는 조금씩 나눠서 한다(yield). 모형과 붓 터치는 CPU에 들고 있다가, 물체를 고를 때 GPU에 굽는다
function* preparePart(p, size) { // p.sub: {이름: 삼각형을 고르는 함수}
  if (!p.mesh) {
    const mesh = yield* buildMesh(p); p.cuts = { all: { idx: mesh.idx } };
    for (const k in p.sub || {}) { const o = [], I = mesh.idx, P = mesh.pos; for (let t = 0; t < I.length; t += 3) if (p.sub[k](P[I[t]], P[I[t + 1]], P[I[t + 2]])) o.push(I[t], I[t + 1], I[t + 2]); p.cuts[k] = { idx: new Uint32Array(o) }; }
    for (const k in p.cuts) p.cuts[k].vao = vao(mesh.vs, [3, 3, 3, 3], p.cuts[k].idx, p.live && gl.DYNAMIC_DRAW);
    if (p.live) { const v = mesh.vs, r = new Float32Array(mesh.pos.length * 3), b = gl.createBuffer(); mesh.base = v.slice(); for (let i = 0; i < mesh.pos.length; i++) r.set(v.subarray(i * 12 + 3, i * 12 + 6), i * 3); gl.bindVertexArray(p.cuts.all.vao.a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
    p.mesh = mesh; yield;
  }
  if (p.size !== size) { const st = yield* makeStrokes(p, p.mesh, size * (p.sizeK || 1)); p.st = st; p.size = size; p.old = true; }
}
const freeTex = p => { p.tex?.forEach(t => gl.deleteTexture(t)); p.tex = null; };
function bakePart(p) { if (p.tex && !p.old) return; freeTex(p); p.old = false; p.tex = bake(p.st, p.live ? { ...p.mesh, vs: p.mesh.base } : p.mesh, p.res || 512); }

// 외곽선: 눈에서 본 표면의 경계(법선·시선 = 0)를 매 프레임 찾는다. 굵기와 끊김은 표면 위치로만 정해 선이 흔들리지 않는다
let lineBuf = new Float32Array(1 << 18), sgn = new Float32Array(1 << 16);
function outline(part, cut, eye) { // eye: 물체 좌표의 눈
  const { pos, nor } = part.mesh, I = part.cuts[cut].idx; let k = 0;
  for (let i = 0; i < pos.length; i++) { const p = pos[i], n = nor[i]; sgn[i] = n[0] * (eye[0] - p[0]) + n[1] * (eye[1] - p[1]) + n[2] * (eye[2] - p[2]); }
  const pt = (a, b, s) => { const t = sgn[a] / (sgn[a] - sgn[b]), p = pos[a], q = pos[b], m = nor[a], n = nor[b]; for (let j = 0; j < 3; j++) lineBuf[k++] = p[j] + (q[j] - p[j]) * t; for (let j = 0; j < 3; j++) lineBuf[k++] = m[j] + (n[j] - m[j]) * t; lineBuf[k++] = s; };
  for (let t = 0; t < I.length; t += 3) {
    let a = I[t], b = I[t + 1], c = I[t + 2]; const x = sgn[a] > 0, y = sgn[b] > 0, z = sgn[c] > 0; if (x === y && y === z) continue;
    if (k + 42 > lineBuf.length) break;
    if (y !== x && y !== z) [a, b, c] = [b, c, a]; else if (z !== x && z !== y) [a, b, c] = [c, a, b];
    pt(a, b, -1); pt(a, b, 1); pt(a, c, -1); pt(a, c, -1); pt(a, b, 1); pt(a, c, 1);
  }
  return k;
}
