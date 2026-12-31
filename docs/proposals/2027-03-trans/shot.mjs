// 重拍兩面旗的照片（這個資料夾的 badge-trans.webp、badge-rainbow.webp）：node docs/proposals/2027-03-trans/shot.mjs [另外存檢查圖的資料夾]
// 改了 flag3d.js 才要重跑。檢查圖：正面、側面、反側、背面（一般暱稱、16 個字）、解鎖動畫逐格
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import esbuild from "esbuild";
const D = import.meta.dirname, R = path.join(D, "../../.."), dir = process.argv[2];
let pw; const require = createRequire(import.meta.url); try { pw = require("playwright"); } catch (_) { pw = require("playwright-core"); }
const at = { name: "at", setup(b) { b.onResolve({ filter: /badge3d\/model\.js$/ }, () => ({ path: path.join(R, "web/badge3d/model.js") })); } };
const js = (await esbuild.build({ stdin: { resolveDir: D, loader: "js", contents: `
import {stage,TRANS,RAINBOW} from './flag3d.js';import './mini.js';
const o={},LONG='一二三四五六七八九十甲乙丙丁戊己',F=-.32,all=${!!dir};
for(const[k,name,date,colors]of[['trans','跨性別現身日','2027/3/27',TRANS],['rainbow','國際不再恐同日','2027/5/17',RAINBOW]]){
  const h=document.createElement('div');h.style.cssText='width:640px;height:640px;position:fixed;left:-9999px';document.body.append(h);
  const x={name,who:'小美',how:'2027 限定款',date},S=stage(x,{keep:1,colors});S.mount(h);S.still(null,{env:0});o[k+'.webp']=S.cv.toDataURL('image/webp',.9);if(!all)continue;
  for(const[n,a]of[['front',F],['side',-1.05],['turn',.6],['back',F+Math.PI+.24]])o[k+'-'+n+'.png']=S.still(null,{a,env:0});
  [.2,.5,.95,1.15,1.35,1.55,1.75,2,2.3,2.6,3,4.2].forEach((t,i)=>{o[k+'-u'+String(i).padStart(2,0)+'.png']=S.still(t,{env:0});});
  S.text({...x,who:LONG});o[k+'-long.png']=S.still(null,{a:F+Math.PI+.24,env:0});}
window.__o=o;` }, plugins: [at], nodePaths: [path.join(R, "node_modules")], bundle: true, format: "iife", write: false })).outputFiles[0].text;
const b = await pw.chromium.launch({ args: ["--use-gl=swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 700, height: 700 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await p.setContent("<!doctype html><meta charset=utf-8><body>"); await p.addScriptTag({ content: js });
const o = await p.evaluate(() => window.__o); await b.close(); if (errs.length || !o) throw new Error("沒有拍成功：" + errs.join("、"));
if (dir) fs.mkdirSync(dir, { recursive: true });
for (const [k, v] of Object.entries(o)) { const f = k.endsWith(".webp") ? path.join(D, "badge-" + k) : path.join(dir, k); fs.writeFileSync(f, Buffer.from(v.split(",")[1], "base64")); }
console.log("拍好了", fs.statSync(path.join(D, "badge-trans.webp")).size, fs.statSync(path.join(D, "badge-rainbow.webp")).size);
