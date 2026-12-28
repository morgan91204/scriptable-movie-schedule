// 同名的兩部電影在畫面上實際點一遍：愛心、書籤、收藏清單、從收藏挑、首頁。用法：./build.sh 之後 node test/fav-page.mjs [截圖資料夾]（資料讀正式網站的，帳號是示範帳號，不會寫進正式網站）
import fs from "node:fs";
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, app = process.env.APP || new URL("../web/public/app.js", import.meta.url).pathname, out = process.argv[2];
const b = await launch(), d = await demo(); let bad = 0; if (out) fs.mkdirSync(out, { recursive: true });
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const O = { key: "失樂園", title: "失樂園", fid: "tt0120120", at: 1766900000000 }, N = { ...O, fid: "tt38771856", at: 1766900001000 }, L = { key: "寄生上流", title: "寄生上流", fid: "tt6751668", at: 1766800000000 };
const TWO = [{ ...N, key: "失樂園〔2026〕", y: 2026 }, { ...O, key: "失樂園〔1997〕", y: 1997 }, L];
const start = async (set, url = "/", w = 390, scheme = "light") => {
  const errs = [], bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => r.fulfill({ path: new URL(r.request().url()).pathname === "/" ? root + "/index.html" : app })); return c; } };
  const p = await open(bb, d, { site, url, inn: true, set: { textTourSeen: 1, qrTourSeen: 1, qrPcTourSeen: 1, watchTourSeen: 1, watchFromFav: false, favTab: "m", favMovies: [], watch: [], ...set }, scale: 1, w, h: w >= 768 ? 900 : 790, scheme });
  p.on("pageerror", (e) => errs.push(e.message)); p.errs = errs; return p;
};
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("movie-schedule:settings")));
const film = (tt) => `/?m=${encodeURIComponent("失樂園")}&i=${tt}`;
const heart = (p) => p.locator("button.fav:not(.watch):not(.share)").last(), mark = (p) => p.locator("button.fav.watch").last();
const lab = (l) => l.getAttribute("aria-pressed"), on = (t) => t === "true";
const page = async (p) => { await heart(p).waitFor({ timeout: 20000 }); await settle(p, 1800); };
const runs = [];
runs.push((async () => {
  const p = await start({ favMovies: [O], watch: [O] }, film("tt38771856")); await page(p);
  ok("收舊片，開新片：愛心、書籤都是空的", !on(await lab(heart(p))) && !on(await lab(mark(p))), [await lab(heart(p)), await lab(mark(p))]);
  await heart(p).click(); await p.waitForTimeout(500); await mark(p).click(); await p.waitForTimeout(700);
  const s = await saved(p); ok("按下去：加入新片，舊片還在", s.favMovies.map((f) => f.fid).join() === "tt38771856,tt0120120" && s.watch.length === 2, [s.favMovies, s.watch]);
  ok("按完是亮的", on(await lab(heart(p))) && on(await lab(mark(p))));
  await heart(p).click(); await p.waitForTimeout(500); const q = await saved(p); ok("再按一次：只拿掉新片", q.favMovies.length === 1 && q.favMovies[0].fid === "tt0120120", q.favMovies); ok("沒有錯誤", !p.errs.length, p.errs); await p.context().close();
})());
runs.push((async () => {
  const p = await start({ favMovies: [O], watch: [] }, film("tt0120120")); await page(p); ok("收舊片，開舊片：亮的", on(await lab(heart(p))), await lab(heart(p))); await p.context().close();
})());
runs.push((async () => { // 沒有編號的舊收藏：分不出來，照舊；取消附「復原」
  const p = await start({ favMovies: [{ key: "失樂園", title: "失樂園", at: 1 }] }, film("tt38771856")); await page(p); ok("沒有編號的舊收藏：照舊亮", on(await lab(heart(p)))); await heart(p).click(); await p.waitForTimeout(300);
  const u = p.getByText("復原", { exact: true }); ok("取消附「復原」", (await u.count()) > 0); await u.first().click(); await p.waitForTimeout(400); ok("按復原放回來", (await saved(p)).favMovies.length === 1); await p.context().close();
})());
const shot = async (p, n) => { if (!out) return; await p.locator(".toast").evaluateAll((l) => l.forEach((x) => x.remove())).catch(() => 0); await p.screenshot({ path: `${out}/${n}.png` }); };
const look = async (w, scheme) => {
  const p = await start({ favMovies: TWO, watch: TWO }, "/", w, scheme), T = `${w}-${scheme}`, root = p.locator("#root");
  const strip = p.locator('[data-k="fav-m"]').first(); await strip.waitFor({ timeout: 20000 }); await settle(p, 2500); await strip.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  const cards = await strip.locator(".hwk-c").evaluateAll((l) => l.map((x) => ({ t: x.innerText.replace(/\s+/g, " ").trim(), h: Math.round(x.getBoundingClientRect().height), img: (x.querySelector("img") || {}).src || "" })));
  ok(`${T} 首頁：兩部都寫年份、海報不同張、第三部不寫`, /2026 年的片/.test(cards[0].t + cards[1].t) && /1997 年的片/.test(cards[0].t + cards[1].t) && cards[0].img !== cards[1].img && !cards.some((c) => /寄生/.test(c.t) && /年的片/.test(c.t)), cards); await shot(p, "home-" + T);
  await p.locator(".fav-home .hwk-more").click(); await settle(p, 1500); const favs = await root.innerText();
  ok(`${T} 我的收藏：兩列都寫年份`, favs.includes("1997 年的片") && favs.includes("2026 年的片")); await shot(p, "favs-" + T); await root.locator(".bar .back").last().click(); await settle(p, 500);
  await p.getByText("待看清單", { exact: true }).first().click(); await p.locator(".watch-lucky").waitFor(); await settle(p, 1500); const wt = await root.innerText(); ok(`${T} 待看：兩列都寫年份`, wt.includes("1997 年的片") && wt.includes("2026 年的片")); await shot(p, "watch-" + T);
  await p.locator("#root .item", { hasText: "1997 年的片" }).first().click(); await page(p); ok(`${T} 點舊片那一列：開舊片、書籤是亮的`, /2017|1997/.test(await root.innerText()) && on(await lab(mark(p)))); await shot(p, "film-" + T);
  await mark(p).click(); await p.waitForTimeout(500); const left = (await saved(p)).watch.map((f) => f.fid); ok(`${T} 拿掉舊片：只少那一部`, left.join() === "tt38771856,tt6751668", left);
  ok(`${T} 沒有橫向捲動、沒有錯誤`, (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) && !p.errs.length, p.errs); await p.context().close();
};
runs.push((async () => {
  const p = await start({ favMovies: TWO, watch: [L] }); await settle(p, 800); await p.getByText("待看清單", { exact: true }).first().click(); await p.getByText("挑選", { exact: true }).click(); await settle(p, 1200);
  const t = await p.locator("#root").innerText(); ok("從收藏挑：兩列都寫年份", t.includes("1997 年的片") && t.includes("2026 年的片"), t); await shot(p, "pick-390-light");
  await p.locator("#root .item", { hasText: "1997 年的片" }).first().click(); await p.waitForTimeout(300); await p.locator(".bar-save").last().click(); await p.waitForTimeout(700); const l = (await saved(p)).watch.map((f) => f.fid); ok("從收藏挑：勾一部只加那一部", l.length === 2 && l.includes("tt0120120"), l); await p.context().close();
})());
runs.push((async () => { // 別人的個人頁：伺服器給的收藏有同名的兩部
  const p = await start({}, "/?u=" + encodeURIComponent("阿哲")), pub = TWO.map((f) => ({ k: f.key, t: f.title, ...(f.y ? { y: f.y, i: f.fid } : {}) }));
  await p.context().route((u) => u.pathname === "/api/social/profile", (r) => r.fulfill({ json: { ok: true, self: false, since: 1, user: { name: "阿哲", color: "orange", emoji: "🦊", pub: true }, counts: { films: 0, notes: 0, followers: 0, following: 0 }, list: [], favs: { m: pub } } }));
  await p.reload(); const l = p.locator(".pf-fav").first(); await l.waitFor({ timeout: 20000 }); await settle(p, 3000);
  const c = await l.locator(".gf").evaluateAll((x) => x.map((e) => [e.innerText.replace(/\s+/g, " ").trim(), (e.querySelector("img") || {}).src || ""])); ok("個人頁：兩部都寫年份、海報不同張", c[0][0] === "失樂園 2026 年的片" && c[1][0] === "失樂園 1997 年的片" && c[0][1] !== c[1][1] && c[2][0] === "寄生上流", c);
  if (out) await l.screenshot({ path: `${out}/profile.png` }); await p.context().close();
})());
await Promise.all(runs.map((r) => r.catch((e) => ok("沒跑完：" + String(e.message).slice(0, 300), false))));
await Promise.all([[390, "light"], [320, "dark"], [768, "light"], [1280, "dark"]].map(([w, s]) => look(w, s).catch((e) => ok(`${w} 沒跑完：` + String(e.message).slice(0, 300), false))));
await b.close(); console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
