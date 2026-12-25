// 輸入框的清除叉叉：沒在打字時點它只清空、不進輸入框；正在打字的留在裡面；點叉叉以外的地方照常進去打字。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/clear-x.mjs [網址]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/";
const b = await chromium.launch();
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
await Promise.all([true, false].map(async (touch) => {
  const name = touch ? "手機" : "滑鼠", c = await b.newContext({ viewport: { width: 390, height: 700 }, hasTouch: touch, isMobile: touch });
  await c.addInitScript(() => localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, firstRunAsked: true, railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true }, favTourSeen: 1 })));
  await c.route((u) => u.hostname !== "localhost" || u.pathname.startsWith("/api/"), (r) => r.fulfill({ json: { ok: true } }));
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url); await p.waitForSelector("#root .fav-home", { timeout: 20000 }); await p.waitForTimeout(3000);
  const q = p.locator("#root input.field[name=q]").first();
  const st = () => p.evaluate(() => { const x = document.querySelector("#root input.field[name=q]"); return { v: x.value, on: document.activeElement === x }; });
  const at = async (fromRight) => { const r = await q.boundingBox(), x = r.x + r.width - fromRight, y = r.y + r.height / 2; await (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)); await p.waitForTimeout(1200); };
  const type = async () => { await at(200); await p.keyboard.type("in89"); await p.waitForTimeout(1200); };
  await type(); let s = await st(); ok(name + "：點輸入框可以打字", s.on && s.v === "in89", s);
  const found = await p.evaluate(() => !document.querySelector("#root .fav-home")); ok(name + "：打字後換成搜尋結果", found);
  await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(300);
  await at(20); s = await st(); ok(name + "：沒在打字時點叉叉，清空而且不進輸入框", !s.on && s.v === "", s);
  ok(name + "：清空後回到首頁內容", await p.evaluate(() => !!document.querySelector("#root .fav-home")));
  await at(20); s = await st(); ok(name + "：沒有字時點最右邊，照常進輸入框", s.on, s);
  await type(); await at(20); s = await st(); ok(name + "：正在打字時點叉叉，清空而且留在輸入框", s.on && s.v === "", s);
  ok(name + "：沒有程式錯誤", !errs.length, errs);
}));
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
