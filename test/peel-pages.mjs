// 返回手勢：設定、管理員專區裡的每一頁都要能跟著手指走、露出上一頁；固定在底部的按鈕不可以跑位；填到一半的頁照舊先問；連續滑回好幾頁每一次都有。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/peel-pages.mjs [網址] [截圖資料夾]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", shots = process.argv[3] || "";
const b = await chromium.launch();
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const start = async () => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await c.addInitScript(() => {
    window.__API_BASE = "https://movietimetw.com"; window.__ntab = 1;
    const t = "t".repeat(40), u = { name: "站長", color: "blue", pub: true };
    localStorage.setItem("ms:sync-token", t); localStorage.setItem("ms:me-last", JSON.stringify({ acct: t.slice(-16), user: u, admin: true }));
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true }, ...seen }));
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: { GlassTabs: { set: async () => {}, addListener: () => {} } } };
  });
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => new URL(r.request().url()).pathname.startsWith("/api/")
    ? r.fulfill({ headers: cors, json: { ok: true, admin: true, user: { name: "站長", color: "blue", pub: true }, counts: {}, notes: [], list: [], map: {}, tops: {}, reported: [], days: [], today: "2026-12-25" } }) : r.abort());
  const p = await c.newPage(), cdp = await c.newCDPSession(p), errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const slide = async (to, y = 420) => { await touch("touchStart", 6, y); for (let x = 6; x < to;) { x = Math.min(to, x + 24); await touch("touchMove", x, y); await p.waitForTimeout(8); } };
  const drop = async () => { for (const x of [230, 260, 290, 320]) { await touch("touchMove", x, 420); await p.waitForTimeout(12); } await touch("touchEnd"); await p.waitForTimeout(500); await settle(); }; // 再滑過一半才放開
  const st = () => p.evaluate(() => { const q = (s) => document.querySelector(s), f = q("#root .fixbar"), r = f && f.getBoundingClientRect(); return { under: !!q(".under"), title: q("#root .bar-title .t")?.textContent || "", x: Math.round(q("#root .content")?.getBoundingClientRect().left || 0), y: Math.round(window.scrollY), fix: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width)] : null, dlg: !!q(".dlg-wrap"), load: !!q("#root .loading"), dim: (() => { const d = q(".under-dim"), k = d && d.getBoundingClientRect(); return k ? [Math.round(k.top), Math.round(k.bottom)] : null; })() }; });
  const settle = async () => { await p.waitForFunction(() => !document.querySelector("#root .loading") && window.__pending, null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(250); };
  await p.goto(url + "?tab=" + "admin"); await settle();
  return { c, p, touch, slide, drop, st, settle, errs };
};
// 從現在這一頁把每一列點進去、滑一半看、再滑回來
const walk = async (t, where, skip) => {
  const names = await t.p.evaluate(() => [...document.querySelectorAll("#root .item.tap")].filter((e) => e.querySelector(".chev")).map((e) => e.querySelector(".title")?.textContent.trim()));
  const home = await t.st();
  for (const n of names) {
    if (skip.test(n)) continue;
    const row = t.p.locator("#root .item.tap", { has: t.p.locator(".title", { hasText: n }) }).first();
    await row.evaluate((e) => e.scrollIntoView({ block: "center" })); await t.p.waitForTimeout(120); const y0 = (await t.st()).y; await row.click(); await t.p.waitForTimeout(250); await t.settle();
    const a = await t.st(); if (a.title === home.title) { console.log("  （沒有換頁）", n); continue; }
    await t.slide(200); const m = await t.st();
    if (shots) await t.p.screenshot({ path: `${shots}/${where}-${names.indexOf(n)}.png` });
    await t.drop(); let z = await t.st();
    const fixOk = !a.fix || (m.fix && Math.abs(m.fix[0] - a.fix[0] - m.x) <= 1 && Math.abs(m.fix[1] - a.fix[1]) <= 1 && m.fix[2] === a.fix[2]);
    ok(`${where} → ${n}`, m.under && m.x > 150 && m.dim[0] === 0 && m.dim[1] === 844 && fixOk && z.title === home.title && !z.under && Math.abs(z.y - y0) <= 2, { a, m, z, y0 });
    if (z.title !== home.title) { await t.p.locator("#root .bar .back").click(); await t.settle(); z = await t.st(); }
  }
  return names.length;
};
const job1 = (async () => { // 設定
  const t = await start();
  await t.p.locator("#root .bar .back").click(); await t.settle();
  ok("進到設定", (await t.st()).title === "設定", await t.st());
  await walk(t, "設定", /測試片刻 App/);
  // 意見回饋：寫了字再滑，要先問，字還在
  await t.p.locator("#root .item.tap", { hasText: "意見回饋" }).click(); await t.settle();
  await t.p.locator("#root textarea").first().fill("測試"); await t.p.evaluate(() => document.activeElement.blur()); await t.slide(200); let s = await t.st(); await t.touch("touchEnd"); await t.p.waitForTimeout(600); const e = await t.st();
  ok("寫到一半：不露出上一頁、先問要不要送出", !s.under && e.dlg && e.title === "意見回饋" && (await t.p.locator("#root textarea").first().inputValue()) === "測試", { s, e });
  ok("沒有程式錯誤（設定）", !t.errs.length, t.errs); await t.c.close();
})();
const job2 = (async () => { // 管理員
  const t = await start();
  const s = await t.st(); ok("進到管理員專區", s.title === "管理員專區", s);
  await walk(t, "管理員專區", /^$/);
  await t.p.locator("#root .item.tap", { hasText: "全部回報與審核" }).click(); await t.settle(); await walk(t, "全部回報與審核", /^$/); await t.p.locator("#root .bar .back").click(); await t.settle();
  // 連續滑回：設定 → 管理員專區 → 用量 → 說明，再一路滑到設定
  await t.p.locator("#root .bar .back").click(); await t.settle(); await t.p.locator("#root .item.tap", { hasText: "管理員專區" }).click(); await t.settle();
  await t.p.locator("#root .item.tap", { hasText: "用量" }).last().click(); await t.settle(); await t.p.locator("#root .bar-save", { hasText: "說明" }).click(); await t.settle();
  const path = [(await t.st()).title], seen = [];
  for (let i = 0; i < 3; i++) { await t.slide(200); seen.push((await t.st()).under); await t.drop(); path.push((await t.st()).title); }
  ok("連續滑回三頁，每一次都露出上一頁", seen.every(Boolean) && path.join(">") === "說明>用量>管理員專區>設定", { path, seen });
  ok("沒有程式錯誤（管理員）", !t.errs.length, t.errs); await t.c.close();
})();
await Promise.all([job1, job2]);
await b.close();
console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
