'use strict';
// 물체 하나 = { 이름, 배경, 빛, 부품들, items(회전) → 그릴 목록, 반응 }. 새 물체는 OBJ에 하나 더 넣으면 된다.
const OBJ = {};
const TAU = Math.PI * 2, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], I4 = [0, 0, 0, 1];

// ───────── 레몬 ─────────
OBJ.lemon = (() => {
  const skin = d => { // 양 끝에 꼭지가 있고 조금 찌그러진 몸
    const x = d[0], ax = Math.abs(x), r = .80 * (1 - .2 * ax ** 7) * (1 + (noise(d, 1.6, 2) - .5) * .13 + (noise(d, 4.2, 5) - .5) * .03);
    return [x * (1.0 + .27 * ax ** 13) + (noise(d, 1.3, 8) - .5) * .02 * (1 - ax), d[1] * r, d[2] * r];
  };
  const skinCol = (p, n, d, R = () => .5) => {
    const k = noise(p, 1.5, 4), g = noise(p, 2.2, 9), r = R(), tip = sstep(.72, 1, Math.abs(d[0]));
    let c = V.mix([.985, .80, .10], [.99, .90, .26], k); c = V.mix(c, [.93, .63, .08], sstep(.55, .8, g) * .55);
    c = V.mix(c, [.72, .74, .16], sstep(.6, .85, noise(p, 1.9, 21)) * .5 + tip * .28 * (d[0] > 0 ? 1.3 : .4));
    if (r > .94) c = V.mix(c, [.98, .66, .16], .35); else if (r < .06) c = V.mix(c, [.80, .84, .38], .45); // 가끔 튀는 물감
    return c;
  };
  const body = {
    grid: 48, res: 1024, map: skin, color: skinCol, gloss: .62, sub: { L: (a, b, c) => a[0] + b[0] + c[0] < 0, R: (a, b, c) => a[0] + b[0] + c[0] > 0 },
    flow: (p, n, d) => V.add(V.cross(d, X), V.mul(X, .55)),
    layers: [
      { w: .46, l: .72, cover: 3.4, amp: .8, freq: 1.7, turn: .9, dry: .15, h: .3, jit: .2 },
      { w: .27, l: .42, cover: 1.5, amp: .8, freq: 1.7, turn: .7, dry: .3, h: .4, jit: .14 },
      { w: .11, l: .34, cover: .26, amp: .75, freq: 1.8, turn: .8, dry: .6, h: .5, val: .16, hue: .08 },
      { w: .016, l: .42, cover: .02, amp: .2, turn: .5, dry: .5, h: .8, k: 9, curve: 1.5, taper: 1, color: (p, n, d, R) => R() < .7 ? [1, .93, .55] : [.62, .47, .06] },
    ],
  };
  // 절단면: 앞뒤로 살짝 부푼 얇은 원판
  const rimAt = th => { const e = skin([0, Math.sin(th), Math.cos(th)]); return Math.hypot(e[1], e[2]); };
  const flesh = d => {
    const th = Math.atan2(d[1], d[2]), rho = 2 / Math.PI * Math.acos(clamp(Math.abs(d[0]))), r = rho * rimAt(th) * .999;
    return [Math.sign(d[0]) * .035 * (1 - rho ** 6) * (1 - .5 * Math.exp(-rho * rho * 90)), Math.sin(th) * r, Math.cos(th) * r];
  };
  const SEG = 9, segOf = th => { // 칸 크기가 조금씩 다른 속살
    const t = ((th / TAU + 1) % 1) * SEG, i = Math.floor(t), j = i => (hash3(i % SEG, 5, 1) - .5) * .28; const f = t - i; return { i, f: clamp((f - j(i)) / (1 + j(i + 1) - j(i))) };
  };
  const fleshCol = (p, n, d, R = () => .5) => {
    const th = Math.atan2(p[1], p[2]), rho = Math.hypot(p[1], p[2]) / rimAt(th), s = segOf(th), e = Math.min(s.f, 1 - s.f) * TAU / SEG * rho;
    if (rho > .955) return [.95, .80, .22]; if (rho > .85 || rho < .085) return [.985, .955, .86];
    if (e < .022) return [.98, .94, .80];
    const g = noise(p, 5, s.i), c = V.mix([.96, .80, .34], [.93, .70, .36], g); return V.mix(c, [.99, .90, .55], sstep(.35, .8, rho) * R() * .9);
  };
  const cutFace = {
    grid: 40, res: 1024, map: flesh, color: fleshCol, gloss: .8, flow: p => V.norm([0, p[1], p[2]]),
    layers: [
      { w: .2, l: .3, cover: 2, amp: .22, turn: .4, dry: .3, h: .4, color: () => [.97, .94, .84] },
    ],
    extra({ ribbon, R, size }) {
      const at = (th, rho, side) => { const x = Math.cos(rho * Math.PI / 2), y = Math.sin(rho * Math.PI / 2); return V.norm([side * Math.max(x, .004), Math.sin(th) * y, Math.cos(th) * y]); };
      const line = (a, b, side, n = 7) => Array.from({ length: n }, (_, i) => at(lerp(a[0], b[0], i / (n - 1)), lerp(a[1], b[1], i / (n - 1)), side));
      const inv = i => (i + (hash3(i % SEG, 5, 1) - .5) * .28) / SEG * TAU;
      for (const side of [-1, 1]) {
        for (let i = 0; i < SEG; i++) { // 속살 칸마다 부챗살 터치
          const a = inv(i), b = inv(i + 1), n = Math.round(24 / size), tilt = (hash3(i, 2, 9) - .5) * .5;
          for (let k = 0; k < n; k++) {
            const f = .5 + (R() - .5) * .62, r0 = .15 + R() * .4, r1 = Math.min(.84 - 1.4 * Math.abs(f - .5) ** 3, r0 + .2 + R() * .3), th = lerp(a, b, f), q = R(), spread = (b - a);
            const g = noise([Math.cos(th) * r0, Math.sin(th) * r0, i], 4), c = q > .84 ? [1, .92, .58] : q < .14 ? [.93, .66, .34] : V.mix([.97, .84, .34], [.95, .73, .36], g);
            const wd = Math.min(.13 * size, .06 + r0 * .15) * (.6 + R() * .7);
            ribbon(line([th, r0], [th + (R() - .5) * .05, r1], side), wd, c, V.norm([side, (R() - .5) * .3 + tilt * Math.sin(th), (R() - .5) * .3 + tilt * Math.cos(th)]), { gloss: q > .8 ? .95 : .3, dry: .35, h: .5 });
          }
          ribbon(line([a, .05], [a + (R() - .5) * .03, .9], side, 9), u => .035 + .075 * Math.abs(u - .3) ** 1.3, [.995, .965, .86], [side, 0, 0], { gloss: .3, dry: .25, h: .8 }); // 하얀 막
        }
        for (let i = 0; i < 26; i++) { const a = R() * TAU, l = .4 + R() * .5; ribbon(line([a, .90 + R() * .03], [a + l, .90 + R() * .03], side, 9), .075, R() < .2 ? [.93, .90, .86] : [.99, .97, .90], V.norm([side, (R() - .5) * .3, (R() - .5) * .3]), { gloss: .2, dry: .4, h: .6 }); }
        for (let i = 0; i < 22; i++) { const a = R() * TAU, l = .3 + R() * .5; ribbon(line([a, .982], [a + l, .982], side, 9), .035, R() < .3 ? [.98, .72, .12] : [.97, .85, .22], V.norm([side * .7, Math.sin(a), Math.cos(a)]), { gloss: .5, dry: .5, h: .7 }); }
        for (let i = 0; i < 12; i++) { const a = R() * TAU; ribbon(line([a, .01], [a + .4, .075], side, 5), .05, i < 7 ? [.99, .96, .87] : [.86, .62, .30], [side, 0, 0], { gloss: .2, dry: .3 }); }
        for (let i = 0; i < 3; i++) { const a = inv(i * 3 + 1) + .3, r = .27 + R() * .12; ribbon(line([a, r], [a + .03, r + .12], side, 6), u => .055 * Math.sin(Math.PI * u) ** .7, [.93, .80, .58], V.norm([side, .5, .3]), { gloss: .9, dry: .1, h: .9 }); ribbon(line([a - .07, r + .02], [a - .05, r + .11], side, 6), .012, [.60, .36, .12], [side, -.4, 0], { dry: .2 }); }
      }
    },
  };
  const juicy = { shadow: [.80, .66, .62], deep: [.62, .48, .56] }; // 속살은 빛이 스며 그늘이 옅다
  let cut = 0, vel = 0, on = false;
  return {
    name: '레몬', bg: '#7f9db8', light: '#fff1d0', dist: 6.5, parts: { body, cutFace }, spin: .35,
    mat: { shadow: [.68, .58, .30], deep: [.44, .38, .26], bounce: [.50, .62, .98], line: [.30, .20, .10], line2: [1, .93, .45] },
    start: Q.mul(Q.axis(X, .22), Q.axis(Y, .5)),
    get act() { return on ? '레몬 붙이기' : '레몬 자르기'; }, react() { on = !on; vel += on ? 1.5 : 0; }, reset() { on = false; cut = vel = 0; },
    step(dt) { vel += ((on ? 1 : 0) - cut) * 70 * dt - vel * 11 * dt; cut = Math.max(0, cut + vel * dt); },
    items(q) {
      const o = [], c = Math.min(cut, 1.2), p = [-1.18 - .12 * c, .06, 0], tilt = Q.axis([.1, .25, 1], .42), s = 1.02 - .2 * c;
      if (c < .003) o.push({ part: body, p, q: Q.mul(q, tilt), s });
      else for (const k of [-1, 1]) { // 잘린 두 쪽이 벌어지며 속살을 보인다
        const h = Q.mul(Q.mul(q, tilt), Q.axis(Y, k * c * 1.02)), at = V.add(p, Q.rot(Q.mul(q, tilt), [k * c * .80 * s, k * c * .02, -.1 * c])); o.push({ part: body, cut: k < 0 ? 'L' : 'R', p: at, q: h, s }, { part: cutFace, p: at, q: h, s, mat: juicy });
      }
      const free = Q.mul(q, Q.mul(Q.axis(Z, -.28), Q.mul(Q.axis(X, .95), Q.axis(Z, Math.PI / 2)))), r = [1.42 + .3 * c, -.18 - .1 * c, 0];
      o.push({ part: body, cut: 'L', p: r, q: free, s: .98 }, { part: cutFace, p: r, q: free, s: .98, mat: juicy }); return o;
    },
  };
})();

