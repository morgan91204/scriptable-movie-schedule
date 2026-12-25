// 文字放大檢查：用本機建好的網頁版（web/site/，先跑 ./build.sh）＋正式網站的資料，把每一頁用不同寬度、不同文字倍率打開，
// 找出被切掉、超出框、疊在一起、超出螢幕的字。改版面後跑一次；有問題就結束碼 1。
// node tools/textsize-check.mjs [頁面,…|all] [寬度:倍率,…] [截圖資料夾] [full = 截整頁]
import { launch, demo, open, settle, tab, SHOTS } from "./promo-shots.mjs";
import fs from "fs"; import path from "path";
const [,, pp="all", mm="320:1,320:1.5,390:1,390:1.2,390:1.5,1024:1.5", out="", full=""] = process.argv, ROOT = new URL("../web/site", import.meta.url).pathname; if (out) fs.mkdirSync(out,{recursive:true});
const site="https://movietimetw.com"; const b=await launch(), d=await demo();
const click=(p,t)=>p.locator("#root .item, #root button").filter({hasText:t}).first().click();
const setting=async(p)=>{await tab(p,"個人頁");await p.locator("[aria-label=設定],.bar button").last().click();await settle(p,900);};
const X={...SHOTS,settings:{inn:true,go:setting},textsize:{inn:true,go:async p=>{await setting(p);await click(p,"文字大小");await settle(p,600);}},cities:{go:async p=>{await tab(p,"影城");await settle(p,800);}},diarytop:{inn:true,go:async p=>{await tab(p,"個人頁");await settle(p,1500);}},old:{go:async p=>{await tab(p,"電影");await p.getByText("歷年電影",{exact:true}).first().click();await settle(p,2000);}},fest:{go:async p=>{await tab(p,"電影");await p.getByText("影展",{exact:true}).first().click();await settle(p,2000);}}};
const names=pp==="all"?["home","movies","film","cinema","cities","social","diarytop","diary","soon","old","fest","settings","textsize"]:pp.split(",");
const modes=mm.split(",").map(x=>x.split(":").map(Number));
const measure=()=>{const o=[];const nm=e=>{const c=typeof e.className==="string"?e.className.trim():"";return c?"."+c.split(/\s+/).slice(0,2).join("."):e.tagName.toLowerCase()+"<"+(e.parentElement&&e.parentElement.className||"");};const seen=new Set();const add=(k,e)=>{const id=k+" "+nm(e);if(!seen.has(id)){seen.add(id);o.push(id+"「"+e.textContent.trim().slice(0,14)+"」");}};
 const w=document.createTreeWalker(document.getElementById("root"),4);let n;const TB=document.querySelector(".tabbar");
 while(n=w.nextNode()){if(!n.data.trim())continue;const e=n.parentElement,cs=getComputedStyle(e);if(cs.visibility==="hidden"||cs.display==="none"||e.closest("svg,.sr,.hwk-c,.pf-stat,.gen,.av,style,script,[aria-hidden=true] .gt"))continue;
  const g=document.createRange();g.selectNodeContents(n);const q=g.getBoundingClientRect();if(!q.width)continue;let scroll=false;
  for(let a=e;a&&a.id!=="root";a=a.parentElement){const c=getComputedStyle(a),k=a.getBoundingClientRect();if(/auto|scroll/.test(c.overflowX)){scroll=true;break;}
   if(c.overflowX==="hidden"||c.overflowX==="clip"){if(c.textOverflow==="ellipsis"||c.webkitLineClamp!=="none"){if(a.closest("button,.tab,.seg")&&!a.closest(".item,.hwk-c,.po-film,.fav-c")&&a.scrollWidth>a.clientWidth+1)add("ell",a);break;}if(q.right>k.right+2||q.bottom>k.bottom+4||q.top<k.top-4||q.left<k.left-2){add("cut",e);break;}}}
  if(!scroll&&(q.right>innerWidth+1||q.left<-1))add("off",e);
  const x=e.closest("button,.chip,.rate,.fp,.nt-score");if(x&&!e.closest(".hwk-n,.hwk-s")){const k=x.getBoundingClientRect();if(q.right>k.right+1||q.left<k.left-1||q.bottom>k.bottom+2||q.top<k.top-2)add("out",x);}
 }
 // 疊在一起的按鈕
 const B=[...document.querySelectorAll("#root button,#root .chip,#root .rate")].filter(e=>e.offsetWidth&&!e.closest(".tabbar"));const byP=new Map();for(const e of B){const p=e.parentElement;(byP.get(p)||byP.set(p,[]).get(p)).push(e);}for(const l of byP.values())for(let i=1;i<l.length;i++){const a=l[i-1].getBoundingClientRect(),c=l[i].getBoundingClientRect();if(a.right>c.left+1&&c.right>a.left+1&&a.bottom>c.top+1&&c.bottom>a.top+1&&getComputedStyle(l[i]).position!=="absolute"&&getComputedStyle(l[i-1]).position!=="absolute")add("overlap",l[i]);}
 return {o,sw:document.documentElement.scrollWidth-innerWidth};};
const ver=JSON.parse(fs.readFileSync(ROOT+"/version.json","utf8")).version;
const jobs=names.flatMap(p=>modes.map(m=>[p,m]));const res=[];
const TYPE={".html":"text/html",".js":"text/javascript"};
async function one([name,[w,f]]){const s=X[name];let pg;try{
  const orig=b.newContext.bind(b);const bb={newContext:async o=>{const c=await orig(o);await c.route(u=>u.origin===site&&(u.pathname==="/"||u.pathname==="/app.js"),r=>{const u=new URL(r.request().url()).pathname,F=ROOT+(u==="/"?"/index.html":u);return r.fulfill({body:fs.readFileSync(F),contentType:TYPE[path.extname(F)]});});return c;}};
  pg=await open(bb,d,{site,url:s.url?s.url(d):"/",inn:s.inn,set:{...(s.set||{}),textSize:f,textTourSeen:1},scheme:process.env.DARK?"dark":"light",scale:1,w});
  await s.go(pg,d);await settle(pg,700);const r=await pg.evaluate(measure);const fsv=await pg.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue("--fs"));
  if (out) await pg.screenshot({path:`${out}/${name}-${w}-${f}.png`,fullPage:!!full});res.push([name,w,f,fsv,r]);
 }catch(e){res.push([name,w,f,"ERR",{o:[e.message.slice(0,160)],sw:0}]);}await pg?.context().close().catch(()=>0);}
await Promise.all([0,1,2,3].map(async()=>{while(jobs.length)await one(jobs.shift());}));
res.sort((a,b)=>names.indexOf(a[0])-names.indexOf(b[0])||a[1]-b[1]||a[2]-b[2]);for(const [n,w,f,v,r]of res)console.log(n,w,"x"+v,"sw"+r.sw,r.o.join(" | ").slice(0,900));await b.close();
if (res.some(([,,,v,r]) => v === "ERR" || r.sw > 0 || r.o.length)) process.exit(1);
