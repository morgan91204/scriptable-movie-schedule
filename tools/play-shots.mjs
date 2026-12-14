// Google Play 商店用的圖：手機截圖 6 張（1080×1920）和主題宣傳圖（1024×500），照正式網站當天的畫面重拍。
// 用法：node tools/play-shots.mjs [網站網址] [電影片名] [影城代碼]
//   輸出到 docs/play-store/screens/ 和 docs/play-store/feature-1024x500.png；拍完把影城間數印出來（商店文字裡的「N 間」照這個數字寫）。
// 需要 playwright（Chrome）；宣傳圖的字型用思源黑體（@fontsource/noto-sans-tc）。上架資料改版、介面大改之後重跑一次。
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [site = "https://movietimetw.com", film = "", cinema = "vscinemas-xinyi"] = process.argv.slice(2);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "docs/play-store");
fs.mkdirSync(path.join(out, "screens"), { recursive: true });

const browser = await chromium.launch();
// 360×640 的手機、3 倍密度 = 1080×1920（Play 要 9:16、每邊 320～3840）
const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, locale: "zh-TW", timezoneId: "Asia/Taipei" });
// 當成從 App 打開（不提醒「加到主畫面」）、功能示範看過了（不要蓋住畫面）
await ctx.addInitScript(() => {
  try {
    sessionStorage.setItem("ms:twa", "1");
    if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify({ peopleTourSeen: 1, logSeen: "9999" }));
  } catch (_) {}
});
const page = await ctx.newPage();
const settle = async (ms = 2500) => { await page.waitForLoadState("networkidle").catch(() => {}); await page.waitForTimeout(ms); };
const dismiss = async () => { await page.getByText("先不用", { exact: true }).first().click({ timeout: 800 }).catch(() => {}); for (const t of ["先不用", "略過", "知道了", "稍後再說", "不用了"]) { const b = page.getByRole("button", { name: t, exact: true }).first(); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}); } };
const shot = async (name) => { await dismiss(); await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, "screens", name) }); console.log("拍好", name); };
const tab = async (label) => { await page.locator(".tabbar button, nav button").filter({ hasText: label }).first().click(); await settle(); };

// 1. 首頁
await page.goto(site + "/"); await settle(4000);
await shot("1-home.png");
const count = await page.evaluate(() => (document.body.innerText.match(/全台\s*(\d+)\s*間/) || [])[1] || "");

// 2. 電影清單（現正上映）
await tab("電影"); await settle(3500);
// 沒指定片名：用清單第一部（當週最多影城在演的）
const pick = film || (await page.evaluate(() => (document.querySelector(".item .title")?.childNodes[0]?.textContent || document.querySelector(".item .title")?.textContent || "").trim()));
await shot("2-movies.png");

// 3. 電影頁、4. 電影頁的場次
await page.goto(site + "/?m=" + encodeURIComponent(pick)); await page.waitForSelector(".cn-v", { timeout: 60000 }); await settle(5000);
await page.evaluate(() => scrollTo(0, 0));
await shot("3-movie.png");
await page.evaluate(() => { const t = document.getElementById("times"); if (t) t.scrollIntoView({ block: "start" }); scrollBy(0, -56); });
await settle(1200);
await shot("4-times.png");

// 5. 影城頁
await page.goto(site + "/?c=" + encodeURIComponent(cinema)); await settle(7000);
await shot("5-cinema.png");

// 6. 個人頁（沒登入：列出登入後能做什麼）
await page.goto(site + "/"); await settle(3000);
await tab("個人頁");
await shot("6-me.png");

// 主題宣傳圖：左邊圖示、名稱、標語，右邊一支手機（影城頁那一張）
const b64 = (p) => fs.readFileSync(p).toString("base64");
const icon = b64(path.join(root, "web/public/icon-512.png"));
const phone = b64(path.join(out, "screens/5-cinema.png"));
const card = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
// 字型：思源黑體（@fontsource/noto-sans-tc，跟分享圖卡同一套），存成暫存網頁用 file:// 開才讀得到字型檔
const nst = path.join(root, "node_modules/@fontsource/noto-sans-tc");
const fontCss = ["400", "700", "900"].map((w) => fs.readFileSync(path.join(nst, w + ".css"), "utf8").replace(/url\(\.\/files\//g, `url(file://${nst}/files/`)).join("\n");
const tmp = path.join(os.tmpdir(), "play-feature.html");
fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>${fontCss}
  *{box-sizing:border-box;margin:0}
  body{width:1024px;height:500px;overflow:hidden;background:linear-gradient(120deg,#f5f7ff 0%,#e9eeff 100%);font-family:"Noto Sans TC","Noto Sans CJK TC",sans-serif;color:#1c1c1e;position:relative}
  .l{position:absolute;left:80px;top:120px}
  .row{display:flex;align-items:center;gap:28px}
  .row img{width:104px;height:104px;border-radius:24px;box-shadow:0 8px 24px rgba(31,79,216,.18)}
  h1{font-size:112px;font-weight:900;color:#1f4fd8;letter-spacing:8px;line-height:1.1}
  h2{margin-top:28px;font-size:40px;font-weight:700}
  p{margin-top:16px;font-size:26px;color:#3a3a3c}
  .ph{position:absolute;left:594px;top:46px;width:360px;height:700px;border-radius:44px;background:#111;padding:10px;box-shadow:0 24px 60px rgba(20,30,80,.25)}
  .ph img{width:340px;border-radius:34px;display:block}
</style>
<div class="l"><div class="row"><img src="data:image/png;base64,${icon}" alt=""><h1>片刻</h1></div><h2>全台影城場次一次查</h2><p>記看過的片・寫心得・收特典</p></div>
<div class="ph"><img src="data:image/png;base64,${phone}" alt=""></div>`);
await card.goto("file://" + tmp);
await card.evaluate(() => document.fonts.ready);
await card.waitForTimeout(500);
await card.screenshot({ path: path.join(out, "feature-1024x500.png") });
console.log("拍好 feature-1024x500.png");
await browser.close();
console.log(`電影：${pick}　影城：${cinema}　全台 ${count || "?"} 間影城`);
