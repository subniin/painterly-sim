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
    grid: 44, res: 1024, gloss: .1, map: d => { const q = cyl(d, 3.2), r = Math.min(1, Math.hypot(q[0], q[2])), w = RR * (1 + .10 * (noise([d[0], 0, d[2]], 2.2, 1) - .5)), x = q[0] * w, z = q[2] * w; return [x, q[1] > 0 ? q[1] * .05 + top(x, z) : q[1] * (.05 + .80 * (1 - r * r) ** .7 * (.8 + .5 * noise([x, q[1], z], 2.6, 5))) + top(x, z), z]; },
    flow: (p, n) => n[1] > .3 ? V.cross(n, [.6, .2, 1]) : [p[2] * .4, 1, -p[0] * .4], color: (p, n, d, R = () => .5) => n[1] > .45 ? V.mix([.16, .32, .12], [.34, .50, .16], noise(p, 3, 2) * .6 + R() * .4) : V.mix([.34, .21, .14], [.56, .38, .22], noise(p, 3.4, 2) * .7 + R() * .3),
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
    for (let i = 0; i < 760; i++) { const r = Math.sqrt(R()) * 1.36, a = R() * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r, h = (.34 + R() * .52) * (1 - .35 * (r / 1.36) ** 2); add(x, z, h, .024 + R() * .03, x * (.30 + .75 * (r / 1.36) ** 6) + (R() - .5) * .7, z * .34 + (R() - .5) * .7, R(), 0, R()); }
    for (const [x, z, h, lx, lz, sd] of STEM) add(x, z, h, .026, lx, lz, sd, 1, .3); return { all: { vao: vao(new Float32Array(v), [3, 4, 4, 2], new Uint32Array(ix)) } };
  };
  const wx = spring(26, 3.2), wz = spring(26, 3.2), fly = bits(); let W0 = [0, 0, 0];
  const bend = ([x, z, h, lx, lz, sd], t, w = W0) => { const f = S.t * 2.1 - x * 1.3 - z * .9 + sd * 2, k = .72 + .28 * Math.sin(f * 1.7), dx = lx + w[0] * k + .06 * Math.sin(f), dz = lz + w[2] * k + .05 * Math.cos(f * .8), b = Math.min(1, .36 * Math.hypot(dx, dz)); return [x + h * dx * t * t, top(x, z) - .03 + h * (t - b * t * t * .8), z + h * dz * t * t]; };
  let heads = []; const pm = { line: [.08, .10, .36], line2: [.62, .76, 1] };
  return {
    name: '푸른 꽃', bg: '#cbb672', light: '#fff2d2', dist: 7.7, parts: { sod, P0, P1, eye, bud }, spin: .22, start: qm(Q.axis(X, .30), yaw(-.2)), lean: () => [0, .95, .31],
    mat: { shadow: [.50, .52, .76], deep: [.30, .30, .54], bounce: [.62, .60, .86], line: [.14, .16, .26], line2: [1, .98, .86], spec: .4 },
    act: '바람 불기', react() { wx.v += 9; wz.v -= 2; for (const h of heads) for (let i = 0; i < 9; i++) fly.add({ p: V.add(h, [rand(-.3, .3), rand(-.2, .2), rand(-.3, .3)]), v: [rand(1, 3.4), rand(.2, 1.6), rand(-.6, .8)], g: .5, k: .7, life: rand(1.2, 2.8), l: rand(.05, .10), w: rand(.03, .055), a: rand(0, 6), c: V.mix([.22, .36, .86], [.58, .72, 1], Math.random()) }); },
    hover(x, y, dx, dy) { wx.v = clamp(wx.v + dx * .05, -9, 9); wz.v = clamp(wz.v + dy * .03, -6, 6); }, reset() { wx.set(0); wz.set(0); fly.clear(); },
    step(dt) { wx.step(dt); wz.step(dt); fly.step(dt, b => { b.a += dt * (2 + b.s * .4); b.p[1] += Math.sin(S.t * 5 + b.s) * dt * .25; }); },
    items(q) {
      blades.cuts ||= build(); const o = [0, -.86, 0], at = p => V.add(o, Q.rot(q, p)); W0 = Q.rot(Q.conj(q), [wx.x * .5, 0, wz.x * .5]);
      const L = [{ part: sod, p: at([0, 0, 0]), q, mat: { spec: 0, bounce: [.30, .34, .22], line2: [.90, .74, .48] } }, { part: blades, p: at([0, 0, 0]), q, prog: 'blade', flip: 2, noLine: 1, u: { wind: W0, t: S.t } }]; heads = [];
      STEM.forEach((st, i) => {
        const a = bend(st, 1), b = bend(st, .93), p = at(a), hq = qm(q, Q.between(Y, V.norm(V.add(V.norm(V.sub(a, b)), i === 0 ? [.1, 0, .5] : [st[0] * .5, 0, .55 + st[1]]))), yaw(i * 1.3)), wob = .05 * Math.sin(S.t * 3 + i * 2) + .12 * Math.abs(wx.x) , s = [1.12, .86, .94, 1][i];
        if (i === 3) return L.push({ part: bud, p, q: hq, s: 1 }); heads.push(p);
        for (let k = 0; k < 5; k++) L.push({ part: P0, p, q: qm(hq, yaw(k * TAU / 5), Q.axis(X, 1.26 + wob * Math.sin(k * 2 + S.t * 4))), s, mat: pm }); for (let k = 0; k < 4; k++) L.push({ part: P1, p, q: qm(hq, yaw(k * TAU / 4 + .5), Q.axis(X, .98 + wob * .5)), s, mat: pm }); L.push({ part: eye, p, q: hq, s, mat: { shadow: [.62, .52, .44], deep: [.44, .34, .30] } });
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
  const jag = th => { const u = th / TAU * 9 + 20, f = u % 1, i = Math.floor(u) % 9, a = hash3(i, 3, 7), b = hash3((i + 1) % 9, 3, 7); return lerp(a, b, f < .5 ? f * 2 * .3 : .3 + (f - .5) * 1.4) - .5; }, F = th => 1.84 + .44 * jag(th);
  const egg = (f, k = 0) => [(.76 - k) * Math.sin(f) * (1 - .10 * -Math.cos(f)), -(.94 - k) * Math.cos(f)];
  const shell = {
    grid: 56, res: 1024, gloss: .55, map: d => cup(d, (t, th) => { const m = F(th), e = .035 * sstep(.485, .525, t); return egg(m * (1 - Math.abs(t * 2 - 1)), e); }), flow: (p, n, d) => V.cross(n, [.2, 1, .1]),
    color: (p, n, d, R = () => .5) => d[1] > .02 ? V.mix([.96, .90, .80], [.88, .78, .68], R()) : Math.abs(d[1]) < .045 ? [.98, .95, .88] : V.mix([.80, .60, .44], [.90, .74, .58], noise(p, 2.2, 3) * .7 + R() * .3),
    layers: [{ w: .28, l: .44, cover: 3, amp: .5, turn: .7, h: .3, dry: .2 }, { w: .13, l: .3, cover: 1, amp: .5, turn: .8, dry: .5 }, { w: .035, l: .04, cover: .05, amp: .3, turn: 2, dry: .3, k: 3, where: (p, n, d) => d[1] < -.08 ? 1 : 0, color: (p, n, d, R) => V.mix([.44, .26, .18], [.62, .40, .28], R()) }],
  };
  const soil = { grid: 34, res: 512, gloss: .1, map: d => { const q = cyl(d, 4), r = Math.min(1, Math.hypot(q[0], q[2])), w = .70; return [q[0] * w, q[1] > 0 ? .04 + .12 * (1 - r * r) + .10 * (noise([q[0], 1, q[2]], 5, 2) - .5) * (1 - r ** 6) : q[1] * .2, q[2] * w]; }, flow: (p, n) => V.cross(n, [1, .3, .5]), color: (p, n, d, R = () => .5) => { const r = R(); return r > .93 ? [.66, .50, .34] : V.mix([.20, .13, .10], [.42, .28, .18], noise(p, 6, 3) * .6 + r * .4); }, layers: [{ w: .16, l: .2, cover: 3, amp: 1, turn: 2 }, { w: .07, l: .08, cover: 1.6, amp: 1, turn: 2, dry: .6, h: .8, val: .3 }] };
  const sR = y => { const u = (y + 1) / 2; return lerp(.17, .775, sstep(.40, .92, u) ** .8) + .40 * sstep(.24, .0, u) - .02; };
  const stand = {
    grid: 48, res: 1024, gloss: 1, map: d => { const q = cyl(d, 10), r = sR(q[1]); return [q[0] * r, -.95 + q[1] * .50 - (q[1] > .9 ? .3 * (1 - Math.hypot(q[0], q[2]) ** 2) : 0), q[2] * r]; }, flow: (p, n) => V.cross(Y, p),
    color: (p, n, d, R = () => .5) => { const y = p[1] + .95, s = (y > .36 && y < .44) || (y > .20 && y < .25) || (y < -.38 && y > -.45) || (y > -.18 && y < -.12); return s ? V.mix([.14, .28, .56], [.24, .42, .70], R()) : V.mix([.86, .84, .78], [.74, .76, .80], R()); },
    layers: [{ w: .22, l: .5, cover: 3, amp: .35, turn: .2, sway: .2, h: .3, dry: .2, color: (p, n, d, R) => V.mix([.86, .84, .78], [.74, .76, .80], R()) }, { w: .06, l: .45, cover: 5, amp: .3, turn: .04, sway: .05, dry: .4, where: p => { const y = p[1] + .95; return (y > .37 && y < .43) || (y > .21 && y < .24) || (y < -.38 && y > -.45) || (y > -.18 && y < -.12) ? 1 : 0; } }],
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
    name: '달걀 화분', bg: '#86a08c', light: '#fff0d4', dist: 7.7, parts: { shell, soil, stand, stem, leaf, pt, core }, spin: .28, start: qm(Q.axis(X, .34), yaw(.4)), lean: () => [0, .93, .37],
    mat: { shadow: [.56, .54, .74], deep: [.38, .34, .56], bounce: [.66, .78, .88], line: [.20, .16, .20], line2: [1, 1, .94], spec: .7 },
    get act() { return n < 2 ? '싹 키우기' : '다시 심기'; }, react() { n = (n + 1) % 3; g.to = n; w = 1; for (let i = 0; i < 26; i++) { const a = rand(0, TAU); fly.add({ p: [Math.sin(a) * .3, .25, Math.cos(a) * .3], v: [Math.sin(a) * rand(.3, 1.2), rand(1, 2.4), Math.cos(a) * rand(.3, 1.2)], g: 5, k: .4, life: rand(.5, .9), l: rand(.02, .045), w: rand(.018, .035), a: rand(0, 6), c: V.mix([.26, .17, .12], [.52, .36, .24], Math.random()) }); } }, reset() { n = 0; w = 0; g.set(0); fly.clear(); },
    step(dt) { g.step(dt); w *= Math.exp(-dt * 2); fly.step(dt); },
    items(q) {
      const o = [0, -.16, 0], at = p => V.add(o, Q.rot(q, p)), x = Math.max(0, g.x), H = .30 + .52 * x, sw = Q.axis([Math.sin(S.t * .9), 0, 1], .05 * Math.sin(S.t * 1.7) + .16 * w * Math.sin(S.t * 13)), L = [{ part: stand, p: at([0, 0, 0]), q }, { part: shell, p: at([0, 0, 0]), q }, { part: soil, p: at([0, .06, 0]), q, noLine: 1, mat: { spec: 0 } }];
      const sq = qm(q, sw), b = at([0, .18, 0]), P = t => V.add(b, Q.rot(sq, V.mul(sp(t), H))); L.push({ part: stem, p: b, q: sq, s: H });
      for (const [t, on, a, big] of [[.97, -.6, .3, .62], [.62, .35, 1.7, .95], [.36, 1.0, .2, 1.1]]) { const k = sstep(on, on + .8, x) * big * (t > .9 ? 1 + .25 * Math.min(1, x) : 1) * (t > .9 ? 1 - .55 * sstep(1.2, 1.9, x) : 1); if (k > .02) for (const s of [0, 1]) L.push({ part: leaf, p: P(t), q: qm(sq, yaw(a + s * Math.PI + s * .2), Q.axis(X, .80 + .25 * sstep(on, on + 1.4, x) + .04 * Math.sin(S.t * 2 + t * 9 + s))), s: k, mat: { line2: [.86, .94, .60], shadow: [.44, .58, .60] } }); }
      const f = sstep(1.25, 1.95, x); if (f > .02) { const p = P(1), fq = qm(sq, Q.axis(X, .5)); for (let k = 0; k < 9; k++) L.push({ part: pt, p, q: qm(fq, yaw(k * TAU / 9), Q.axis(X, .3 + 1.0 * f)), s: f * 1.3 }); L.push({ part: core, p, q: fq, s: f * 1.3 }); }
      return L;
    },
    late() { dabs(fly.list()); },
  };
})();

// ───────── 찻잔 ─────────
OBJ.tea = (() => {
  const wall = (u, k = 0) => { // u: 바닥 가운데 0 → 입술 1
    if (u < .22) return [(.40 - k * .5) * u / .22, -.56 + k * 1.6]; if (u < .28) return [.40 - k * .5 - .03 * sstep(.22, .28, u), -.56 + (u - .22) * 1.2 + k * 1.6]; const f = (u - .28) / .72, a = f * Math.PI / 2; return [.37 - k + .47 * Math.sin(a) ** .85 + .05 * f ** 6, lerp(-.49, .52, (1 - Math.cos(a)) * .62 + f * .38) + k * 1.4 * (1 - f)];
  };
  const cream = (p, n, d, R = () => .5) => V.mix([.90, .86, .78], [.78, .76, .76], noise(p, 1.8, 2) * .6 + R() * .4), gold = R => V.mix([.62, .40, .12], [.92, .70, .30], R());
  const at = (th, u) => { const a = Math.PI * u; return [Math.sin(th) * Math.sin(a), -Math.cos(a), Math.cos(th) * Math.sin(a)]; }; // u<.5 바깥
  const bloom = ({ ribbon, R }, pos, s, pet, k = 5) => { // 붓으로 찍은 작은 꽃
    for (let i = 0; i < k; i++) { const a = i / k * TAU + R() * .3; for (let j = 0; j < 3; j++) ribbon([.2, .5, .8, 1.1].map(t => pos(Math.sin(a + (j - 1) * .22) * s * t, Math.cos(a + (j - 1) * .22) * s * t)), s * .55, V.mix(pet[0], pet[1], R()), null, { gloss: .9, dry: .3, h: .6 }); }
    for (let j = 0; j < 3; j++) ribbon([-.2, 0, .2].map(t => pos(t * s, (R() - .5) * s * .2)), s * .34, [.94, .74, .26], null, { gloss: .9, dry: .1 });
  };
  const PINK = [[.78, .22, .28], [.94, .50, .46]], leafC = R => V.mix([.12, .34, .30], [.34, .54, .34], R());
  const vine = (o, y, amp, n, P) => { // 둘레를 도는 덩굴과 잎, 꽃
    const { ribbon, R } = o; for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n, m = 12; for (let k = 0; k < 2; k++) ribbon(Array.from({ length: m }, (_, j) => P(a + w * j / (m - 1), y + amp * Math.sin(j / (m - 1) * TAU))), .018, leafC(R), null, { gloss: .9, dry: .2 });
      for (const [t, s] of [[.18, 1], [.36, -1], [.64, 1], [.84, -1]]) for (let k = 0; k < 2; k++) { const yy = y + amp * Math.sin(t * TAU); ribbon([0, .33, .66, 1].map(q => P(a + w * t + q * .10, yy + s * q * .075)), .055, leafC(R), null, { gloss: .9, dry: .3 }); }
      bloom(o, (x, z) => P(a + x / .8, y + z), .075, PINK); bloom(o, (x, z) => P(a + w * .5 + x / .8, y + z), .045, [[.22, .34, .62], [.48, .62, .84]]); }
  };
  const uOf = y => { let a = .28, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; wall(m)[1] < y ? a = m : b = m; } return a; };
  const body = {
    grid: 60, res: 1024, gloss: 1, map: d => cup(d, t => wall(1 - Math.abs(t * 2 - 1), .035 * sstep(.485, .525, t))), flow: (p, n) => V.cross(Y, p), color: cream,
    layers: [{ w: .32, l: .6, cover: 3, amp: .32, turn: .25, sway: .4, dry: .2, h: .3 }, { w: .14, l: .5, cover: .8, amp: .34, turn: .3, sway: .4, dry: .5 }],
    extra(o) { vine(o, .10, .07, 5, (th, y) => at(th, uOf(y) * .5)); const { ribbon, R } = o; for (const [u, w] of [[.5, .055], [.478, .018], [.142, .03]]) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; ribbon([0, 1, 2, 3, 4].map(j => at(a + j * .1, u)), w, gold(R), null, { gloss: 1, dry: .2 }); } },
  };
  const HX = [.37, -.23].map(y => wall(uOf(y))[0] - .012), handle = { grid: 30, res: 512, sizeK: .5, gloss: 1, map: d => tube(d, t => { const a = Math.PI * t; return [lerp(HX[0], HX[1], t) + .45 * Math.sin(a) * (1 - .10 * t), .07 + .30 * Math.cos(a), 0]; }, t => [.062, .085], Z, 3), flow: (p, n) => V.cross(n, Z), color: cream, layers: [{ w: .2, l: .4, cover: 3, amp: .4, turn: .2 }, { w: .07, l: .5, cover: .5, amp: .3, turn: .1, color: (p, n, d, R) => gold(R), where: (p, n) => p[0] > 1.0 && n[0] > .5 ? 1 : 0 }] };
  const PR = 1.36, py = r => -.60 + .20 * sstep(.35, 1, r) - .05 * sstep(.38, .30, r), dish = {
    grid: 48, res: 1024, gloss: 1, map: d => { const q = cyl(d, 9), r = Math.min(1, Math.hypot(q[0], q[2])); return [q[0] * PR, py(r) + q[1] * .028, q[2] * PR]; }, flow: (p, n) => V.cross(Y, p), color: cream,
    layers: [{ where: (p, n) => n[1] < .2 && Math.hypot(p[0], p[2]) > .8 * PR ? 0 : 1, w: .34, l: .6, cover: 3, amp: .3, turn: .25, sway: .4, dry: .2, h: .3 }],
    extra(o) { const P = (th, r) => V.norm([Math.sin(th) * r, .98, Math.cos(th) * r].map((x, i) => i === 1 ? 1 : x * 1.02)), { ribbon, R } = o; vine(o, .80, .05, 7, P); for (const [r, w] of [[.985, .05], [.62, .018]]) for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; ribbon([0, 1, 2, 3, 4].map(j => P(a + j * .09, r)), w, gold(R), null, { gloss: 1, dry: .2 }); } },
  };
  const TY = .30, TR = wall(uOf(TY), 0)[0] - .032, tea = { grid: 28, res: 256, gloss: 1, map: d => { const q = cyl(d, 8); return [q[0] * TR, TY + q[1] * .01, q[2] * TR]; }, flow: () => X, color: () => [.6, .3, .1], layers: [{ w: .3, l: .5, cover: 2, amp: .15 }] };
  const steam = bits(); let milk = false, m = 0, tm = 9, acc = 0;
  return {
    name: '찻잔', bg: '#9c5a44', light: '#fff1dc', dist: 6.6, parts: { body, handle, dish, tea }, spin: .24, start: qm(Q.axis(X, .50), yaw(-.6)), lean: t => [.03 * Math.sin(t * .5), .87, .50],
    mat: { shadow: [.62, .56, .72], deep: [.42, .34, .54], bounce: [.86, .56, .48], line: [.24, .12, .14], line2: [1, .94, .82], spec: .9 },
    get act() { return milk ? '차 새로 따르기' : '우유 넣기'; }, react() { milk = !milk; tm = 0; }, reset() { milk = false; m = 0; tm = 9; steam.clear(); },
    step(dt) { tm += dt; m = milk ? Math.min(1, m + dt / 5) : Math.max(0, m - dt * 1.4); acc += dt * 9; while (acc > 1) { acc--; const a = rand(0, TAU), r = rand(0, .45), p = V.add([0, -.06, 0], Q.rot(S.q, [Math.sin(a) * r, TY + .06, Math.cos(a) * r])); steam.add({ p, v: [0, rand(.32, .5), 0], k: .1, life: rand(2, 3.2), l: rand(.16, .28), w: rand(.05, .10), a: 1.57, c: [1, .95, .90], o: .17 }); } steam.step(dt, b => { b.p[0] += Math.sin(b.p[1] * 3.2 - S.t * 1.1 + b.s * .15) * dt * .20; b.a = 1.57 - Math.cos(b.p[1] * 3.2 - S.t * 1.1 + b.s * .15) * .5; b.l += dt * .05; b.w += dt * .04; }); },
    items(q) { const o = [0, -.06, 0]; return [{ part: dish, p: o, q }, { part: handle, p: o, q, zb: .0006 }, { part: body, p: o, q }, { part: tea, p: o, q, prog: 'tea', noLine: 1, u: { t: S.t % 600, milk: m ** .6, tm, pour: milk ? 1 : 0 } }]; },
    late() { dabs(steam.list(x => sstep(0, .3, x) * sstep(1, .4, x))); },
    progs: { tea: [sceneVS, PAINT + `in vec3 wp,vn,vd,vc,op;uniform float t,milk,tm,pour;out vec4 o;void main(){Surf s=surf(wp,vn,vd,vc);vec2 p=op.xz/${TR.toFixed(4)};float r=length(p),a=atan(p.x,p.y);
 float tw=(2.6+pour*min(tm,6.)*1.5)*exp(-r*1.5)+t*.10;vec2 q=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*p;float h=n2(q*vec2(9.,3.)+4.),g=n2(q*3.1+vec2(1.,7.));
 vec3 tea=mix(vec3(.74,.34,.09),vec3(.36,.12,.05),smoothstep(.45,.98,r+(h-.5)*.2));tea=mix(tea,vec3(.88,.50,.16),smoothstep(.62,.72,g+(h-.5)*.3)*.45);
 float arm=sin(a*2.+tw*1.6+log(r+.12)*3.4)*.5+.5;float front=smoothstep(0.,.25,milk*1.9-r*.9+(g-.5)*.5);float k=front*smoothstep(.52-milk*.75,.66-milk*.55,arm+(h-.5)*.34+(g-.5)*.4);
 vec3 mk=mix(vec3(.96,.87,.74),vec3(.80,.56,.36),milk*milk*.75+(h-.5)*.2);vec3 c=mix(tea,mk,k);
 float d=dot(s.Ng,L)*.5+.5;c*=mix(.62,1.08,smoothstep(.45,.75,d));c*=mix(vec3(1),lightCol,.6);
 float sh=smoothstep(-.12,.20,dot(p,normalize(L.xz+1e-4))-.62+(h-.5)*.15);c*=1.-.38*sh; // 잔 벽이 드리우는 그늘
 vec3 R=reflect(-s.V,normalize(s.Ng+vec3((h-.5)*.10,0.,(g-.5)*.10)));c=mix(c,lightCol,smoothstep(.90,.94,dot(R,normalize(L+vec3(0,.4,-.2))))*.75);c=mix(c,vec3(.95,.72,.46),smoothstep(.90,.97,r)*.5);o=vec4(c,1);}`] },
  };
})();

