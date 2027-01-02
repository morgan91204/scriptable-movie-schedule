// 管理員專區：每一列、每個數字點進去都要開得了、有內容、回得來；帳號的篩選跟數字一致、停用和清檢舉要先問；舊的伺服器（沒有新欄位）也能看。資料是假的（tools/admin-demo.mjs），不上網。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/admin-pages.mjs [網址]
import { createRequire } from "node:module";
import { adminDemo, adminRoute } from "../tools/admin-demo.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", b = await chromium.launch(); let bad = 0, taps = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
async function start(old = false) {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } }), a = adminDemo();
  await c.addInitScript(() => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "listAdd", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
    localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
  });
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => (/\/api\//.test(r.request().url()) ? r.fulfill({ json: { ok: true, list: [], flagged: {}, recent: [], flows: [], user: { name: "測試", color: "blue" }, counts: {}, admin: true } }) : r.abort()));
  const p = await c.newPage(), errs = [], asked = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("request", (r) => { if (/sync\/users$/.test(r.url())) { const q = (r.postDataJSON() || {}).body || {}; if (/^(hide|clear|rename)$/.test(q.op)) asked.push(q); } });
  if (old) { const reply = a.reply; a.reply = (path, body) => { const r = JSON.parse(JSON.stringify(reply(path, body))); if (path !== "usage") return r; const q = body.body || {}; if (q.more || q.days) return JSON.parse(JSON.stringify(reply("usage", {}))); if (q.detail) r.detail.accounts = r.detail.accounts.map(({ id, name, pub, hidden, devices, last, synced, entries, notes, subs, way }) => ({ id, name, pub, hidden, devices, last, synced, entries, notes, subs, way })); else delete r.totals.fav.watch.top; return r; }; }
  await adminRoute(p, a);
  await p.goto(url + "?tab=admin"); await p.locator("#root .item", { hasText: "排程狀況" }).waitFor();
  const settle = async () => { await p.waitForTimeout(60); await p.waitForFunction(() => !document.querySelector("#root .loading"), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(60); };
  const title = () => p.evaluate(() => ((document.querySelector("#root .bar-title .t") || document.querySelector("#root .bar-title"))?.textContent || "").trim());
  const tap = async (t, sel = "#root .item.tap") => { await p.locator(sel).filter({ has: p.locator(".title", { hasText: new RegExp(`^${t}(公開|不公開|已停用)?$`) }) }).first().click(); await settle(); };
  const back = async () => { await p.locator("#root .bar .back").click(); await settle(); };
  const text = () => p.locator("#root .content").innerText();
  return { c, p, a, errs, asked, settle, title, tap, back, text };
}
const LINES = "#root .content .item.tap, #root .us-day[class], #root .us-from button";
// 這一頁有箭頭的每一列都點進去看再回來；deep = 裡面的列也各點一層
async function walk(t, where, deep = 0) {
  const n = await t.p.locator(LINES).count(), home = await t.title(), seen = [];
  for (let i = 0; i < n; i++) {
    const row = t.p.locator(LINES).nth(i); if (!(await row.count())) break;
    const go = await row.evaluate((e) => !e.classList.contains("item") || !!e.querySelector(".chev")); if (!go) continue;
    const name = (await row.innerText()).split("\n").slice(0, 2).join(" "); await row.click(); for (let w = 0; w < 40 && (await t.title()) === home && !/每天/.test(name); w++) await t.p.waitForTimeout(100); await t.settle(); taps++;
    const now = await t.title(), body = await t.text(); let fail = "";
    if (now === home && !/每天/.test(name)) fail = "沒有換頁";
    else if (!body.trim()) fail = "空白";
    else if (t.a.films.concat("美女與野獸").includes(now) || /個人頁/.test(await t.p.locator("#root .bar").innerText())) { /* 電影頁、個人頁：這裡沒有它們的資料，只看開不開得了 */ }
    else if (/undefined|NaN|\[object|讀不到|還沒更新/.test(body)) fail = (body.match(/.*(undefined|NaN|\[object|讀不到|還沒更新).*/) || [""])[0];
    if (fail) ok(`${where} → ${name}`, false, fail);
    if (deep && !fail) await walk(t, `${where} → ${name}`, deep - 1);
    await t.back(); if ((await t.title()) !== home) { ok(`${where} → ${name} 回得來`, false, await t.title()); return; }
    seen.push(now);
  }
  if (where.split("→").length < 3) ok(`${where}：${seen.length} 列都開得了`, true);
}
const pageJob = (tab, deep = 1) => async () => { const t = await start(); await t.tap("用量"); if (tab !== "總覽") { await t.p.locator("#root .chip", { hasText: tab }).click(); await t.settle(); } await walk(t, `用量・${tab}`, deep); ok(`用量・${tab} 沒有程式錯誤`, !t.errs.length, t.errs); await t.c.close(); };
const jobs = [pageJob("總覽"), pageJob("功能", 0), pageJob("紀錄", 0), pageJob("系統", 0),
  async () => { const t = await start(); await t.tap("手機 App"); await walk(t, "手機 App", 0); ok("手機 App 沒有程式錯誤", !t.errs.length, t.errs); await t.c.close(); },
  async () => { // 帳號：篩選、搜尋、返回、管理
    const t = await start(), list = t.a.accounts, count = async () => Number(((await t.p.locator(".ad-head h2").innerText()).match(/\d+/) || [])[0]);
    await t.tap("帳號");
    ok("帳號：全部", (await count()) === list.length, await count());
    for (const [label, f] of [["有暱稱", (x) => x.name], ["同步過", (x) => x.synced]]) { await t.p.locator(".pf-stat", { hasText: label }).click(); await t.settle(); ok(`點「${label}」篩出來的跟數字一樣`, (await count()) === list.filter(f).length, await count()); await t.p.getByText("清除", { exact: true }).click(); await t.settle(); }
    for (const [label, f] of [["登入中", (x) => x.devices], ["只用 Google", (x) => x.way === "google"], ["兩種都有", (x) => x.way === "both"], ["公開", (x) => x.name && x.pub && !x.hidden], ["記過看過的片", (x) => x.entries]]) { await t.p.locator(".ad-line button", { hasText: label }).click(); await t.settle(); ok(`點「${label}」`, (await count()) === list.filter(f).length, await count()); await t.p.getByText("清除", { exact: true }).click(); await t.settle(); }
    for (const [label, f] of [["有開通知", (x) => x.subs], ["沒開通知", (x) => !x.subs]]) {
      await t.p.locator(".fbar .fp", { hasText: "通知" }).click(); await t.settle(); const o = t.p.locator(".fp-o", { hasText: label }), box = await o.boundingBox(), vw = await t.p.evaluate(() => innerWidth), n = list.filter(f).length;
      ok(`通知選單「${label}」數字對、沒超出畫面`, Number((await o.locator("small").innerText()).replace(/,/g, "")) === n && box.x >= 0 && box.x + box.width <= vw, box); if (process.env.SHOT) await t.p.screenshot({ path: `${process.env.SHOT}/menu-${label}.png` });
      await o.click(); await t.settle(); ok(`篩「${label}」`, (await count()) === n && n > 0 && n < list.length, await count()); if (process.env.SHOT) await t.p.screenshot({ path: `${process.env.SHOT}/sel-${label}.png` });
      await t.p.getByText("清除", { exact: true }).click(); await t.settle(); ok("清除後回到全部", (await count()) === list.length, await count());
    }
    await t.p.locator("#root input[type=search]").fill("阿哲"); await t.p.waitForTimeout(900); const n = await count(); ok("用暱稱找", n === list.filter((x) => x.name.includes("阿哲")).length, n);
    await t.tap("阿哲"); ok("開單一帳號", (await t.title()) === "阿哲" && /登入中的裝置（1）/.test(await t.text()), await t.title()); await t.back(); ok("返回後還是找到的那幾個", (await count()) === n, await count());
    await t.back(); ok("首頁有被檢舉的帳號", (await t.p.locator("#root .item", { hasText: "被檢舉的帳號" }).innerText()).includes("1 個"));
    await t.tap("被檢舉的帳號"); ok("只列還沒停用的", (await count()) === 1, await count());
    await t.tap("大頭"); await t.tap("停用這個帳號"); ok("停用先問", !t.asked.length && /停用「大頭」？/.test(await t.p.locator(".dlg").first().innerText())); await t.p.getByText("先不要", { exact: true }).first().click(); await t.settle(); ok("取消就不送", !t.asked.length, t.asked);
    await t.tap("沒問題，清掉檢舉"); ok("清檢舉先問", !t.asked.length); await t.p.locator(".dlg button", { hasText: "清掉" }).click(); await t.p.waitForTimeout(700); await t.settle();
    ok("清掉了", t.asked.length === 1 && t.asked[0].op === "clear" && t.asked[0].name === "大頭" && !/被檢舉/.test(await t.text()), t.asked);
    await t.back(); ok("清單跟著變", /沒有符合的帳號/.test(await t.text())); await t.back(); await t.settle(); ok("首頁那一列消失", !(await t.p.locator("#root .item", { hasText: "被檢舉的帳號" }).count()));
    ok("帳號沒有程式錯誤", !t.errs.length, t.errs); await t.c.close();
  },
  async () => { // 舊的伺服器：少了新欄位也看得到，不會寫錯
    const t = await start(true); await t.tap("帳號"); await t.tap("小企鵝"); const x = await t.text();
    ok("舊的伺服器：帳號頁照樣看得到", /有同步/.test(x) && /登入中 3 台。/.test(x) && !/undefined|NaN/.test(x), x); await t.back(); await t.back();
    await t.tap("用量"); await t.p.locator("#root .chip", { hasText: "紀錄" }).click(); await t.settle(); ok("舊的伺服器：待看只有合計、不能點", /待看清單/.test(await t.text()) && !/全部排行/.test(await t.text()));
    await t.tap("看過"); ok("舊的伺服器：明細寫還沒更新", /還沒更新/.test(await t.text()), await t.text()); ok("舊的伺服器沒有程式錯誤", !t.errs.length, t.errs); await t.c.close();
  }];
const q = jobs.slice(); await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const j = q.shift(); try { await j(); } catch (e) { ok("跑完", false, e.message.slice(0, 300)); } } }));
await b.close(); console.log(`點了 ${taps} 列`); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
