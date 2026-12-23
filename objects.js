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
    mat: { shadow: [.62, .47, .30], deep: [.40, .30, .30], bounce: [.50, .62, .98], line: [.30, .20, .10], line2: [1, .93, .45] },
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
