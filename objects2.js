'use strict';
// ───────── 여러 물체가 함께 쓰는 모양과 알갱이 ─────────
const cup = (d, prof) => { const th = Math.atan2(d[0], d[2]), [r, y] = prof(Math.acos(clamp(-d[1], -1, 1)) / Math.PI, th); return [Math.sin(th) * r, y, Math.cos(th) * r]; }; // t: 바깥 바닥 0 → 입술 → 안쪽 바닥 1
const tube = (d, path, size, ref = Z, p = 5) => { // 길을 따라가는 관이나 잎. size(t) → 반지름 또는 [너비, 두께]
  const q = cyl(d, p), t = (q[1] + 1) / 2, c = path(t), T = V.norm(V.sub(path(Math.min(1, t + .01)), path(Math.max(0, t - .01)))), B = V.norm(V.cross(T, ref)), N = V.cross(B, T), s = size(t), [w, h] = Array.isArray(s) ? s : [s, s];
  return V.add(V.mad(c, B, q[0] * w), V.mul(N, q[2] * h));
};
const along = p => (_, n, d) => { const t = clamp(d[1] * .5 + .5); return V.sub(p(Math.min(1, t + .02)), p(Math.max(0, t - .02))); };
const pol = (r, a, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r], yaw = a => Q.axis(Y, a), qm = (...q) => q.reduce(Q.mul);
const spring = (k = 90, c = 9) => ({ x: 0, v: 0, to: 0, step(dt) { this.v += ((this.to - this.x) * k - this.v * c) * dt; this.x += this.v * dt; }, set(x) { this.x = this.to = x; this.v = 0; } });
const bits = () => { const L = []; return { L, add: b => L.length < 700 && L.push({ v: [0, 0, 0], g: 0, k: 1, t: 0, life: 1, l: .02, w: .02, c: [1, 1, 1], o: 1, s: Math.random() * 9, a: 0, ...b }), clear: () => { L.length = 0; }, step(dt, each) { for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; b.t += dt; if (b.t > b.life) { L[i] = L[L.length - 1]; L.pop(); continue; } b.v = V.mul(b.v, Math.exp(-dt * b.k)); b.v[1] -= b.g * dt; b.p = V.mad(b.p, b.v, dt); each?.(b, dt); } }, list: fade => L.map(b => ({ ...b, o: b.o * (fade ? fade(b.t / b.life) : Math.min(1, b.t * 6) * sstep(1, .6, b.t / b.life)) })) }; };
const rand = (a, b) => a + Math.random() * (b - a);
const water = (it, H, R, full, sl = [0, 0]) => { const u = Q.rot(Q.conj(it.q), Y); return { n: V.norm([sl[0], 1, sl[1]]), d: (2 * full - 1) * Math.hypot(H * u[1], R * Math.hypot(u[0], u[2])) }; };
const wander = (p, f, s) => noise(p, f, s) * .7 + noise(p, f * 2.1, s + 5) * .3;

