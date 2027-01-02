// 管理員的通知點了要直接到通知說的那一頁（App 開著時點、從網址打開都要），返回是管理員專區。資料是假的，不上網。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/admin-push.mjs [網址]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/";
const b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await c.addInitScript(() => {
  const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
  localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
});
await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => /\/api\//.test(r.request().url())
  ? r.fulfill({ json: { ok: true, list: [], flagged: {}, recent: [], flows: [], user: { name: "測試", color: "#1f4fd8" }, counts: {}, admin: true } }) : r.abort());
const title = (p) => p.evaluate(() => (document.querySelector("#root .bar .bar-title, #root .bar h1, #root .bar")?.textContent || "").trim());
const has = async (p, t) => { for (let i = 0; i < 40; i++) { if ((await title(p)).includes(t)) return true; await p.waitForTimeout(150); } return false; };
const U = "/?tab=admin";
for (const [tag, want] of [["admin:upload", "全部照片"], ["admin:upload-report", "使用者上傳的照片"], ["admin:upload-rm", "使用者上傳的照片"], ["admin:stub", "票根樣式回報"], ["admin:note:片", "貼文管理"], ["admin:user", "帳號"], ["admin:list", "被檢舉的片單"], ["admin:live", "手機 App"], ["admin-mac", "排程狀況"], ["admin-flow", "排程狀況"], ["admin-fbsched", "管理員專區"]]) {
  for (const cold of [false, true]) {
    const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(cold ? url + "?tab=admin&nt=" + encodeURIComponent(tag) : url);
    if (!cold) { await p.waitForFunction(() => window.__openPush); await p.waitForTimeout(800); await p.evaluate(([u, t]) => window.__openPush(u, t), [U, tag]); }
    const name = `${tag}（${cold ? "從網址打開" : "開著時點"}）`;
    ok(`${name} → ${want}`, await has(p, want), await title(p));
    if (want !== "管理員專區") {
      await p.locator("#root .bar button", { hasText: "返回" }).first().click().catch(() => {});
      await p.waitForTimeout(500);
      ok(`${name} 返回到管理員專區`, (await has(p, "管理員專區")) && !(await title(p)).includes(want), await title(p));
    }
    ok(`${name} 沒有程式錯誤`, !errs.length, errs);
    await p.close();
  }
}
// 通知頁裡以前收到的那幾則：點了也要到
{
  const p = await c.newPage(); await p.goto(url); await p.waitForFunction(() => window.__openPush); await p.waitForTimeout(800);
  await p.evaluate(() => new Promise((res, rej) => { const q = indexedDB.open("notify-log", 1); q.onupgradeneeded = () => q.result.createObjectStore("log", { keyPath: "at" }); q.onsuccess = () => { const d = q.result; if (!d.objectStoreNames.contains("log")) return rej(new Error("沒有 log")); const t = d.transaction("log", "readwrite"); t.objectStore("log").put({ at: Date.now() - 6e5, title: "有人上傳了特典照片", body: "看看。", tag: "admin:upload", url: "/?tab=admin" }); t.oncomplete = () => { d.close(); res(); }; }; q.onerror = () => rej(q.error); })).catch((e) => ok("放一則假通知", false, String(e)));
  await p.evaluate(() => window.__openPush("/?tab=activity", "social:digest"));
  const row = p.locator("#root", { hasText: "有人上傳了特典照片" }).getByText("有人上傳了特典照片").first();
  await row.click({ timeout: 8000 }).catch(() => {});
  ok("通知頁點「有人上傳了特典照片」→ 全部照片", await has(p, "全部照片"), await title(p));
}
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
