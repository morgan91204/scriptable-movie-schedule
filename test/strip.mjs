// 橫滑的海報、影人那一排：背景補畫不可以打斷正在滑的動作，也不可以把頁面拉回去。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/strip.mjs [網址]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await c.addInitScript(() => {
  const film = (i) => ({ key: "片" + i, title: "測試片" + i, added: 1 });
  const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "time"].map((k) => [k + "TourSeen", 1]));
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true }, favTab: "m", favMovies: Array.from({ length: 12 }, (_, i) => film(i)), favPeople: Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: "影人" + i })), ...seen }));
});
await c.route((u) => u.pathname.startsWith("/api/"), (r) => r.fulfill({ json: { ok: true } }));
await c.route((u) => u.hostname !== "localhost", (r) => r.abort());
const p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message));
let bad = 0;
const ok = (name, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", name, v ? "" : JSON.stringify(more)); };
const S = '[data-k="fav-m"]';
await p.goto(url);
await p.waitForSelector(S, { timeout: 20000 });
await p.waitForTimeout(6000); // 等首頁自己的補畫都做完
let r = await p.evaluate(async (S) => {
  const root = document.getElementById("root"), nap = (ms) => new Promise((f) => setTimeout(f, ms));
  const el = document.querySelector(S), out = { room: el.scrollWidth - el.clientWidth };
  const html = (t) => root.innerHTML.replace("測試片3<", t + "<");
  const text = () => document.querySelector(S).textContent;
  let writes = 0; const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollLeft");
  Object.defineProperty(el, "scrollLeft", { configurable: true, get() { return d.get.call(this); }, set(v) { writes++; d.set.call(this, v); } });
  // 正在滑：先不畫；停下來才畫，而且沒有人去寫捲動位置
  const go = setInterval(() => el.scrollBy(6, 0), 30);
  await nap(200); window.__render(html("補畫甲"), -1, 1); await nap(150);
  out.waited = !text().includes("補畫甲"); clearInterval(go);
  await nap(500); out.drawn = text().includes("補畫甲"); out.kept = document.querySelector(S) === el; out.writes = writes; out.x = el.scrollLeft;
  // 一直滑不停：最多等 1.5 秒
  const go2 = setInterval(() => el.scrollBy(1, 0), 30);
  await nap(100); window.__render(root.innerHTML.replace("補畫甲<", "補畫乙<"), -1, 1); await nap(1900);
  out.cap = text().includes("補畫乙"); clearInterval(go2); await nap(300);
  // 頁面直的在捲：補畫後不會被拉回去
  window.scrollTo(0, 20); await nap(300);
  window.__render(root.innerHTML.replace("補畫乙<", "補畫丙<"), -1, 1); out.now = text().includes("補畫丙");
  // 捲到這一頁實際到得了的地方（首頁有多長會變）：跟剛剛的 20 差得夠遠，才看得出有沒有被拉回去
  out.to = Math.min(90, document.documentElement.scrollHeight - window.innerHeight); window.scrollTo(0, out.to); await nap(300); out.y = window.scrollY;
  // 等的時候點了東西：舊的那一份不可以再畫上去
  const hold = window.__pending; el.scrollBy(5, 0); await nap(50);
  window.__render(root.innerHTML.replace("補畫丙<", "補畫丁<"), -1, 1); window.__pending = null; await nap(500);
  out.dropped = !text().includes("補畫丁"); window.__pending = hold;
  return out;
}, S);
ok("那一排真的可以滑", r.room > 100, r); ok("正在滑時先不補畫", r.waited, r); ok("停下來就補上", r.drawn && r.kept, r);
ok("補畫沒有去寫捲動位置", r.writes === 0 && r.x > 20, r); ok("一直滑最多等 1.5 秒", r.cap, r);
ok("沒在滑時馬上補畫", r.now, r); ok("補畫後頁面不會被拉回去", r.to > 40 && Math.abs(r.y - r.to) < 1, r); ok("點了東西，等著的那一份就不畫", r.dropped, r);
// 切換種類再切回來：各自留在原本的位置
const x0 = await p.evaluate((S) => document.querySelector(S).scrollLeft, S);
await p.locator(".fav-seg button", { hasText: "影人" }).click(); await p.waitForSelector('[data-k="fav-p"]'); await p.waitForTimeout(700);
ok("切到影人從頭開始", await p.evaluate(() => document.querySelector('[data-k="fav-p"]').scrollLeft) < 2);
await p.locator(".fav-seg button", { hasText: "電影" }).click(); await p.waitForSelector(S); await p.waitForTimeout(700);
const x1 = await p.evaluate((S) => document.querySelector(S).scrollLeft, S);
ok("切回電影留在原本的位置", Math.abs(x1 - x0) < 2, { x0, x1 });
await p.locator(".hwk-more", { hasText: "看全部" }).click(); await p.waitForSelector(".bar .back"); await p.locator(".bar .back").click();
await p.waitForSelector(S); await p.waitForTimeout(500);
ok("進我的收藏再返回也留著", Math.abs(await p.evaluate((S) => document.querySelector(S).scrollLeft, S) - x0) < 2);
ok("沒有程式錯誤", !errs.length, errs);
await b.close();
console.log(bad ? `✗ ${bad} 項不對` : "全部通過");
process.exit(bad ? 1 : 0);