// ───────── 수정 ─────────
OBJ.crystal = (() => {
  const gem = (H, tip, seed) => ({ // 육각기둥과 뾰족한 끝. 밑동이 원점
    grid: 40, res: 512, gloss: 1, map: d => { const q = cyl(d, 16), th = Math.atan2(q[0], q[2]) + TAU, k = (th % (Math.PI / 3)) - Math.PI / 6, r = Math.hypot(q[0], q[2]), f = Math.floor(th / (Math.PI / 3)) % 6, R = .26 * Math.cos(Math.PI / 6) / Math.cos(k) * (1 - .10 * (q[1] + 1) / 2), y = q[1] > .5 ? H + (1 - r) * tip - .10 * hash3(f, seed, 1) * r : (q[1] + 1) / 2 * H; return [q[0] / (r || 1) * r * R, Math.min(y, H + tip * .93), q[2] / (r || 1) * r * R]; },
    flow: (p, n) => V.sub(Y, V.mul(n, n[1])), color: (p, n, d, R = () => .5) => V.mix([.62, .62, .70], [.98, .98, 1], R()), layers: [{ w: .3, l: .7, cover: 3, amp: .16, freq: 2, turn: .12, sway: .2, jit: .1, dry: .3 }, { w: .1, l: .6, cover: 1.2, amp: .2, turn: .1, sway: .1, jit: .1, dry: .6, h: .7, val: .3 }],
  });
  const g0 = gem(1.35, .42, 1), g1 = gem(.86, .34, 2), g2 = gem(.50, .28, 3);
  const rock = { grid: 40, res: 1024, gloss: .3, map: d => { const k = noise(d, 2.2, 4), f = Math.abs(noise(d, 3.6, 7) - .5); return [d[0] * (.94 + .34 * k), d[1] * (d[1] > 0 ? .34 : .52) * (.8 + .6 * k) - f * .16, d[2] * (.94 + .34 * k)]; }, flow: (p, n) => V.cross(n, [.7, .4, .3]), color: (p, n, d, R = () => .5) => { const r = R(); return r > .92 ? [.74, .66, .72] : V.mix([.26, .24, .34], [.52, .48, .58], noise(p, 3, 2) * .6 + r * .4); }, layers: [{ w: .30, l: .4, cover: 3, amp: 1, turn: 1.2 }, { w: .13, l: .24, cover: 1.4, amp: 1, turn: 1.4, dry: .6, h: .7 }] };
  // [부품, 자리 각도, 거리, 기울기, 크기]
  const G = [['g0', 0, .02, .04, 1.05], ['g1', .6, .36, .34, 1.0], ['g1', 2.6, .34, .38, .92], ['g0', 4.4, .32, .42, .72], ['g2', 5.5, .52, .62, 1.0], ['g2', 1.6, .55, .66, .95], ['g2', 3.5, .55, .72, 1.1], ['g2', .05, .60, .74, .75], ['g2', 2.1, .20, .30, 1.2], ['g2', 5.0, .28, .30, 1.1]];
  const HUE = [[[.36, .16, .74], [.86, .56, 1]], [[.04, .34, .56], [.40, .94, .92]], [[.70, .12, .38], [1, .62, .66]], [[.66, .30, .04], [1, .84, .42]]]; let i = 0, prev = 0, fr = 9; const fly = bits();
  return {
    name: '수정', bg: '#262a48', light: '#eef0ff', dist: 6.7, parts: { g0, g1, g2, rock }, spin: .32, start: qm(Q.axis(X, .22), yaw(.3)), lean: t => [.05 * Math.sin(t * .5), .96, .26],
    mat: { shadow: [.44, .42, .74], deep: [.26, .24, .52], bounce: [.52, .46, .86], line: [.08, .06, .22], line2: [.94, .92, 1], spec: .5 },
    act: '빛 퍼뜨리기', react() { prev = i; i = (i + 1) % HUE.length; fr = 0; }, reset() { i = prev = 0; fr = 9; fly.clear(); },
    glow() { const c = V.mix(HUE[prev][1], HUE[i][1], sstep(.2, 1.4, fr)); return { p: [0, 0, 0], c, r: .62, k: .20 + .50 * Math.exp(-((fr - .8) ** 2) * 1.6) }; },
    step(dt) { const f0 = fr; fr += dt; if (fr < 1.8) for (let k = 0; k < 3; k++) { const d = V.norm([rand(-1, 1), rand(-.2, 1), rand(-.5, 1)]), r = fr * 1.35; fly.add({ p: V.mad([0, -.75, 0], d, r + .2), v: V.mul(d, rand(.2, .7)), life: rand(.4, 1.2), k: 1, l: rand(.012, .035), w: rand(.012, .028), a: rand(0, 3), c: V.mix(HUE[i][1], [1, 1, 1], Math.random() * .6), o: .9 }); } fly.step(dt); },
    items(q) {
      const o = [0, -.86, 0], at = p => V.add(o, Q.rot(q, p)), u = { a0: HUE[prev][0], b0: HUE[prev][1], a1: HUE[i][0], b1: HUE[i][1], fr: fr * 1.5, org: o, t: S.t % 600 };
      return [{ part: rock, p: at([0, -.06, 0]), q, prog: 'gem', u: { ...u, rock: 1 } }, ...G.map(([k, a, r, b, s], j) => ({ part: this.parts[k], p: at(V.add(pol(r, a), [0, .02 - r * .12, 0])), q: qm(q, yaw(a), Q.axis(X, b), yaw(j * 1.3)), s, prog: 'gem', u: { ...u, rock: 0 } }))];
    },
    late() { dabs(fly.list(), true); },
    progs: { gem: [sceneVS, PAINT + `in vec3 wp,vn,vd,vc,op;uniform vec3 a0,b0,a1,b1,org;uniform float fr,t,rock;out vec4 o;void main(){Surf s=surf(wp,vn,vd,vc);float j=((s.h-.5)*.5+(s.r-.5)*.4)*paint,rr=length(wp-org)+j*.25,on=smoothstep(.10,-.10,rr-fr),wave=exp(-pow((rr-fr)*3.,2.))*smoothstep(3.4,1.5,fr);
 vec3 lo=mix(a0,a1,on),hi=mix(b0,b1,on);if(rock>.5){vec3 c=shade(s,1.);float g=smoothstep(1.05,.35,rr)*smoothstep(-.3,.6,s.Ng.y+j*.4);o=vec4(c+s.a*hi*(g*.9+wave*1.6),1);return;}
 vec3 V=normalize(transpose(mat3(M))*s.V),N=normalize(vn),I=refract(-V,N,.68);float f=0.; // 속: 굽은 시선을 따라 들어가며 금과 안개를 모은다
 for(int i=1;i<=5;i++){vec3 p=op+I*float(i)*.075;float n=n3(p*vec3(7.,2.6,7.)+3.),m=n3(p*vec3(15.,5.,15.)+9.);f+=smoothstep(.60,.70,n*.7+m*.3)*(1.1-float(i)*.16);}
 float nv=max(dot(s.N,s.V),0.),nl=dot(s.N,L)*.5+.5+j*.22,back=max(dot(-s.N,L),0.)*.5+.5,w=.03+.05*soft;
 float d=nl*.62+back*.22+op.y*.10;vec3 c=mix(lo*.42,lo,smoothstep(.38-w,.44+w,d));c=mix(c,mix(lo,hi,.55),smoothstep(.52-w,.58+w,d));c=mix(c,hi,smoothstep(.66-w,.74+w,d));
 c+=mix(lo,hi,.7)*f*.20;c+=hi*smoothstep(.55,0.,op.y+j*.3)*.24; // 밑동에 고인 빛
 c=mix(c,mix(hi,vec3(1),.35),smoothstep(.46-w,.30-w,nv+j*.2)*.42);
 vec3 H=normalize(L+s.V);c=mix(c,vec3(1.08),smoothstep(.93,.955,dot(s.N,H)+j*.03)*.85);float rf=smoothstep(.90,.93,dot(reflect(-s.V,s.N),normalize(vec3(.75,.35,.55)))+j*.05);c=mix(c,mix(hi,vec3(1),.6),rf*.6);
 c+=hi*(wave*.95+.16*exp(-max(fr-1.5,0.))*on);c=mix(s.a*mix(lo,hi,.6)*(.4+.8*max(dot(s.Ng,L),0.)),c,paint*.999+.001);o=vec4(c*mix(vec3(1),lightCol,.5),1);}`] },
  };
})();