// ───────── 적양파와 유리병 ─────────
OBJ.onion = (() => {
  const Y0 = -.72, Y1 = .98, OR = y => { const u = clamp((y - Y0) / (Y1 - Y0)); return Math.max(.90 * Math.sin(Math.PI * Math.min(1, .06 + u * .94) ** .86) ** .82, .10 + .03 * sstep(.9, 1, u)) * (1 - .0 * u); }, CUT = [Y0, -.24, .10, .42, Y1];
  const skin = (p, n, d, R) => {
    const r = R(), th = Math.atan2(p[0], p[2]), st = noise([Math.sin(th) * 4, p[1] * .5, Math.cos(th) * 4], 1.6, 7), u = (p[1] - Y0) / (Y1 - Y0); let c = V.mix([.44, .05, .24], [.68, .13, .36], st); c = V.mix(c, [.27, .04, .23], sstep(.6, .85, noise(p, 2, 4)) * .6); c = V.mix(c, [.86, .54, .58], sstep(.24, .0, u) * .8); c = V.mix(c, [.80, .60, .36], sstep(.84, 1, u)); return r > .94 ? V.mix(c, [.98, .62, .70], .6) : c;
  };
  const slice = (a, b, LK = b - a > 1 ? 1 : .5) => ({
    res: a === Y0 && b === Y1 ? 1024 : 768, grid: 44, gloss: .85,
    map: d => { const q = cyl(d, 16), th = Math.atan2(q[0], q[2]), y = lerp(a, b, (q[1] + 1) / 2), R = OR(y) * (1 + .018 * Math.cos(th * 9 + y) + (noise([Math.sin(th), y, Math.cos(th)], 1.4, 3) - .5) * .06); return [q[0] * R, y, q[2] * R]; },
    flow: (p, n) => Math.abs(n[1]) > .88 && p[1] > Y0 + .1 && p[1] < Y1 - .1 ? V.cross(Y, p) : V.sub(Y, V.mul(n, n[1])),
    color: (p, n, d, R = () => .5) => Math.abs(n[1]) > .88 && p[1] > Y0 + .1 && p[1] < Y1 - .1 ? [.92, .82, .86] : skin(p, n, d, R),
    layers: [{ w: .28, l: .8 * LK, color: skin, cover: 3, amp: .4, freq: 2, turn: .2, sway: .3, dry: .15, h: .3 }, { w: .13, l: .6 * LK, color: skin, cover: 1.6, amp: .4, freq: 2.4, turn: .15, sway: .3, dry: .4, h: .5 }, { w: .035, l: .6 * LK, color: skin, cover: .4, amp: .3, turn: .1, sway: .2, dry: .5, h: .7, val: .3 }],
    extra({ ribbon, R, size }) { // 자른 면의 겹겹 고리
      const at = (r, a, s) => V.norm([Math.sin(a) * r, s, Math.cos(a) * r]);
      for (const s of [-1, 1]) { if ((s < 0 && a === Y0) || (s > 0 && b === Y1)) continue; const n = [0, s, 0], Rr = OR(s < 0 ? a : b), arc = (r, w, c, l = 1.3, g = .4) => { const a0 = R() * TAU, m = 9; ribbon(Array.from({ length: m }, (_, i) => at(r * (1 + (R() - .5) * .012), a0 + s * l * i / (m - 1), s)), w, c, V.norm([(R() - .5) * .35, s, (R() - .5) * .35]), { gloss: g, dry: .3, h: .5 }); };
        for (let i = 0; i < 90 / size; i++) arc(.08 + R() * .86, .10 * Rr * size, V.mix([.90, .80, .86], [.96, .90, .90], R()));
        for (const r of [.16, .30, .44, .58, .71, .83, .94]) for (let i = 0; i < 9; i++) arc(r, (.022 + r * .022) * Rr, V.mix([.62, .13, .40], [.82, .36, .58], R()), 1.1, .7); for (let i = 0; i < 12; i++) arc(.07, .05, [.86, .84, .56], 2); for (let i = 0; i < 16; i++) arc(.985, .035, [.42, .05, .24]); }
    },
  });
  const lp = t => [.34 * t * t, 1.30 * t, 0], shoot = {
    grid: 26, res: 512, sizeK: .5, gloss: .5, map: d => tube(d, lp, t => .075 * (1 - t) ** .55 * (1 + .25 * Math.sin(Math.PI * Math.min(1, t * 2))) + .004), flow: along(lp),
    color: (p, n, d, R = () => .5) => V.mix(V.mix([.90, .90, .66], [.40, .62, .22], sstep(0, .22, p[1])), [.16, .42, .36], sstep(.4, 1.3, p[1]) * .8 + R() * .2), layers: [{ w: .16, l: .7, cover: 3, amp: .3, turn: .1, sway: .1 }, { w: .05, l: .6, cover: 1, amp: .4, turn: .1, sway: .1, dry: .6, val: .3 }],
  };
  const rp = t => [.10 * Math.sin(t * 5) * t + .16 * t, -.72 * t, .06 * Math.cos(t * 7) * t], root = { grid: 14, res: 256, sizeK: .4, gloss: .2, map: d => tube(d, rp, t => .022 * (1 - t * .75), X), flow: () => Y, color: (p, n, d, R = () => .5) => V.mix([.96, .92, .80], [.80, .70, .62], R()), layers: [{ w: .1, l: .4, cover: 2 }] };
  const gR = y => .60 - .26 * Math.exp(-((y - .34) ** 2) / .045) + .10 * sstep(.5, 1, y) - .05 * sstep(-.8, -1, y), GH = .86;
  const glass = { ...OBJ.jar.parts.glass, mesh: null, map: d => { const q = cyl(d, 9), r = Math.hypot(q[0], q[2]), R = gR(q[1]); return [q[0] * R, q[1] * GH - (q[1] > .9 ? .44 * (1 - r ** 2.4) * sstep(.9, 1, q[1]) : 0), q[2] * R]; } };
  const bulb = slice(Y0, Y1), parts = { bulb, shoot, root, glass }; for (let i = 0; i < 4; i++) parts['s' + i] = { ...slice(CUT[i], CUT[i + 1]), grid: 36 };
  const o = spring(60, 8), S5 = [[0, .1, 1], [1.4, .42, .82], [2.6, .28, 1.12], [3.9, .46, .70], [5.2, .22, .92]]; let on = false, vase;
  return {
    name: '적양파', bg: '#a08a58', light: '#fff0da', dist: 9.2, parts, spin: .3, start: qm(Q.axis(X, .2), yaw(.3)), lean: t => [.06 * Math.sin(t * .6), .97, .2],
    mat: { shadow: [.56, .36, .58], deep: [.36, .22, .44], bounce: [.50, .58, .92], line: [.20, .06, .16], line2: [1, .86, .80], spec: .55 },
    get act() { return on ? '양파 모으기' : '양파 가르기'; }, react() { on = !on; o.to = on ? 1 : 0; }, reset() { on = false; o.set(0); }, step(dt) { o.step(dt); },
    items(q) {
      const at = p => Q.rot(q, p), e = Math.max(0, o.x), L = [], base = [0, -.16 - .36 * e, 0], out = (part, p, r, s = 1, x) => L.push({ part, p: at(V.add(p, [0, -.05, 0])), q: Q.mul(q, r), s, ...x });
      let top = base;
      if (e < .004) out(bulb, base, I4); else for (let i = 0; i < 4; i++) { const p = V.add(base, [(i % 2 ? 1 : -1) * .07 * e, i * .33 * e, 0]); out(parts['s' + i], p, Q.axis([(i % 2) - .5, 0, .6], (i - 1) * .10 * e)); if (i === 3) top = p; }
      const tq = e < .004 ? I4 : Q.axis([.5, 0, .6], .20 * e); for (const [a, b, s] of S5) out(shoot, V.add(top, Q.rot(tq, V.add([0, .86, 0], pol(.045, a + 1.57)))), qm(tq, yaw(a), Q.axis(Z, -b * .5)), s);
      for (let i = 0; i < 9; i++) out(root, V.add(base, V.add([0, -.68, 0], pol(.05 + .035 * (i % 3), i * 2.4))), qm(yaw(i * 2.4 - 1.57)), .8 + .3 * hash3(i, 1, 1), { noLine: 1 });
      vase = { part: glass, p: at([0, -1.50, 0]), q, s: 1, late: 1, mat: { bump: .1, line: [.12, .16, .18], bounce: [.60, .66, .90] } }; L.push(vase); return L;
    },
    late() { glassPass(vase, water(vase, GH, .55, .60), [.76, .92, 1.06]); }, progs: { glass: OBJ.jar.progs.glass },
  };
})();