// 모서리가 둥근 원기둥: 반지름 1, 높이 ±1
const cyl = (d, p = 9) => { const r = Math.hypot(d[0], d[2]), k = (r ** p + Math.abs(d[1]) ** p) ** (1 / p); return [d[0] / k, d[1] / k, d[2] / k]; };
const meridian = (p, n, d) => V.sub(Y, V.mul(d, d[1]));

// ───────── 호박 등 ─────────
OBJ.pumpkin = (() => {
  const shell = d => {
    const th = Math.atan2(d[0], d[2]), r = Math.hypot(d[0], d[2]), g = (Math.sin(th * 5 + .5 + .25 * Math.sin(th * 2)) ** 2 + .022) ** .32, lob = 1 - .17 * (1 - g) * Math.min(1, r * 1.5);
    const w = 1.12 * lob * (1 + .05 * Math.sin(th + 1) + (noise(d, 1.5, 3) - .5) * .08);
    const y = .84 * d[1] * (1 + .06 * d[0]) - Math.sign(d[1]) * .24 * Math.exp(-r * r / .07) - .03 * Math.sin(th * 2);
    return [d[0] * w, y * (.94 + .06 * g), d[2] * w];
  };
  const inside = d => V.mul(shell(d), .85);
  const smooth = (pts, n = 5) => pts.flatMap((p, i) => { // Catmull-Rom. 세 번째 값이 1이면 뾰족한 모서리
    const N = pts.length, a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], c = pts[(i + 2) % N], m = (u, v, k) => k ? [0, 0] : [(v[0] - u[0]) * .5, (v[1] - u[1]) * .5], t0 = p[2] ? m(p, b) : m(a, b), t1 = b[2] ? m(p, b) : m(p, c);
    return Array.from({ length: n }, (_, k) => { const t = k / n, h = t * t * (3 - 2 * t), q = t * (1 - t) ** 2, r = t * t * (t - 1); return [0, 1].map(j => p[j] * (1 - h) + b[j] * h + t0[j] * q + t1[j] * r); });
  });
  // 새로 그린 얼굴: 한쪽 눈을 치켜뜬 장난스러운 표정 (정면 투영 좌표)
  const HOLES = [
    [[-.60, .20, 1], [-.50, .36], [-.32, .40], [-.17, .17, 1], [-.36, .13]],
    [[.15, .20, 1], [.22, .43], [.42, .50], [.63, .36, 1], [.55, .19], [.34, .14]],
    [[-.05, .02, 1], [.01, .13], [.07, .01, 1], [.01, -.03]],
    [[-.70, -.05, 1], [-.50, -.17], [-.36, -.205, 1], [-.33, -.12, 1], [-.20, -.135, 1], [-.20, -.235, 1], [.02, -.255], [.17, -.24, 1], [.19, -.14, 1], [.33, -.115, 1], [.34, -.20, 1], [.52, -.12], [.72, .06, 1], [.62, -.22], [.40, -.38], [.23, -.425, 1], [.20, -.33, 1], [.06, -.345, 1], [.04, -.455, 1], [-.22, -.42], [-.52, -.28]],
  ].map(h => smooth(h));
  const seg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y)); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
  const sdf = (u, v) => { let best = 9; for (const h of HOLES) { let d = 9, c = false; for (let i = 0, j = h.length - 1; i < h.length; j = i++) { d = Math.min(d, seg([u, v], h[i], h[j])); if ((h[i][1] > v) !== (h[j][1] > v) && u < (h[j][0] - h[i][0]) * (v - h[i][1]) / (h[j][1] - h[i][1]) + h[i][0]) c = !c; } best = Math.min(best, c ? -d : d); } return best; };
  const faceD = d => d[2] > .3 ? sdf(d[0] / d[2], d[1] / d[2]) : 1;
  const col = (p, n, d, R = () => .5) => {
    const th = Math.atan2(d[0], d[2]), g = Math.abs(Math.sin(th * 5 + .5 + .25 * Math.sin(th * 2))), r = R();
    let c = V.mix([.96, .50, .10], [.98, .64, .20], noise(p, 2, 4)); c = V.mix([.66, .22, .10], c, sstep(.05, .55, g)); c = V.mix(c, [.55, .56, .22], sstep(.55, .8, d[1]) * .6 * noise(p, 4, 7)); c = V.mix(c, [.93, .36, .22], sstep(.55, .8, noise(p, 1.7, 15)) * .5);
    if (r > .94) c = V.mix(c, [1, .80, .48], .6); else if (r < .06) c = V.mix(c, [.80, .34, .42], .55); return c;
  };
  const outer = {
    grid: 80, res: 1024, map: shell, color: col, gloss: .55, flow: meridian,
    layers: [
      { w: .40, l: .8, cover: 3, amp: .5, freq: 1.7, turn: .5, sway: .8, dry: .15, h: .35 },
      { w: .22, l: .55, cover: 1.6, amp: .5, freq: 2, turn: .4, sway: .8, dry: .35, h: .45 },
      { w: .09, l: .4, cover: .4, amp: .5, freq: 2, turn: .4, dry: .7, h: .6, val: .2, hue: .08 },
      { w: .018, l: .5, cover: .035, amp: .2, turn: .3, sway: .5, dry: .4, h: .8, k: 9, curve: .8, taper: 1, color: (p, n, d, R) => R() < .55 ? [1, .78, .42] : [.45, .14, .10] },
    ],
  };
  const flesh = (p, n, d, R = () => .5) => V.mix([.96, .62, .20], [.90, .42, .14], noise(p, 3, 2) * .7 + R() * .3);
  const inner = { grid: 40, res: 512, map: inside, color: flesh, gloss: .2, flow: meridian, layers: [{ w: .34, l: .7, cover: 3, amp: .4, dry: .3 }, { w: .13, l: .5, cover: 1, amp: .5, dry: .7, h: .7, val: .3 }] };
  const stem = {
    grid: 28, res: 1024, sizeK: .6, gloss: .3, flow: () => Y,
    map: d => { const q = cyl(d, 7), t = (q[1] + 1) / 2, th = Math.atan2(q[0], q[2]), R = (.13 + .15 * (1 - t) ** 4 + .035 * t ** 6) * (1 + .16 * Math.cos(th * 5 + t * 2)); return [q[0] * R + .26 * t * t, .56 + .52 * t - .05 * t * t, q[2] * R - .05 * t]; },
    color: (p, n, d, R = () => .5) => d[1] > .86 ? [.80, .72, .46] : V.mix([.36, .42, .16], [.62, .58, .26], noise(p, 7, 1) * .7 + R() * .4),
    layers: [{ w: .16, l: .4, cover: 3, amp: .35, turn: .3, dry: .3 }, { w: .05, l: .4, cover: 1, amp: .4, turn: .2, dry: .6, h: .8, val: .3 }],
  };
  const dirOf = p => V.norm([p[0], p[1], 1]);
  let sdfTex, edges, walls;
  const setup = () => { // 뚫린 얼굴 마스크, 두께가 보이는 벽, 새긴 자리의 손그림 선
    const n = 256, a = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = sdf((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1);
    sdfTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sdfTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, n, n, 0, gl.RED, gl.FLOAT, a); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const w = [], I = [], e = [];
    for (const h of HOLES) {
      const m = h.length, base = w.length / 12, ps = h.map(dirOf), side = h.map((p, i) => { const a = shell(ps[(i + m - 1) % m]), b = shell(ps[(i + 1) % m]), t = V.norm(V.sub(b, a)), s = V.norm(V.cross(t, ps[i])), c = [p[0] + s[0] * .01, p[1] + s[1] * .01]; return sdf(...c) < 0 ? s : V.mul(s, -1); });
      ps.forEach((d, i) => { for (const f of [shell, d => V.mul(shell(d), .84)]) w.push(...f(d), ...side[i], ...d, ...flesh(shell(d))); const a = base + i * 2, b = base + (i + 1) % m * 2; I.push(a, a + 1, b, b, a + 1, b + 1); const E = k => [...V.mul(shell(ps[k]), 1.002), ...side[k]], j = (i + 1) % m; e.push(...E(i), -1, ...E(i), 1, ...E(j), -1, ...E(j), -1, ...E(i), 1, ...E(j), 1); });
    }
    walls = { cuts: { all: { vao: vao(new Float32Array(w), [3, 3, 3, 3], new Uint32Array(I)) } } }; edges = vao(new Float32Array(e), [3, 3, 1]); edges.n = e.length / 7;
  };
  let on = true, glow = 1, flick = 1;
  return {
    name: '호박 등', bg: '#23525c', light: '#e8b79c', dist: 6.3, parts: { outer, inner, stem }, spin: .3, lean: t => [.10 * Math.sin(t * .4), .97, .22], start: Q.mul(Q.axis(X, .16), Q.axis(Y, -.16)),
    mat: { shadow: [.50, .30, .36], deep: [.28, .17, .28], bounce: [.24, .56, .72], line: [.16, .05, .08], line2: [1, .70, .30], spec: .7 },
    get act() { return on ? '속 불 끄기' : '속 불 켜기'; }, react() { on = !on; }, reset() { on = true; glow = 1; },
    step(dt) { glow += ((on ? 1 : 0) - glow) * Math.min(1, dt * (on ? 5 : 8)); flick = .92 + .10 * noise([S.t * 3.2, 0, 0]) + .05 * noise([S.t * 9, 3, 0]); },
    glow: () => ({ p: [0, -.1, 0], c: [1, .55, .15], r: .55, k: glow * flick * .34 }),
    items(q) { if (!walls) setup(); const u = { mask: sdfTex, glow: glow * flick }, a = { p: [0, -.12, 0], q, s: 1.12 }; return [{ part: inner, ...a, prog: 'lamp', flip: 1, noLine: 1, u }, { part: walls, ...a, prog: 'lamp', flip: 2, noLine: 1, u, tex: inner }, { part: outer, ...a, prog: 'rind', u, a2c: 1, edges }, { part: stem, ...a }]; },
    progs: {
      rind: [sceneVS, PAINT + `in vec3 wp,vn,vd,vc,op;uniform sampler2D mask;uniform float glow;out vec4 o;
void main(){float d=vd.z>.25?texture(mask,vd.xy/vd.z*.5+.5).r:1.;if(vd.z>.25&&max(abs(vd.x),abs(vd.y))>vd.z*.98)d=.3;float a=clamp(.5+d/max(fwidth(d),1e-4),0.,1.);if(a<.02)discard;
 Surf s=surf(wp,vn,vd,vc);vec3 c=shade(s,1.)*mix(1.,.55+.45*smoothstep(.02,.34,d+(s.r-.5)*.1*paint),glow*paint); // 빛나는 구멍 둘레는 어둡게 눌러 대비를 준다
 float e=d+(s.h-.5)*.05*paint+(s.r-.5)*.03*paint; // 새긴 가장자리의 밝은 속살과 새어 나오는 빛
 c=mix(c,mix(s.a,vec3(1.,.62,.28),.7)*mix(.62,.92,glow),(1.-smoothstep(.008,.014,e))*.9);
 float lk=mix(exp(-d*13.),mix(smoothstep(.080,.066,e)*.22+smoothstep(.042,.032,e)*.16,exp(-e*22.)*.42,soft*.8),paint);c+=vec3(1.,.42,.06)*lk*glow*.55*mix(1.,s.a.r,.5);
 c+=vec3(.55,.13,.01)*glow*.16*smoothstep(.5,.2,dot(s.N,L));
 o=vec4(c,a);}`],
      lamp: [sceneVS, PAINT + `in vec3 wp,vn,vd,vc,op;uniform float glow,flip;out vec4 o;
void main(){Surf s=surf(wp,flip==1.?-vn:vn,vd,vc);if(flip==1.)s.N=normalize(mix(s.Ng,-s.N,.8));vec3 dark=shade(s,.25)*vec3(.42,.34,.40);
 float r=length(op-vec3(0,-.45,0));float t=1.18-r*.50+(s.h-.5)*.30*paint+(s.r-.5)*.42*paint;if(flip==2.)t+=.02-.25*smoothstep(.85,1.05,length(op)/1.05);
 vec3 lo=vec3(.80,.24,.03),md=vec3(1.05,.60,.08),hi=vec3(1.22,.98,.30),wh=vec3(1.35,1.22,.72);
 vec3 g=mix(mix(mix(lo,md,smoothstep(.40,.48,t)),hi,smoothstep(.62,.70,t)),wh,smoothstep(.90,.98,t));vec3 g0=mix(lo,hi,clamp(t,0.,1.2));
 o=vec4(mix(dark,mix(g0,g,paint)*(.6+.4*glow),glow),1);}`],
    },
  };
})();

