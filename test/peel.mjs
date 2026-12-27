// 返回手勢（iPhone App）：這一頁跟著手指走、下面露出上一頁。用真的觸控事件滑，看放開之後停在哪、有沒有多送請求。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/peel.mjs [網址] [截圖資料夾]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", shots = process.argv[3] || "";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await c.addInitScript(() => {
  window.__API_BASE = "https://movietimetw.com"; window.__ntab = 1; window.__log = [];
  const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "time"].map((k) => [k + "TourSeen", 1]));
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true }, favTab: "p", favPeople: Array.from({ length: 10 }, (_, i) => ({ id: 900001 + i, name: "影人" + i })), ...seen }));
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: { GlassTabs: { set: async (s) => { window.__log.push(s); }, addListener: () => {} } } };
});
let reqs = 0;
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
await c.route((u) => u.hostname !== "localhost" || u.pathname.startsWith("/api/"), (r) => { reqs++; return new URL(r.request().url()).pathname.startsWith("/api/") ? r.fulfill({ headers: cors, json: { ok: true } }) : r.abort(); });
const p = await c.newPage(), errs = [], cdp = await c.newCDPSession(p);
p.on("pageerror", (e) => errs.push(e.message));
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const slide = async (to, { from = 6, y = 500, step = 12, gap = 16, hold = 0 } = {}) => {
  await touch("touchStart", from, y);
  for (let x = from; x !== to;) { x = to > x ? Math.min(to, x + step) : Math.max(to, x - step); await touch("touchMove", x, y); await p.waitForTimeout(gap); }
  if (hold) await p.waitForTimeout(hold);
};
const st = () => p.evaluate(() => ({ under: !!document.querySelector(".under"), title: document.querySelector("#root .bar-title .t")?.textContent || "", x: Math.round(document.querySelector("#root .content").getBoundingClientRect().left), y: Math.round(window.scrollY), strip: document.querySelector('#root [data-k="fav-p"]')?.scrollLeft ?? -1, tabs: document.querySelectorAll(".tabbar").length, load: !!document.querySelector(".loading"), peel: document.documentElement.classList.contains("peel"), show: window.__log[window.__log.length - 1]?.show }));
const home = '#root [data-k="fav-p"]';
const open = async () => { await p.locator(home + " .fv-p").nth(3).click(); await p.waitForSelector("#root .page[data-ptr] .bar .back"); await p.waitForTimeout(400); };
await p.goto(url); await p.getByText("先不用", { exact: true }).click({ timeout: 10000 }); // 第一次打開 App 的登入說明
await p.waitForSelector(home, { timeout: 15000 }); await p.waitForTimeout(3500);
await p.evaluate((h) => { document.querySelector(h).scrollLeft = 120; window.scrollTo(0, 60); }, home); await p.waitForTimeout(400);
const h0 = await st(); await open(); const top = await st();
ok("進到影人頁", top.title !== h0.title, top);

await p.evaluate(() => { window.__same = document.getElementById("root").innerHTML; });
let n = reqs, logs = await p.evaluate(() => window.__log.length);
await slide(200); let s = await st();
ok("這一頁跟著手指走、下面有上一頁", s.under && s.x > 160 && s.x < 196, s);
const u = await p.evaluate(() => ({ y: Math.round(document.querySelector(".under").scrollTop), strip: document.querySelector('.under [data-k="fav-p"]').scrollLeft }));
ok("墊著的那一頁停在原本的位置", u.y === h0.y && u.strip === h0.strip && h0.strip > 0, { u, h0 });
ok("頁籤列只有一條、沒有收起來", s.tabs === 1 && await p.evaluate((k) => window.__log.slice(k).every((x) => x.show), logs), s);
if (shots) await p.screenshot({ path: shots + "/peel-mid.png" });
await p.evaluate(() => window.__render(window.__same, -1, 1)); await p.waitForTimeout(1700); s = await st();
ok("滑到一半停著，背景補畫不會打斷", s.under && s.x > 160 && s.x < 196, s);
for (let x = 200; x > 60; x -= 10) { await touch("touchMove", x, 500); await p.waitForTimeout(12); }
await touch("touchEnd"); await p.waitForTimeout(600); s = await st();
ok("往回滑再放開：留在這一頁", !s.under && s.x === 0 && s.title === top.title && !s.peel, s);
ok("滑動沒有多送請求", reqs === n, reqs - n);

await slide(120, { hold: 150 }); await touch("touchEnd"); await p.waitForTimeout(500); s = await st();
ok("不到一半、停住才放開：彈回來", !s.under && s.x === 0 && s.title === top.title, s);

// 滑完：中間每一格都不可以出現讀取中或空白
await p.evaluate(() => { window.__bad = []; const f = () => { if (document.querySelector(".loading")) window.__bad.push("loading"); if (!document.querySelector("#root .content")?.textContent) window.__bad.push("blank"); window.__raf = requestAnimationFrame(f); }; f(); });
await slide(260, { hold: 120 }); await touch("touchEnd"); await p.waitForTimeout(1200); s = await st();
ok("過半放開：回到上一頁", s.title === h0.title && !s.under && !s.peel && s.tabs === 1, s);
ok("上下、左右的位置都還在", s.y === h0.y && s.strip === h0.strip, { s, h0 });
ok("中間沒有閃過讀取中或空白", (await p.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__bad; })).length === 0);
await open(); s = await st(); ok("回來之後按鈕照常能按", s.title === top.title, s);

await slide(110, { step: 26, gap: 8 }); await touch("touchEnd"); await p.waitForTimeout(900); s = await st();
ok("快速一甩也會返回", s.title === h0.title && !s.under, s);

await open(); await touch("touchStart", 10, 600); for (let i = 1; i < 12; i++) { await touch("touchMove", 10 + i, 600 - i * 10); await p.waitForTimeout(10); } s = await st(); await touch("touchEnd");
ok("從左緣直的滑不會觸發", !s.under, s);
await p.waitForTimeout(700);
await p.evaluate(() => { const d = document.createElement("div"); d.className = "dlg-wrap"; d.id = "x"; document.body.appendChild(d); }); await slide(300); s = await st(); await touch("touchEnd"); await p.waitForTimeout(500);
ok("有確認框時不返回", !s.under && (await st()).title === top.title, s); await p.evaluate(() => document.getElementById("x").remove());

await slide(200); await p.evaluate(() => window.__render(document.getElementById("root").innerHTML, 0)); s = await st(); await touch("touchEnd");
ok("滑到一半畫面被換掉：手勢收乾淨", !s.under && !s.peel && s.tabs === 1, s); await p.waitForTimeout(400);
await p.locator("#root .bar .back").click(); await p.waitForFunction((t) => document.querySelector("#root .bar-title .t")?.textContent === t, h0.title); await p.waitForTimeout(400);
ok("點「返回」照舊", (await st()).y === h0.y);
await slide(300); ok("第一頁不能滑", !(await st()).under); await touch("touchEnd");
ok("沒有程式錯誤", !errs.length, errs);
await b.close();
console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
