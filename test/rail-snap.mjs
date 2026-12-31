// 首頁「本週新片」先畫上一次的樣子：重新打開時海報馬上在、不會變回灰色；片沒變不換順序，片有增減才換；換週不用上星期的。
// 用法：./build.sh 之後 node test/rail-snap.mjs [截圖資料夾]（資料讀正式網站的；時間固定在執行當下）
import fs from "node:fs";
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, app = new URL("../web/public/app.js", import.meta.url).pathname, out = process.argv[2];
if (out) fs.mkdirSync(out, { recursive: true });
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const CARDS = '[data-k^="wk-"] .hwk-c', KEY = (hot) => `movie-schedule:cache:home-${hot ? "hot" : "week"}-rows.json`;
const slowOf = new WeakMap(); // 片單故意晚 3 秒才到（"off" = 讀不到）
async function start(homeRail, w = 390, scheme = "light") {
  const bb = { newContext: async (o) => {
    const c = await b.newContext(o);
    await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => r.fulfill({ path: new URL(r.request().url()).pathname === "/" ? root + "/index.html" : app }));
    await c.route(/tw-movies\.json|upcoming\.json/, async (r) => { const s = slowOf.get(c); if (s === "off") return r.abort(); if (s) await new Promise((k) => setTimeout(k, 3000)); return r.continue().catch(() => 0); });
    await c.addInitScript((sel) => { // 每一格畫面記下那一排的樣子
      window.__log = []; let last = "";
      const f = () => { const s = JSON.stringify([...document.querySelectorAll(sel)].map((e) => [e.querySelector(".hwk-n").textContent.trim(), (e.querySelector("img") || {}).src || "", !!e.querySelector(".hwk-p.none")])); if (s !== last) { last = s; window.__log.push([Math.round(performance.now()), JSON.parse(s)]); } requestAnimationFrame(f); }; f();
    }, CARDS);
    return c; } };
  const p = await open(bb, d, { site, inn: true, set: { homeRail, railIntro: 1, favTab: "c" }, scale: 1, w, scheme });
  p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message));
  await p.locator(CARDS + " img").first().waitFor({ timeout: 25000 }); await settle(p, 2500);
  return p;
}
const snap = (p, hot) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), KEY(hot));
/** 改快照、把手機上的片單清掉（一定要重新讀），再打開一次；回傳這次每一格畫面 */
async function again(p, hot, edit, slow = true, wait = 6500) {
  const s = await snap(p, hot); edit && edit(s); slowOf.set(p.context(), slow);
  await p.evaluate(([k, v]) => { window.__edit = 0; localStorage.setItem(k, v); for (const n of ["tw-movies.json", "upcoming.json"]) localStorage.removeItem("movie-schedule:cache:" + n); }, [KEY(hot), JSON.stringify(s)]);
  await p.goto("about:blank"); 
  await p.context().addInitScript(() => { const o = indexedDB.open; indexedDB.open = function (n, ...a) { return o.call(this, n === "notify-log" ? n : n + "-empty" + Math.random(), ...a); }; });
  await p.goto(site + "/"); await p.locator(CARDS).first().waitFor({ timeout: 20000 }); await p.waitForTimeout(wait);
  return { log: (await p.evaluate(() => window.__log)).filter((x) => x[1].length), s };
}
const names = (x) => x[1].map((c) => c[0]).join("|");
const run = async (hot) => {
  const T = hot ? "熱映中" : "本週新片", p = await start(hot ? "hot" : "week"), s0 = await snap(p, hot);
  ok(`${T} 看過之後有記下來`, s0 && s0.rows.length > 1 && s0.rows.some((r) => r.poster), s0);
  if (!s0) return p.context().close();
  // 順序跟最新的不一樣（影城數變了）：維持畫面上的，海報一直都在
  let r = await again(p, hot, (s) => s.rows.reverse());
  const want = r.s.rows.map((x) => x.title).join("|"), withPoster = r.s.rows.map((x) => !!x.poster);
  ok(`${T} 第一格就是上次的片和海報`, names(r.log[0]) === want && r.log[0][1].every((c, i) => !withPoster[i] || (c[1] && !c[2])), r.log[0]);
  ok(`${T} 片沒變：順序一直沒動`, r.log.every((x) => names(x) === want), r.log.map(names));
  ok(`${T} 有海報的沒有變回灰色、沒有換網址`, r.log.every((x) => x[1].every((c, i) => !withPoster[i] || c[1] === r.log[0][1][i][1])), r.log.map((x) => [x[0], x[1].map((c) => c[1])]));
  ok(`${T} 最新的順序有記下來，下次用`, (await snap(p, hot)).rows.map((x) => x.title).join("|") === s0.rows.map((x) => x.title).join("|"));
  console.log(`  ${T} 海報出現：${r.log[0][0]} 毫秒（片單晚 3 秒到）`);
  // 少記一部：最新的讀好後換上，只換一次
  r = await again(p, hot, (s) => s.rows.shift());
  const sets = [...new Set(r.log.map(names))]; ok(`${T} 片有增減：只換一次，換成最新的`, sets.length === 2 && sets[1] === s0.rows.map((x) => x.title).join("|"), sets);
  // 還沒讀好就點：開得到那一部
  await again(p, hot, null, true, 0); const t = (await p.locator(CARDS + " .hwk-n").first().textContent()).trim();
  await p.locator(CARDS).first().click(); await p.locator("button.fav").first().waitFor({ timeout: 20000 }); await settle(p, 800);
  ok(`${T} 還沒讀好就點：開到那一部`, (await p.locator("#root").innerText()).includes(t), t);
  // 換週（換天）：不用舊的
  r = await again(p, hot, (s) => { s.span = "2020-01-06"; s.rows = [{ ...s.rows[0], title: "上星期的片" }]; });
  ok(`${T} 過期的不拿出來`, !r.log.some((x) => names(x).includes("上星期的片")) && r.log[0][1][0][2], r.log.map(names));
  ok(`${T} 沒有錯誤`, !p.errs.length, p.errs); await p.context().close();
};
const look = async (w, scheme) => {
  const p = await start("week", w, scheme); slowOf.set(p.context(), true); await again(p, false, null, true, 1200);
  ok(`${w} ${scheme} 沒有橫向捲動`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (out) await p.screenshot({ path: `${out}/snap-${w}-${scheme}.png` }); await p.context().close();
};
await Promise.all([run(false), run(true), look(320, "dark"), look(390, "light"), look(768, "light"), look(1280, "dark")].map((x) => x.catch((e) => ok("沒跑完：" + String(e.message).slice(0, 300), false))));
await b.close(); console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
