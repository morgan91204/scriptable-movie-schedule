// 電影頁點進去不可以閃：畫好之後才讀到的資料（我的紀錄、相關電影、貼文、評分）只能原地補，不可以把場次換成骨架、整頁重畫、跳回最上面。
// 用法：./build.sh 之後 node test/film-flash.mjs；加 live = 量正式網站上現在的那一版（資料讀正式網站的，帳號是示範帳號，不會寫進正式網站）
import { launch, demo, open } from "../tools/promo-shots.mjs";
const live = process.argv[2] === "live", site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname;
const b = await launch(), d = await demo();
const bonus = { list: [{ y: 2000, w: 1, v: 1, url: "https://www.threads.net/@x/post/1" }] }; // 正常讀得到、只是這一週沒有文章

let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const probe = () => {
  const L = (window.__L = []);
  const wrap = (name, f) => { let v; Object.defineProperty(window, name, { configurable: true, get: () => v, set: (n) => { v = f(n); } }); };
  const now = () => { const h = document.querySelector("#root .hero"); return h && { h, poster: (h.querySelector("img") || {}).src || "", rates: h.querySelectorAll(".rate").length, text: h.innerText.length }; };
  wrap("__render", (f) => function () {
    const a = now(), y = window.scrollY, r = f.apply(this, arguments), z = now();
    if (a && z) L.push({ k: a.h === z.h ? "patch" : "full", poster: !!a.poster && a.poster !== z.poster, lost: z.rates < a.rates, jump: Math.round(Math.abs(window.scrollY - y)), fade: !!document.querySelector(".content.fade-in") && a.h !== z.h });
    return r;
  });
  wrap("__busy", (f) => function () { const had = now(), v = f(); if (v && had) L.push({ k: "skeleton" }); return v; });
};
const page = async (inn, slow, broken) => open({ newContext: async (o) => {
  const c = await b.newContext(o), route = c.route.bind(c);
  await c.addInitScript(probe);
  if (!live) await route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8" }); });
  // 帳號、評分的伺服器回得慢（網路普通的手機）：每一種慢的程度不一樣，才會一項一項讀到
  c.route = (m, h) => route(m, async (r) => { const u = new URL(r.request().url()); if (/^\/api\/(?!fetch)/.test(u.pathname) || /movie-ratings/.test(u.host)) await new Promise((k) => setTimeout(k, slow * (0.6 + (u.pathname.length % 5) / 5)));
    if (broken && (/movie-ratings/.test(u.host) || /\/(bonus|friends|stats|related)$/.test(u.pathname))) return r.fulfill({ status: 500, json: { ok: false } }); // 讀取失敗
    return h(r); });
  return c;
} }, { ...d, social: { ...d.social, bonus } }, { site, url: "/", inn, set: { textTourSeen: 1 }, scale: 1, w: 390, h: 790, scheme: "light" });
const flash = (L) => L.filter((x) => x.k !== "patch" || x.poster || x.lost || x.jump > 40);
await Promise.all([[true, 400, 1], [true, 1200, 4], [false, 400, 1], [true, 400, 1, true]].map(async ([inn, slow, at, broken]) => {
  const who = `${inn ? "登入" : "沒登入"}、伺服器慢 ${slow / 1000} 秒${broken ? "、評分和帳號資料讀不到" : ""}`, p = await page(inn, slow, broken), errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  try {
    await p.locator("#root .item").first().waitFor(); await p.waitForTimeout(3000);
    await p.locator(".tabbar button").filter({ hasText: "電影" }).first().click(); await p.waitForTimeout(3500);
    await p.locator(".item").filter({ has: p.locator("img") }).nth(at).click();
    await p.waitForSelector("#root .hero"); await p.evaluate(() => window.scrollTo(0, 160)); await p.waitForTimeout(9000);
    let L = await p.evaluate(() => window.__L);
    ok(`${who}：點進去之後只原地補（補了 ${L.length} 次）`, L.length > 0 && !flash(L).length, flash(L));
    ok(`${who}：慢慢讀的資料都有補上`, !(await p.locator(".cm-h", { hasText: "讀取中" }).count()) && !(await p.locator(".hero", { hasText: "評分讀取中" }).count()) && !(await p.locator("#root .skel").count()));
    if (broken) ok(`${who}：片刻評分寫讀不到、可以再試`, (await p.locator(".cm-retry").count()) === 1);
    // 停一陣子之後點篩選：評分已經過期要重讀，也不可以閃
    await p.evaluate(() => { window.__L.length = 0; }); await p.locator(".tsel-pill").first().click(); await p.waitForTimeout(4000);
    L = await p.evaluate(() => window.__L);
    ok(`${who}：點「全部縣市」有展開、不閃`, (await p.locator('.tsel-pill[aria-expanded="true"]').count()) === 1 && !flash(L).length, flash(L));
    if (inn) {
      await p.evaluate(() => { window.__L.length = 0; }); await p.locator(".hero-stream").click({ timeout: 3000 });
      await p.waitForTimeout(3000); L = await p.evaluate(() => window.__L);
      ok(`${who}：打開「哪裡可以線上看」，底下的頁面不閃、平台有出來`, (await p.locator(".sh").innerText()).includes("Netflix") && !flash(L).length, flash(L));
    }
    ok(`${who}：沒有程式錯誤`, !errs.length, errs);
  } catch (e) { ok(`${who}：跑得完`, false, String(e).slice(0, 300)); }
  await p.context().close();
}));
await b.close();
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
