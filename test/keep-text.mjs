// 打到一半的字不可以不見：要送出的表單沒有底部頁籤、離開會先問、有內容時不自動換新版；留言面板關掉再打開字還在。
// 用法：./build.sh 之後 node test/keep-text.mjs [截圖資料夾]（資料讀正式網站的，帳號是示範帳號，不會寫進正式網站）
import { launch, demo, open, settle, tab } from "../tools/promo-shots.mjs";
import { design } from "../tools/design-measure.mjs";
import fs from "node:fs";
const dir = process.argv[2], site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname;
if (dir) fs.mkdirSync(dir, { recursive: true });
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const start = async (url = "/", w = 390, more = {}) => {
  const bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p), contentType: p === "/" ? "text/html" : "text/javascript" }); }); return c; } };
  return open(bb, d, { site, url, inn: true, set: { textTourSeen: 1, qrTourSeen: 1, qrPcTourSeen: 1, osTourSeen: 1, fbrTourSeen: 1, showTourSeen: 1, ...more }, scale: 1, w, h: 790, scheme: "light" });
};
const shot = async (p, n) => { const r = await p.evaluate(design); ok(`${n}：版面沒有問題`, !r.bad.length, r.bad); if (dir) for (const s of ["light", "dark"]) { await p.emulateMedia({ colorScheme: s }); await p.waitForTimeout(250); await p.screenshot({ path: `${dir}/${n}-${s}.png` }); } };
const hold = (p) => p.evaluate(() => !!window.__hold), tabs = (p) => p.locator(".tabbar:visible, .tabs-bar:visible, nav.tabs:visible").count(), dlg = (p) => p.locator(".dlg").innerText().catch(() => "");
/** 打開表單後：沒有頁籤、改了就擋自動換新版、返回先問；留下來內容還在 */
const form = async (p, n, change, kept) => {
  ok(`${n}：沒有底部頁籤`, !(await tabs(p)));
  ok(`${n}：還沒改不擋`, !(await hold(p)));
  await change(); await p.waitForTimeout(300); // 正在打字的當下另外由 web/shim.ts 的 pageBusy 擋，這裡看的是畫面重畫之後
  await p.locator(".back").last().click(); await p.waitForTimeout(400);
  const t = await dlg(p); ok(`${n}：返回先問`, /不送了|不存了|不用了|不儲存/.test(t), t);
  await p.locator(".dlg button").last().click(); await p.waitForTimeout(300);
  ok(`${n}：改了就不自動換新版`, await hold(p));
  ok(`${n}：留下來內容還在`, await kept());
};
const gear = async (p, t) => { await tab(p, "個人頁"); await p.locator("[aria-label=設定]").last().click(); await settle(p, 500); if (t) { await p.locator("#root .item", { hasText: t }).first().click(); await settle(p, 700); } };
const film = "/?m=" + encodeURIComponent(d.films[0]);
const runs = {
  個人檔案: async () => { const p = await start(); await tab(p, "個人頁"); ok("一般頁面有底部頁籤（確認找得到）", (await tabs(p)) > 0); await p.getByText(/編輯(個人)?檔案/).first().click(); const a = p.locator("textarea[name=b]"); await a.waitFor(); await settle(p, 300); await form(p, "編輯個人檔案", () => a.fill("打到一半的介紹"), async () => (await a.inputValue()) === "打到一半的介紹"); await shot(p, "profile-390"); },
  意見回饋: async () => { const p = await start(); await gear(p, "意見回饋"); const a = p.locator("textarea[name=t]"); await form(p, "意見回饋", () => a.fill("打到一半的回饋"), async () => (await a.inputValue()) === "打到一半的回饋"); await shot(p, "feedback-390"); },
  首頁海報: async () => { const p = await start(); await gear(p, "首頁的電影海報"); await form(p, "首頁的電影海報", () => p.locator(".hrc:not(.on)").first().click(), async () => /off/.test(await p.locator(".bar-save").getAttribute("class")) === false); },
  回報場次: async () => { const p = await start(film); await p.waitForSelector(".cn-v", { timeout: 45000 }); await settle(p, 800); await p.locator(".sec-act", { hasText: "回報" }).first().click(); await p.waitForSelector(".srp"); await settle(p, 300); await form(p, "回報場次", () => p.locator(".srp .tm").first().click(), async () => (await p.locator(".srp .tm.bad").count()) === 1); await shot(p, "report-390"); },
  從收藏挑: async () => { const p = await start("/", 390, { watch: d.watch.slice(0, 1), favMovies: d.watch.slice(1, 5), watchFromFav: false }); await tab(p, "首頁"); await p.getByText("待看清單", { exact: true }).first().click(); await settle(p, 600); await p.locator(".nb-go", { hasText: "挑選" }).click(); await settle(p, 600); let was = ""; await form(p, "從收藏挑", async () => { was = await p.locator(".bar-title").last().innerText(); await p.locator("#root .content .item").first().click(); }, async () => (await p.locator(".bar-title").last().innerText()) !== was); },
  留言: async () => {
    const p = await start(), f0 = d.social.feed.list;
    await p.context().route((u) => u.pathname === "/api/social/notes", (r) => r.fulfill({ json: { ok: true, notes: f0.map((e, i) => ({ id: (e.lk && e.lk.id) || i + 1, x: e.x, sp: 0, s: 9, at: e.at, p: 3, by: e.by })), reported: [] } }));
    await tab(p, "社群"); await settle(p, 1500);
    const at = p.locator(".po-pill:visible"), box = p.locator("textarea[name=cx]"), shut = async () => { await p.locator(".sh-grab").click(); await p.waitForTimeout(500); };
    ok("動態有兩則以上可以留言", (await at.count()) > 1, await at.count());
    await at.nth(0).click(); await box.waitFor(); await box.fill("寫到一半的留言"); await shut();
    await at.nth(1).click(); await box.waitFor(); ok("別則貼文不會帶到", (await box.inputValue()) === "", await box.inputValue()); await shut();
    await at.nth(0).click(); await box.waitFor(); ok("同一則再打開，字還在", (await box.inputValue()) === "寫到一半的留言", await box.inputValue()); await shot(p, "comment-390");
    await box.fill(""); await shut(); await at.nth(0).click(); await box.waitFor(); ok("自己清空就是空的", (await box.inputValue()) === "");
  },
};
for (const w of [320, 390, 768]) runs["紀念票" + w] = async () => {
  const p = await start(film, w); await p.waitForSelector(".cn-v", { timeout: 45000 }); await settle(p, 800);
  await p.locator("button", { hasText: /我的紀錄/ }).first().click(); await settle(p, 800); await p.locator(".item", { hasText: "跟 阿哲" }).first().click(); await settle(p, 700); await p.getByText("下載紀念票").first().click(); await p.waitForSelector(".chips.tabs .chip"); await settle(p, 1500);
  const over = await p.locator(".chips.tabs .chip").evaluateAll((l) => l.filter((x) => [...x.children].some((c) => { const a = c.getBoundingClientRect(), z = x.getBoundingClientRect(); return a.left < z.left || a.right > z.right; })).map((x) => x.innerText));
  ok(`紀念票 ${w}：款式的字都在按鈕裡`, !over.length, over); await shot(p, "stub-" + w);
};
// 看完之後（不經過行程的完成頁）也做得到海報票：看過兩次的可以換、沒填日期或影城的寫清楚補什麼
for (const [w, vs, n] of [[390, [{ seen: "2026-12-20", loc: "c|台北信義威秀影城", tm: "19:30", w: [] }, { seen: "2026-12-05", loc: "c|誠品電影院", w: [] }], "兩次"], [320, [{ seen: "?", w: [] }], "沒填"]]) runs["看完的紀念票" + n] = async () => {
  const p = await start("/", w), t = d.films[3], e = { ...d.social.mine.list[3], seen: vs[0].seen, loc: vs[0].loc, vs, vn: vs.length, pn: 1 };
  const c = p.context(), of = (o, json) => c.route((u) => u.pathname === "/api/social/" + o, (r) => r.fulfill({ json: { ok: true, ...json } }));
  await of("mine", { list: [e], one: 1 }); await of("entry", { entry: e }); await of("badges", { ...d.social.badges, n: 1, got: ["moon"] });
  await of("notes", { notes: [{ id: 7, x: "節奏很好，兩個多小時一下就過了。", sp: 0, s: 8, at: Date.now() - 864e5, mine: true, by: d.social.me.user }], reported: [] });
  await p.goto(site + "/?m=" + encodeURIComponent(t) + "&rec=1"); await p.getByText("觀影紀錄").first().waitFor(); await settle(p, 1200);
  const tk = p.locator("#root .item:visible", { hasText: "下載紀念票" });
  await shot(p, "rec-" + n);
  if (n === "沒填") {
    ok("沒填：我的紀錄不放做不了的按鈕，寫要補什麼", !(await tk.count()) && /填了日期和影城，就能下載紀念票/.test(await p.locator("#root").innerText()));
    await p.locator("#root .item", { hasText: "沒有日期" }).first().click(); await settle(p, 600);
    ok("沒填：這次看過寫清楚兩樣都要補", /補上哪一天看的、在哪間影城看的，就能做這一次的紀念票/.test(await p.locator("#root").innerText())); return shot(p, "view-" + n);
  }
  ok("兩次：我的紀錄有一顆下載紀念票", (await tk.count()) === 1); await tk.click(); await p.waitForSelector(".stub-pv img"); await settle(p, 500);
  await p.locator(".chip", { hasText: "海報票" }).click(); await p.getByText("帶我的貼文").first().waitFor(); await settle(p, 900);
  const src = () => p.locator(".stub-pv img").getAttribute("src"), chip = (x) => p.locator(".chip", { hasText: x }), one = await src();
  ok("兩次：海報票帶得到貼文", await p.locator(".stub-pv img").evaluate((i) => i.naturalWidth === 1080 && i.naturalHeight === 1920)); await shot(p, "poster-" + n);
  ok("兩次：先選最近那次", !/muted/.test(await chip("12/20").getAttribute("class"))); await chip("12/5").or(chip("12/05")).click(); await settle(p, 1500);
  ok("兩次：換了一次，票跟著換、還是海報票", (await src()) !== one && !/muted/.test(await chip("海報票").getAttribute("class"))); await shot(p, "poster2-" + n);
};
const list = Object.entries(runs).filter(([k]) => !process.env.ONLY || k.includes(process.env.ONLY)); // 一次開三個，不拖垮電腦
await Promise.all([0, 1, 2].map(async () => { for (let x; (x = list.shift()); ) try { await x[1](); } catch (e) { ok(x[0], false, String(e.message).slice(0, 300)); } }));
await b.close(); console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
