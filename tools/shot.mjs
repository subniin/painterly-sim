// 정해진 자세로 캡처한다: node tools/shot.mjs 이름 '식1' '식2' ...  → .work/이름.jpg (여러 장이면 이어 붙임)
import { open, ROOT } from './cdp.mjs'; import { writeFileSync, mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path';
const [name, ...ex] = process.argv.slice(2), W = path.join(ROOT, '.work', process.argv[2] + '_'); mkdirSync(W, { recursive: true });
const c = await open({ w: +process.env.W || 1920, h: +process.env.H || 1080 }); await c.ev(`S.hold=true;document.getElementById('panel').hidden=${!process.env.PANEL};1`);
if (c.logs.length) console.log(c.logs); let n = 0; for (const x of ex) { await c.ev(x + ';render();new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'); writeFileSync(`${W}/t${n++}.jpg`, await c.shot()); }
const col = +process.env.COL || Math.min(n, 2); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${W}/t%d.jpg`, '-frames:v', '1', '-update', '1', '-vf', `${process.env.CROP ? `crop=${process.env.CROP},` : ''}scale=${process.env.SC || (col > 1 ? 1000 : 1920)}:-1,tile=${col}x${Math.ceil(n / col)}`, '-q:v', '2', `${W}/../${name}.jpg`]);
console.log(await c.ev(`gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)+' err '+gl.getError()`), c.logs); await c.close();
