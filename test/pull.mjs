// 往下拉重新整理：留在原地更新。分類、篩選、搜尋字都不可以變，不重新載入網頁，也不跳「讀取中」或骨架；拉不夠就收回去；真的有讀到新資料。
// 用法：./build.sh 之後 node test/pull.mjs [截圖資料夾]（資料讀正式網站的，帳號是示範帳號，不會寫進正式網站）
import fs from "fs";
import { launch, demo, open } from "../tools/promo-shots.mjs";
const out = process.argv[2] || "", site = "https://movietimetw.com", root = process.env.DESIGN_ROOT || new URL("../web/site", import.meta.url).pathname;
if (out) fs.mkdirSync(out, { recursive: true });
const b = await launch(), d = await demo();
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const page = async (scheme = "light", slow = 0) => {
  const st = { cut: false, hits: 0, slow: 0 };
  const p = await open({ newContext: async (o) => {
    const c = await b.newContext({ ...o, isMobile: true });
    await c.addInitScript(() => {
      Object.defineProperty(navigator, "standalone", { get: () => true });
      window.__bad = []; let v;
      // 每次畫面更新後、還有 __busy（換骨架）被叫到時記下來
      Object.defineProperty(window, "__render", { configurable: true, get: () => v, set: (f) => { v = function () { const r = f.apply(this, arguments); if (window.__pulling && document.querySelector("#root .loading,#root .skel")) window.__bad.push("讀取中"); return r; }; } });
      let z; Object.defineProperty(window, "__busy", { configurable: true, get: () => z, set: (f) => { z = function () { if (window.__pulling) window.__bad.push("骨架"); return f(); }; } });
    });
    await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const q = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (q === "/" ? "/index.html" : q), contentType: q === "/" ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8" }); });
    // 片單：st.cut 之後少一部片，看得出有沒有真的重讀
    await c.route((u) => decodeURIComponent(u.href).includes("/tw-movies.json"), async (r) => { const s = await r.fetch(), j = await s.json(); st.hits++; if (st.slow) await new Promise((k) => setTimeout(k, st.slow)); if (st.cut) j.list = j.list.slice(0, 20); return r.fulfill({ response: s, json: j }); });
    return c;
  } }, d, { site, url: "/", inn: true, set: { textTourSeen: 1, firstRunAsked: true }, scale: 2, w: 390, h: 844, scheme });
  p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); p.st = st;
  await p.locator("#root .item").first().waitFor(); await p.waitForTimeout(3000);
  await p.evaluate(() => { window.__same = 1; });
  p.cdp = await p.context().newCDPSession(p);
  return p;
};
const tab = async (p, t) => { await p.locator(".tabbar button").filter({ hasText: t }).first().click(); await p.waitForTimeout(1500); };
const touch = (p, type, y) => p.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 200, y }] });
/** 從內容的空白處往下拉 dist，snap = 拉到一半要做的事 */
const drag = async (p, dist, snap) => {
  const y = await p.evaluate(() => { const c = document.querySelector("#root .content").getBoundingClientRect(); return Math.round(c.top + 3); });
  await touch(p, "touchStart", y);
  for (let i = 1; i <= 20; i++) { await touch(p, "touchMove", y + (dist * i) / 20); await p.waitForTimeout(12); if (snap) await snap(i); }
  await touch(p, "touchEnd", 0);
};
const state = (p) => p.evaluate(() => { const c = document.querySelector("#root .content"); return { same: window.__same === 1, title: (document.querySelector(".bar-title .t") || {}).textContent, tab: (document.querySelector(".tabbar .tab.on") || {}).textContent, chips: [...document.querySelectorAll("#root .chips .chip")].filter((x) => !/muted|off/.test(x.className)).map((x) => x.textContent).join("|"), pills: [...document.querySelectorAll("#root .fp,#root .tsel-pill")].map((x) => x.textContent).join("|"), q: [...document.querySelectorAll("#root input")].map((x) => x.value).join("|"), ptr: !!document.querySelector(".ptr"), move: c.style.transform }; });
const pull = async (p, name, want = (a, z) => JSON.stringify(a) === JSON.stringify(z)) => {
  const a = await state(p); await p.evaluate(() => { window.__bad = []; window.__pulling = 1; });
  await drag(p, 260); const t0 = Date.now(); await p.waitForTimeout(120);
  ok(`${name}：放手後開始更新`, await p.evaluate(() => !!document.querySelector(".ptr.go")));
  await p.waitForFunction(() => !document.querySelector(".ptr"), null, { timeout: 14000 }); const ms = Date.now() - t0;
  await p.waitForTimeout(500); const z = await state(p), errs = await p.evaluate(() => { window.__pulling = 0; return window.__bad; });
  ok(`${name}：留在同一頁，分類和篩選沒變（${(ms / 1000).toFixed(1)} 秒）`, z.same && want(a, z), { a, z });
  ok(`${name}：沒有跳讀取中`, !errs.length, errs);
};
const sub = async (p, t) => { await p.locator("#root .chips").getByText(t, { exact: true }).first().click(); await p.waitForTimeout(2500); };
try {
  const p = await page();
  await pull(p, "首頁"); await tab(p, "電影"); await p.waitForTimeout(2500); await pull(p, "現正上映");
  if (!process.env.LATE) for (const t of ["即將上映", "歷年電影", "影展"]) if (await p.locator("#root .chips").getByText(t, { exact: true }).count()) { await sub(p, t); ok(t + "：有切過去", (await state(p)).chips.includes(t), await state(p)); await pull(p, t); }
  await sub(p, "即將上映");
  await p.getByRole("button", { name: /場次/ }).filter({ hasText: /^場次$/ }).first().click(); await p.waitForTimeout(300); /* 等選單停好：還在放大時 Playwright 會重試，重試時自己捲動頁面，就不在最上面了 */ await p.locator("#root .fp-o", { hasText: "可查場次" }).click(); await p.waitForTimeout(1500);
  const f0 = await p.locator("#root .bar").innerText(), n0 = await p.locator("#root .item").count(); await pull(p, "即將上映、有篩選"); ok("篩選過的清單一樣", (await p.locator("#root .item").count()) === n0 && (await p.locator("#root .bar").innerText()) === f0);
  await drag(p, 60); await p.waitForTimeout(600); { const s = await state(p); ok("拉不夠：收回去、不更新", !s.ptr && !s.move, s); }
  for (const t of ["影集", "社群", "個人頁"]) { await tab(p, t); await p.waitForTimeout(2500); await pull(p, t); }
  ok("沒有程式錯誤", !p.errs.length, p.errs); await p.context().close();

  const q = await page("light"); await tab(q, "電影"); await q.waitForTimeout(3000);
  const n = await q.locator("#root .bar").innerText(), h = q.st.hits; q.st.cut = true; q.st.slow = 2500; await pull(q, "網路慢"); await q.waitForTimeout(800);
  ok("有讀到新的片單", q.st.hits > h && (await q.locator("#root .bar").innerText()) !== n, { hits: q.st.hits - h, n });
  q.st.slow = 0; await q.locator("#root .item").filter({ has: q.locator("img") }).first().click(); await q.locator("#root .hero").waitFor(); await q.waitForTimeout(4000); await pull(q, "電影頁", (a, z) => a.title === z.title);
  ok("沒有程式錯誤", !q.errs.length, q.errs); await q.context().close();

  if (out) for (const scheme of ["light", "dark"]) {
    const s = await page(scheme); await tab(s, "電影"); await s.waitForTimeout(2000); await sub(s, "即將上映"); s.st.slow = 2500;
    const shot = (x) => s.screenshot({ path: `${out}/${scheme}-${x}.png`, clip: { x: 0, y: 0, width: 390, height: 420 } });
    await drag(s, 260, async (i) => { if ([5, 9, 20].includes(i)) { await s.waitForTimeout(300); await shot("a" + String(i).padStart(2, "0")); } });
    for (let i = 0; i < 6; i++) await shot("b" + i);
    await s.context().close();
  }
} catch (e) { if (out) for (const c of b.contexts()) for (const x of c.pages()) await x.screenshot({ path: out + "/fail.png" }); ok("跑得完", false, String(e).slice(0, 600)); }
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
