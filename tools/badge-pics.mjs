// 徽章的小圖（web/public/badges.webp）：用 3D 模型（web/badge3d/）拍成照片，15 枚排成 5×3。
// 改了徽章的樣子、主題的圖案或顏色才要重跑：node tools/badge-pics.mjs（用電腦上的 Chrome）；重拍後把 src/ui.ts 的 badges.webp?v= 加一
import fs from "node:fs";
import { createRequire } from "node:module";
import esbuild from "esbuild";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch (_) { pw = require("playwright-core"); }
const S = 256;
const js = esbuild.buildSync({ stdin: { resolveDir: "web/badge3d", loader: "js", contents: `
import {badge,maker} from './model.js';import {all} from './look.js';
const c=document.createElement('canvas'),K=maker(c,{keep:1,dpr:2,z:4.4});K.r.setSize(${S},${S},false);
const L=all().map(b=>({name:'',how:'',date:'',...b})),out=document.createElement('canvas');out.width=${S}*5;out.height=${S}*3;const g=out.getContext('2d');g.imageSmoothingQuality='high';
L.forEach((b,i)=>{const m=badge(b);m.rotation.set(.06,-.16,0);K.s.add(m);K.r.render(K.s,K.cam);g.drawImage(c,i%5*${S},Math.floor(i/5)*${S},${S},${S});K.s.remove(m);m.userData.dispose();});
window.__n=L.length;window.__t=out.toDataURL('image/webp',.86);` }, bundle: true, minify: true, format: "iife", write: false }).outputFiles[0].text;
const b = await pw.chromium.launch({ args: ["--use-gl=swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.setContent("<!doctype html><meta charset=utf-8><body>"); await p.addScriptTag({ content: js });
const [t, n] = await p.evaluate(() => [window.__t, window.__n]); await b.close();
if (errs.length || !t || n !== 15) throw new Error("沒有拍成功：" + errs.join("、") + " " + n);
fs.writeFileSync("web/public/badges.webp", Buffer.from(t.split(",")[1], "base64"));
console.log("web/public/badges.webp", fs.statSync("web/public/badges.webp").size);
