// 別人的照片按「檢舉」要先問過才送出，「先不要」不送：貼文照片的大圖、特典詳情。資料是假的，不上網。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/photo-report.mjs [網址] [截圖資料夾]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", out = process.argv[3] || "";
const b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const at = Date.now() - 36e5, by = { name: "阿哲", color: "orange", emoji: "🦊", pub: true }, IMG = (n) => `https://i.ibb.co/x/${n}.jpg`;
const API = {
  me: { user: { name: "測試", color: "blue", emoji: "🎬", pub: true }, counts: { films: 1, notes: 1, following: 1, followers: 1, gifts: 0 }, unread: 0 },
  feed: { list: [{ k: "測試片", title: "測試片", s: 8, x: "好看，推薦大家去看。", sp: 0, seen: "", at, loc: "", by, ph: [IMG("p1"), IMG("p2")], lk: { id: 1, n: 0, c: 0 } }], following: 1, more: false, sug: [] },
  profile: { user: by, counts: { films: 1, notes: 1, following: 0, followers: 0, gifts: 1, giftsPub: 1 }, list: [], following: true },
  gifts: { list: [{ id: 7, k: "測試片", title: "測試片", kind: "海報", size: "", cinema: "", date: "2026-12-20", note: "", img: IMG("g1"), pub: 1, at }] },
};
const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 790 }, deviceScaleFactor: 2 }), sent = [];
await c.addInitScript(() => {
  const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "abroad", "stream", "fest", "gift", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
  localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
});
await c.route((x) => x.hostname !== "localhost" || /^\/(api|img)\//.test(x.pathname), (r) => {
  const u = new URL(r.request().url());
  if (/ibb\.co/.test(u.href) || u.pathname.startsWith("/img/")) return r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#7a8fb8"/></svg>' });
  if (!u.pathname.startsWith("/api/")) return r.abort();
  const op = u.pathname.split("/").pop();
  if (op === "upload-report") sent.push(JSON.parse(r.request().postData() || "{}").url);
  return r.fulfill({ json: { ok: true, list: [], notes: [], map: {}, ...(API[op] || {}) } });
});
const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(12000);
const dlg = p.locator(".dlg"), btn = (t) => dlg.getByRole("button", { name: t, exact: true }).click();
async function ask(name, open, img, shot) {
  const n = sent.length;
  await open(); await dlg.waitFor(); ok(`${name}：先問`, (await dlg.innerText()).includes("檢舉這張照片？") && sent.length === n, sent);
  if (out) await p.waitForTimeout(400), await p.screenshot({ path: `${out}/${shot}.png` });
  await btn("先不要"); await dlg.waitFor({ state: "detached" }); await p.waitForTimeout(200); ok(`${name}：「先不要」不送`, sent.length === n, sent);
  await open(); await dlg.waitFor(); await btn("檢舉"); await dlg.waitFor({ state: "detached" }); await p.waitForTimeout(300);
  ok(`${name}：確定才送，只送一次、送對那一張`, sent.length === n + 1 && sent[n] === img, sent);
}
await p.goto(url + "?tab=activity"); await p.locator('.tabbar [data-tab="activity"]').click();
await p.locator(".ph button").first().click();
await ask("貼文照片", () => p.getByText("檢舉這張照片", { exact: true }).click(), IMG("p1"), "photo");
await p.getByText("檢舉這張照片", { exact: true }).click(); await dlg.waitFor(); await btn("先不要");
await p.getByText("下一張", { exact: true }).click(); await p.waitForTimeout(200); ok("換一張：確認框沒有留著", !(await dlg.count()));
await p.locator(".bar .back").click(); await p.locator(".po-name").first().click();
await p.locator(".pf-stat", { hasText: "特典" }).click(); await p.locator(".content img").first().click();
await ask("特典照片", () => p.locator(".gd-rep").click(), IMG("g1"), "gift");
ok("沒有程式錯誤", !errs.length, errs);
await b.close(); console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
