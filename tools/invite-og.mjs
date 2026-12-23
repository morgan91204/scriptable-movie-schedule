// 邀請連結的預覽圖（web/public/invite-og.jpg，1200×630）：放映廳＋銀幕上的字。固定的一張，改了才手動跑：
//   npm ci && node tools/invite-og.mjs
// 跑完把 web/og.js 裡 /invite-og.jpg?v= 的數字加一（通訊軟體會記住舊圖）。
// 字一律用思源黑體（跟 tools/og.mjs 同一套），沒載到就停：雲端的電腦沒有中文字型，會退回很醜的替代字。
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("../", import.meta.url)), req = createRequire(import.meta.url);
let chromium;
for (const name of ["playwright-core", "playwright"]) { try { ({ chromium } = req(name)); break; } catch (_) {} }
if (!chromium) throw new Error("找不到 playwright");
const FONT = `file://${ROOT}node_modules/@fontsource/noto-sans-tc/`, PUB = `file://${ROOT}web/public/`;
const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">
<link rel="stylesheet" href="${FONT}700.css"><link rel="stylesheet" href="${FONT}900.css"><style>
*{box-sizing:border-box}body{margin:0;font-family:"Noto Sans TC"}
.og{position:relative;width:1200px;height:630px;overflow:hidden;background:#120607}
.hall{position:absolute;left:0;top:-52px;width:1200px}
.scr{position:absolute;left:236px;right:236px;top:0;height:354px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;line-height:1;white-space:nowrap}
.scr b{font-weight:900;font-size:80px;letter-spacing:2px;margin-right:-2px;color:#1c1020}
.scr span{font-weight:700;font-size:34px;letter-spacing:2px;margin-right:-2px;color:#46203a}
.brand{position:absolute;left:40px;bottom:32px;display:flex;align-items:center;gap:16px;font-weight:900;font-size:38px;line-height:1;letter-spacing:2px;color:#fff}
.brand img{width:64px;height:64px;border-radius:14px}
</style></head><body><div class="og"><img class="hall" src="${PUB}invite-hall.jpg"><div class="scr"><b>幫你留了一個位子</b><span>在片刻一起看電影</span></div>
<div class="brand"><img src="${PUB}icon-192.png"><span>片刻</span></div></div></body></html>`;
const tmp = `${ROOT}web/.invite-og.html`;
fs.writeFileSync(tmp, html);
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`file://${tmp}`);
  const bad = await page.evaluate(async () => {
    await document.fonts.ready;
    const out = [];
    for (const [w, sel] of [[900, ".scr b"], [700, ".scr span"], [900, ".brand span"]]) for (const c of document.querySelector(sel).textContent) {
      const f = await document.fonts.load(`${w} 40px "Noto Sans TC"`, c).catch(() => []);
      if (!f.length) out.push(c);
    }
    await Promise.all([...document.images].map((i) => i.decode()));
    return out;
  });
  if (bad.length) throw new Error("思源黑體沒載到：" + bad.join(""));
  await page.screenshot({ path: `${ROOT}web/public/invite-og.jpg`, type: "jpeg", quality: 86 });
} finally { await browser.close(); fs.rmSync(tmp, { force: true }); }
console.log("web/public/invite-og.jpg", fs.statSync(`${ROOT}web/public/invite-og.jpg`).size);
