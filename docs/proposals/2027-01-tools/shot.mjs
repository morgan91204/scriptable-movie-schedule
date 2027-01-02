// 同機位截圖＋量速度：node docs/proposals/2027-01-tools/shot.mjs <build.mjs 的輸出資料夾>。每枚徽章開一個分頁拍三種；再單獨量一格要多久（後面可以加：哪幾枚，用逗號分開；x 只截圖、t 只量速度。截圖可以分幾枚同時跑，量速度要單獨跑）
// 這裡沒有顯示卡（軟體算圖），毫秒只能比前後差幾成，不能當手機的速度
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright'),dir=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(dir,q.url==='/'?'index.html':path.basename(q.url));if(!fs.existsSync(f)){r.writeHead(404).end();return;}r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'text/html');r.end(fs.readFileSync(f));}).listen(0);
const url=`http://127.0.0.1:${srv.address().port}/`,b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=async()=>{const c=await b.newContext({viewport:{width:900,height:800},reducedMotion:'reduce'}),p=await c.newPage();p.on('pageerror',e=>console.log('錯誤',e.message));p.on('console',m=>/error|THREE/i.test(m.text())&&!/404/.test(m.text())&&console.log(m.text().slice(0,600)));await p.goto(url);return p;};
const go=async(p,k,o,m='both')=>{await p.evaluate(([k,m,o])=>window.__lab.put(k,m,o),[k,m,{time:3,...o}]);await p.waitForFunction(k=>window.__ready===k,k,{timeout:40000});await p.waitForTimeout(700);};
const ids=(process.argv[3]||'ama,hist,trans,first,moon').split(',');
if(process.argv[4]!=="t")await Promise.all([0,1].map(async w=>{const p=await page();for(const k of ids.filter((_,i)=>i%2===w))for(const[n,o,m]of[['raw',{mode:'raw'}],['grain',{mode:'fx'},'grain'],['leaf',{mode:'fx'},'leaf']]){await go(p,k,o,m);await p.locator('#st').screenshot({path:path.join(dir,`${k}-${n}.png`)});}await p.context().close();}));
if(process.argv[4]!=="x"){const p=await page();for(const k of ids){const out=[];for(const[n,o,m]of[['現在',{mode:'raw'}],['細紋',{mode:'fx'},'grain'],['樹影',{mode:'fx'},'leaf']]){await go(p,k,o,m);
  out.push(n+' '+await p.evaluate(async()=>{const t=[];let l=performance.now();for(let i=0;i<14;i++){await new Promise(r=>requestAnimationFrame(r));const px=new Uint8Array(4);window.__lab.S.gl.readPixels(0,0,1,1,6408,5121,px);const n=performance.now();t.push(n-l);l=n;}t.sort((a,b)=>a-b);return Math.round(t[7])+' 毫秒';}));}
  console.log(k,out.join('・'),JSON.stringify(await p.evaluate(()=>window.__lab.S.info)));}}
await b.close();srv.close();
