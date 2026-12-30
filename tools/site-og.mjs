// 網站共用的預覽圖（web/public/og.jpg，1200×630；舊的 og.png 留給已經分享出去的連結，不動）：重拍右邊手機裡的畫面（正式網站的電影清單），其他部分沿用底圖 docs/promo/blue/og.png。
//   npm ci && node tools/site-og.mjs [網站網址]
// 跑完把 /og.jpg?v= 的數字加一：web/public/index.html（兩處）、web/og.js、web/pages/test.html.txt、tools/pages.mjs。左邊的字要改：改 tools/promo.mjs 的 SLOGAN，先跑 node tools/promo.mjs home,movies,og 重畫底圖。
// 字一律用思源黑體，沒載到就停（雲端的電腦沒有蘋方，會退回很醜的替代字）。
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("../", import.meta.url)), req = createRequire(import.meta.url);
const site = process.argv[2] || "https://movietimetw.com";
let chromium;
for (const name of ["playwright-core", "playwright"]) { try { ({ chromium } = req(name)); break; } catch (_) {} }
if (!chromium) throw new Error("找不到 playwright");
// 底圖上手機螢幕的位置：狀態列（9:41）以下的部分換掉
const X = 717, W = 396, Y = 102, H = 630 - Y;
const proxy = process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {};
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), ...proxy });
try {
  const ctx = await browser.newContext({ viewport: { width: W, height: 860 }, deviceScaleFactor: 3, colorScheme: "dark", locale: "zh-TW", timezoneId: "Asia/Taipei" });
  // 當成從 App 打開、功能示範看過了（不要蓋住畫面）
  const seen = { logSeen: "9999", ...Object.fromEntries([...fs.readFileSync(ROOT + "src/main.tsx", "utf8").matchAll(/\b\w+TourSeen\b/g)].map((m) => [m[0], 1])) }; // 示範有新增也不會漏
  await ctx.addInitScript((seen) => {
    try {
      sessionStorage.setItem("ms:twa", "1");
      if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify(seen));
    } catch (_) {}
  }, seen);
  const page = await ctx.newPage();
  await page.goto(site + "/");
  await page.addStyleTag({ url: "/fonts/nst.css" });
  await page.addStyleTag({ content: `:root,html,body{--font:"Noto Sans TC"!important}*{font-family:"Noto Sans TC"!important}::-webkit-scrollbar{display:none}` });
  await page.locator(".tabbar button, nav button").filter({ hasText: "電影" }).first().click({ timeout: 20000 });
  await page.locator(".item .title").nth(3).waitFor({ timeout: 25000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(3000);
  const bad = await page.evaluate(async () => {
    await document.fonts.ready;
    const out = new Set();
    for (const c of new Set(document.body.innerText.replace(/\s/g, "").slice(0, 600))) for (const w of [400, 600, 700])
      if (/\p{Script=Han}/u.test(c) && !(await document.fonts.load(`${w} 16px "Noto Sans TC"`, c).catch(() => [])).length) out.add(c);
    return [...out];
  });
  if (bad.length) throw new Error("思源黑體沒載到：" + bad.join(""));
  await page.waitForTimeout(500);
  if (await page.locator(".tour, .tour-card, [class^=tour]").count()) throw new Error("示範視窗蓋住畫面了");
  const shot = (await page.screenshot({ clip: { x: 0, y: 0, width: W, height: H } })).toString("base64");
  const base = fs.readFileSync(ROOT + "docs/promo/blue/og.png").toString("base64");
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await card.setContent(`<body style="margin:0;background:url(data:image/png;base64,${base})"><img style="position:absolute;left:${X}px;top:${Y}px;width:${W}px;height:${H}px" src="data:image/png;base64,${shot}">`);
  await card.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await card.screenshot({ path: ROOT + "web/public/og.jpg", type: "jpeg", quality: 90 });
} finally { await browser.close(); }
console.log("web/public/og.jpg", fs.statSync(`${ROOT}web/public/og.jpg`).size);