// ───────── 눈덩이 ─────────
OBJ.snow = (() => {
  const ball = {
    grid: 52, res: 1024, gloss: .2, map: d => { const b = noise(d, 2.1, 2), k = noise(d, 4.5, 6), dent = Math.min(...[[.5, .3, .8], [-.7, -.1, .65], [.1, -.5, .85], [-.2, .55, -.8], [.9, -.2, -.3]].map(c => 1 - .05 * Math.exp(-V.dot(V.sub(d, V.norm(c)), V.sub(d, V.norm(c))) / .05))); return V.mul(d, 1.12 * (.94 + b * .08 + k * .05) * dent); },
    flow: (p, n, d) => V.cross(n, [.4, 1, .2]), color: (p, n, d, R = () => .5) => { const r = R(); let c = V.mix([.80, .83, .92], [.68, .73, .90], noise(p, 2.4, 3)); return r > .93 ? [.92, .82, .78] : r < .07 ? [.58, .65, .90] : c; },
    layers: [{ w: .36, l: .5, cover: 3, amp: .8, freq: 2.2, turn: 1.4, dry: .3, h: .3 }, { w: .18, l: .3, cover: 1.6, amp: .9, freq: 2.8, turn: 1.5, dry: .7, h: .6 }, { w: .07, l: .12, cover: .6, amp: .9, freq: 3, turn: 1.5, dry: .8, h: .8, val: .1 }],
  };
  const mound = { ...ball, grid: 44, res: 1024, map: d => { const q = cyl(d, 4), r = Math.hypot(q[0], q[2]), w = 1.55 * (1 + .03 * Math.sin(Math.atan2(q[0], q[2]) * 3 + 1)); return [q[0] * w, -1.16 + (q[1] > 0 ? q[1] * (.46 * Math.exp(-r * r * 2.2) + .10 + .10 * (noise([q[0], 0, q[2]], 2.6, 4) - .5) * (1 - r)) : q[1] * .22 * (1 - .5 * r * r)), q[2] * w]; } };
  const lp = t => [t * .82, .16 * Math.sin(t * 2.6), 0], leaf = {
    grid: 30, res: 512, sizeK: .45, gloss: .9, map: d => tube(d, lp, t => [(.02 + .22 * Math.sin(Math.PI * t ** .9) ** .8) * (1 - .30 * Math.abs(Math.sin(t * Math.PI * 4)) ** 3 * sstep(0, .1, t)), .014], Y, 4), flow: () => X, color: (p, n, d, R = () => .5) => Math.abs(p[2]) < .02 ? [.62, .76, .42] : V.mix([.08, .32, .22], [.22, .50, .26], noise(p, 5, 1) * .6 + R() * .4),
    layers: [{ w: .16, l: .4, cover: 3, amp: .5, turn: .6 }, { w: .05, l: .3, cover: 1, amp: .5, turn: .6, dry: .5, val: .3 }],
  };
  const berry = { grid: 20, res: 256, sizeK: .5, gloss: 1, map: d => V.mul(d, .15), flow: (p, n, d) => V.cross(d, Y), color: (p, n, d, R = () => .5) => d[1] > .95 ? [.2, .1, .08] : V.mix([.82, .08, .10], [.94, .24, .14], R()), layers: [{ w: .12, l: .2, cover: 3, amp: .3 }] };
  const sq = spring(170, 7), fly = bits(); let snowT = 0;
  const flake = (p, v, life, s) => fly.add({ p, v, life, l: s * rand(.8, 1.5), w: s, g: .5, k: 1.4, c: V.mix([.98, .98, 1], [.80, .85, 1], Math.random()), a: rand(0, 3), o: .95 });
  return {
    name: '눈덩이', bg: '#8f7490', light: '#ffeede', dist: 7.6, parts: { ball, mound, leaf, berry }, spin: .26, start: qm(Q.axis(X, .24), yaw(.2)),
    mat: { shadow: [.60, .66, .94], deep: [.42, .46, .80], bounce: [.80, .62, .82], line: [.30, .30, .56], line2: [1, 1, 1], spec: 0 },
    act: '눈 털기', react() { sq.v = -7; for (let i = 0; i < 150; i++) { const d = V.norm([rand(-1, 1), rand(-.5, 1), rand(-.6, 1)]), p = V.mad([0, .1, 0], d, 1.1); flake(p, V.add(V.mul(d, rand(.6, 3.2)), [0, rand(.3, 1.5), 0]), rand(.8, 2.2), rand(.012, .05)); } }, reset() { sq.set(0); fly.clear(); },
    step(dt) { sq.step(dt); snowT += dt * 11; while (snowT > 1) { snowT--; fly.add({ p: [rand(-3.4, 3.4), 2.3, rand(-2, 1.6)], v: [0, -.5, 0], life: 6, l: rand(.014, .03), w: rand(.012, .024), k: 0, c: [.94, .94, 1], o: .8 }); } fly.step(dt, b => { b.p[0] += Math.sin(S.t * 1.3 + b.s * 5) * dt * .12; }); },
    items(q) {
      const y = sq.x * .5, p = V.add([0, .02, 0], [0, y * .35, 0]), up = Q.rot(q, [0, 1, 0]), L = [{ part: ball, p, q, s: 1, prog: 'snow', sy: 1 + y, u: { ball: [0, 0, 0, 0] } }, { part: mound, p: [0, 0, 0], q, s: 1, prog: 'snow', u: { ball: [...p, 1.02] } }], top = V.mad(p, up, 1.02 * (1 + y));
      for (const [a, b] of [[.5, .25], [2.7, .18], [4.5, .5]]) L.push({ part: leaf, p: top, q: qm(q, yaw(a), Q.axis(Z, b)), s: 1.1, mat: { shadow: [.42, .56, .62], deep: [.26, .36, .50], spec: 1 } });
      for (let i = 0; i < 3; i++) L.push({ part: berry, p: V.add(top, Q.rot(q, [...pol(.12, i * 2.1 + .3, .08)])), q: qm(q, yaw(i)), s: 1, mat: { shadow: [.56, .30, .40], deep: [.36, .16, .30], spec: 1 } }); return L;
    },
    late() { dabs(fly.list()); },
    progs: { snow: [sceneVS, PAINT + `in vec3 wp,vn,vd,vc,op;uniform vec4 ball;out vec4 o;void main(){Surf s=surf(wp,vn,vd,vc);vec3 v=ball.xyz-wp;float t=dot(v,L),sh=ball.w>0.?smoothstep(ball.w*1.12,ball.w*.80,length(v-L*t)+(s.h-.5)*.3)*step(0.,t)*.62:0.; // 덩이가 받침에 드리우는 그늘
 vec3 c=shade(s,1.-sh);
 c=mix(c,vec3(.96,.93,1.),smoothstep(.55,.2,dot(s.Ng,s.V))*.28*step(0.,dot(s.Ng,L)+.3)); // 눈 속으로 번지는 빛
 vec3 g=floor(op*34.);vec3 r=vec3(h31(g),h31(g+7.),h31(g+13.));float sp=smoothstep(.93,.99,dot(normalize(r-.5),normalize(L+s.V)))*step(length(fract(op*34.)-.5),.34);c+=sp*.55*(.4+.6*smoothstep(-.2,.4,dot(s.N,L)));o=vec4(c,1);}`] },
  };
})();

