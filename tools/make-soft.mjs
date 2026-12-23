// out/soft-before-after.jpg: 왼쪽 v1-rough 태그, 오른쪽 지금. 먼저 git worktree add .work/v1w v1-rough
import { open, ROOT } from './cdp.mjs'; import { writeFileSync, mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path';
const T = path.join(ROOT, '.work', 'ba'); mkdirSync(T, { recursive: true });
await Promise.all([path.join(ROOT, '.work/v1w/index.html'), path.join(ROOT, 'index.html')].map(async (file, k) => {
  const c = await open({ file }); await c.ev(`S.hold=true;$('panel').hidden=true;1`);
  for (const [i, o] of ['lemon', 'pumpkin', 'candle', 'jar'].entries()) { await c.ev(`(async()=>{await (typeof pickNow === "function" ? pickNow : pick)('${o}');for(let i=0;i<40;i++){S.t+=1/60;cur().step(1/60)}render();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})()`); writeFileSync(`${T}/b${i * 2 + k}.jpg`, await c.shot()); } await c.close();
}));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${T}/b%d.jpg`, '-frames:v', '1', '-vf', 'scale=1200:-1,tile=2x4:padding=8', '-q:v', '2', path.join(ROOT, 'out/soft-before-after.jpg')]);