// ───────── 촛불 ─────────
OBJ.candle = (() => {
  const R0 = .44, H0 = .92, DR = Array.from({ length: 8 }, (_, i) => ({ a: i * .82 + hash3(i, 1, 2) * .6, l: .35 + hash3(i, 3, 4) * 1.05, w: .13 + hash3(i, 5, 6) * .1 }));
  const wax = d => {
    const q = cyl(d, 8), th = Math.atan2(q[0], q[2]), r = Math.hypot(q[0], q[2]), y = q[1] * H0; let b = 0;
    for (const { a, l, w } of DR) { let k = Math.abs(((th - a) % TAU + TAU + Math.PI) % TAU - Math.PI) / w; const end = H0 - l, t = y - end; b = Math.max(b, Math.exp(-k * k) * (.055 + .05 * Math.exp(-((t - .06) ** 2) / .008)) * sstep(-.05, .06, t)); }
    const R = R0 * (1 + .05 * (1 - (y / H0 + 1) / 2) + (noise([Math.cos(th), y, Math.sin(th)], 1.8, 3) - .5) * .06) + b * sstep(.8, 1, r);
    const top = y > 0 ? sstep(.75, 1, q[1]) * ((noise([Math.cos(th) * 1.2, 0, Math.sin(th) * 1.2], 1, 9) - .5) * .16 * r - .13 * (1 - sstep(.45, .86, r))) : 0;
    return [q[0] * R, y + top, q[2] * R];
  };
  const body = {
    grid: 56, res: 1024, map: wax, gloss: .6, flow: (p, n) => Math.abs(n[1]) > .7 ? V.cross(n, p) : Y,
    color: (p, n, d, R = () => .5) => { const r = R(); let c = V.mix([.93, .88, .80], [.86, .80, .82], noise(p, 2.2, 2)); if (r > .92) c = [.98, .86, .74]; else if (r < .08) c = [.76, .74, .84]; return c; },
    layers: [
      { w: .3, l: .8, cover: 3, amp: .55, freq: 2, turn: .35, sway: .6, dry: .15, h: .35 }, { w: .17, l: .55, cover: 1.4, amp: .5, freq: 2.3, turn: .3, sway: .6, dry: .35, h: .5 },
      { w: .07, l: .4, cover: .35, amp: .5, turn: .3, dry: .7, h: .7, val: .16 }, { w: .014, l: .4, cover: .03, amp: .2, turn: .3, k: 8, dry: .4, h: .8, taper: 1, color: (p, n, d, R) => R() < .5 ? [1, .97, .90] : [.50, .42, .56] },
    ],
  };
  const dish = {
    grid: 44, res: 1024, gloss: .95, map: d => { const q = cyl(d, 6), r = Math.hypot(q[0], q[2]), u = sstep(.62, 1, r); return [q[0] * (.98 + .02 * Math.sin(Math.atan2(q[0], q[2]) * 3)), q[1] * .055 + .17 * u * u - H0 - .05, q[2] * .98]; }, flow: p => V.cross(Y, p),
    color: (p, n, d, R = () => .5) => V.mix([.30, .44, .46], [.44, .56, .50], noise(p, 3, 1) * .7 + R() * .4),
    layers: [{ w: .22, l: .7, cover: 3, amp: .3, turn: .25, sway: .3, dry: .2 }, { w: .08, l: .6, cover: 1, amp: .4, turn: .2, sway: .3, dry: .6, h: .7, val: .25, hue: .1 }, { w: .02, l: .5, cover: .05, turn: .1, sway: .1, taper: 1, color: () => [.80, .86, .74] }],
  };
  const wickP = t => [.05 * t * t, H0 - .16 + .30 * t, .02 * t];
  const wick = { grid: 10, res: 256, sizeK: .3, gloss: .1, flow: () => Y, map: d => { const q = cyl(d, 5), t = (q[1] + 1) / 2, c = wickP(t); return [c[0] + q[0] * .026, c[1], c[2] + q[2] * .026]; }, color: p => V.mix([.22, .15, .16], [.12, .08, .10], .5), layers: [{ w: .2, l: .4, cover: 2 }] };
  // 불꽃: 심지에서 위로 흘러가는 마디들. 아래 마디의 흔들림이 위로 옮겨 가고, 바람은 위쪽을 더 민다
  const N = 36, off = Array.from({ length: N }, () => [0, 0, 0]), pts = Array.from({ length: N }, () => [0, 0, 0]);
  let on = true, lit = 1, smoke = 0, wind = [0, 0], base = [0, 0, 0], grp = { p: [0, -1.06, 0], s: 1 }, ribbonV, data = new Float32Array(N * 2 * 5);
  const place = q => { base = V.add(grp.p, Q.rot(q, wickP(.93))); };
  const sim = dt => {
    const rate = N * 1.35; for (let i = N - 1; i > 0; i--) { const u = i / N, k = Math.min(1, rate * dt), w = 1.1 * u; for (const j of [0, 2]) off[i][j] += (off[i - 1][j] - off[i][j]) * k + (j ? 0 : wind[0] * w * dt); off[i][1] += -off[i][1] * Math.min(1, dt * 5) + wind[1] * w * dt; }
    const t = S.t, a = .24; off[0] = [base[0] + 0, 0, base[2]]; for (const i of [2, 3, 4]) { off[i][0] += Math.cos(t * 5.2 + Math.sin(t * 1.9) * 1.4) * a * dt * 9; off[i][2] += Math.sin(t * 6.1) * a * dt * 6; }
    const L = 2.35 / (N - 1), h = Math.max(lit, smoke > .01 ? .9 : 0); pts[0] = base; for (let i = 1; i < N; i++) { const s = [off[i][0] - off[i - 1][0], L, off[i][2] - off[i - 1][2]]; s[1] += clamp(off[i][1] * .12, -.03, .03); pts[i] = V.mad(pts[i - 1], V.norm(s), L * h); }
  };
  return {
    name: '촛불', bg: '#3a2438', light: '#c9c4e6', dist: 8.6, parts: { body, dish, wick }, spin: .28, start: Q.mul(Q.axis(X, .30), Q.axis(Y, .3)), lean: () => [0, Math.cos(.3), Math.sin(.3)],
    mat: { shadow: [.66, .56, .74], deep: [.42, .34, .56], bounce: [.62, .40, .66], line: [.16, .08, .16], line2: [1, .84, .62], spec: .5 },
    get act() { return on ? '촛불 끄기' : '촛불 켜기'; }, react() { on = !on; if (!on) smoke = 1; }, reset() { on = true; lit = 1; smoke = 0; wind = [0, 0]; place(S.q); for (const o of off) { o[0] = base[0]; o[1] = 0; o[2] = base[2]; } },
    hover(x, y, dx, dy) { const c = proj(pts[N >> 1]), r = Math.hypot(x - c[0], y - c[1]) / innerHeight, k = Math.exp(-r * r * 9) * 70 / innerHeight; wind[0] = clamp(wind[0] + dx * k, -7, 7); wind[1] = clamp(wind[1] - dy * k, -5, 5); },
    step(dt) { lit += ((on ? 1 : 0) - lit) * Math.min(1, dt * (on ? 4 : 9)); if (on) smoke = Math.max(0, smoke - dt * 2); else smoke = Math.max(0, smoke - dt * .33); const f = Math.exp(-dt * 3.2); wind[0] *= f; wind[1] *= f; place(S.q); for (let k = 0; k < 2; k++) sim(dt / 2); },
    glow: () => ({ p: pts[12], c: [1, .30, .10], r: .52, k: lit * (.25 + .1 * noise([S.t * 5, 1, 1])) }),
    items(q) { const u = { fire: V.add(pts[6], [0, .05, .12]), lit: lit * (.9 + .15 * noise([S.t * 6, 0, 0])) }; return [{ part: body, ...grp, q, prog: 'wax', u: { ...u, sss: 1 } }, { part: dish, ...grp, q, prog: 'wax', u: { ...u, sss: 0 }, mat: { spec: 1.3, shadow: [.50, .48, .62] } }, { part: wick, ...grp, q, prog: 'wax', u: { ...u, sss: .15 }, noLine: 1 }]; },
    base: () => base,
    late() {
      if (lit < .01 && smoke < .01) return; ribbonV ||= vao(data.byteLength, [3, 2], null, gl.DYNAMIC_DRAW); const w = .46;
      for (let i = 0; i < N; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], s = V.norm(V.mix(V.norm(V.cross(V.sub(b, a), V.sub(cam.eye, pts[i]))), X, .65 * (1 - i / N))), k = i * 10; for (const e of [0, 1]) data.set([...V.mad(i ? pts[i] : V.add(pts[0], [0, -.10, 0]), s, (e * 2 - 1) * w), i / (N - 1), e * 2 - 1], k + e * 5); }
      gl.bindBuffer(gl.ARRAY_BUFFER, ribbonV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      P.flame({ VP: cam.VP, t: S.t % 600, lit, smoke, paint: S.paint, stroke: S.stroke, line: S.line }); gl.bindVertexArray(ribbonV.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, N * 2);
    },
    progs: {
      wax: [sceneVS, PAINT + `in vec3 wp,vn,vd,vc,op;uniform vec3 fire;uniform float lit,sss;out vec4 o;
void main(){Surf s=surf(wp,vn,vd,vc);vec3 c=shade(s,1.)*mix(.86,.62,lit);vec3 F=fire-wp;float r=length(F);F/=r;
 float f=max(dot(s.N,F)*.75+.25,0.)/(.25+r*r*1.1)*lit;float q=f+((s.h-.5)*.12+(s.r-.5)*.14)*paint*min(1.,f*4.);float qp=smoothstep(.10,.15,q)*.20+smoothstep(.26,.33,q)*.28+smoothstep(.52,.62,q)*.34;
 c+=s.a*mix(vec3(1.,.40,.16),vec3(1.,.78,.44),smoothstep(.2,.8,f))*mix(f*.8,qp,paint);
 float th=smoothstep(.05,.95,op.y+(s.h-.5)*.35*paint+(s.r-.5)*.4*paint);float tq=mix(th,smoothstep(.15,.22,th)*.3+smoothstep(.45,.52,th)*.32+smoothstep(.78,.86,th)*.38,paint);
 c=mix(c,vec3(1.08,.50,.20)*s.a+vec3(.12,.05,0.)*tq,tq*sss*lit*.72);o=vec4(c,1);}`],
      flame: [`layout(location=0)in vec3 p;layout(location=1)in vec2 q;uniform mat4 VP;out vec2 uv;void main(){uv=q;gl_Position=VP*vec4(p,1);}`, NOISE + `in vec2 uv;uniform float t,lit,smoke,paint,stroke,line;out vec4 o;
void main(){float u=uv.x,v=uv.y;float b=n2(vec2(u*7.5-t*3.6,3.));
 float w=(.190+.15*exp(-pow((u-.09)/.075,2.))+.05*exp(-pow((u-.34)/.16,2.)))*smoothstep(-.02,.06,u)*pow(max(1.-u,0.),.42)*(.46+1.02*b); // 위로 옮겨 가는 잘록함
 float hair=n2(vec2(v*13.,u*3.2-t*3.4))*.6+n2(vec2(v*29.+3.,u*6.-t*5.))*.4;float k=paint*min(stroke,1.3);
 float x=abs(v)/max(w,.004);x+=((hair-.5)*.75+(n2(vec2(v*4.+7.,u*7.-t*4.2))-.5)*.5)*k*(.35+u);x+=smoothstep(.55,1.,u)*(n2(vec2(1.,u*7.-t*5.))-.25)*1.9;
 float aa=mix(.30,.07,paint);float A=smoothstep(1.+aa,1.-aa,x)*lit;
 float y=x+u*.50;vec3 c=mix(vec3(1.36,1.08,.74),vec3(1.32,.60,.34),smoothstep(.30-aa,.30+aa,y));c=mix(c,vec3(1.20,.26,.12),smoothstep(.66-aa,.66+aa,y));c=mix(c,vec3(.80,.07,.07),smoothstep(1.04-aa,1.04+aa,y));
 c=mix(c,vec3(.30,.34,.86),smoothstep(.065,.012,u+(hair-.5)*.04)*.7);
 vec4 f=vec4(c*A,A);float g=exp(-pow(abs(v)/(.20+w*.7),2.)*1.1)*smoothstep(1.,.5,u)*smoothstep(0.,.12,u)*smoothstep(1.,.75,abs(v))*lit;f.rgb+=vec3(.95,.12,.04)*g*.42*(1.-A)*(1.+(hair-.5)*.8*k);
 float sw=.05+.20*u,sx=abs(v+(n2(vec2(u*4.-t*1.6,1.))-.5)*.25*u)/sw+(hair-.5)*1.1;float sa=smoothstep(1.1,.7,sx)*smoothstep(1.,.45,u)*smoothstep(0.,.35,smoke)*smoothstep(1.-smoke-.35,1.-smoke+.1,u+.2)*.5*(1.-lit);
 o=f+vec4(vec3(.62,.56,.66)*sa,sa);}`],
    },
  };
})();

