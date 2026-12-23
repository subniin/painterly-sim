// 전체 화면 창에서 물체마다 잰다. 화면 주사율에 맞춘 fps와, 제한을 푼 fps(여유) 두 가지. 약 1분. 단독으로 돌릴 것
import { open } from './cdp.mjs'; import { execFileSync } from 'node:child_process';
const smi = () => execFileSync('nvidia-smi', ['--query-gpu=utilization.gpu,memory.used', '--format=csv,noheader']).toString().trim();
console.log('재기 전 GPU:', smi());
for (const [n, args] of [['주사율에 맞춤', []], ['제한 없음', ['--disable-gpu-vsync', '--disable-frame-rate-limit']]]) {
  const c = await open({ headed: true, args }); console.log(n, await ev(c, `W+'x'+H+' '+gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)`));
  for (const o of process.argv[2]?.split(',') || await ev(c, 'Object.keys(OBJ)')) console.log(' ', o, await ev(c, `(async()=>{pickNow('${o}');const f=()=>new Promise(requestAnimationFrame);for(let i=0;i<25;i++)await f();react();const d=[];let a=await f();const z=a;while(a-z<1800){const b=await f();d.push(b-a);a=b;}d.sort((x,y)=>x-y);return (1000*d.length/d.reduce((x,y)=>x+y)).toFixed(0)+' fps, 느린 1% '+d[Math.floor(d.length*.99)].toFixed(1)+' ms'})()`));
  await c.close();
}
function ev(c, x) { return c.ev(x); }