// ───────── 풀밭의 푸른 꽃 ─────────
const petal = (W, H, curl, dish, o) => ({ // 뿌리가 원점, 위로 자라며 -z 쪽으로 오목한 꽃잎
  grid: 26, res: 512, sizeK: .5, gloss: .35, map: d => { const q = cyl(d, 5), t = (q[1] + 1) / 2, w = W * (Math.sqrt(t) * Math.sqrt(1 - t ** 5) * (1 - .1 * Math.cos(q[0] * 9) * t) + .05), x = q[0] * w; return [x, H * t * (1 - .07 * Math.cos(q[0] * 5) * t), -curl * t * t - dish * q[0] * q[0] * t + .035 * Math.sin(q[0] * 6 + 1) * t * t + q[2] * .014]; },
  flow: p => [p[0] * 1.1, .55, 0], layers: [{ w: .2, l: .6, cover: 3, amp: .5, turn: .25, sway: .4 }, { w: .07, l: .5, cover: 1.4, amp: .5, turn: .25, sway: .4, dry: .5, h: .6, val: .24 }], ...o,
});
OBJ.flower = (() => {
  const RR = 1.32, top = (x, z) => .20 * (1 - (x * x + z * z) / (RR * RR)) + .10 * (noise([x, 0, z], 1.6, 3) - .5);
  const sod = {
    grid: 44, res: 1024, gloss: .1, map: d => { const q = cyl(d, 3.2), r = Math.min(1, Math.hypot(q[0], q[2])), w = RR * (1 + .10 * (noise([d[0], 0, d[2]], 2.2, 1) - .5)), x = q[0] * w, z = q[2] * w; return [x, q[1] > 0 ? q[1] * .05 + top(x, z) : q[1] * (.05 + .62 * (1 - r * r) ** .7 * (.8 + .5 * noise([x, q[1], z], 2.6, 5))) + top(x, z), z]; },
    flow: (p, n) => n[1] > .3 ? V.cross(n, [.6, .2, 1]) : [p[2] * .4, 1, -p[0] * .4], color: (p, n, d, R = () => .5) => n[1] > .1 ? V.mix([.16, .32, .12], [.34, .50, .16], noise(p, 3, 2) * .6 + R() * .4) : V.mix([.34, .21, .14], [.56, .38, .22], noise(p, 3.4, 2) * .7 + R() * .3),
    layers: [{ w: .30, l: .5, cover: 3, amp: .8, turn: .8 }, { w: .13, l: .34, cover: 1.6, amp: .8, turn: 1, dry: .5, h: .6 }],
  };
  const blue = (p, n, d, R = () => .5) => { const t = clamp(p[1] / .62), r = R(); let c = V.mix([.13, .16, .58], [.24, .44, .90], sstep(.05, .7, t)); c = V.mix(c, [.50, .70, .98], sstep(.7, 1, t) * .6); return r > .9 ? [.62, .74, 1] : r < .1 ? [.36, .24, .74] : c; };
  const P0 = petal(.36, .62, .20, .16, { color: blue }), P1 = petal(.30, .50, .34, .18, { color: blue });
  const eye = { grid: 20, res: 256, sizeK: .5, gloss: .4, map: d => [d[0] * .10, d[1] * .09 + .05, d[2] * .10], flow: () => Y, color: (p, n, d, R = () => .5) => R() > .5 ? [.86, .74, .20] : [.52, .60, .18], layers: [{ w: .1, l: .2, cover: 3 }] };
  const bud = { grid: 22, res: 256, sizeK: .5, gloss: .4, map: d => { const y = d[1], r = .12 * (1 - .28 * y); return [d[0] * r, y * .19 + .14, d[2] * r]; }, flow: () => Y, color: (p, n, d, R = () => .5) => p[1] > .2 + .06 * Math.sin(Math.atan2(p[0], p[2]) * 4) ? blue([0, .5, 0], n, d, R) : V.mix([.24, .42, .14], [.42, .58, .22], R()), layers: [{ w: .12, l: .3, cover: 3, turn: .2, sway: .2 }] };
  // 줄기와 풀잎은 모두 휘는 띠 하나하나가 붓 터치다. 뿌리3, 길이·좌우·높이·굵기, 기울기2, 씨앗, 줄기인지, 색3
  const STEM = [[.10, -.05, 1.72, -.06, .10, .1], [-.42, .22, 1.24, -.30, .16, .7], [.52, .16, 1.38, .34, .06, .4], [-.10, -.44, 1.06, -.22, -.30, .9]];
  const blades = { cuts: null, tex: null };
  const build = () => {
    const R = rng(12), v = [], ix = [], add = (x, z, h, w, lx, lz, sd, st, c) => { const b = v.length / 13, m = st ? 12 : 7, y = top(x, z) - .03; for (let i = 0; i <= m; i++) { for (const s of [-1, 1]) v.push(x, y, z, i / m, s, h, w, lx, lz, sd, st, 0, 0); if (i) { const k = b + i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } } for (let k = b; k < v.length / 13; k++) v[k * 13 + 11] = c; };
    for (let i = 0; i < 620; i++) { const r = Math.sqrt(R()) * 1.24, a = R() * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r, h = (.34 + R() * .52) * (1 - .35 * (r / 1.24) ** 2); add(x, z, h, .024 + R() * .03, x * .34 + (R() - .5) * .7, z * .34 + (R() - .5) * .7, R(), 0, R()); }
    for (const [x, z, h, lx, lz, sd] of STEM) add(x, z, h, .026, lx, lz, sd, 1, .3); return { all: { vao: vao(new Float32Array(v), [3, 4, 4, 2], new Uint32Array(ix)) } };
  };
  const wx = spring(26, 3.2), wz = spring(26, 3.2), fly = bits(); let W0 = [0, 0, 0];
  const bend = ([x, z, h, lx, lz, sd], t, w = W0) => { const f = S.t * 2.1 - x * 1.3 - z * .9 + sd * 2, k = .72 + .28 * Math.sin(f * 1.7), dx = lx + w[0] * k + .06 * Math.sin(f), dz = lz + w[2] * k + .05 * Math.cos(f * .8), b = Math.min(1, .36 * Math.hypot(dx, dz)); return [x + h * dx * t * t, top(x, z) - .03 + h * (t - b * t * t * .8), z + h * dz * t * t]; };
  let heads = [];
  return {
    name: '푸른 꽃', bg: '#cbb672', light: '#fff2d2', dist: 8.4, parts: { sod, P0, P1, eye, bud }, spin: .22, start: qm(Q.axis(X, .30), yaw(-.2)), lean: () => [0, .95, .31],
    mat: { shadow: [.50, .52, .76], deep: [.30, .30, .54], bounce: [.62, .60, .86], line: [.14, .16, .26], line2: [1, .98, .86], spec: .4 },
    act: '바람 불기', react() { wx.v += 9; wz.v -= 2; for (const h of heads) for (let i = 0; i < 9; i++) fly.add({ p: V.add(h, [rand(-.3, .3), rand(-.2, .2), rand(-.3, .3)]), v: [rand(1, 3.4), rand(.2, 1.6), rand(-.6, .8)], g: .5, k: .7, life: rand(1.2, 2.8), l: rand(.05, .10), w: rand(.03, .055), a: rand(0, 6), c: V.mix([.22, .36, .86], [.58, .72, 1], Math.random()) }); },
    hover(x, y, dx, dy) { wx.v = clamp(wx.v + dx * .05, -9, 9); wz.v = clamp(wz.v + dy * .03, -6, 6); }, reset() { wx.set(0); wz.set(0); fly.clear(); },
    step(dt) { wx.step(dt); wz.step(dt); fly.step(dt, b => { b.a += dt * (2 + b.s * .4); b.p[1] += Math.sin(S.t * 5 + b.s) * dt * .25; }); },
    items(q) {
      blades.cuts ||= build(); const o = [0, -1.02, 0], at = p => V.add(o, Q.rot(q, p)); W0 = Q.rot(Q.conj(q), [wx.x * .5, 0, wz.x * .5]);
      const L = [{ part: sod, p: at([0, 0, 0]), q, mat: { spec: 0 } }, { part: blades, p: at([0, 0, 0]), q, prog: 'blade', flip: 2, noLine: 1, u: { wind: W0, t: S.t } }]; heads = [];
      STEM.forEach((st, i) => {
        const a = bend(st, 1), b = bend(st, .93), p = at(a), hq = qm(q, Q.between(Y, V.norm(V.add(V.norm(V.sub(a, b)), i === 0 ? [.1, 0, .5] : [st[0] * .5, 0, .55 + st[1]]))), yaw(i * 1.3)), wob = .05 * Math.sin(S.t * 3 + i * 2) + .12 * Math.abs(wx.x) , s = [1.12, .86, .94, 1][i];
        if (i === 3) return L.push({ part: bud, p, q: hq, s: 1 }); heads.push(p);
        for (let k = 0; k < 5; k++) L.push({ part: P0, p, q: qm(hq, yaw(k * TAU / 5), Q.axis(X, 1.12 + wob * Math.sin(k * 2 + S.t * 4))), s }); for (let k = 0; k < 4; k++) L.push({ part: P1, p, q: qm(hq, yaw(k * TAU / 4 + .5), Q.axis(X, .72 + wob * .5)), s }); L.push({ part: eye, p, q: hq, s, mat: { shadow: [.62, .52, .44], deep: [.44, .34, .30] } });
      }); return L;
    },
    late() { dabs(fly.list()); },
    progs: { blade: [`layout(location=0)in vec3 p;layout(location=1)in vec4 a;layout(location=2)in vec4 b;layout(location=3)in vec2 c;uniform mat4 VP,M;uniform vec3 eye,wind;uniform float t;out vec4 uv;out vec3 wp,T,Sd;
void main(){float h=a.z,k=a.x,f=t*2.1-p.x*1.3-p.z*.9+b.z*2.;vec2 D=b.xy+wind.xz*(.72+.28*sin(f*1.7))*(b.w>.5?1.:.8+b.z*.5)+vec2(.06*sin(f),.05*cos(f*.8));float s=min(1.,.36*length(D));
 vec3 q=p+h*vec3(D.x*k*k,k-s*k*k*.8,D.y*k*k),g=vec3(2.*D.x*k,1.-1.6*s*k,2.*D.y*k);wp=(M*vec4(q,1)).xyz;T=normalize(mat3(M)*g);Sd=normalize(cross(T,eye-wp));float w=a.w*(b.w>.5?1.-.25*k:pow(1.-k,.6)*(.55+1.3*k));wp+=Sd*a.y*w;uv=vec4(k,a.y,b.z,b.w+c.x*.5);gl_Position=VP*vec4(wp,1);}`,
    NOISE + `in vec4 uv;in vec3 wp,T,Sd;uniform vec3 eye,L,lightCol,shadowT,deepT;uniform float paint,stroke,soft;out vec4 o;void main(){float k=uv.x,st=step(1.,uv.w),r=fract(uv.w)*2.;vec3 V=normalize(eye-wp),N=normalize(cross(Sd,T));N*=sign(dot(N,V));N=normalize(N+Sd*uv.y*.8+vec3(0,.7,0)*(1.-st));
 float h=n2(vec2(uv.y*2.5+uv.z*50.,k*4.+uv.z*9.));vec3 a=mix(mix(vec3(.12,.26,.12),vec3(.24,.44,.13),r),mix(vec3(.46,.62,.20),vec3(.72,.74,.30),r*r),smoothstep(.1,1.,k));a=mix(a,mix(vec3(.24,.40,.16),vec3(.46,.56,.26),k),st);if(uv.z>.93&&st<.5)a=mix(a,vec3(.76,.66,.34),k);
 float d=dot(N,L)*.42+.5+(h-.5)*.30*stroke+(k-.55)*.34*(1.-st)+(uv.z-.5)*.16,w=.03+.05*soft;vec3 c=mix(a*deepT,a*shadowT,smoothstep(.20-w,.28+w,d));c=mix(c,a*vec3(.92,.88,.84),smoothstep(.42-w,.48+w,d));c=mix(c,a*mix(vec3(1),lightCol,.75)*1.12,smoothstep(.62-w,.70+w,d));
 vec3 pl=a*(.35+.75*max(dot(N,L),0.));c=mix(pl,c,paint);if(paint>.3&&h+k*.35>1.08)discard;o=vec4(c,1);}`] },
  };
})();

