// 管理員專區「使用者上傳的照片」：一張一張處理被檢舉的、要手動刪的；全部照片裡的「拿掉」「刪除紀錄」「換圖」「清掉已拿掉的紀錄」。
// 刪除、換掉都要先問過才送出，「先不要」不送。資料是假的，不上網。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/upload-ask.mjs [網址]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", b = await chromium.launch(); let bad = 0, LIST = [], removed = true, down = false, slow = false;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const at = Date.now() - 7 * 36e5, row = (id, name, x) => ({ id, url: `https://i.ibb.co/x/${id}.jpg`, del: `https://ibb.co/x/${id}`, gone: 0, rm: 0, wiped: 0, at, name, used: 0, posted: 0, face: 0, kind: "", share: 0, rep: 0, ...x });
const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } }), sent = [];
await c.addInitScript(() => {
  const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
  localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
  localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
  window.open = (u) => { (window.opened ||= []).push(u); return {}; };
});
await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), async (r) => {
  const u = r.request().url();
  if (/ibb\.co/.test(u)) return r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#7a8fb8"/></svg>' });
  if (!/\/api\//.test(u)) return r.abort();
  let q = {}; try { q = r.request().postDataJSON() || {}; } catch (_) {}
  const op = (u.match(/upload-[a-z-]+|gift-upload/) || [])[0];
  if (op && down && op !== "upload-list") return r.fulfill({ status: 500, json: { error: "x" } });
  if (op && !q.count) sent.push([op, q.id || 0]); // count = 背景問「有幾件待處理」，不算
  const x = LIST.find((y) => y.id === q.id);
  if (op === "upload-swap" && slow) await new Promise((f) => setTimeout(f, 2000));
  if (q.id && /^upload-(drop|keep|swap|forget)$/.test(op) && !x) return r.fulfill({ status: 404, json: { error: "這張已經處理過了" } });
  if (op === "upload-drop") Object.assign(x, { gone: 1, rm: removed ? 1 : 2, rep: 0 }); if (op === "upload-keep") x.rep = 0; if (op === "upload-rm-done") x.rm = 1;
  if (op === "upload-forget") LIST = LIST.filter((y) => (q.all ? !(y.gone && y.rm !== 2) : y.id !== q.id));
  const list = op === "upload-list" ? LIST.filter((y) => !q.kind || (y.kind || "gift") === q.kind) : [];
  return r.fulfill({ json: { ok: true, removed, url: "https://i.ibb.co/x/99.jpg", n: 1, left: 0, list, flagged: {}, recent: [], flows: [], user: { name: "測試", color: "#1f4fd8" }, counts: {}, admin: true } });
});
const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(15000);
const acts = () => sent.filter(([o]) => o !== "upload-list"), lastIs = (op, id) => String(acts().at(-1)) === `${op},${id}`, dlg = p.locator(".dlg").filter({ has: p.locator("[data-act]") });
const btn = async (t) => { await dlg.getByRole("button", { name: t, exact: true }).click(); await p.locator(".dlg").waitFor({ state: "detached" }); };
const foot = (t) => p.locator(".gr-foot .btn", { hasText: t }), text = () => p.locator("#root .content").innerText(), sub = () => p.locator("#root .bar").innerText(), head = (t) => p.locator("#root .gr-same", { hasText: t }).first().waitFor();

// ── 要處理的
LIST = [row(5, "", { gone: 1, rm: 2, wiped: 1 }), row(4, "阿哲", { kind: "avatar", face: 1 }), row(2, "小美", { used: 2, share: 1, rep: 2 }), row(1, "電影兔", { kind: "post", posted: 1, rep: 1 }), row(7, "大頭", { kind: "reply", posted: 1, rep: 1 })];
await p.goto(url + "?tab=admin&nt=admin:upload-report"); await head("被檢舉 2 次");
ok("只列要處理的，被檢舉的在前", /還有 4 張/.test(await sub()) && /特典照片・小美/.test(await text()), [await sub(), await text()]);
ok("先寫拿掉會怎樣", /拿掉的話，2 筆特典會改成不配圖。/.test(await text()), await text());
await foot("拿掉這張").click(); await dlg.waitFor(); ok("拿掉先問", /拿掉這張照片？/.test(await dlg.innerText()) && !acts().length); await btn("先不要"); await p.waitForTimeout(200); ok("「先不要」不送", !acts().length, acts());
down = true; await foot("沒問題").click(); await p.waitForTimeout(500); ok("送出失敗：還在同一張", /還有 4 張/.test(await sub())); down = false;
await foot("沒問題").dblclick(); await head("電影兔"); ok("沒問題：只送一次、送對那一張", acts().length === 1 && lastIs("upload-keep", 2), acts());
await p.locator("#root .bar-save").click(); await head("大頭"); ok("跳過不送", acts().length === 1 && /還有 3 張/.test(await sub()));
await foot("拿掉這張").click(); await dlg.waitFor(); ok("留言的寫留言", /留言上不再顯示這張照片/.test(await dlg.innerText())); await btn("拿掉"); await head("ImgBB 上還沒刪掉"); ok("拿掉送出", lastIs("upload-drop", 7), acts());
ok("要手動刪的：先開刪除頁", (await p.locator(".gr-foot .btn").last().innerText()) === "開刪除頁" && /帳號已刪除/.test(await text()), await text());
await foot("開刪除頁").click(); await p.locator(".gr-foot .btn:last-child", { hasText: "刪好了" }).waitFor(); ok("開過之後主要按鈕換成刪好了", (await p.evaluate(() => String(window.opened))) === "https://ibb.co/x/5");
await foot("刪好了").click(); await head("電影兔"); ok("刪好了送出", lastIs("upload-rm-done", 5), acts());
removed = false; await foot("拿掉這張").click(); await btn("拿掉"); await head("ImgBB 上還沒刪掉"); ok("ImgBB 沒刪成功：接著處理同一張", /電影兔/.test(await text()) && /還有 1 張/.test(await sub()), await text()); removed = true;
await foot("刪好了").click(); await p.getByText("都處理完了").waitFor(); ok("做完最後一張重讀一次", sent.at(-1)[0] === "upload-list", sent.at(-1));

