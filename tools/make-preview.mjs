// out/preview.mp4(약 19초, 60fps)와 out/look.jpg를 만든다. 네 구간을 따로따로 한 장씩 그려 이어 붙인다 (ffmpeg 필요)
import { open, ROOT } from './cdp.mjs'; import { spawn, execFileSync } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const T = path.join(ROOT, '.work', 'pv'), arg = process.argv[2]; mkdirSync(T, { recursive: true }); mkdirSync(path.join(ROOT, 'out'), { recursive: true });
const ff = a => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]), NAMES = ['lemon', 'pumpkin', 'candle', 'jar'];
const start = async () => { const c = await open(); await c.ev(`S.hold=true;$('panel').hidden=true;1`); return c; }, paint = c => c.ev(`render();new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
const run = `const go=s=>{for(let i=0;i<s*60;i++)step(1/60)};`;
if (!arg) {
  await Promise.all([0, 1, 2, 3, 'look'].map(a => new Promise((r, x) => spawn(process.execPath, [fileURLToPath(import.meta.url), a], { stdio: 'inherit' }).on('exit', k => k ? x(new Error('구간 ' + a)) : r()))));
  ff([0, 1, 2, 3].flatMap(i => ['-i', `${T}/${i}.mp4`]).concat(['-filter_complex', 'concat=n=4:v=1', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(ROOT, 'out/preview.mp4')]));
} else if (arg === 'look') {
  const c = await start(), L = ['[-.62,.72,.62]', '[.8,.35,.5]', '[-.2,-.75,.6]']; let n = 0;
  for (const [o, ...x] of [['lemon', 'go(.1)', 'react();go(3)', 'S.q=Q.mul(Q.axis([1,.6,0],1),S.q)'], ['pumpkin', 'go(.5)', 'S.q=Q.mul(Q.axis(Y,.75),S.q)', 'react();go(1)'], ['candle', 'go(2)', 'for(let i=0;i<14;i++){cur().hover(960,350,55,0);step(1/60)}', 'S.q=Q.mul(Q.axis(Z,.6),S.q);S.idle=0;go(1)'], ['jar', 'go(1)', 'for(let i=0;i<80;i++){S.idle=0;S.q=Q.mul(Q.axis(Z,-.017),S.q);step(1/60)};S.idle=0;go(1)', 'S.idle=0;S.q=Q.mul(Q.axis(Z,-1),S.q);go(1.5)']])
    for (let i = 0; i < 3; i++) { await c.ev(`{${run}pickNow('${o}');S.L=V.norm(${L[o === 'candle' ? 0 : i]});${x[i]}}`); await paint(c); writeFileSync(`${T}/k${n++}.jpg`, await c.shot()); }
  await c.close(); ff(['-i', `${T}/k%d.jpg`, '-frames:v', '1', '-vf', 'scale=960:-1,tile=3x4:padding=6', '-q:v', '2', path.join(ROOT, 'out/look.jpg')]);
} else {
  const i = +arg, c = await start(), len = [5.6, 4.6, 4.6, 4.6][i];
  await c.ev(`pickNow('${NAMES[i]}');{const d=document.createElement('div');d.id='cur';d.style='position:fixed;width:22px;height:22px;margin:-11px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 0 0 1px #0008;opacity:0;pointer-events:none';document.body.append(d)}for(let k=0;k<60;k++){S.t+=1/60;cur().step(1/60)}1`);
  const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '60', '-i', '-', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', `${T}/${i}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  let cx = 0, cy = 0; const show = (x, y, d) => { cx = x; cy = y; return c.ev(`{const e=$('cur');e.style.left='${x}px';e.style.top='${y}px';e.style.opacity=1;e.style.background='${d ? '#fff9' : 'none'}'}`); }, hide = () => c.ev(`$('cur').style.opacity=0`);
  const at = (f, a, n, fn) => f >= a && f <= a + n ? fn((f - a) / n, f - a) : null, ease = s => s * s * (3 - 2 * s);
  const drag = (f, a, n, p, q, right) => at(f, a, n, async (s, k) => { const o = right ? { button: 'right', buttons: 2 } : {}, x = p(ease(s)), y = q(ease(s)); await show(x, y, 1); if (k === 0) await c.mouse('mousePressed', x, y, o); else await c.mouse('mouseMoved', x, y, o); if (k === n) { await c.mouse('mouseReleased', x, y, { ...o, buttons: 0 }); await hide(); } });
  const click = (f, a, x, y) => at(f, a - 12, 24, async (s, k) => { await show(x, y, k > 9 && k < 16); if (k === 11) { await c.mouse('mousePressed', x, y); await c.mouse('mouseReleased', x, y); } if (k === 24) await hide(); });
  const acts = [
    async f => { await drag(f, 30, 60, s => 800 - 110 * s, s => 540 - 40 * s); await click(f, 135, 640, 520); if (f > 235 && f < 325) await c.ev(`S.paint=${(f < 280 ? 1 - ease(Math.min(1, (f - 235) / 25)) : ease(Math.min(1, (f - 290 < 0 ? 0 : f - 290) / 25))).toFixed(3)}`); },
    async f => { await drag(f, 24, 90, s => 700 + 620 * s, s => 330 + 220 * Math.sin(s * 3.1), true); await click(f, 145, 960, 700); await click(f, 205, 960, 700); },
    async f => { await at(f, 24, 110, async (s, k) => { const x = 960 + 330 * Math.sin(k * .115) * (1 - s * .3), y = 330 + 40 * Math.sin(k * .2); await show(x, y, 0); await c.mouse('mouseMoved', x, y, { button: 'none', buttons: 0 }); if (k === 110) await hide(); }); await click(f, 160, 960, 760); await click(f, 225, 960, 760); },
    async f => { await drag(f, 24, 80, s => 820 + 420 * s, s => 380 + 130 * s); await drag(f, 150, 70, s => 1180 - 620 * s, s => 520 - 170 * s); },
  ][i];
  for (let f = 0; f < len * 60; f++) { await acts(f); await c.ev(`S.w=drag?[0,0,0]:S.w.map(x=>x);step(1/60)`); await paint(c); if (!enc.stdin.write(await c.shot())) await new Promise(r => enc.stdin.once('drain', r)); }
  enc.stdin.end(); await new Promise(r => enc.on('exit', r)); if (c.logs.length) console.log(i, c.logs); await c.close();
}
