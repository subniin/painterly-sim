// 표면에 박힌 점들을 따라가며 색을 읽는다(5x5 평균). 이어진 두 프레임에서 크게 갔다가 되돌아오면(±16 넘게) 깜빡임으로 센다.
import { open } from './cdp.mjs';
const c = await open({ w: 1920, h: 1080 }); await c.ev(`S.hold=true;1`);
for (const [o, k] of [['lemon', 'body'], ['pumpkin', 'outer'], ['candle', 'body'], ['jar', 'glass'], ['onion', 'bulb'], ['snow', 'ball'], ['flower', 'P0'], ['egg', 'shell'], ['tea', 'dish'], ['crystal', 'g0'], ['umbrella', 'canopy'], ['fish', 'body']]) for (const paint of [1, 0]) {
  const r = await c.ev(`(()=>{pickNow('${o}');S.paint=${paint};const pts=cur().parts.${k}.mesh,tr=pts.pos.map(()=>[]),n=W*H*4,b=new Uint8Array(n);
  for(let i=0;i<40;i++){S.q=Q.norm(Q.mul(Q.axis(Y,cur().spin/60),S.q));render();gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b);const it=cur().items(S.q).find(x=>x.part===cur().parts.${k}),s=it.s||1;
   pts.pos.forEach((p,j)=>{if(j%5)return;const w=V.add(it.p,Q.rot(it.q,V.mul(p,s))),m=Q.rot(it.q,pts.nor[j]);if(V.dot(m,V.norm(V.sub(cam.eye,w)))<.3)return tr[j].push(null);const q=proj(w),x=Math.round(q[0]*W/innerWidth),y=Math.round(H-q[1]*H/innerHeight);let a=0;for(let u=-2;u<3;u++)for(let v=-2;v<3;v++)a+=b[((y+v)*W+x+u)*4+1];tr[j].push(a/25);});}
  let flick=0,all=0,step=0;for(const t of tr)for(let i=2;i<t.length;i++){if(t[i]==null||t[i-1]==null||t[i-2]==null)continue;const a=t[i-1]-t[i-2],d=t[i]-t[i-1];all++;step=Math.max(step,Math.abs(d));if(Math.abs(a)>16&&Math.abs(d)>16&&a*d<0)flick++;}
  S.paint=1;return flick+' / '+all+' ('+(flick/all*100).toFixed(3)+'%), 한 프레임 최대 변화 '+step.toFixed(0);})()`); console.log(o, '그림 느낌', paint, '되돌이 깜빡임', r);
}
console.log(c.logs); await c.close();