LIST = [row(21, "已刪", { rep: 1 }), row(20, "還在", { rep: 1 })]; await p.goto(url + "?tab=admin&r=1&nt=admin:upload-report"); await head("已刪"); LIST.shift();
await foot("沒問題").click(); await head("還在"); ok("別台先處理掉了：重讀，不卡在同一張", !/已刪/.test(await text()) && /管理員專區|還有 1 張/.test(await sub()), await text());

// ── 全部照片
LIST = [row(5, "甲", { gone: 1, rm: 2 }), row(4, "乙", { kind: "avatar", face: 1 }), row(3, "丙", { gone: 1, rm: 1 }), row(2, "丁", { used: 2, share: 1 }), row(1, "戊", { kind: "post", posted: 1 }), row(8, "己", { kind: "reply", rep: 1 })];
await p.locator("#root .item", { hasText: "全部照片" }).click();
const cell = (t) => p.locator(".up-grid button", { hasText: t }), item = (t) => p.locator("#root .item", { hasText: t }), grid = () => p.locator(".up-grid").waitFor(); await grid();
ok("全部照片：縮圖寫誰、用在哪", (await p.locator(".up-grid button").count()) === 6 && /2 筆特典在用/.test(await cell("丁").innerText()) && /被檢舉 1 次/.test(await cell("己").innerText()) && /要手動刪/.test(await cell("甲").innerText()), await text());
for (const [who, title, say, go, op, id, press] of [
  ["乙", "拿掉這張照片？", "這個人的大頭貼會退回原本的頭像", "拿掉", "upload-drop", 4, "拿掉這張"], ["戊", "拿掉這張照片？", "貼文上不再顯示這張照片", "拿掉", "upload-drop", 1, "拿掉這張"],
  ["丙", "刪除這筆紀錄？", "只刪這裡的紀錄", "刪除", "upload-forget", 3, "刪除紀錄"], ["甲", "刪除這筆紀錄？", "ImgBB 上的照片還沒刪掉", "刪除", "upload-forget", 5, "刪除紀錄"]]) {
  const n = acts().length; await cell(who).click(); await item(press).click(); await dlg.waitFor(); const t = await dlg.innerText();
  ok(`${say}：先問`, t.includes(title) && t.includes(say) && acts().length === n, t); await btn("先不要"); await p.waitForTimeout(150); ok(`${say}：「先不要」不送`, acts().length === n, acts());
  await item(press).click(); await btn(go); await grid(); ok(`${say}：確定才送，只送一次、回到全部照片`, acts().length === n + 1 && lastIs(op, id), acts());
}
ok("刪掉紀錄的不再列", (await cell("丙").count()) === 0 && (await cell("甲").count()) === 0);
await cell("己").click(); await item("沒問題").click(); await grid(); ok("全部照片裡也能標沒問題", lastIs("upload-keep", 8), acts());
{ // 換圖：選了照片還不上傳，確定才上傳、換掉
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"), pick = () => p.locator("#root input[type=file]").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
  await cell("丁").click(); let n = acts().length; await pick(); await dlg.waitFor(); const t = await dlg.innerText();
  ok("換圖：選了照片先問，還沒上傳", t.includes("換掉這張照片？") && t.includes("2 筆特典會改用你剛選的照片") && acts().length === n, [t, acts()]);
  await btn("先不要"); await p.waitForTimeout(200); ok("換圖：「先不要」不送", acts().length === n, acts());
  await item("拿掉這張").click(); await dlg.waitFor(); ok("沒換的再按「拿掉」問的是拿掉", (await dlg.innerText()).includes("拿掉這張照片？")); await btn("先不要");
  await pick(); await dlg.waitFor(); await btn("換掉"); await grid(); ok("換圖：確定才上傳、換對那一張", JSON.stringify(acts().slice(n)) === '[["gift-upload",0],["upload-swap",2]]', acts().slice(n));
  const all = item("清掉已拿掉的紀錄（2 筆）"); n = acts().length;
  await all.click(); await dlg.waitFor(); ok("清掉紀錄：先問", (await dlg.innerText()).includes("清掉 2 筆紀錄？") && acts().length === n); await btn("先不要"); ok("清掉紀錄：「先不要」不送", acts().length === n);
  await all.click(); await btn("清掉"); await all.waitFor({ state: "detached" }); ok("清掉紀錄：確定才送", acts().length === n + 1 && acts()[n][0] === "upload-forget", acts().slice(n));
}
await p.locator("#root .chip", { hasText: "留言" }).click(); await cell("丁").waitFor({ state: "detached" }); ok("分類：只列留言", (await p.locator(".up-grid button").count()) === 1);
{ // 換圖還在送的時候點了通知：做完不可以把那一頁關掉
  LIST = [row(30, "慢", { used: 1 })]; slow = true; await p.goto(url + "?tab=admin&r=2&nt=admin:upload"); await cell("慢").click();
  await p.locator("#root input[type=file]").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
  await btn("換掉"); await p.waitForTimeout(600); await p.evaluate(() => window.__openPush("/?tab=admin", "admin:stub")); await p.waitForTimeout(3500);
  ok("換圖途中點通知：不會關掉新開的那一頁", lastIs("upload-swap", 30) && /票根樣式回報/.test(await sub()), [acts().at(-1), await sub()]);
}
ok("沒有程式錯誤", !errs.length, errs);
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