// ───────── 오이가 든 유리병 ─────────
OBJ.jar = (() => {
  const R1 = .74, H1 = 1.12, prof = y => 1 - .24 * sstep(.52, .74, y) + .035 * sstep(.90, .93, y) - .03 * sstep(-.86, -1, y); // 어깨와 목
  const glassMap = d => { const q = cyl(d, 9), th = Math.atan2(q[0], q[2]), r = R1 * prof(q[1]) * (1 + .012 * Math.sin(th * 3 + q[1] * 2)); return [q[0] * r, q[1] * H1, q[2] * r]; };
  const glass = {
    grid: 56, res: 1024, map: glassMap, gloss: .9, flow: () => Y, color: () => [.80, .90, .88],
    layers: [{ w: .34, l: 1.1, cover: 2.6, amp: .42, freq: 1.8, turn: .12, sway: .25, dry: .2, h: .3 }, { w: .12, l: .8, cover: .8, amp: .4, freq: 2, turn: .12, sway: .2, dry: .6, h: .6 }],
  };
  const lid = {
    grid: 40, res: 1024, gloss: .9, map: d => { const q = cyl(d, 5), th = Math.atan2(q[0], q[2]), r = .635 * (1 + .003 * Math.cos(th * 34) * sstep(.8, 1, Math.hypot(q[0], q[2])) * (1 - Math.abs(q[1]))); return [q[0] * r, q[1] * .13 + 1.09, q[2] * r]; }, flow: (p, n) => Math.abs(n[1]) > .6 ? X : V.cross(Y, p),
    color: (p, n, d, R = () => .5) => { const s = Math.abs(n[1]) > .6 && Math.hypot(p[0], p[2]) < .46; return V.mix(s ? [.90, .84, .70] : [.70, .20, .20], s ? [.94, .72, .52] : [.86, .34, .24], noise(p, 4, 2) * .6 + R() * .4); },
    layers: [{ w: .2, l: .5, cover: 3, amp: .3, turn: .3, sway: .5, dry: .2 }, { w: .07, l: .35, cover: .9, amp: .35, turn: .3, dry: .6, h: .7, val: .24 }],
  };
  const cuke = {
    grid: 36, res: 1024, sizeK: .62, gloss: .7, flow: () => Y,
    map: d => { const q = cyl(d, 3.2), t = q[1], th = Math.atan2(q[0], q[2]), b = Math.max(0, noise([Math.cos(th) * 2, t * 6, Math.sin(th) * 2], 2.2, 5) - .66) * .11, r = .205 * (1 - .10 * t) * (1 + .03 * Math.cos(th * 5)) + b; return [q[0] * r + .05 * (1 - t * t), t * .72 + .06 * Math.max(0, t - .93) / .07 * (1 - Math.hypot(q[0], q[2])), q[2] * r]; },
    color: (p, n, d, R = () => .5) => {
      const th = Math.atan2(d[0], d[2]), s = noise([Math.cos(th) * 3, p[1] * .7, Math.sin(th) * 3], 1.7, 8), r = R(); let c = V.mix([.16, .34, .12], [.32, .46, .15], noise(p, 3, 3)); c = V.mix(c, [.60, .68, .28], sstep(.58, .72, s) * .75); c = V.mix(c, [.80, .80, .36], sstep(.25, .62, -p[1]) * .55);
      if (r > .93) c = [.86, .88, .50]; else if (r < .08) c = [.10, .26, .20]; return c;
    },
    layers: [
      { w: .22, l: .6, cover: 3, amp: .5, freq: 3, turn: .2, sway: .3, dry: .2, h: .4 }, { w: .1, l: .5, cover: 1.6, amp: .5, freq: 3, turn: .15, sway: .3, dry: .5, h: .6 }, { w: .035, l: .5, cover: .5, amp: .4, turn: .1, sway: .2, dry: .5, h: .7, val: .3 },
      { w: .034, l: .04, cover: .035, amp: .2, turn: 1, k: 3, dry: .1, h: .9, color: () => [.88, .90, .58] },
    ],
  };
  // 오이 넷: 공 네 개씩 이은 막대로 셈한다 (병 좌표)
  const r0 = .205, gap = .35, NB = 4, K = [[-.30, .02, .22, 0], [.30, -.05, .24, 1], [.27, .06, -.27, 2], [-.27, 0, -.27, 3]]; let B, lastQ, acc = 0, slosh = [0, 0], sv = [0, 0], full = .80;
  const fresh = () => { B = K.map(([x, y, z, i]) => ({ p: [-1.5, -.5, .5, 1.5].map(k => [x, y - .3 + k * gap, z]), v: [0, 0, 0, 0].map(() => [0, 0, 0]), q: Q.axis(Y, i * 2.1) })); lastQ = null; slosh = [0, 0]; sv = [0, 0]; };
  const inR = y => { const t = y / H1; return (R1 * prof(t) - .035) - r0; };
  const sub = (h, g) => {
    for (const b of B) b.o = b.p.map((p, i) => { const v = b.v[i] = V.mul(V.mad(b.v[i], g, h), Math.exp(-h * 1.7)), o = p.slice(); b.p[i] = V.mad(p, v, h); return o; });
    for (let it = 0; it < 5; it++) {
      for (const b of B) for (const [i, j, L] of [[0, 1, gap], [1, 2, gap], [2, 3, gap], [0, 2, gap * 2], [1, 3, gap * 2], [0, 3, gap * 3]]) { const d = V.sub(b.p[j], b.p[i]), l = V.len(d) || 1, k = (l - L) / l / 2; b.p[i] = V.mad(b.p[i], d, k); b.p[j] = V.mad(b.p[j], d, -k); }
      for (let a = 0; a < NB; a++) for (let c = a + 1; c < NB; c++) for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) { const p = B[a].p[i], q = B[c].p[j], d = V.sub(q, p), l = V.len(d), m = r0 * 1.94; if (l < m && l > 1e-5) { const k = (m - l) / l / 2; B[a].p[i] = V.mad(p, d, -k); B[c].p[j] = V.mad(q, d, k); } }
      for (const b of B) for (const p of b.p) { p[1] = clamp(p[1], -H1 + .05 + r0, H1 - .16 - r0); const r = Math.hypot(p[0], p[2]), m = Math.max(.05, inR(p[1])); if (r > m) { p[0] *= m / r; p[2] *= m / r; } }
    }
    for (const b of B) { b.v = b.p.map((p, i) => V.mul(V.sub(p, b.o[i]), 1 / h)); const ax = V.norm(V.sub(b.p[3], b.p[0])); b.q = Q.norm(Q.mul(Q.between(Q.rot(b.q, Y), ax), b.q)); }
  };
  const level = q => { const u = Q.rot(Q.conj(q), Y), n = V.norm([slosh[0], 1, slosh[1]]), sup = Math.hypot(H1 * u[1], R1 * Math.hypot(u[0], u[2])); return { n, d: (2 * full - 1) * sup }; };
  return {
    name: '오이 병', bg: '#b79a80', light: '#fff4e4', dist: 7, parts: { glass, lid, cuke }, spin: .3, wait: 4.5, start: Q.mul(Q.axis(Z, -.10), Q.mul(Q.axis(X, .22), Q.axis(Y, .4))), lean: t => [.24 * Math.sin(t * .55), .95, .22],
    mat: { shadow: [.50, .56, .52], deep: [.30, .36, .42], bounce: [.62, .66, .92], line: [.10, .18, .16], line2: [1, .98, .90], spec: .9, bump: .62 },
    get act() { return '병 흔들기'; }, react() { S.w = [1.2, 0, 4.2]; S.idle = 0; }, reset: () => fresh(), where: () => B.flatMap(b => b.p),
    step(dt) {
      acc = Math.min(.05, acc + dt); const q = S.q; if (lastQ) { // 병이 돌 때 속은 조금 늦게 따라온다
        const inv = Q.mul(Q.conj(q), lastQ), w = V.sub(Q.rot(q, Y), Q.rot(lastQ, Y)); for (const b of B) { b.p = b.p.map(p => V.mix(p, Q.rot(inv, p), .45)); b.v = b.v.map(v => Q.rot(inv, v)); } sv[0] += w[0] * 7; sv[1] += w[2] * 7;
      } lastQ = q; for (let j = 0; j < 2; j++) { sv[j] += -slosh[j] * 90 * dt - sv[j] * 3 * dt; slosh[j] = clamp(slosh[j] + sv[j] * dt, -.5, .5); }
      const g = Q.rot(Q.conj(q), [0, -2.6, 0]); while (acc > 1 / 120) { sub(1 / 120, g); acc -= 1 / 120; }
    },
    items(q) {
      const a = { p: [0, -.06, 0], q, s: 1.06 }, wet = { shadow: [.52, .60, .42], deep: [.34, .42, .34], spec: .45 };
      return [{ part: lid, ...a }, ...B.map((b, i) => ({ part: cuke, p: V.add(a.p, Q.rot(q, V.mul(V.mix(b.p[1], b.p[2], .5), a.s))), q: Q.mul(q, b.q), s: a.s, mat: wet })), { part: glass, ...a, late: 1 }];
    },
    late(items) {
      const it = items.at(-1); it.mat = { bump: .10 }; const l = level(S.q), u = { ...common(it), lvl: [...l.n, l.d * it.s + V.dot(l.n, it.p)], res: [W, H], brine: [.80, .90, .50] };
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); P.glass({ ...u, back: 1, T3: bgTex[0] }); mesh(it); gl.cullFace(gl.BACK); resolve();
      gl.disable(gl.BLEND); gl.depthMask(true); P.glass({ ...u, back: 0, T3: FB.main.t }); mesh(it); gl.depthMask(false); gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); drawLines(it, it.M); drawLines(items[0], items[0].M);
    },
    progs: {
      glass: [sceneVS, PAINT + `in vec3 wp,vn,vd,vc,op;uniform sampler2D T3;uniform vec4 lvl;uniform vec3 brine;uniform vec2 res;uniform float back;out vec4 o;
void main(){Surf s=surf(wp,back>.5?-vn:vn,vd,vc);if(back>.5)s.N=-s.N;float gv=abs(dot(s.Ng,s.V)),jit=((s.h-.5)*.22+(s.r-.5)*.20)*paint;
 float dl=dot(wp,lvl.xyz)-lvl.w+(s.r-.5)*.03*paint;float wet=smoothstep(.006,-.006,dl);
 vec3 cool=bounceC*lightCol;float edge=mix(pow(1.-gv,2.2),smoothstep(.50,.42,gv+jit)*.42+smoothstep(.27,.21,gv+jit)*.40,paint);
 float sp=max(dot(s.N,normalize(L+s.V)),0.);float hi=mix(pow(max(dot(s.Ng,normalize(L+s.V)),0.),70.),smoothstep(.945,.958,sp+(s.h-.5)*.05)*s.one*smoothstep(.36,.44,s.r),paint);
 if(back>.5){vec3 c=mix(vec3(.92,1.,.96),brine*vec3(.78,.86,.62),wet);float a=mix(.13,.46,wet)+edge*.3;o=vec4(mix(c*bgC*1.25,cool,edge*.5)+hi*.25,a);return;}
 vec2 n=(mix(s.Ng,s.N,.26*paint)).xy;vec2 uv=gl_FragCoord.xy/res;float k=mix(.018,.060,wet);vec2 off=-n*k*vec2(res.y/res.x,1.)*(1.-gv*gv*.45)*(1.+edge);
 vec3 c=texture(T3,uv+off).rgb;float thick=mix(.35,1.,gv);
 vec3 dry=c*vec3(.95,1.,.99)+vec3(.03),liq=mix(mix(c,c*brine*1.05,.70*thick),brine*vec3(.50,.52,.42),.24);c=mix(dry,liq,wet);
 c=mix(c,mix(c,vec3(1.,.98,.80),.6),smoothstep(.028,.012,abs(dl))*.75*mix(1.,step(.36,s.h),paint));
 float dk=smoothstep(.17,.11,gv+jit*.7);c=mix(c,cool*mix(.86,1.05,step(0.,dot(s.N,L))),edge*.62);c=mix(c,bgC*bgC*.45,dk*.55*paint);
 float rf=smoothstep(.30,.42,dot(s.N,normalize(vec3(.9,.1,.35)))+jit*.5)*smoothstep(.62,.5,gv)*paint;c=mix(c,vec3(.98,1.,.96),rf*.42);
 float wn=smoothstep(.955,.965,dot(s.N,normalize(vec3(-.74,.08,.66)))+(s.h-.5)*.05)*paint*s.one*smoothstep(.40,.48,s.r);c=mix(c,vec3(1.,1.,.97),wn*.62); // 창문빛 두 줄
 c=mix(c,lightCol*1.10,hi*.7);o=vec4(c,1);}`],
    },
  };
})();
