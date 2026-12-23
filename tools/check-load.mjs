// 막 열자마자 아직 준비 안 된 물체를 누르면 얼마나 기다리고, 그동안 화면이 얼마나 멈추는지 잰다. 약 40초
import { open, sleep } from './cdp.mjs';
for (const o of ['pumpkin', 'jar', 'onion', 'flower', 'umbrella', 'fish']) {
  const c = await open(); await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('load',()=>{window.first=performance.now();let a=first;window.gaps=[];const f=b=>{gaps.push(b-a);a=b;requestAnimationFrame(f)};requestAnimationFrame(f)})` });
  await c.send('Page.reload'); await sleep(900); console.log(o, await c.ev(`(async()=>{gaps.length=0;const t=performance.now();await pick('${o}');const n=performance.now()-t;await new Promise(r=>setTimeout(r,250));return '처음 열기 '+first.toFixed(0)+'ms, 누르고 보이기까지 '+n.toFixed(0)+'ms, 그동안 가장 긴 멈춤 '+Math.max(...gaps).toFixed(0)+'ms'})()`), c.logs); await c.close();
}
