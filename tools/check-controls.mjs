// 실제 마우스 입력으로 모든 조작을 확인한다. 주소를 주면 그 주소를 연다: node tools/check-controls.mjs [https://...]
import { open } from './cdp.mjs'; import { existsSync, readdirSync, statSync } from 'node:fs';
const url = process.argv[2], c = await open({ url }), { ev, mouse, send } = c, wait = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '통과' : '실패', n, x); };
const R = { button: 'right', buttons: 2 }, qd = (a, b) => 1 - Math.abs(a.reduce((s, x, i) => s + x * b[i], 0));
const click = async s => { const [x, y] = await ev(`(()=>{const r=document.querySelector('${s}').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await wait(60); };
const drag = async (x, y, dx, dy, o = {}, n = 12, up = true) => { await mouse('mousePressed', x, y, o); for (let i = 1; i <= n; i++) { await mouse('mouseMoved', x + dx * i / n, y + dy * i / n, o); await wait(16); } if (up) await mouse('mouseReleased', x + dx, y + dy, { ...o, buttons: 0 }); };
await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: c.dir });
{ const a = await ev('S.q'), t = await ev('S.t'); await wait(700); ok('가만둬도 돈다', qd(a, await ev('S.q')) > 1e-5 && await ev('S.t') > t); }
{ const a = await ev('S.q'); await drag(960, 540, 260, 40, {}, 10); const b = await ev('S.q'), w = await ev('V.len(S.w)'); await wait(250); const d = await ev('S.q'); ok('왼쪽 끌기로 돌기', qd(a, b) > .01); ok('놓으면 관성', w > .3 && qd(b, d) > 1e-4, 'w=' + w.toFixed(2)); await wait(4000); ok('관성이 잦아든다', await ev('V.len(S.w)') < w * .1); }
{ const a = await ev('S.L'), q = await ev('S.q'); await drag(960, 500, 300, 120, R); const b = await ev('S.L'); ok('오른쪽 끌기로 빛', Math.hypot(...a.map((x, i) => x - b[i])) > .3, b.map(x => x.toFixed(2)).join()); ok('빛 표시가 보인다', await ev(`$('sun').classList.contains('on')`)); ok('우클릭 메뉴 막힘', await ev(`!cv.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))`)); }
{ const z = await ev('S.zoom'); await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 960, y: 500, deltaX: 0, deltaY: -240 }); await wait(100); ok('휠 확대', await ev('S.zoom') > z * 1.1); }
const names = await ev(`Object.keys(OBJ)`);
for (const [i, n] of names.entries()) {
  await click(`#objs button:nth-child(${i + 1})`); await wait(400); ok('물체 ' + n, await ev(`S.obj==='${n}'&&gl.getError()===0`));
  const a = await ev('cur().act'), t = await ev('S.w.join()'); await mouse('mousePressed', 960, 560); await mouse('mouseReleased', 960, 560); await wait(700); const b = await ev('cur().act');
  ok('눌러서 반응', n === 'jar' ? await ev('V.len(S.w)') > .3 : a !== b, a + ' → ' + b); await click('#act'); await wait(300); ok('단추로 되돌리기', n === 'jar' || await ev('cur().act') === a);
}
{ await click('#objs button:nth-child(3)'); await wait(500); const tip = () => ev(`(()=>{let m=0;return new Promise(r=>{let n=0;const f=()=>{const p=cur().glow().p;m=Math.max(m,Math.abs(p[0]-cur().base()[0]));++n<30?requestAnimationFrame(f):r(m)};f()})})()`); const a = await tip(); for (let k = 0; k < 3; k++) { for (let i = 0; i < 8; i++) await mouse('mouseMoved', 800 + i * 40, 330, { button: 'none', buttons: 0 }); } const b = await tip(); ok('커서 바람에 불꽃이 휜다', b > a * 1.4, `${a.toFixed(3)} → ${b.toFixed(3)}`); }
{ await click('#objs button:nth-child(4)'); await wait(300); const a = await ev('cur().where()'); await drag(700, 300, 0, 0); await drag(960, 300, 330, 260, {}, 20); await wait(1500); const b = await ev('cur().where()'); ok('기울이면 오이가 움직인다', Math.max(...a.map((p, i) => Math.hypot(...p.map((x, j) => x - b[i][j])))) > .1); const lim = await ev(`Math.max(...cur().where().map(p=>Math.hypot(p[0],p[2])))`); ok('오이가 병 안에 있다', lim < .55, lim.toFixed(2)); }
for (const [id, v] of [['paint', '0'], ['paint', '1'], ['size', '1.8'], ['size', '1'], ['stroke', '.3'], ['line', '0'], ['light', '#88aaff'], ['bg', '#446688']]) { await ev(`{const e=$('${id}');e.value='${v}';e.dispatchEvent(new Event('input',{bubbles:true}))}`); await wait(350); ok('조절 ' + id + '=' + v, String(await ev(`S.${id}`)) === String(id === 'light' || id === 'bg' ? v : +v)); }
await click('#png'); await wait(1200); const f = readdirSync(c.dir).find(x => x.endsWith('.png')); ok('PNG 저장', f && statSync(c.dir + '/' + f).size > 3e5, f);
await click('#hide'); ok('조절판 숨기기', await ev(`$('panel').hidden&&!$('show').hidden`)); await click('#show'); ok('조절판 다시 보기', await ev(`!$('panel').hidden`));
await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: false }); await wait(500); ok('창 크기 바꾸기', await ev('gl.getError()===0&&cv.width===840'), await ev('cv.width+"x"+cv.height'));
ok('콘솔 오류 없음', !c.logs.length, c.logs.join('\n')); await c.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