// ───────── 우산 ─────────
OBJ.umbrella = (() => {
  const LEN = 1.62; let open = 1; const rib = (s, o) => { const A = lerp(.10, 1.52, o), B = lerp(.07, 1.02, o); return [LEN * (Math.cos(A - B * s) - Math.cos(A)) / B + .035, -LEN * (Math.sin(A) - Math.sin(A - B * s)) / B]; };
  const cloth = o => d => { // 살 여덟 개 사이에서 천이 처지고, 접으면 주름으로 모인다
    const f = Math.acos(clamp(d[1], -1, 1)) / Math.PI * 2, s = f < 1 ? f : 2 - f, th = Math.atan2(d[0], d[2]), c = .5 - .5 * Math.cos(th * 8), k = 1 - o, [r0, y] = rib(s, o), r = Math.max(.004, r0 * (1 - c * (.07 * o * s + .30 * k)) + k * .10 * sstep(0, .2, s) * (1 + .3 * s) - (f > 1 ? .02 * Math.min(1, (f - 1) * 8) : 0)), a = th + k * (.9 * s + .30 * c * s); return [Math.sin(a) * r, y + c * s * s * .15 * o - (f > 1 ? .016 * Math.min(1, (f - 1) * 8) : 0), Math.cos(a) * r];
  };
  const side = (p, n, d) => d[1] > 0 || d[1] < -.24 ? 1 : 0, canopy = { // 안감 터치가 가장자리를 넘어오지 않게
    grid: 32, res: 1024, gloss: .55, map: cloth(1), flow: (p, n, d) => d[1] < 0 ? V.cross(Y, p) : [p[0], -.4, p[2]],
    color: (p, n, d, R = () => .5) => { const th = Math.atan2(d[0], d[2]) / TAU * 8, g = ((Math.round(th) % 2) + 2) % 2, e = Math.abs(th - Math.round(th)), r = R(); if (d[1] < -.14) return V.mix([.62, .36, .14], [.78, .50, .20], r); let c = V.mix([.93, .62, .10], [.98, .78, .22], noise(p, 1.8, 2) * .6 + r * .4); if (d[1] < .12) c = V.mix(c, [.98, .92, .76], .85); return r > .95 ? [1, .88, .52] : c; },
    layers: [{ w: .30, l: .7, cover: 3, amp: .3, turn: .22, sway: .3, dry: .2, h: .3, where: side }, { w: .13, l: .6, cover: 1.4, amp: .34, turn: .25, sway: .3, dry: .5, where: side }, { w: .04, l: .5, cover: .3, amp: .3, turn: .2, dry: .6, h: .7, val: .3, where: side }],
    extra({ ribbon, R }) { for (let i = 0; i < 70; i++) { const a = i / 70 * TAU + R() * .1, f = .455 + R() * .05; ribbon([0, 1, 2, 3, 4].map(j => [Math.sin(a + j * .05) * Math.sin(f * Math.PI), Math.cos(f * Math.PI), Math.cos(a + j * .05) * Math.sin(f * Math.PI)]), .085, V.mix([.90, .80, .62], [.99, .95, .84], R()), V.norm([Math.sin(a) * .85, .6 + R() * .2, Math.cos(a) * .85]), { dry: .2 }); } // 가장자리 띠
      for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) { const th = (i + .5) / 8 * TAU + TAU / 16, a = [.03, .10, .18, .26, .34, .42, .485].map(f => [Math.sin(th) * Math.sin(f * Math.PI), Math.cos(f * Math.PI), Math.cos(th) * Math.sin(f * Math.PI)]); ribbon(a, .035, V.mix([.62, .32, .06], [.80, .46, .10], R()), null, { dry: .5 }); } },
  };
  const wood = (p, n, d, R = () => .5) => V.mix([.36, .18, .10], [.66, .38, .20], R()), hook = t => t < .72 ? [0, .22 - 2.32 * t / .72, 0] : (a => [.20 - .20 * Math.cos(a), -2.10 - .20 * Math.sin(a), 0])((t - .72) / .28 * 3.6);
  const shaft = { grid: 40, res: 512, sizeK: .45, gloss: .9, map: d => tube(d, hook, t => t < .04 ? .02 + t * .3 : t < .7 ? .032 : lerp(.034, .058, sstep(.70, .76, t)), Z, 4), flow: along(hook), color: wood, layers: [{ w: .1, l: .5, cover: 3, amp: .3, turn: .1, sway: .1 }] };
  const stick = { grid: 8, res: 128, sizeK: .4, map: d => { const q = cyl(d, 6); return [q[0] * .012, (q[1] + 1) / 2, q[2] * .012]; }, flow: () => Y, color: () => [.40, .38, .42], layers: [{ w: .1, l: .5, cover: 2 }] };
  const o = spring(46, 7), rain = bits(), sp = bits(); let want = 1, acc = 0, drip = 0, lastO = 1; const C = () => [0, lerp(1.10, .92, o.x), 0];
  const splash = (p, n, v = 1) => { for (let i = 0; i < n; i++) sp.add({ p: p.slice(), v: [rand(-.8, .8) * v, rand(.4, 1.3) * v, rand(-.8, .8) * v], g: 4.5, k: .3, life: rand(.18, .42), l: rand(.010, .022), w: rand(.008, .015), a: rand(0, 3), c: [.86, .93, 1], o: .9 }); };
  return {
    name: '우산', bg: '#56697c', light: '#fff0d8', dist: 7.5, parts: { canopy, shaft, stick }, spin: .26, start: qm(Q.axis(Z, -.22), Q.axis(X, .16), yaw(.3)), lean: t => [.24 + .05 * Math.sin(t * .7), .95, .16],
    mat: { shadow: [.58, .46, .56], deep: [.38, .28, .44], bounce: [.60, .66, .82], line: [.16, .12, .22], line2: [1, .95, .80], spec: .7 },
    get act() { return want ? '우산 접기' : '우산 펴기'; }, react() { want = 1 - want; o.to = want; if (want) o.v = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16, [r, y] = rib(1, o.x); splash(V.add(C(), Q.rot(S.q, pol(r, a, y))), 7, 1.8); } }, reset() { want = 1; o.set(1); sp.clear(); rain.clear(); for (let i = 0; i < 130; i++) this.step(1 / 60); },
    step(dt) {
      o.step(dt); acc += dt * 150; while (acc > 1) { acc--; rain.add({ p: [rand(-4, 4.6), 3, rand(-2.4, 2)], v: [-.7, -7.5, 0], k: 0, life: 1, l: rand(.07, .15), w: .009, a: 1.478, c: [.80, .88, .98], o: rand(.30, .62) }); }
      const c = C(), iq = Q.conj(S.q), R = rib(1, o.x)[0]; rain.step(dt, b => { const l = Q.rot(iq, V.sub(b.p, c)), r = Math.hypot(l[0], l[2]); if (r < R && l[1] < rib(r / R, o.x)[1] + .02 && l[1] > rib(1, o.x)[1] - .1) { if (b.t > .02) splash(b.p, 3, .8); b.t = 9; } }); sp.step(dt);
      drip += dt * 5; if (drip > 1) { drip = 0; const a = (Math.floor(rand(0, 8)) + .5) / 8 * TAU, [r, y] = rib(1, o.x); sp.add({ p: V.add(c, Q.rot(S.q, pol(r, a + TAU / 16, y))), v: [0, -.2, 0], g: 6, k: 0, life: .9, l: .03, w: .013, a: 1.57, c: [.84, .92, 1], o: .95 }); }
    },
    items(q) {
      const x = clamp(o.x, 0, 1.06); if (Math.abs(x - lastO) > 2e-4) { lastO = x; canopy.live = cloth(x); refresh(canopy); } const c = C(), at = p => V.add(c, Q.rot(q, p)), L = [{ part: canopy, p: c, q }, { part: shaft, p: c, q }], ry = lerp(-1.02, -.70, x);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, [r, y] = rib(.52, x), e = pol(r * .97, a, y - .02), b = [0, ry, 0], d = V.sub(e, b), n = V.len(d); if (x > .15) L.push({ part: stick, p: at(b), q: qm(q, Q.between(Y, V.norm(d))), sy: n, noLine: 1 }); } return L;
    },
    late() { dabs([...rain.L, ...sp.list()]); },
  };
})();
OBJ.umbrella.parts.canopy.live = OBJ.umbrella.parts.canopy.map;

