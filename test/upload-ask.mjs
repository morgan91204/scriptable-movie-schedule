// 管理員專區「使用者上傳的照片」：「拿掉」「刪除紀錄」「換圖」「清掉已拿掉的紀錄」要先問過才送出，「先不要」不送。資料是假的，不上網。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/upload-ask.mjs [網址] [截圖資料夾]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", out = process.argv[3] || "";
const b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const at = Date.now() - 7 * 36e5, row = (id, name, x) => ({ id, url: `https://i.ibb.co/x/${id}.jpg`, del: `https://ibb.co/x/${id}`, gone: 0, rm: 0, wiped: 0, at, name, used: 0, posted: 0, face: 0, kind: "", share: 0, rep: 0, ...x });
const LIST = [row(5, "小美", { gone: 1, rm: 2 }), row(4, "阿哲", { kind: "avatar", face: 1 }), row(3, "阿哲", { gone: 1, rm: 1 }), row(2, "小美", { used: 2, share: 1 }), row(1, "電影兔", { kind: "post", posted: 1 })];
async function open(w, scheme) {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: w, height: w >= 768 ? 900 : 790 }, colorScheme: scheme, deviceScaleFactor: 2 }), sent = [];
  await c.addInitScript(() => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
    localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "測試");
  });
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => {
    if (/ibb\.co/.test(r.request().url())) return r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#7a8fb8"/></svg>' });
    if (!/\/api\//.test(r.request().url())) return r.abort();
    const q = r.request().postData() || "", op = (r.request().url() + q).match(/upload-(list|drop|forget|swap)|gift-upload/)?.[0];
    if (op && !/"count":1/.test(q)) sent.push([op, Number(q.match(/"id":(\d+)/)?.[1] || 0)]); // count = 開啟幾秒後在背景問「有幾件待處理」，不是重讀清單，不算
    return r.fulfill({ json: { ok: true, removed: true, url: "https://i.ibb.co/x/9.jpg", n: 1, left: 0, list: op === "upload-list" ? LIST : [], flagged: {}, recent: [], flows: [], user: { name: "測試", color: "#1f4fd8" }, counts: {}, admin: true } });
  });
  const p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message));
  await p.goto(url + "?tab=admin&nt=admin:upload"); await p.locator(".up-row").first().waitFor();
  return { p, sent, acts: () => sent.filter(([o]) => o !== "upload-list") };
}
const { p, sent, acts } = await open(390, "light");
const tap = (i) => p.locator(".up-row").nth(i).locator(".up-drop").click(), dlg = p.locator(".dlg");
const btn = (t) => dlg.getByRole("button", { name: t, exact: true }).click();
for (const [i, title, say, go, op, id] of [
  [1, "拿掉這張照片？", "這個人的大頭貼會退回原本的頭像", "拿掉", "upload-drop", 4], [3, "拿掉這張照片？", "2 筆特典會改成不配圖", "拿掉", "upload-drop", 2],
  [4, "拿掉這張照片？", "貼文上不再顯示這張照片", "拿掉", "upload-drop", 1], [2, "刪除這筆紀錄？", "只刪這裡的紀錄", "刪除", "upload-forget", 3], [0, "刪除這筆紀錄？", "ImgBB 上的照片還沒刪掉", "刪除", "upload-forget", 5]]) {
  const n = acts().length, lists = sent.length;
  await tap(i); await dlg.waitFor(); const t = await dlg.innerText();
  ok(`${say}：先問`, t.includes(title) && t.includes(say) && acts().length === n && sent.length === lists, [t, sent]);
  await btn("先不要"); await dlg.waitFor({ state: "detached" }); await p.waitForTimeout(200);
  ok(`${say}：「先不要」不送`, acts().length === n, acts());
  await tap(i); await dlg.waitFor(); await btn(go); await dlg.waitFor({ state: "detached" }); await p.waitForTimeout(400);
  ok(`${say}：確定才送，只送一次、送對那一張`, acts().length === n + 1 && acts()[n][0] === op && acts()[n][1] === id, acts());
}
{ // 換圖：選了照片還不上傳，確定才上傳、換掉
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const pick = () => p.locator(".up-row").nth(3).locator("input[type=file]").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
  let n = acts().length; await pick(); await dlg.waitFor(); const t = await dlg.innerText();
  ok("換圖：選了照片先問，還沒上傳", t.includes("換掉這張照片？") && t.includes("2 筆特典會改用你剛選的照片") && acts().length === n, [t, acts()]);
  await btn("先不要"); await dlg.waitFor({ state: "detached" }); await p.waitForTimeout(200); ok("換圖：「先不要」不送", acts().length === n, acts());
  await pick(); await dlg.waitFor(); await btn("換掉"); await p.waitForTimeout(1200);
  ok("換圖：確定才上傳、換對那一張", JSON.stringify(acts().slice(n)) === '[["gift-upload",0],["upload-swap",2]]', acts().slice(n));
  await dlg.waitFor({ state: "detached" }); await tap(3); await dlg.waitFor(); ok("換完再按「拿掉」問的是拿掉", (await dlg.innerText()).includes("拿掉這張照片？")); await btn("先不要"); await dlg.waitFor({ state: "detached" });
  // 清掉全部
  const all = p.getByText("清掉已拿掉的紀錄（1 筆）"); n = acts().length;
  await all.click(); await dlg.waitFor(); ok("清掉紀錄：先問", (await dlg.innerText()).includes("清掉 1 筆紀錄？") && acts().length === n);
  await btn("先不要"); await dlg.waitFor({ state: "detached" }); ok("清掉紀錄：「先不要」不送", acts().length === n);
  await all.click(); await dlg.waitFor(); await btn("清掉"); await p.waitForTimeout(500); ok("清掉紀錄：確定才送", acts().length === n + 1 && acts()[n][0] === "upload-forget", acts().slice(n));
}
ok("做完會重讀清單", sent.at(-1)[0] === "upload-list", sent.at(-1));
ok("沒有程式錯誤", !p.errs.length, p.errs);
if (out) for (const [w, s] of [[320, "light"], [390, "light"], [390, "dark"], [768, "light"], [1280, "light"]]) {
  const o = await open(w, s);
  const shot = async (n, go) => { await go(); await o.p.locator(".dlg").waitFor(); await o.p.waitForTimeout(400); await o.p.screenshot({ path: `${out}/${n}-${w}-${s}.png` }); await o.p.locator(".dlg button").first().click(); await o.p.waitForTimeout(300); };
  await shot("drop", () => o.p.locator(".up-row").nth(1).locator(".up-drop").click());
  await shot("forget", () => o.p.locator(".up-row").nth(0).locator(".up-drop").click());
  await shot("swap", () => o.p.locator(".up-row").nth(3).locator("input[type=file]").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: Buffer.from("x") }));
  await shot("all", () => o.p.getByText("清掉已拿掉的紀錄（1 筆）").click());
}
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
