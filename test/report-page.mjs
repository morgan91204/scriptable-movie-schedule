// 回報審核頁：一部一部審、送出的內容、跳過、不採用先問。資料是假的（tools/admin-demo.mjs），不上網。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/report-page.mjs [網址]
import { createRequire } from "node:module";
import { adminDemo, adminRoute } from "../tools/admin-demo.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
await c.addInitScript(() => {
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, badgeTourSeen: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
  localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
  // 片刻現在認定的：第三部是同一部；第二部是 tt15239678（回報說是 2021 那一部）
  localStorage.setItem("ms:genre-over.json", JSON.stringify({ at: Date.now(), over: {}, posters: {}, idents: {} }));
});
const idents = { 沙丘第三部: { id: "tt31378509", name: "Dune: Part Three", year: 2026, rt: 150, rn: "留著" }, 沙丘第二部: { id: "tt15239678", name: "Dune: Part Two", year: 2024 } };
const over = { over: { 沙丘第三部: [878, 12], 沙丘第二部: [878, 12] }, posters: {}, idents };
await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => { const u = r.request().url(); return /\/v2\/genre-over/.test(u) ? r.fulfill({ headers: { "access-control-allow-origin": "*" }, json: over }) : /\/api\//.test(u) ? r.fulfill({ json: { ok: true, list: [], flagged: {}, recent: [], flows: [], user: { name: "測試", color: "blue" }, counts: {}, admin: true } }) : r.abort(); });
const p = await c.newPage(), errs = [], sent = []; p.on("pageerror", (e) => errs.push(e.message));
p.on("request", (r) => { if (/sync\/admin$/.test(r.url())) { const q = (r.postDataJSON() || {}).body || {}; if (/^genre-/.test(q.op)) sent.push(q); } });
await adminRoute(p, adminDemo());
await p.goto(url + "?tab=admin"); await p.locator("#root .item", { hasText: "全部回報與審核" }).click(); await p.locator("#root .item", { hasText: "回報審核" }).last().click();
const film = (t) => p.locator("#root .lg-film .title", { hasText: t }).waitFor({ timeout: 20000 }), main = () => p.locator(".gr-foot .btn").last(), text = () => p.locator("#root .content").innerText();
const chip = (t) => p.locator(".gr-chips button", { hasText: t }), row = (t) => p.locator("#root .item", { hasText: t });
await film("沙丘：第三部");
ok("寫是同一部", /✓ 同一部/.test(await text()), await text());
ok("只用 IMDb 預設關，按鈕寫改類別", (await main().innerText()) === "改類別", await main().innerText());
await chip("動作").click(); await p.locator(".gr-chips .gr-out", { hasText: "動作" }).waitFor();
await p.locator("#root .bar-save").click(); await film("沙丘：第二部");
ok("寫不是同一部、兩張並排", /≠ 不同部/.test(await text()) && (await p.locator(".gr-c").count()) === 2);
await row("換成回報的這一部").click(); await row("片長").waitFor({ state: "detached" });
ok("不換片時，片長、上映日跟著收起來", (await row("上映日").count()) === 0 && (await main().innerText()) === "改類別", await main().innerText());
await row("換成回報的這一部").click(); await row("片長").waitFor();
await main().dblclick(); await film("孤味");
const a = sent.filter((q) => q.op === "genre-apply");
ok("換片只送一次，認定、海報、上映日、片長都對", a.length === 1 && a[0].im.id === "tt1160419" && a[0].im.tr === 1 && a[0].im.rd === "2021-09-16" && a[0].im.ry === 2021 && a[0].im.rt === 155 && a[0].p === "/qtSzr3bY8wP3lUDfTx2Qg5y5Qri.jpg", a);
ok("兩種改法可以切換", (await p.locator(".gr-seg button").count()) === 2);
ok("沒選片的不列「哪一部片」", !/哪一部片/.test(await text()));
await p.locator(".gr-seg button").nth(1).click(); await chip("家庭").waitFor({ state: "detached" });
await p.locator(".gr-foot .btn").first().click(); await p.getByRole("button", { name: "先不要" }).click(); await p.locator(".dlg").waitFor({ state: "detached" });
ok("不採用先問，取消就不送", !sent.some((q) => q.op === "genre-clear" && q.m === "孤味"));
await p.locator(".gr-foot .btn").first().click(); await p.locator(".dlg .danger").click(); await film("沙丘：第三部");
ok("不採用送出清除", sent.some((q) => q.op === "genre-clear" && q.m === "孤味"));
await chip("動作").click(); await p.locator(".gr-chips .gr-out", { hasText: "動作" }).waitFor();
await main().click(); await p.getByText("都處理完了").waitFor();
const z = sent.filter((q) => q.op === "genre-apply").pop();
ok("只改類別：不動認定和海報，沒收的那個不送", z.m === "沙丘第三部" && !z.im && !z.p && String([...z.g].sort()) === String([12, 18, 878]), z);
ok("沒有程式錯誤", !errs.length, errs);
await b.close(); console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