// ───────── 금붕어 ─────────
OBJ.fish = (() => {
  // 모든 부품이 물고기 좌표(머리 +x)에 있고, 헤엄은 warp 하나로 함께 휜다
  let ph = 0, sway = 1, turn = 0; const swim = p => { const b = clamp((.75 - p[0]) / 1.5, 0, 1.9), a = .025 + .15 * b * b; return [p[0], p[1], p[2] + sway * a * Math.sin(ph + p[0] * 2.3) + turn * b * b * .5]; };
  const prof = x => { const u = (x + 1) / 2; return [lerp(.10, .50, Math.sin(Math.PI * clamp(u * .84 + .02)) ** .85), lerp(.05, .36, Math.sin(Math.PI * clamp(u * .80 + .03)) ** .9)]; };
  const body = {
    grid: 30, res: 1024, gloss: .95, live: 1, warp: swim, map: d => { const [h, w] = prof(d[0]), r = Math.hypot(d[1], d[2]) || 1, hd = sstep(.35, .8, d[0]); return [d[0] * .80 + .05 * sstep(.955, .995, d[0]), d[1] / r * h * Math.min(1, r * 1.6) * (1 + (d[1] < 0 ? .08 : -.04 * hd)) - .02 * hd, d[2] / r * w * Math.min(1, r * 1.6)]; }, flow: () => X,
    color: (p, n, d, R = () => .5) => { const r = R(), y = p[1] / .5 + (noise(p, 3, 2) - .5) * .5, w = sstep(.56, .66, noise(p, 1.7, 14)); let c = V.mix([.98, .90, .74], [.98, .56, .14], sstep(-.75, -.2, y)); c = V.mix(c, [.90, .24, .08], sstep(.0, .75, y)); c = V.mix(c, [.98, .92, .84], w * .85); return r > .92 ? [1, .82, .44] : r < .06 ? [.78, .16, .10] : c; },
    layers: [{ w: .22, l: .4, cover: 3, amp: .4, turn: .3, sway: .4, dry: .2, h: .3 }, { w: .07, l: .075, cover: 2, amp: .5, jit: .34, turn: .3, dry: .3, h: .8, k: 4, val: .22, color: (p, n, d) => body.color(p, n, d), where: p => p[0] < .36 && p[0] > -.7 ? 1 : 0 }, { w: .04, l: .3, cover: .3, amp: .4, turn: .3, dry: .6, h: .7, val: .3 }],
    extra({ ribbon, R }) { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { ribbon([-.9, -.5, -.1, .3, .65].map(a => V.norm([.40 + .12 * Math.cos(a * 1.4) + R() * .02, a * .75, s * .72])), .028, [.70, .18, .08], null, { dry: .4 }); if (k < 2) ribbon([-.4, 0, .4].map(a => V.norm([1, -.13 - .05 * Math.cos(a * 2), a * .20])), .035, [.52, .12, .10], null, { dry: .2 }); } },
  };
  const eye = { grid: 18, res: 256, sizeK: .35, gloss: 1, map: d => V.mul(d, .098), flow: (p, n, d) => V.cross(d, Z), color: (p, n, d, R = () => .5) => Math.abs(d[2]) > .80 ? [.05, .05, .09] : V.mix([.92, .62, .16], [1, .84, .44], R()), layers: [{ w: .1, l: .2, cover: 4, turn: .1, sway: .1 }] };
  // 지느러미: 뿌리에서 부챗살로 퍼지는 얇은 막. a0±sp 방향, 길이 len(v), 옆으로 벌어짐 z
  const fin = (root, a0, sp, len, z, amp, o = {}) => { const f = u => amp * u ** 1.4, b = root(0); return {
    grid: 14, res: 512, sizeK: .5, gloss: .5, live: 1, map: d => { const q = cyl(d, 6), u = (q[1] + 1) / 2, v = q[0], a = a0 + v * sp, l = len(v) * u, r = root(v); return [r[0] + Math.cos(a) * l, r[1] + Math.sin(a) * l, r[2] + z * l * (1 + .3 * v) + .05 * Math.sin(v * 7) * u + q[2] * .008]; },
    warp: p => { const l = Math.hypot(p[0] - b[0], p[1] - b[1]), w = swim(p), k = Math.atan2(p[1] - b[1], p[0] - b[0]); return [w[0], w[1] + f(l) * .4 * Math.sin(ph * .8 - l * 3 + 1), w[2] + f(l) * Math.sin(ph - l * 3.6 + k * 1.6)]; },
    flow: (p, n, d) => V.sub(p, root(0)), color: (p, n, d, R = () => .5) => { const u = (d[1] + 1) / 2, r = R(); return V.mix(V.mix([.95, .36, .10], [.99, .70, .36], sstep(.2, .65, u)), [1, .93, .84], sstep(.5, 1, u) * .9 + (r - .5) * .3); },
    layers: [{ w: .16, l: .8, cover: 3, amp: .3, turn: .1, sway: .15 }, { w: .035, l: .8, cover: 2, amp: .3, turn: .06, sway: .1, dry: .6, h: .8, val: .34 }], ...o,
  }; };
  const tr = v => [-.74, v * .05, 0], lobe = v => .62 + .52 * v * v * (v > 0 ? 1.25 : .5) + .06 * Math.sin(v * 11), lobe2 = v => .62 + .46 * v * v * (v < 0 ? 1.2 : .5) + .05 * Math.sin(v * 11);
  const parts = {
    body, eye, t0: fin(tr, 2.72, -.50, lobe, .26, .20), t1: fin(tr, 2.72, -.50, lobe, -.26, .20), t2: fin(tr, 3.62, -.46, lobe2, .22, .20), t3: fin(tr, 3.62, -.46, lobe2, -.22, .20),
    top: fin(v => [-.04 - v * .38, .42 - .07 * v * v, 0], 1.98, -.26, v => .56 - .18 * v + .04 * Math.sin(v * 13), 0, .10), low: fin(v => [-.44 - v * .08, -.30, 0], 4.0, .46, v => .46 + .10 * v * v + .03 * Math.sin(v * 9), .10, .12),
    p0: fin(v => [.30, -.20 + v * .06, .25], 3.85, .58, v => .50 + .03 * Math.sin(v * 9), .45, .20), p1: fin(v => [.30, -.20 + v * .06, -.25], 3.85, .58, v => .50 + .03 * Math.sin(v * 9), -.45, .20),
  };
  const FINS = ['t0', 't1', 't2', 't3', 'top', 'low', 'p0', 'p1'], bub = bits(), sx = spring(20, 6), sy = spring(20, 6); let run = 9, acc = 0, pos = [0, 0, 0], fq = I4;
  const pop = (p, n, v) => { for (let i = 0; i < n; i++) { const r = rand(.014, .05); bub.add({ p: V.add(p, [rand(-.08, .08), rand(-.06, .06), rand(-.08, .08)]), v: [rand(-v, v), rand(0, v), rand(-v, v)], g: -.9, k: 1.4, life: rand(1.4, 3), l: r, w: r, a: rand(0, 6), c: [.88, .97, .95], o: .5, s: -1 }); } };
  return {
    name: '금붕어', bg: '#6fa39a', light: '#fff4dc', dist: 6.4, parts, spin: .16, start: qm(Q.axis(X, .20), yaw(-.35)), lean: () => [0, .97, .22],
    mat: { shadow: [.66, .46, .52], deep: [.46, .28, .42], bounce: [.50, .80, .80], line: [.26, .08, .12], line2: [1, .97, .84], spec: .8 },
    act: '물장구', react() { if (run > 1) run = 0; pop(V.add(pos, Q.rot(fq, [.8, 0, 0])), 16, .9); }, reset() { run = 9; ph = 0; sway = 1; turn = 0; bub.clear(); sx.set(0); sy.set(0); pos = [0, 0, 0]; },
    hover(x, y) { sx.to = clamp((x / innerWidth - .5) * 1.2, -.6, .6); sy.to = clamp((.5 - y / innerHeight) * 1.0, -.5, .5); },
    step(dt) { run += dt / 1.7; const f = run < 1 ? Math.sin(Math.PI * run) : 0; sx.step(dt); sy.step(dt); sway = lerp(sway, 1 + f * .8, 1 - Math.exp(-dt * 8)); turn = lerp(turn, -f * .9 - sx.v * .1, 1 - Math.exp(-dt * 6)); ph += dt * (3.6 + f * 15); acc += dt * (.9 + f * 22); if (acc > 1) { acc = 0; pop(V.add(pos, Q.rot(fq, [f ? -.8 : .84, -.03, 0])), f ? 2 : 1, .2); } bub.step(dt, b => { b.p[0] += Math.sin(S.t * 5 + b.a * 3) * dt * .08; }); },
    items(q) {
      const e = run < 1 ? run * run * (3 - 2 * run) * TAU : 0, R = .85; fq = qm(q, yaw(e + sx.x * .0), Q.axis(Z, sy.x * .5), Q.axis(X, run < 1 ? -.5 * Math.sin(Math.PI * run) : 0)); pos = V.add(Q.rot(q, [Math.sin(e) * R + .16, .05 * Math.sin(S.t * 1.3), -(1 - Math.cos(e)) * R]), [sx.x * .35, sy.x * .3, 0]);
      for (const k of ['body', ...FINS]) refresh(parts[k]); const L = [{ part: body, p: pos, q: fq }]; for (const s of [1, -1]) L.push({ part: eye, p: V.add(pos, Q.rot(fq, swim([.55, .07, s * .215]))), q: qm(fq, yaw(s * .35)), mat: { line2: [1, .9, .6], spec: 1 } });
      for (const k of FINS) L.push({ part: parts[k], p: pos, q: fq, late: 1, mat: { spec: .3, shadow: [.78, .60, .62], deep: [.62, .42, .50] } }); return L;
    },
    late(items) { const F = items.filter(i => i.late).sort((a, b) => Q.rot(fq, a.part.mid ||= a.part.map(V.norm([0, .5, .1])))[2] - Q.rot(fq, b.part.mid ||= b.part.map(V.norm([0, .5, .1])))[2]); for (const it of F) { P.fin(common(it)); mesh(it); drawLines(it, it.M); } dabs(bub.list(x => sstep(0, .08, x) * sstep(1, .85, x)).flatMap(b => [b, { ...b, p: V.add(b.p, [-b.l * .35, b.l * .35, .01]), l: b.l * .3, w: b.l * .3, c: [1, 1, 1], o: b.o * 1.5 }])); },
    progs: { fin: [sceneVS, PAINT + `in vec3 wp,vn,vd,vc,op;out vec4 o;void main(){Surf s=surf(wp,vn,vd,vc);if(!gl_FrontFacing)discard;vec3 c=shade(s,1.);float u=vd.y*.5+.5,j=(s.h-.5)*.5+(s.r-.5)*.4;c+=s.a*lightCol*.30*max(dot(-s.N,L),0.); // 얇은 막을 뚫고 오는 빛
 float a=mix(.96,.50,smoothstep(.25,.85,u+j*.3))+j*.45*paint*u;a=mix(a,1.,smoothstep(.45,.1,abs(dot(s.Ng,s.V)))*.5);o=vec4(c,clamp(a,.12,1.));}`] },
  };
})();
