// 「確認電影」整頁點一輪：認定、放在一起、分開、改記、先放著、復原、讀不到、今天沒備份。資料是假的（tools/audit-demo.mjs），不上網。
// 用法：先 ./build.sh，再 node test/audit-page.mjs [寬度,…] [light|dark|both]；SHOT=資料夾 會留截圖，IMG=資料夾 有海報（檔名同 TMDB 路徑）就用
import { createRequire } from "node:module"; import fs from "node:fs"; import http from "node:http"; import path from "node:path";
import { auditDemo } from "../tools/audit-demo.mjs";
const { chromium } = createRequire(import.meta.url)("playwright"), SHOT = process.env.SHOT, IMG = process.env.IMG;
const root = new URL("../web/public", import.meta.url).pathname, TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
const srv = http.createServer((q, r) => { const f = path.join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f)); });
await new Promise((y) => srv.listen(0, "127.0.0.1", y));
const url = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch(); let bad = 0; if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqPtfDwAEhQGAHCZVJQAAAABJRU5ErkJggg==", "base64");
async function start(name, o = {}, w = 390, scheme = "light", fs1 = 0) {
  const s = auditDemo(o), c = await b.newContext({ serviceWorkers: "block", viewport: { width: w, height: 844 }, colorScheme: scheme, deviceScaleFactor: SHOT ? 2 : 1 }), errs = [];
  const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", `[${name}] ${n}`, v ? "" : JSON.stringify(more)); };
  await c.addInitScript((fs1) => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true }, ...(fs1 ? { textSize: fs1 } : {}) }));
    localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
  }, fs1);
  await c.route((x) => x.origin !== new URL(url).origin || x.pathname.startsWith("/api/"), (r) => {
    let q = {}; try { q = r.request().postDataJSON() || {}; } catch (_) {}
    const u = r.request().url(), cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, can = o.lost && (q.body || q).op === "film-can" && (q.body || q).list, got = can ? { ok: true, found: Object.fromEntries(can.map((x) => [x.k, null])) } : s.reply(u, q);
    if (got !== undefined) return r.fulfill({ headers: cors, json: got });
    if (/image\.tmdb\.org/.test(u)) { const f = IMG && path.join(IMG, path.basename(new URL(u).pathname)); return r.fulfill({ contentType: f && fs.existsSync(f) ? "image/jpeg" : "image/png", body: f && fs.existsSync(f) ? fs.readFileSync(f) : PNG }); }
    if (/\/api\//.test(u) && new URL(u).pathname !== "/api/fetch") return r.fulfill({ json: { ok: true, list: [], user: { name: "測試", color: "blue" }, counts: {}, admin: true } });
    return r.fulfill({ status: 404, headers: cors, body: "" });
  });
  const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(9000);
  await p.goto(url + "?tab=adminaudit");
  const text = () => p.locator("#root").innerText(), has = async (t) => { try { await p.waitForFunction((x) => (document.querySelector("#root")?.innerText || "").includes(x), t, { timeout: 9000 }); return true; } catch (_) { return false; } };
  const see = async (n, t) => ok(n, await has(t), SHOT ? "" : (await text()).slice(0, 400));
  const btn = (t) => p.locator("#root button", { hasText: new RegExp(`^${t}$`) }).last().click();
  const shot = async (n) => {
    await p.waitForTimeout(250);
    const over = await p.evaluate(() => { const foot = document.querySelector(".au-foot:not(.bare)"); const out = [...document.querySelectorAll("#root button,#root h1,#root h2,#root p")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.textContent.slice(0, 20)); return { x: document.documentElement.scrollWidth - innerWidth, out, foot: foot ? Math.round(innerHeight - foot.getBoundingClientRect().bottom) : 0 }; });
    ok(`${n}：沒有超出、字沒被切、按鈕在畫面裡`, over.x <= 0 && !over.out.length && over.foot >= 0, over);
    if (SHOT) await p.screenshot({ path: `${SHOT}/${n}-${w}-${scheme}${fs1 || ""}.png` });
  };
  return { s, p, c, errs, ok, see, btn, shot, text, done: async () => { ok("沒有程式錯誤", !errs.length, errs); await c.close(); } };
}
const full = (w, scheme, size) => async () => {
  const t = await start(`${w} ${scheme}${size || ""}`, {}, w, scheme, size), { s, p, ok, see, btn, shot } = t;
  await see("第一頁寫有幾件，影集不算", "有 5 件要確認"); await p.waitForTimeout(600); await shot("1home");
  await btn("開始確認"); await see("同一件先問", "還有 5 件");
  const q = async () => (await p.locator("#root h1").innerText()), seen = {};
  // 照出現的順序一件一件答
  for (let i = 0; i < 5; i++) {
    const h = await q(), body = await t.text();
    if (/10號艙房的女人/.test(body)) {
      await shot("2who"); await btn("是這一部"); ok("認定：記下編號", await p.waitForFunction(() => /認定是《10 號艙房的女人》/.test((document.querySelector("#root")?.innerText || ""))).then(() => s.over.idents["10號艙房的女人"]?.id === "tt7130300" && s.marks.done.length === 1), s.calls);
      await shot("3said"); await btn("復原"); await see("復原：回到那一件", "已復原"); ok("復原：認定、海報、類別都拿掉", !s.over.idents["10號艙房的女人"] && !s.over.posters["10號艙房的女人"] && !s.over.over["10號艙房的女人"] && !s.marks.done.length, s.over);
      await see("復原後還是 10 號艙房", "10號艙房的女人"); await btn("是這一部"); seen.who = 1;
    } else if (/片友寫的片名：有了/.test(body) || /《有了》/.test(h)) {
      ok("片名一樣的排在前面，不是拿搜尋的第一筆", /有了？！/.test(body), body.slice(0, 200)); await btn("不是這部"); await see("列出其他的", "沒有一頓火鍋解決不了的事"); await shot("4more"); await btn("先放著"); seen.later = 1;
    } else if (/romyand|勇敢/.test(body)) { seen.none = 1;
    } else if (/同一部電影嗎/.test(h)) {
      await shot("6merge"); await btn("不是同一部"); await see("不是同一部：問哪一個認錯", "哪一個認錯了？"); await shot("7wrong"); await btn("先不要");
      await btn("同一部，放在一起"); await see("先問、寫會搬幾筆和備份時間", "備份過"); await shot("8ask"); ok("按確定之前沒有搬", !s.calls.some((c) => /^merge/.test(c)), s.calls);
      await btn("放在一起"); await see("放在一起了", "已放在一起"); ok("搬了", s.calls.includes("merge tt0245429 神隱少女25周年紀念→神隱少女"), s.calls); seen.merge = 1;
    } else if (/要分開嗎/.test(h)) {
      await shot("9split"); await btn("改算 1991 年的"); await see("換成另一部留在原位", "改算 2017 年的"); await btn("改算 2017 年的"); await see("換回來", "改算 1991 年的");
      await btn("都在寫同一部"); await see("問是哪一部", "都在寫哪一部？"); await shot("10same"); await btn("先不要");
      await btn("分開"); await see("先問", "分成兩部？"); await p.locator(".dlg .ok").click(); await see("分開了", "已分開"); ok("分出紀錄少的那一部", s.calls.includes("split tt0101414 美女與野獸→美女與野獸〔1991〕"), s.calls); seen.split = 1;
    } else if (/連映場/.test(h)) { await shot("11combo"); await btn("先放著"); seen.combo = 1; }
    await p.waitForTimeout(350);
  }
  ok("五件都出現過，沒得選的不問", Object.keys(seen).length === 5 && !seen.none, seen);
  await see("回到清單", "只剩先放著的"); await p.waitForTimeout(500); await shot("12left"); ok("先放著的記在伺服器", s.marks.later.length === 2, s.marks.later);
  await p.locator("#root .item", { hasText: "處理過的" }).click(); await see("處理過的", "認定是《10 號艙房的女人》"); await shot("13done");
  await p.locator("#root .item", { hasText: "放進《神隱少女》" }).locator(".act").click(); await see("復原先問", "會搬回去的"); await shot("14undo"); await p.locator(".dlg .ok").click(); await p.waitForTimeout(700); ok("復原合併", s.calls.includes("unmerge tt0245429 神隱少女→神隱少女25周年紀念"), s.calls);
  await p.locator("#root .bar .back").click(); await see("復原的又列出來", "有 1 件要確認");
  await p.locator("#root .item", { hasText: "統計和明細" }).click(); await see("統計", "片友有資料的片"); await see("沒得選的列在這裡", "現在認定不了的（2）"); ok("兩種都在：找不到的、還沒有 IMDb 編號的", /romyand/.test(await t.text()) && /我只剩下勇敢/.test(await t.text())); await shot("15stat"); await t.done();
};
const jobs = [full(390, "light"), full(320, "light"), full(390, "dark"), full(1280, "light"), full(320, "light", 1.5),
  async () => { const t = await start("沒備份", { noBackup: true }); await t.see("清單", "有 5 件"); await t.p.locator("#root .item", { hasText: "是同一部電影嗎" }).click(); await t.btn("同一部，放在一起"); await t.see("今天沒備份不能搬", "今天還沒備份"); await t.shot("16nobackup"); await t.btn("知道了"); await t.p.waitForTimeout(300); t.ok("沒有搬", !t.s.calls.length, t.s.calls); await t.done(); },
  async () => { const t = await start("都記成同一部"); await t.see("清單", "有 5 件"); await t.p.locator("#root .item", { hasText: "要分開嗎" }).click(); await t.btn("都在寫同一部"); await t.p.locator(".dlg button", { hasText: "2017" }).click(); await t.see("寫幾筆", "會改記成這一部"); await t.shot("17retag"); await t.btn("改記"); await t.see("好了", "都記成 2017 年的了"); t.ok("先改記、再把另一部分出去", JSON.stringify(t.s.calls) === JSON.stringify(["retag tt0101414 美女與野獸→美女與野獸 tt2771200", "split tt0101414 美女與野獸→美女與野獸〔1991〕"]), t.s.calls); await t.done(); },
  async () => { const t = await start("以前只能先放著的", { later: ["none|我只剩下勇敢", "none|有了"] }); await t.see("清單", "有 4 件"); await t.p.waitForTimeout(500); t.ok("沒得選的拿掉先放著的記號，別的留著", JSON.stringify(t.s.marks.later) === JSON.stringify(["none|有了"]), t.s.marks.later); await t.done(); },
  async () => { const t = await start("沒有事", { empty: true }); await t.see("空的", "都確認完了"); await t.shot("18empty"); t.s.down = true; await t.p.reload(); await t.see("讀不到就說讀不到", "伺服器暫時沒有回應"); await t.shot("19fail"); t.s.down = false; await t.btn("重試"); await t.see("重試", "都確認完了"); await t.done(); },
  async () => { const t = await start("別人又改認過"); await t.see("清單", "有 5 件"); await t.p.locator("#root .item", { hasText: "10號艙房" }).click(); await t.btn("是這一部"); await t.see("好了", "認定是《10 號艙房的女人》"); t.s.over.idents["10號艙房的女人"] = { id: "tt7777777" }; await t.btn("復原"); await t.p.waitForTimeout(800); t.ok("不蓋掉後來更正的", t.s.over.idents["10號艙房的女人"].id === "tt7777777" && !t.s.calls.some((c) => /^ident-set/.test(c)), t.s.calls); await t.done(); },
  async () => { const t = await start("查不成", { lost: true }); await t.p.locator("#root .item", { hasText: "統計和明細" }).click(); await t.see("TMDB 查不成：寫這次查不到，不說成找不到", "這次查不到"); await t.done(); },
  async () => { const t = await start("自己找"); await t.see("清單", "有 5 件"); await t.p.locator("#root .item", { hasText: "有了" }).click(); await t.btn("不是這部"); await t.btn("用別的片名找"); await t.see("開找片頁", "修正資料"); await t.p.locator("#root .bar .back").click(); await t.see("返回回到那一件", "《有了》是哪一部"); await t.p.locator("#root .bar .back").click(); await t.p.locator("#root .item", { hasText: "統計和明細" }).click(); await t.p.locator("#root .item", { hasText: "romyand" }).last().click(); await t.see("沒得選的也能自己找", "修正資料"); await t.done(); }];
const q = process.env.ONLY ? [jobs[+process.env.ONLY]] : jobs.slice(); await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const j = q.shift(); try { await j(); } catch (e) { bad++; console.log("✗ 沒跑完", e.message.slice(0, 400)); } } }));
await b.close(); srv.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
