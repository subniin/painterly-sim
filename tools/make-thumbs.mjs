// thumbs.jpg: 조절판의 작은 그림. 물체를 직접 그려 한 줄로 잇는다. 물체를 더하거나 모습을 바꾸면 다시 돌린다 (ffmpeg 필요)
import { open, ROOT } from './cdp.mjs'; import { writeFileSync, mkdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path';
const T = path.join(ROOT, '.work', 'th'); mkdirSync(T, { recursive: true }); const c = await open({ w: 480, h: 480 }), Z = { onion: 1.35, crystal: 1.3, umbrella: 1.35, egg: 1.4, fish: 1.35, flower: 1.3 };
await c.ev(`S.hold=true;$('panel').hidden=true;S.line=.6;1`); const N = await c.ev('Object.keys(OBJ)');
for (const [i, o] of N.entries()) { await c.ev(`pickNow('${o}');S.zoom=${Z[o] || 1.25};${o === 'egg' ? 'react();react();' : ''}for(let i=0;i<150;i++){S.t+=1/60;cur().step(1/60)}render();new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`); writeFileSync(`${T}/${i}.jpg`, await c.shot()); }
await c.close(); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${T}/%d.jpg`, '-frames:v', '1', '-update', '1', '-vf', `crop=iw*.84:ih*.84,scale=112:-1:flags=lanczos,tile=${N.length}x1`, '-q:v', '3', path.join(ROOT, 'thumbs.jpg')]);
