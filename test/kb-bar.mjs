// 一般頁面（意見回饋）打字：iPhone 把整個畫面往上推時，標題列不可以跑到手機的時間後面。推上去用假的 visualViewport 模擬（真的鍵盤由 ios-app/uitest 的 testTypingFeedback 測）。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/kb-bar.mjs [網址]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/";
const b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const KB = 340, w = 390, h = 844;
for (const [name, stuck] of [["整頁推得回去", 0], ["整頁推不回去", 1]]) {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  await c.addInitScript((o) => {
    const seen = Object.fromEntries(["abroad", "box", "card", "ev", "fav", "fbr", "fest", "gift", "invite", "less", "log", "meet", "meetFilm", "month", "os", "people", "pick", "pickNow", "ppl", "qr", "qrPc", "record", "show", "stream", "text", "time", "watch", "wfilt"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
    if (o.boxed) window.__API_BASE = "https://movietimetw.com", window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {} };
    const vv = new EventTarget(); let kb = 0, pan = 0; const raw = window.scrollTo.bind(window); window.scrollTo = (x, y) => { if (!o.stuck && !y && pan) { pan = 0; setTimeout(() => vv.dispatchEvent(new Event("scroll")), 20); } raw(x, y); }; window.__pan = (n) => { pan = n; vv.dispatchEvent(new Event("scroll")); }; Object.defineProperties(vv, { height: { get: () => window.innerHeight - kb }, width: { get: () => window.innerWidth }, offsetTop: { get: () => pan }, offsetLeft: { get: () => 0 }, pageTop: { get: () => 0 }, scale: { get: () => 1 } });
    Object.defineProperty(window, "visualViewport", { value: vv });
    const isTx = () => { const a = document.activeElement; return !!a && /^(TEXTAREA|INPUT)$/.test(a.tagName); };
    const set = () => setTimeout(() => { const k = isTx() ? o.KB : 0; if (k !== kb) { kb = k; if (!k) pan = 0; vv.dispatchEvent(new Event("resize")); } }, 200);
    document.addEventListener("focusin", set); document.addEventListener("focusout", set);
  }, { boxed: 1, KB, stuck });
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => r.abort());
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(2000);
  await p.evaluate(() => [...document.querySelectorAll(".tabbar button")].pop().click()); await p.waitForTimeout(1200);
  await p.locator("#root button[aria-label^=設定]").first().click(); await p.waitForTimeout(800);
  await p.getByText("意見回饋", { exact: true }).first().click(); await p.waitForTimeout(1200);
  const at = () => p.evaluate(() => { const r = (s) => document.querySelector("#root " + s).getBoundingClientRect(), v = visualViewport; return { pan: v.offsetTop, bar: r(".bar").top - v.offsetTop, barB: r(".bar").bottom - v.offsetTop, ta: r("textarea").top - v.offsetTop, h: document.getElementById("root").style.height, y: scrollY }; });
  const ta0 = (await at()).ta;
  await p.locator("#root textarea").click(); await p.waitForTimeout(500);
  await p.evaluate(() => __pan(44)); let s = await at();
  ok(`${name}：一推上去，標題列馬上跟著`, s.bar === 0, s);
  await p.waitForTimeout(700); s = await at();
  ok(`${name}：停下來之後標題列在最上面，輸入框沒有跳位置`, s.bar === 0 && Math.abs(s.ta - (ta0 - 44)) <= 1 && s.pan === (stuck ? 44 : 0), { ...s, ta0 });
  await p.keyboard.type("一二三"); await p.waitForTimeout(400); s = await at();
  ok(`${name}：打字時不動`, s.bar === 0 && Math.abs(s.ta - (ta0 - 44)) <= 1, s);
  await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(1200); s = await at();
  ok(`${name}：鍵盤收起來就還原`, s.bar === 0 && !s.h && s.pan === 0, s);
  ok(`${name}：沒有程式錯誤`, !errs.length, errs); await c.close();
}
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