// ───────── 달걀 껍데기 화분 ─────────
OBJ.egg = (() => {
  const jag = th => { const u = th / TAU * 9 + 20, f = u % 1, i = Math.floor(u) % 9, a = hash3(i, 3, 7), b = hash3((i + 1) % 9, 3, 7); return lerp(a, b, f < .5 ? f * 2 * .3 : .3 + (f - .5) * 1.4) - .5; }, F = th => 1.86 + .26 * jag(th);
  const egg = (f, k = 0) => [(.76 - k) * Math.sin(f) * (1 - .10 * -Math.cos(f)), -(.94 - k) * Math.cos(f)];
  const shell = {
    grid: 56, res: 1024, gloss: .55, map: d => cup(d, (t, th) => { const m = F(th), e = .035; return t < .5 ? egg(m * Math.min(1, t / .48)) : egg(m * Math.min(1, (1 - t) / .48), e); }), flow: (p, n, d) => V.cross(n, [.2, 1, .1]),
    color: (p, n, d, R = () => .5) => d[1] > .02 ? V.mix([.96, .90, .80], [.88, .78, .68], R()) : Math.abs(d[1]) < .045 ? [.98, .95, .88] : V.mix([.80, .60, .44], [.90, .74, .58], noise(p, 2.2, 3) * .7 + R() * .3),
    layers: [{ w: .28, l: .44, cover: 3, amp: .5, turn: .7, h: .3, dry: .2 }, { w: .13, l: .3, cover: 1, amp: .5, turn: .8, dry: .5 }, { w: .035, l: .04, cover: .05, amp: .3, turn: 2, dry: .3, k: 3, where: (p, n, d) => d[1] < -.08 ? 1 : 0, color: (p, n, d, R) => V.mix([.44, .26, .18], [.62, .40, .28], R()) }],
  };
  const soil = { grid: 34, res: 512, gloss: .1, map: d => { const q = cyl(d, 4), r = Math.min(1, Math.hypot(q[0], q[2])), w = .735; return [q[0] * w, q[1] > 0 ? .04 + .12 * (1 - r * r) + .10 * (noise([q[0], 1, q[2]], 5, 2) - .5) * (1 - r ** 6) : q[1] * .2, q[2] * w]; }, flow: (p, n) => V.cross(n, [1, .3, .5]), color: (p, n, d, R = () => .5) => { const r = R(); return r > .93 ? [.66, .50, .34] : V.mix([.20, .13, .10], [.42, .28, .18], noise(p, 6, 3) * .6 + r * .4); }, layers: [{ w: .16, l: .2, cover: 3, amp: 1, turn: 2 }, { w: .07, l: .08, cover: 1.6, amp: 1, turn: 2, dry: .6, h: .8, val: .3 }] };
  const sR = y => { const u = (y + 1) / 2; return lerp(.20, .66, sstep(.42, .98, u)) + .40 * sstep(.24, .0, u) - .02; };
  const stand = {
    grid: 48, res: 1024, gloss: 1, map: d => { const q = cyl(d, 10), r = sR(q[1]); return [q[0] * r, -1.02 + q[1] * .50 - (q[1] > .9 ? .3 * (1 - Math.hypot(q[0], q[2]) ** 2) : 0), q[2] * r]; }, flow: (p, n) => V.cross(Y, p),
    color: (p, n, d, R = () => .5) => { const y = p[1] + 1.02, s = (y > .36 && y < .44) || (y > .20 && y < .25) || (y < -.38 && y > -.45) || (y > -.18 && y < -.12); return s ? V.mix([.14, .28, .56], [.24, .42, .70], R()) : V.mix([.93, .91, .86], [.84, .85, .86], R()); },
    layers: [{ w: .22, l: .5, cover: 3, amp: .35, turn: .2, sway: .2, h: .3, dry: .2, color: (p, n, d, R) => V.mix([.93, .91, .86], [.84, .85, .86], R()) }, { w: .06, l: .45, cover: 5, amp: .3, turn: .04, sway: .05, dry: .4, where: p => { const y = p[1] + 1.02; return (y > .37 && y < .43) || (y > .21 && y < .24) || (y < -.38 && y > -.45) || (y > -.18 && y < -.12) ? 1 : 0; } }],
  };
  const sp = t => [.10 * Math.sin(t * 3.2), t, .05 * Math.sin(t * 4 + 1) - .042], green = (p, n, d, R = () => .5) => V.mix(V.mix([.80, .84, .50], [.46, .66, .22], sstep(0, .5, p[1])), [.30, .54, .20], R() * .5);
  const stem = { grid: 22, res: 256, sizeK: .4, gloss: .5, map: d => tube(d, sp, t => .040 * (1 - .4 * t)), flow: along(sp), color: green, layers: [{ w: .12, l: .5, cover: 3, turn: .1, sway: .1 }] };
  const lp = t => [0, t * .56, -.16 * t * t + .05 * Math.sin(t * 3)], leaf = {
    grid: 28, res: 512, sizeK: .5, gloss: .7, map: d => { const p = tube(d, lp, t => [.19 * Math.sin(Math.PI * Math.min(1, t * .97 + .03) ** .8) ** .8 + .006, .013], Z, 5); return [p[0], p[1], p[2] - 1.1 * p[0] * p[0]]; }, flow: p => [p[0] * 2.4 + Math.sign(p[0]) * .25, .6, 0],
    color: (p, n, d, R = () => .5) => Math.abs(p[0]) < .012 ? [.76, .84, .46] : V.mix([.20, .44, .16], [.50, .70, .24], noise(p, 5, 2) * .5 + R() * .5), layers: [{ w: .16, l: .4, cover: 3, amp: .5, turn: .3 }, { w: .05, l: .3, cover: 1.4, amp: .5, turn: .3, dry: .5, val: .3 }],
  };
  const pt = petal(.17, .40, .10, .06, { color: (p, n, d, R = () => .5) => V.mix([.98, .76, .30], [1, .92, .74], sstep(.05, .34, p[1]) * .8 + R() * .2) }), core = { grid: 18, res: 256, sizeK: .4, gloss: .3, map: d => [d[0] * .11, d[1] * .07 + .03, d[2] * .11], flow: (p, n) => V.cross(n, X), color: (p, n, d, R = () => .5) => V.mix([.80, .38, .12], [.94, .60, .16], R()), layers: [{ w: .1, l: .12, cover: 3, turn: 2 }] };
  const g = spring(26, 5.6), fly = bits(); let n = 0, w = 0;
  return {
    name: '달걀 화분', bg: '#86a08c', light: '#fff0d4', dist: 8.6, parts: { shell, soil, stand, stem, leaf, pt, core }, spin: .28, start: qm(Q.axis(X, .34), yaw(.4)), lean: () => [0, .93, .37],
    mat: { shadow: [.56, .54, .74], deep: [.38, .34, .56], bounce: [.66, .78, .88], line: [.20, .16, .20], line2: [1, 1, .94], spec: .7 },
    get act() { return n < 2 ? '싹 키우기' : '다시 심기'; }, react() { n = (n + 1) % 3; g.to = n; w = 1; for (let i = 0; i < 26; i++) { const a = rand(0, TAU); fly.add({ p: [Math.sin(a) * .3, .25, Math.cos(a) * .3], v: [Math.sin(a) * rand(.3, 1.2), rand(1, 2.4), Math.cos(a) * rand(.3, 1.2)], g: 5, k: .4, life: rand(.5, .9), l: rand(.02, .045), w: rand(.018, .035), a: rand(0, 6), c: V.mix([.26, .17, .12], [.52, .36, .24], Math.random()) }); } }, reset() { n = 0; w = 0; g.set(0); fly.clear(); },
    step(dt) { g.step(dt); w *= Math.exp(-dt * 2); fly.step(dt); },
    items(q) {
      const o = [0, -.32, 0], at = p => V.add(o, Q.rot(q, p)), x = Math.max(0, g.x), H = .30 + .52 * x, sw = Q.axis([Math.sin(S.t * .9), 0, 1], .05 * Math.sin(S.t * 1.7) + .16 * w * Math.sin(S.t * 13)), L = [{ part: stand, p: at([0, 0, 0]), q }, { part: shell, p: at([0, 0, 0]), q }, { part: soil, p: at([0, .06, 0]), q, mat: { spec: 0 } }];
      const sq = qm(q, sw), b = at([0, .18, 0]), P = t => V.add(b, Q.rot(sq, V.mul(sp(t), H))); L.push({ part: stem, p: b, q: sq, s: H });
      for (const [t, on, a, big] of [[.97, -.6, .3, .62], [.62, .35, 1.7, .95], [.36, 1.0, .2, 1.1]]) { const k = sstep(on, on + .8, x) * big * (t > .9 ? 1 + .25 * Math.min(1, x) : 1) * (t > .9 ? 1 - .55 * sstep(1.2, 1.9, x) : 1); if (k > .02) for (const s of [0, 1]) L.push({ part: leaf, p: P(t), q: qm(sq, yaw(a + s * Math.PI + s * .2), Q.axis(X, .80 + .25 * sstep(on, on + 1.4, x) + .04 * Math.sin(S.t * 2 + t * 9 + s))), s: k }); }
      const f = sstep(1.25, 1.95, x); if (f > .02) { const p = P(1), fq = qm(sq, Q.axis(X, .5)); for (let k = 0; k < 9; k++) L.push({ part: pt, p, q: qm(fq, yaw(k * TAU / 9), Q.axis(X, .3 + 1.0 * f)), s: f }); L.push({ part: core, p, q: fq, s: f }); }
      return L;
    },
    late() { dabs(fly.list()); },
  };
})();
