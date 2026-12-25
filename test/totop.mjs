// 點標題列捲回最上面：一般網頁（整頁捲）和主畫面版（只捲 #root）都要可以；點按鈕不可以跟著捲。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/totop.mjs [網址]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/";
const b = await chromium.launch();
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
await Promise.all([false, true].map(async (app) => {
  const name = app ? "主畫面版" : "瀏覽器", c = await b.newContext({ viewport: { width: 390, height: 600 }, hasTouch: true, isMobile: true });
  await c.addInitScript((app) => {
    if (app) Object.defineProperty(navigator, "standalone", { get: () => true });
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, firstRunAsked: true, railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true }, favTourSeen: 1 }));
  }, app);
  await c.route((u) => u.hostname !== "localhost" || u.pathname.startsWith("/api/"), (r) => r.fulfill({ json: { ok: true } }));
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url); await p.waitForSelector("#root .fav-home", { timeout: 20000 }); await p.waitForTimeout(3000);
  ok(name + "：捲的那一層是對的", (await p.evaluate(() => !!window.__box)) === app);
  await p.evaluate(() => { const d = document.createElement("div"); d.style.height = "3000px"; document.querySelector("#root .content").appendChild(d); });
  const y = () => p.evaluate(() => Math.round(window.scrollY)), down = async () => { await p.evaluate(() => window.scrollTo(0, 1500)); await p.waitForTimeout(250); };
  await down(); ok(name + "：先捲得下去", (await y()) === 1500, await y());
  await p.locator("#root .bar .bar-title").tap(); await p.waitForTimeout(1500);
  ok(name + "：點標題回到最上面", (await y()) === 0, await y());
  await down(); await p.touchscreen.tap(195, 300).catch(() => 0); await p.waitForTimeout(500);
  ok(name + "：點內容不會捲", (await y()) === 1500, await y());
  await p.evaluate(() => { const k = document.createElement("button"); k.id = "tk"; k.textContent = "鈕"; document.querySelector("#root .bar").appendChild(k); });
  await p.locator("#tk").tap(); await p.waitForTimeout(500);
  ok(name + "：點標題列上的按鈕不會捲", (await y()) === 1500, await y());
  ok(name + "：沒有程式錯誤", !errs.length, errs);
}));
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
