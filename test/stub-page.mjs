// 票根樣式回報的審核頁：一則一則審、並排、不用改先問、放進等著畫、畫好了、送出失敗。資料是假的，不上網。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/stub-page.mjs [網址]
import { createRequire } from "node:module";
import { adminDemo, adminRoute, stubsDemo } from "../tools/admin-demo.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", b = await chromium.launch(); let bad = 0, down = false;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } }), sent = [], list = stubsDemo();
await c.addInitScript(() => {
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, badgeTourSeen: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
  localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
});
await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => {
  const u = r.request().url(); if (!/\/api\//.test(u)) return r.abort();
  let q = {}; try { q = r.request().postDataJSON() || {}; } catch (_) {}
  if (/stub-done$/.test(u)) { if (down) return r.fulfill({ status: 500, json: { error: "x" } }); const x = list.find((y) => y.id === q.id); if (q.to === 2 && x.done === 1) return r.fulfill({ status: 409, json: { error: "這則已經處理過了" } }); sent.push([q.id, q.to]); x.done = q.to; if (q.to === 1) x.url = ""; return r.fulfill({ json: { ok: true } }); }
  if (/stub-list$/.test(u)) return r.fulfill({ json: { ok: true, open: list.filter((x) => !x.done).length, list } });
  return r.fulfill({ json: { ok: true, list: [], flagged: {}, recent: [], flows: [], user: { name: "測試", color: "blue" }, counts: {}, admin: true } });
});
const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(20000);
await adminRoute(p, adminDemo());
const at = (t) => p.locator("#root .gr-same b", { hasText: t }).first().waitFor(), no = p.locator(".gr-foot .btn").first(), go = p.locator(".gr-foot .btn").last(), text = () => p.locator("#root .content").innerText(), yes = () => p.locator(".dlg .ok[data-act]").click(), sub = () => p.locator("#root .bar").innerText();
await p.goto(url + "?tab=admin"); await p.locator("#root .item", { hasText: "全部回報與審核" }).click(); await p.locator("#root .item", { hasText: "票根樣式回報" }).last().click();
await at("新月豪華影城"); ok("早回報的先審，寫還有幾則", /還有 3 則/.test(await sub()), await sub());
ok("現在的紀念票和實體票並排", (await p.locator(".tk-c img").count()) === 2 && /還沒有專屬款/.test(await text()) && /黃・紙卡・橫式・2025 年/.test(await text()) && /照片剩 27 天/.test(await text()), await text());
await p.locator(".tk-c button").first().click(); await p.locator(".ph-big").waitFor(); ok("放大後可以換看另一張", /1 \/ 2/.test(await sub())); await p.locator("#root .bar .back").click(); await at("新月豪華影城");
await p.locator("#root .bar-save").click(); await at("台北信義威秀影城"); ok("有專屬款的寫要改這一款", /✓ 有專屬款/.test(await text()) && (await go.innerText()) === "要改這一款", await text());
await p.locator("#root .bar-save").click(); await at("全美戲院"); ok("沒附照片照實寫", /沒有附照片/.test(await text()) && !/照片剩/.test(await text()), await text());
await p.locator("#root .bar-save").click(); await at("新月豪華影城");
down = true; await go.click(); await p.waitForTimeout(600); ok("送出失敗：還在同一則", /還有 3 則/.test(await sub()) && !sent.length); down = false;
await go.dblclick(); await at("台北信義威秀影城"); ok("放進等著畫，只送一次", JSON.stringify(sent) === "[[4,2]]" && /還有 2 則/.test(await sub()), sent);
await no.click(); await p.getByRole("button", { name: "先不要" }).click(); await p.locator(".dlg").waitFor({ state: "detached" }); ok("不用改先問，取消就不送", sent.length === 1, sent);
await no.click(); await yes(); await at("全美戲院"); ok("不用改送出", String(sent[1]) === "5,1", sent);
await p.locator(".dlg").waitFor({ state: "detached" }); await no.click(); ok("沒照片的不說會刪照片", !/照片/.test(await p.locator(".dlg").innerText())); await yes(); await p.getByText("都處理完了").waitFor();
await p.locator("#root .item", { hasText: "等著畫的" }).click(); const row = (t) => p.locator("#root .up-row", { hasText: t }); await row("新月豪華影城").waitFor();
ok("等著畫的寫照片剩幾天", /照片剩 27 天/.test(await row("新月豪華影城").innerText()) && (await p.locator("#root .up-row").count()) === 2);
await p.locator(".dlg").waitFor({ state: "detached" }); await row("新月豪華影城").getByText("畫好了").click(); await yes(); await row("新月豪華影城").waitFor({ state: "detached" }); ok("畫好了送出", String(sent[3]) === "4,1", sent);
await p.locator("#root .bar .back").click(); await p.locator("#root .item", { hasText: "處理過的" }).click(); await p.locator("#root .item", { hasText: "新月豪華影城" }).waitFor(); ok("處理過的列得出來", (await p.locator("#root .item").count()) === 4, await text());
// 另一台裝置先處理掉了：說原因、重讀
list.push({ ...list[2], id: 9, cinema: "全美戲院", done: 0 }); await p.goto(url + "?tab=admin&r=1"); await p.locator("#root .item", { hasText: "全部回報與審核" }).click(); await p.locator("#root .item", { hasText: "票根樣式回報" }).last().click(); await at("全美戲院");
list.find((x) => x.id === 9).done = 1; const n0 = sent.length; await go.click(); await p.getByText("都處理完了").waitFor(); ok("別台先處理了：重讀，不說已放進等著畫", sent.length === n0);
ok("沒有程式錯誤", !errs.length, errs);
await b.close(); console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
