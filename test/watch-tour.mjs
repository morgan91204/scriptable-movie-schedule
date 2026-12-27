// 收藏和待看的示範：沒用過待看清單的人第一次打開電影頁才出現、只出現一次；待看清單有片、自己按過待看的不出現。
// 用法：./build.sh 之後 node test/watch-tour.mjs [截圖資料夾]（資料讀正式網站的，帳號是示範帳號，不會寫進正式網站）
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
import fs from "node:fs";
const out = process.argv[2], site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname;
if (out) fs.mkdirSync(out, { recursive: true });
const b = await launch(), d = await demo();
const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html" : "text/javascript" }); }); return c; } };
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const film = "/?m=" + encodeURIComponent(d.films[0]);
const page = async (set, w = 390, scheme = "light", init) => { const p = await open(init ? { newContext: async (o) => { const c = await bb.newContext(o); await c.addInitScript(init); return c; } } : bb, d, { site, url: film, set: { textTourSeen: 1, watchTourSeen: 0, ...set }, scale: 2, w, h: 790, scheme }); await p.waitForSelector(".hero-acts .fav.watch"); return p; };
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")));
const tip = (p) => p.locator(".tour-tip").innerText();
// 各情境分開的瀏覽器環境，一起跑
const runs = [[320, "light"], [390, "light"], [390, "dark"], [1280, "light"]].map(async ([w, scheme]) => {
  const p = await page({ watch: [], cardTourSeen: 0 }, w, scheme); // 圖卡的示範也還沒看過：這一段先出現
  await p.waitForSelector(".tour", { timeout: 15000 }); await settle(p, 2500);
  for (const [i, sel, word] of [[1, ".hero-acts .fav:not(.watch):not(.share)", "收藏"], [2, ".hero-acts .fav.watch", "待看"], [3, ".hero-acts .fav.watch", "幫我挑一部"]]) {
    await p.waitForTimeout(700);
    const g = await p.evaluate((sel) => { const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, t = document.querySelector(".tour-tip").getBoundingClientRect(), a = c(document.querySelector(sel)), h = c(document.querySelector(".tour-hole")); return { off: Math.hypot(a[0] - h[0], a[1] - h[1]), fit: t.left >= 0 && t.right <= innerWidth && t.top >= 0 && t.bottom <= innerHeight }; }, sel);
    if (!(await tip(p)).includes(word)) g.tip = await tip(p);
    ok(`${w} ${scheme} 第 ${i} 步：打亮的位置、文字都對`, g.off < 2 && g.fit && (await tip(p)).includes(word), g);
    if (out) await p.screenshot({ path: `${out}/tour-${w}-${scheme}-${i}.png` });
    await p.locator(".tour-next").click();
  }
  await p.waitForTimeout(2500);
  ok(`${w} ${scheme} 看完關掉、記下看過、同一次打開不接別的示範`, !(await p.locator(".tour").count()) && (await saved(p)).watchTourSeen > 0);
  if (w === 390 && scheme === "light") { await p.reload(); await p.waitForSelector(".hero-acts .fav.watch"); await settle(p, 3000); ok("重新打開不再出現這一段（換圖卡的）", (await p.locator(".tour").count()) === 1 && (await tip(p)).includes("圖卡"), await p.locator(".tour").count()); }
  await p.context().close();
});
runs.push((async () => { const p = await page({}); await settle(p, 3000); ok("待看清單有片的人不出現", !(await p.locator(".tour").count()) && (await saved(p)).watchTourSeen > 0);
  await p.evaluate(() => { const k = "movie-schedule:settings", s = JSON.parse(localStorage.getItem(k)); s.watch = []; localStorage.setItem(k, JSON.stringify(s)); }); await p.reload(); await p.waitForSelector(".hero-acts .fav.watch"); await settle(p, 3000);
  ok("用過待看、清單後來空了：不出現", !(await p.locator(".tour").count()) && !(await saved(p)).watch.length); await p.context().close(); })());
// 示範出現之前自己按了待看：按到書籤亮起來為止
runs.push((async () => {
  // 先放一個看不見的確認框擋著（有確認框時示範會等），按到了才拿掉：結果不受電腦快慢影響
  const early = () => { const w = document.createElement("div"); w.className = "dlg-wrap"; w.style.display = "none"; const t = setInterval(() => { if (document.body && !w.isConnected) document.body.appendChild(w); const e = document.querySelector(".hero-acts .fav.watch"); if (!e) return; if (e.classList.contains("on") || document.querySelector(".tour")) { window.__early = e.classList.contains("on"); clearInterval(t); w.remove(); } else if (window.__pending) e.click(); }, 20); };
  const p = await page({ watch: [] }, 390, "light", early); await settle(p, 3000);
  ok("示範出現之前按到了待看", await p.evaluate(() => window.__early));
  const s = await saved(p), n = await p.locator(".tour").count();
  ok("示範前自己按了待看：不出現，記成看過", !n && s.watchTourSeen > 0 && s.watch.length === 1, [n, s.watchTourSeen, s.watch]);
  await p.context().close();
})());
// 慢的手機：處理器慢 6 倍，等頁面畫好還是這一段先出現
runs.push((async () => {
  const p = await open({ newContext: async (o) => { const c = await bb.newContext(o), np = c.newPage.bind(c); c.newPage = async () => { const g = await np(); await (await c.newCDPSession(g)).send("Emulation.setCPUThrottlingRate", { rate: 6 }); return g; }; return c; } }, d, { site, url: film, set: { textTourSeen: 1, watchTourSeen: 0, watch: [], cardTourSeen: 0, festTourSeen: 0, peopleTourSeen: 0 }, scale: 1, w: 390, h: 790, scheme: "light" });
  await p.waitForSelector(".tour", { timeout: 25000 }); ok("慢的手機：還是這一段先出現", (await tip(p)).includes("按收藏"), await tip(p));
  await p.context().close();
})());
// 待看清單頁：影城在演的只有一部、其他沒有場次時，「幫我挑一部」照樣在
runs.push((async () => {
  const old = ["鐵達尼號", "阿凡達", "星際效應"].map((t, i) => ({ key: t, title: t, at: 1000 - i }));
  const p = await open(bb, d, { site, url: "/", inn: true, set: { textTourSeen: 1, watch: [d.watch[0], ...old] }, scale: 1, w: 390, h: 790, scheme: "light" });
  await settle(p, 1500); await p.getByText("待看清單", { exact: true }).first().click(); await p.waitForSelector(".watch-lucky .pf-btn", { timeout: 15000 }).catch(() => 0);
  ok("在演的只有一部：挑片的按鈕照樣在", (await p.locator(".watch-lucky").allInnerTexts()).join() === "幫我挑一部", await p.locator(".watch-lucky").allInnerTexts());
  await p.context().close();
})());
await Promise.all(runs);
await b.close();
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
