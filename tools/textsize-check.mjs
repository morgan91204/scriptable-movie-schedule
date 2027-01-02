// 文字放大檢查：用本機建好的網頁版（web/site/，先跑 ./build.sh）＋正式網站的資料，把每一頁用不同寬度、不同文字倍率打開，
// 找出被切掉、超出框、疊在一起、超出螢幕的字。改版面後跑一次；有問題就結束碼 1。
// node tools/textsize-check.mjs [頁面,…|all] [寬度:倍率,…] [截圖資料夾] [full = 截整頁]
import { launch, demo, open, settle, tab, SHOTS, LISTS } from "./promo-shots.mjs";
import { measure } from "./textsize-measure.mjs";
import { ADMIN } from "./admin-shots.mjs";
import fs from "fs"; import path from "path";
const [,, pp="all", mm="320:1,320:1.5,390:1,390:1.2,390:1.5,1024:1.5", out="", full=""] = process.argv, ROOT = new URL("../web/site", import.meta.url).pathname; if (out) fs.mkdirSync(out,{recursive:true});
const site="https://movietimetw.com"; const b=await launch(), d=await demo();
const click=(p,t)=>p.locator("#root .item, #root button").filter({hasText:t}).first().click();
const setting=async(p)=>{await tab(p,"個人頁");await p.locator("[aria-label=設定],.bar button").last().click();await settle(p,900);};
// 新增紀錄：展開看完的感覺、選好三個、選了日期、寫了字
const rec=async(p,tags=3,shut=true)=>{await p.locator(".cm-card .cm-log, .cm-ask .cm-num").last().click();await p.locator(".page.rec .lg-end").waitFor();await settle(p,900);if(!(await p.locator(".cm-num.on").count()))await p.locator(".cm-num").nth(7).click();await p.locator(".lg-feelr").click();await settle(p,300);for(let i=0;i<tags;i++){await p.locator(".lg-tags .cm-tag").nth(i).click();await settle(p,200);}if(shut)await p.locator(".lg-feelr").click();await p.locator(".lg-day").getByText("今天").click();await settle(p,300);await p.locator("textarea.lg-ta").fill("好看");await settle(p,300);};
const X={...SHOTS,...ADMIN,...LISTS,rec:{...SHOTS.film,inn:true,go:p=>rec(p)},recOpen:{...SHOTS.film,inn:true,go:p=>rec(p,1,false)},login:{go:async p=>{await tab(p,"個人頁");await p.locator("#root .me-login .btn").click();await p.locator(".lq-q.on").waitFor();await settle(p,500);}},qrOk:{inn:true,url:()=>"/?ql=12345678",go:async p=>{await p.locator(".qk-n button").nth(1).click();await settle(p,500);}},settings:{inn:true,go:setting},textsize:{inn:true,go:async p=>{await setting(p);await click(p,"文字大小");await settle(p,600);}},cities:{inn:true,go:async p=>{await p.locator("#root .item").first().waitFor();await p.waitForTimeout(1500);await p.locator("#root .qg-c",{hasText:"依影城找"}).click();await p.locator("#root .bar .back").last().waitFor();await settle(p,800);}},diarytop:{inn:true,go:async p=>{await tab(p,"個人頁");await settle(p,1500);}},old:{go:async p=>{await tab(p,"電影");await p.getByText("歷年電影",{exact:true}).first().click();await settle(p,2000);}},fest:{go:async p=>{await tab(p,"電影");await p.getByText("影展",{exact:true}).first().click();await settle(p,2000);}}};
const names=pp==="all"?["home","movies","film","cinema","cities","social","diarytop","diary","soon","old","fest","settings","textsize","login","qrOk",...Object.keys(LISTS)]:pp.split(",");
const modes=mm.split(",").map(x=>x.split(":").map(Number));
const ver=JSON.parse(fs.readFileSync(ROOT+"/version.json","utf8")).version;
const jobs=names.flatMap(p=>modes.map(m=>[p,m]));const res=[];
const TYPE={".html":"text/html",".js":"text/javascript"};
async function one([name,[w,f]]){const s=X[name];let pg;try{
  const orig=b.newContext.bind(b);const bb={newContext:async o=>{const c=await orig(o);await c.route(u=>u.origin===site&&(u.pathname==="/"||u.pathname==="/app.js"),r=>{const u=new URL(r.request().url()).pathname,F=ROOT+(u==="/"?"/index.html":u);return r.fulfill({body:fs.readFileSync(F),contentType:TYPE[path.extname(F)]});});return c;}};
  pg=await open(bb,d,{site,url:s.url?s.url(d):"/",inn:s.inn,set:{...(s.set||{}),textSize:f,textTourSeen:1,qrTourSeen:1,qrPcTourSeen:1},scheme:process.env.DARK?"dark":"light",scale:1,w});
  await s.go(pg,d);await settle(pg,700);const r=await pg.evaluate(measure);const fsv=await pg.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue("--fs"));
  if (out) await pg.screenshot({path:`${out}/${name}-${w}-${f}.png`,fullPage:!!full});res.push([name,w,f,fsv,r]);
 }catch(e){res.push([name,w,f,"ERR",{o:[e.message.slice(0,160)],sw:0}]);}await pg?.context().close().catch(()=>0);}
await Promise.all([0,1,2,3].map(async()=>{while(jobs.length)await one(jobs.shift());}));
res.sort((a,b)=>names.indexOf(a[0])-names.indexOf(b[0])||a[1]-b[1]||a[2]-b[2]);for(const [n,w,f,v,r]of res)console.log(n,w,"x"+v,"sw"+r.sw,r.o.join(" | ").slice(0,900));await b.close();
if (res.some(([,,,v,r]) => v === "ERR" || r.sw > 0 || r.o.length)) process.exit(1);
