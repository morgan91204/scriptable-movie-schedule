// 動態（web/motion.ts）：面板收起來、頁籤滑動、推噓數字、減少動態。重點是動畫不可以留下東西、擋到點擊、改掉畫面上的字。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/motion.mjs [網址] [截圖資料夾]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", shots = process.argv[3] || "";
const b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const now = Date.now(), T = "神隱少女", U = (name, emoji, color) => ({ name, emoji, color });
const run = async (calm) => {
  const at = calm ? "減少動態：" : "", c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, reducedMotion: calm ? "reduce" : "no-preference" });
  await c.addInitScript(() => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "abroad", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, notifyNudgeOff: true, testAsk: { n: 2, at: Date.now(), done: true } }));
    localStorage.setItem("ms:sync-token", "0".repeat(64)); localStorage.setItem("ms:sync-name", "小企鵝");
  });
  let n = 9, notes = [{ id: 1, at: now - 36e5, x: "很好看。", s: 8, r: 0, p: 9, by: U("小美", "🐱", "pink") }, ...[2, 3].map((id) => ({ id, at: now - 36e5 + id, x: `第 ${id - 1} 則留言。`, r: 1, p: 0, by: U("阿哲", "🦊", "orange") }))];
  const user = { ...U("小企鵝", "🐧", "teal"), pub: true }, feed = [{ k: T, title: T, s: 8, x: "很好看。", sp: 0, seen: "", at: now - 36e5, by: U("小美", "🐱", "pink"), lk: { id: 1, n, my: 0, c: 2 } }];
  const api = { me: { user, counts: { films: 1, notes: 1, following: 1, followers: 1 }, unread: 0 }, feed: { list: feed, following: 1, more: false, sug: [] }, mine: { list: [] }, notes: { notes, reported: [] }, badges: { n: 0, got: [], nu: [], mgot: [], nth: {}, gat: {} } };
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => {
    const u = new URL(r.request().url()), op = u.pathname.split("/").pop();
    if (op === "note-vote") { n += r.request().postDataJSON()?.v === 1 ? 1 : -1; return r.fulfill({ json: { ok: true, notes: [{ id: 1, p: n }] } }); }
    return u.pathname.startsWith("/api/social/") ? r.fulfill({ json: { ok: true, ...(api[op] || {}) } }) : r.fulfill({ status: 404, body: "" });
  });
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (/^motion/.test(m.text())) errs.push(m.text()); });
  const pic = (x) => shots && p.screenshot({ path: `${shots}/${calm ? "calm-" : ""}${x}.png` }), until = (f, a) => p.waitForFunction(f, a, { polling: "raf", timeout: 5000 }).then(() => true, () => false);
  await p.goto(url); await p.locator(".tabbar .tab").first().waitFor(); await p.waitForTimeout(1500);
  // 頁籤：點了之後選到的底色在滑，最後停在對的那一格
  const go = (t) => p.evaluate((t) => new Promise((done) => { const f = []; let i = 0; const look = () => { const o = document.querySelector("#root .tab.on"); if (o) f.push([o.dataset.tab, new DOMMatrix(getComputedStyle(o, "::before").transform).e]); ++i < 60 ? requestAnimationFrame(look) : done(f); }; [...document.querySelectorAll("#root .tab")].find((x) => x.textContent.includes(t)).click(); look(); }), t);
  await go("社群"); await p.waitForTimeout(1500); const f = await go("首頁"), slid = f.some(([, x]) => x > 20), last = f[f.length - 1][1];
  ok(at + (calm ? "頁籤直接換、不滑" : "頁籤的底色滑過去"), slid === !calm && Math.abs(last) < 1, f.map(([, x]) => Math.round(x)));
  await go("社群"); await p.waitForTimeout(1200);
  // 推：數字滾，字一直是真的字，滾完不留東西
  const num = p.locator("#root .po-v.u b").first(); await p.locator("#root .po-v.u").first().click();
  const rolled = calm ? true : await until(() => document.querySelector("#root .po-v.u number-flow")); if (!calm) { await p.waitForTimeout(150); await pic("vote"); }
  ok(at + (calm ? "推：不滾，直接換數字" : "推：數字滾動"), rolled && (await until(() => document.querySelector("#root .po-v.u b").firstChild.nodeValue === "10")));
  await p.waitForTimeout(700); ok(at + "滾完不留東西、樣式還原", await num.evaluate((e) => e.innerHTML === "10" && !e.hasAttribute("style")), await num.evaluate((e) => e.outerHTML)); await pic("voted");
  // 面板：收起來時影子滑下去，馬上可以點別的，最後不留東西
  const open = async () => { await p.locator("#root [aria-label*=留言]").first().click(); await p.locator("#root .sh").waitFor(); await p.waitForTimeout(700); };
  const ghost = () => document.querySelector("body>.ghost")?.shadowRoot.querySelector(".sh"), none = () => !document.querySelector("body>.ghost");
  await open(); await p.mouse.click(195, 60);
  if (calm) ok(at + "面板直接收掉", await until(() => !document.querySelector(".sh")));
  else {
    ok("面板收起來：影子滑下去", await until(ghost)); await p.waitForTimeout(60); await pic("sheet-out");
    const g = await p.evaluate(() => { const s = document.querySelector("body>.ghost")?.shadowRoot.querySelector(".sh"); return s && { act: s.querySelectorAll("[data-act],[name],[id]").length + +s.hasAttribute("data-act"), inert: s.inert, root: !!document.querySelector(".sh,.sh-bg"), hit: !!document.elementFromPoint(195, 800)?.closest("body>.ghost") }; });
    ok("影子點不到、沒有按鈕代號、真的面板已經收了", !g || (!g.act && g.inert && !g.root && !g.hit), g); ok("影子播完就拿掉", await until(none));
  }
  // 用手指往下甩：接著速度滑出去，收掉之後不會再播一次
  const cdp = await c.newCDPSession(p), touch = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 195, y }] });
  const drag = async (to, step) => { const r = await p.locator("#root .sh-hd").boundingBox(), y = r.y + 12; await touch("touchStart", y); for (let d = 0; d <= to; d += step) { await touch("touchMove", y + d); await p.waitForTimeout(12); } await touch("touchEnd"); };
  await open(); await p.evaluate(() => { window.__twice = 0; new MutationObserver(() => { if (document.querySelector("body>.ghost")) window.__twice = 1; }).observe(document.body, { childList: true }); }); await drag(260, 26);
  ok(at + "往下甩：收掉", await until(() => !document.querySelector(".sh"))); ok(at + "甩掉的不再播一次", await p.evaluate(() => !window.__twice));
  await open(); const top = (await p.locator("#root .sh").boundingBox()).y; await drag(60, 4); await p.waitForTimeout(900);
  ok(at + "拉一點點放開：回到原位、樣式還原", Math.abs((await p.locator("#root .sh").boundingBox()).y - top) < 1 && (await p.locator("#root .sh").evaluate((s) => !s.style.transform && !s.style.transition && !s.getAnimations().length))); await pic("sheet-back");
  // 彈回去的途中又抓住：跟著手指，不會卡著不動再跳
  await drag(90, 15); await p.waitForTimeout(60); { const h = await p.locator("#root .sh-hd").boundingBox(), y = h.y + 12, t0 = (await p.locator("#root .sh").boundingBox()).y; await touch("touchStart", y); for (let d = 0; d <= 80; d += 10) { await touch("touchMove", y + d); await p.waitForTimeout(16); } const t1 = (await p.locator("#root .sh").boundingBox()).y; await touch("touchEnd"); ok(at + "彈回途中再抓住：跟著手指", t1 > top + 50 && t1 < t0 + 90, { top, t0, t1 }); await p.waitForTimeout(700); }
  // 面板裡有選好的檔案（上傳失敗留下的）：照樣收得掉，App 不會停住
  await p.evaluate(() => { const i = document.createElement("input"); i.type = "file"; i.id = "ff"; document.querySelector("#root .sh").append(i); }); await p.locator("#ff").setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") });
  await p.mouse.click(195, 60); ok(at + "面板裡選過照片：照樣收得掉", await until(() => !document.querySelector(".sh"))); await p.waitForTimeout(400);
  // 推了馬上收回：數字不疊在一起，收尾乾淨
  await p.locator("#root .po-v.u").first().click(); await until((n) => document.querySelector("#root .po-v.u b").firstChild.nodeValue === n, "9"); await p.locator("#root .po-v.u").first().click(); await until((n) => document.querySelector("#root .po-v.u b").firstChild.nodeValue === n, "10");
  if (!calm) { await p.waitForTimeout(300); ok("推了馬上再按：滾到一半不會露出兩個數字", await num.evaluate((e) => !e.querySelector("number-flow") || getComputedStyle(e).color === "rgba(0, 0, 0, 0)")); }
  await p.waitForTimeout(600); ok(at + "連按之後不留東西", await num.evaluate((e) => e.innerHTML === "10" && !e.hasAttribute("style")), await num.evaluate((e) => e.outerHTML));
  ok(at + "沒有錯誤", !errs.length, errs); await c.close();
};
await Promise.all([run(false), run(true)]);
await b.close(); process.exit(bad ? 1 : 0);
