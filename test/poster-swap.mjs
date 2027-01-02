// 管理員「換一張海報」：先比較才換、送出的內容、畫面馬上跟著換、改回自動、沒權限時不列；同名的別部片寫在這一年底下。資料是假的，不連正式伺服器。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/poster-swap.mjs [網址]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const T = "https://image.tmdb.org/t/p/w500", now = Date.now();
const film = (id, year, rd, p) => ({ seen: now, im: { id, name: id, year }, p: T + p, xa: now, ra: now, r: { imdb: { score: 7, votes: 99, url: `https://www.imdb.com/title/${id}/` } }, g: [18], rd, rds: "up", rt: 155, rf: "TMDB" });
const WALL = [{ p: "/tw.jpg", l: "zh", r: "TW" }, { p: "/cn.jpg", l: "zh", r: "CN" }, { p: "/wide.jpg", l: "", r: "", b: 1 }];
/** 打開「修正資料」：電影頁的資料還在陸續補上、重畫時按下去可能落空，沒打開就再按一次 */
const fix = async (p) => { const at = p.locator("#root .item", { hasText: /海報不是這部片|幫這部片補海報/ }); for (let i = 0; i < 5; i++) { await p.getByText("資料有誤？").first().click({ timeout: 9000 }).catch(async (e) => { if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); throw e; }); if (await at.waitFor({ timeout: 5000 }).then(() => true, () => false)) return; } throw new Error("「資料有誤？」打不開"); };
async function run({ admin, title, rd, fail = false, old = {}, over = {} }) {
  const posters = {}, sent = [], errs = [];
  const files = { "meta.json": { updated: now, movies: { [title]: film("tt0000001", Number(rd.slice(0, 4)), rd, "/cn.jpg") } }, "ratings-years.json": { ratings: old }, "boxoffice.json": { list: [] }, "boxoffice-years.json": { years: Object.fromEntries(Object.keys(old).map((k) => k.split("|")).map(([name, y]) => [y, [{ name, release: `${y}-05-01`, total: 1 }]])) }, "upcoming.json": { updated: now, list: [{ title, release: rd, rating: "", runtime: 155, approx: false, en: "", poster: "", intro: "", url: "" }] } };
  files["meta-app.json"] = files["meta.json"];
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => {
    Object.defineProperty(window, "__tour", { get: () => () => false, set() {} }); // 第一次使用的示範會蓋住按鈕，這裡不看
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
    localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
  });
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => {
    const q = r.request(), u = decodeURIComponent(q.url()), h = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, j = (json, status = 200) => r.fulfill({ status, headers: h, json });
    let body = {}; try { body = q.postDataJSON() || {}; } catch (_) {}
    if (/image\.tmdb\.org/.test(u)) return r.fulfill({ headers: h, contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="30"><rect width="20" height="30"/></svg>' });
    if (/\/v2\/genre-over/.test(u)) return j({ over, posters, idents: {} });
    if (/sync\/admin$/.test(u)) { const x = body.body || {}; if (/^(poster-set|genre-apply)$/.test(x.op)) { sent.push(x); if (fail) return j({ error: "伺服器暫時沒有回應" }, 500); if (x.p) posters[x.m] = x.p; else delete posters[x.m]; } return j({ ok: true, result: { ok: true, list: [], pend: [], flagged: {} } }); }
    if (/gift-wall$/.test(u)) return j({ ok: true, list: WALL, tmdb: 5 });
    if (/\/social\/me$/.test(u)) return j({ ok: true, user: { name: "測試", color: "blue", pub: 1 }, counts: {}, ...(admin ? { admin: true } : {}) });
    const f = (u.match(/([\w-]+\.json)(\?|$)/) || [])[1]; if (f && files[f]) return j(files[f]);
    return /\/api\//.test(u) ? j({ ok: true, list: [] }) : j({}, 404);
  });
  const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url + "?m=" + encodeURIComponent(title)); await fix(p);
  return { p, sent, errs, close: () => c.close(), row: p.locator("#root .item", { hasText: "換一張海報" }), hero: () => p.evaluate(() => [...document.querySelectorAll("#root img")].map((e) => e.src).filter((s) => /tmdb/.test(s))) };
}
const user = async () => { const x = await run({ admin: false, title: "測試片甲", rd: "2027-02-05" }); ok("一般人看不到「換一張海報」", (await x.row.count()) === 0); await x.close(); };
const boss = async () => {
  const x = await run({ admin: true, title: "測試片甲", rd: "2027-02-05" }), { p } = x, open = async () => { await x.row.click(); await p.locator(".ag-top").waitFor(); };
  await open();
  ok("先看台灣版那一組，橫的不列", (await p.locator(".gw-l.on").innerText()).startsWith("中文（臺灣）") && (await p.locator(".gw-i").count()) === 1 && (await p.locator(".gw-l", { hasText: "全部" }).innerText()).endsWith("2"));
  await p.locator(".gw-i").first().click(); await p.locator(".ag-cmp").waitFor();
  ok("點一張先比較，還沒送出", !x.sent.length && (await p.locator(".ag-cmp img").count()) === 2);
  await p.locator("#root .bar-save").click(); await p.locator("#root .hero, #root .hero-go").first().waitFor();
  ok("送出這部片和這張圖", JSON.stringify(x.sent) === JSON.stringify([{ op: "poster-set", m: "測試片甲", p: "/tw.jpg" }]), x.sent);
  await p.waitForFunction(() => [...document.querySelectorAll("#root img")].some((e) => /\/tw\.jpg/.test(e.src)), null, { timeout: 8000 }).catch(() => undefined);
  const h = await x.hero(); ok("回到電影頁，海報馬上是新的", h.some((s) => /\/tw\.jpg/.test(s)) && !h.some((s) => /\/cn\.jpg/.test(s)), h);
  await fix(p); await open();
  ok("寫是管理員指定", /管理員指定/.test(await p.locator(".ag-tx").innerText()));
  await p.locator("#root .item", { hasText: "改回自動的海報" }).click(); await p.waitForFunction(() => [...document.querySelectorAll("#root img")].some((e) => /\/cn\.jpg/.test(e.src)), null, { timeout: 8000 }).catch(() => undefined);
  ok("改回自動：送出空的，海報換回來", x.sent.length === 2 && x.sent[1].p === "" && x.sent[1].m === "測試片甲" && (await x.hero()).some((s) => /\/cn\.jpg/.test(s)), x.sent);
  ok("沒有程式錯誤", !x.errs.length, x.errs); await x.close();
};
const broken = async () => {
  const x = await run({ admin: true, title: "測試片甲", rd: "2027-02-05", fail: true }), { p } = x;
  await x.row.click(); await p.locator(".gw-i").first().click(); await p.locator("#root .bar-save").click(); await p.waitForTimeout(1500);
  ok("沒換成功：留在比較頁，可以再按一次", (await p.locator(".ag-cmp").count()) === 1 && x.sent.length === 1, x.sent);
  await p.locator("#root .bar-save").click(); await p.waitForTimeout(800); ok("再按一次有送出", x.sent.length === 2); await x.close();
};
const twin = async () => {
  const x = await run({ admin: true, title: "測試片甲", rd: "2027-02-05", old: { "測試片甲|1999": { a: 20000, id: "tt0000009", y: 1999, g: [18] }, "測試片甲|2015": { a: 20000, id: "tt0000015", y: 2015, g: [18] } }, over: { 測試片甲: [35] } }), { p } = x;
  const y = (await p.locator("#root .content").innerText()).match(/1999|2015|2027/)[0]; // 打開的是哪一年的那一部
  await x.row.click(); await p.locator(".gw-i").first().click(); if (await p.locator(".ag-cmp").waitFor({ timeout: 2000 }).then(() => true, () => false)) await p.locator("#root .bar-save").click(); await p.waitForFunction(() => !document.querySelector(".ag-top,.ag-cmp"));
  ok("還有同名的別部片：記在這一年底下，原本的類別一起帶過去", x.sent[0] && x.sent[0].m === `測試片甲|${y}` && x.sent[0].p === "/tw.jpg" && String(x.sent[0].g) === "35", [y, x.sent]);
  await p.waitForFunction(() => [...document.querySelectorAll("#root img")].some((e) => /\/tw\.jpg/.test(e.src)), null, { timeout: 8000 }).catch(() => undefined);
  ok("這一部的海報有換", (await x.hero()).some((s) => /\/tw\.jpg/.test(s)), await x.hero()); await x.close();
};
await Promise.all([user(), boss(), broken(), twin()].map((t) => t.catch((e) => ok("跑到一半出錯", false, String(e).slice(-700)))));
await b.close(); console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
