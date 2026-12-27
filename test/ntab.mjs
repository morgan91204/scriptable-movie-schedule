// 系統頁籤列（iPhone App）的網頁這一端：假裝有 GlassTabs 外掛，看它在各種畫面收到的指令對不對。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/ntab.mjs [網址]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "dark" });
await c.addInitScript(() => {
  window.__API_BASE = "https://movietimetw.com"; window.__ntab = 1; window.__log = [];
  const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "time"].map((k) => [k + "TourSeen", 1]));
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true }, ...seen }));
  window.Capacitor = { Plugins: { GlassTabs: { set: async (s) => { window.__log.push(s); }, addListener: (n, f) => { window.__tapNative = (id) => f({ id }); } } } };
});
const ME = { name: "小美", color: "blue", emoji: "🎬", ph: "https://i.ibb.co/abcd123/me.jpg", pub: true };
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
await c.route((u) => u.pathname.startsWith("/api/"), async (r) => {
  const u = new URL(r.request().url()); let t = u.searchParams.get("u"); // 場次、電影資料照樣讀真的，其他（登入、社群）回空的
  if (!t && u.pathname === "/api/fetch") try { t = JSON.parse(r.request().postData()).url; } catch (_) {}
  if (t) try { const x = await fetch(t, { signal: AbortSignal.timeout(15000) }); return r.fulfill({ headers: cors, json: { status: x.status, body: await x.text() } }); } catch (_) {}
  // 登入後開機會重讀自己的資料：要跟真的伺服器一樣帶大頭貼，不然會把存著的那一份換成沒有照片的（只有最後一段有登入，前面不會問）
  if (u.pathname === "/api/social/me") return r.fulfill({ headers: cors, json: { ok: true, user: ME, counts: {}, unread: 0 } });
  return r.fulfill({ headers: cors, json: { ok: true, notes: [], list: [], reported: [], map: {}, tops: {} } });
});
const p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message));
let bad = 0;
const ok = (name, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", name, v ? "" : more); };
const last = () => p.evaluate(() => window.__log[window.__log.length - 1]);
const until = async (f, ms = 8000) => { const t = Date.now(); let s; do { s = await last(); if (s && f(s)) return s; await p.waitForTimeout(80); } while (Date.now() - t < ms); return null; };
const native = (id) => p.evaluate((x) => window.__tapNative(x), id);
await p.goto(url);
let s = await until((x) => x.show, 15000);
ok("打開後出現，選在首頁", s && s.active === "home", JSON.stringify(s));
ok("五個頁籤、順序不變", s && s.items.map((x) => x.label).join() === "首頁,電影,影城,社群,個人頁", JSON.stringify(s));
ok("主題色有帶", s && /^#[0-9a-f]{6}$/.test(s.tint), s && s.tint);
ok("網頁那一條是透明的", await p.evaluate(() => getComputedStyle(document.querySelector(".tabbar")).opacity === "0"));
for (const id of ["movies", "cinemas", "activity", "me", "home", "movies"]) {
  const n = await p.evaluate(() => window.__log.length);
  await native(id); s = await until((x) => x.show && x.active === id);
  await p.waitForTimeout(500);
  const back = await p.evaluate(([n, id]) => window.__log.slice(n).filter((x) => x.show && x.active !== id).length, [n, id]);
  ok("點系統的頁籤：" + id, s && !back, JSON.stringify({ s: s && s.active, back }));
}
// 面板：蓋上來收起、關掉回來
const covered = async (name, open, close) => { await open(); const h = await until((x) => !x.show); ok(name + "：蓋上來就收起", !!h); await close(); const r = await until((x) => x.show); ok(name + "：關掉就回來", !!r); };
const div = (css) => p.evaluate((css) => { const d = document.createElement("div"); d.id = "cov"; d.style.cssText = css; document.body.append(d); }, css), rm = () => p.evaluate(() => document.getElementById("cov").remove());
await covered("滿版遮罩", () => div("position:fixed;inset:0;z-index:60;background:#0006"), rm);
await covered("只蓋到右半邊", () => div("position:fixed;right:0;bottom:0;width:40%;height:200px;z-index:60;background:#0006"), rm);
await p.waitForTimeout(3000);
await p.locator("text=/^即將上映$/").first().tap(); await p.waitForTimeout(2500);
await covered("月份面板", async () => { await p.locator("button").filter({ hasText: /上映時間/ }).first().tap(); }, async () => { await p.locator(".sh-grab").last().tap(); });
await p.evaluate(() => window.__tour([{ sel: ".tabbar button", fixed: 1, title: "t", text: "x" }]));
await until((x) => !x.show); await p.waitForTimeout(600);
ok("示範打亮頁籤時網頁那一條現身", await p.evaluate(() => getComputedStyle(document.querySelector(".tabbar")).opacity === "1"));
await p.locator(".tour-next").tap(); ok("示範結束回到系統那一條", !!(await until((x) => x.show)));
await p.waitForTimeout(300); ok("網頁那一條又變透明", await p.evaluate(() => getComputedStyle(document.querySelector(".tabbar")).opacity === "0"));
await p.emulateMedia({ colorScheme: "light" }); const t0 = s && s.tint; s = await until((x) => x.show && x.tint !== t0, 2000); ok("換成淺色：主題色跟著換", !!s, t0);
const n1 = await p.evaluate(() => window.__log.length); await p.evaluate(async () => { for (let i = 0; i < 20; i++) { window.scrollTo(0, i * 40); await new Promise((r) => setTimeout(r, 30)); } }); await p.waitForTimeout(300);
ok("捲動時不重複傳", (await p.evaluate(() => window.__log.length)) - n1 <= 1);
ok("沒有程式錯誤", !errs.length, errs.join(" | "));
// 有大頭貼的人：傳給系統頁籤列的照片網址，Swift 那一端要肯下載（以前只收 ImgBB 的，網頁給的是 /img/ 轉送的，結果一直是表情符號）
{
  await c.addInitScript((user) => { const t = "t".repeat(40); localStorage.setItem("ms:sync-token", t); localStorage.setItem("ms:me-last", JSON.stringify({ acct: t.slice(-16), user })); }, ME);
  const px = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  await c.route((u) => u.pathname.startsWith("/img/"), (r) => r.fulfill({ headers: cors, contentType: "image/png", body: px }));
  await p.goto(url); s = await until((x) => x.show && x.face && x.face.photo, 15000);
  const photo = s && s.face.photo, swift = readFileSync(new URL("../ios-app/ios/App/App/GlassTabsPlugin.swift", import.meta.url), "utf8");
  ok("大頭貼有傳給系統頁籤列", photo === "https://movietimetw.com/img/abcd123/me.jpg", JSON.stringify(await last()));
  const rule = /private static func photoURL[\s\S]*?\n    }/.exec(swift), u = new URL(photo || "https://x.invalid/");
  ok("Swift 那一端收這個網址", !!rule && rule[0].includes(`url.host == "${u.host}"`) && rule[0].includes(`hasPrefix("/${u.pathname.split("/")[1]}/")`), photo);
}
await b.close(); console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
