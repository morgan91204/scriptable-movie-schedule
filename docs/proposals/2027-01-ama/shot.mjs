// 重拍「阿嬤的收音機」的照片（web/public/badge-ama.webp）：node docs/proposals/2027-01-ama/shot.mjs [另外存逐格檢查圖的資料夾]
// 改了 radio3d.js 才要重跑；重拍後把 src/ui.ts 的 badge-ama.webp?v= 加一
import fs from "node:fs";
import { createRequire } from "node:module";
import esbuild from "esbuild";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch (_) { pw = require("playwright-core"); }
const js = esbuild.buildSync({ stdin: { resolveDir: import.meta.dirname, loader: "js", contents: `
import {stage} from './radio3d.js';
const h=document.createElement('div');h.style.cssText='width:800px;height:800px';document.body.append(h);
const S=stage({name:'阿嬤講的話',who:'小美',how:'2027 年 1 月限定款',date:'2027/1/17'},{keep:1});S.mount(h);
const q=(k,o,t='image/png')=>{S.still(k,o);return S.cv.toDataURL(t,.86);};
window.__o={webp:q(null,{env:0},'image/webp'),front:q(null,{env:0}),side:q(null,{a:-1,env:0}),turn:q(null,{a:.6,env:0}),back:q(null,{a:-.32+Math.PI,env:0}),u1:q(1.3),u2:q(1.7),u3:q(2.3)};` }, bundle: true, format: "iife", write: false }).outputFiles[0].text;
const b = await pw.chromium.launch({ args: ["--use-gl=swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 800, height: 800 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.setContent("<!doctype html><meta charset=utf-8><body style=margin:0>"); await p.addScriptTag({ content: js });
const o = await p.evaluate(() => window.__o); await b.close();
if (errs.length || !o) throw new Error("沒有拍成功：" + errs.join("、"));
const bin = (u) => Buffer.from(u.split(",")[1], "base64"), dir = process.argv[2];
fs.writeFileSync("web/public/badge-ama.webp", bin(o.webp));
if (dir) for (const k in o) if (k !== "webp") fs.writeFileSync(`${dir}/${k}.png`, bin(o[k]));
console.log("web/public/badge-ama.webp", fs.statSync("web/public/badge-ama.webp").size);
