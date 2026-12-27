// 橫滑的卡片（你可能想追蹤、個人頁的特典）：點進去再返回、按追蹤，都要留在原本滑到的位置。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/strip-back.mjs [網址]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await c.addInitScript(() => {
  const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time", "abroad", "gift"].map((k) => [k + "TourSeen", 1]));
  if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true }, seenLog: "9999", ...seen }));
  localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試的人");
});
const me = { name: "測試的人", color: "blue", pub: true }, U = (i) => ({ name: "片友" + i, color: "blue", pub: true });
const counts = { films: 1, notes: 0, following: 1, followers: 1, gifts: 10, giftsPub: 1 };

const api = {
  me: () => ({ user: me, counts, unread: 0 }), follow: () => ({ requested: false }),
  feed: () => ({ list: Array.from({ length: 6 }, (_, i) => ({ k: "片" + i, title: "測試片" + i, s: 8, x: "好看的一部片", sp: 0, at: Date.now() - i * 36e5, by: U(50 + i), lk: { id: i + 1, n: 0, c: 0 } })), following: 1, more: false, sug: Array.from({ length: 10 }, (_, i) => ({ ...U(i), n: 1 })) }),
  profile: () => ({ user: U(4), counts, list: [], gifts: Array.from({ length: 8 }, (_, i) => ({ id: i + 1, k: "片" + i, title: "特典片" + i, kind: "poster", name: "", at: Date.now(), d: "2026-12-01" })) }),
};
await c.route((u) => u.pathname.startsWith("/api/"), (r) => { const op = new URL(r.request().url()).pathname.split("/").pop(); return r.fulfill({ json: { ok: true, ...(api[op] ? api[op]() : {}) } }); });
await c.route((u) => u.hostname !== "localhost", (r) => r.abort());
const p = await c.newPage(), errs = [];
p.on("pageerror", (e) => errs.push(e.message));
let bad = 0;
const ok = (name, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", name, v ? "" : JSON.stringify(more)); };
const at = (s) => p.evaluate((s) => Math.round(document.querySelector(s).scrollLeft), s);
const slide = async (s, x) => { await p.evaluate(([s, x]) => { document.querySelector(s).scrollLeft = x; }, [s, x]); await p.waitForTimeout(400); return at(s); };
const back = async () => { await p.locator(".bar .back").first().click(); await p.waitForTimeout(900); };
await p.goto(url);
await p.locator(".tabbar button", { hasText: "社群" }).waitFor({ timeout: 20000 }); await p.waitForTimeout(1500);
await p.locator(".tabbar button", { hasText: "社群" }).click();
const S = ".fsug-row", G = ".gf-strip";
await p.waitForSelector(S, { timeout: 15000 });
const x0 = await slide(S, 480);
ok("那一排真的可以滑", x0 > 300, x0);
await p.locator(".fsug-who", { hasText: "片友4" }).click(); await p.waitForSelector(G); await p.waitForTimeout(500);
const g0 = await slide(G, 300);
await p.locator(G + " .gf").nth(4).click(); await p.waitForTimeout(900);
ok("點特典離開了個人頁", !(await p.locator(G).count()));
await back(); await p.waitForSelector(G);
ok("特典點進去再返回留在原位", Math.abs(await at(G) - g0) < 3, { g0, now: await at(G) });
await back(); await p.waitForSelector(S);
ok("看完個人頁返回，你可能想追蹤留在原位", Math.abs(await at(S) - x0) < 3, { x0, now: await at(S) });
await p.locator(".fsug-card", { hasText: "片友4" }).locator(".fsug-go").click(); await p.locator(".fsug-go.done").first().waitFor(); await p.waitForTimeout(900);
ok("按了追蹤也留在原位", Math.abs(await at(S) - x0) < 3, { x0, now: await at(S) });
await p.evaluate(() => { const s = document.querySelector(".fsug-row"); s.dataset.k = "sug-另一批"; window.__render(document.getElementById("root").innerHTML, -1); }); await p.waitForTimeout(400);
ok("換了一批人從頭開始", await at(S) < 3, await at(S));
ok("沒有程式錯誤", !errs.length, errs);
await b.close();
console.log(bad ? `✗ ${bad} 項不對` : "全部通過");
process.exit(bad ? 1 : 0);
