// 鍵盤打開時，正在打字的框和格式工具列不可以被蓋住；從電影頁進「記一筆」不自己跳出鍵盤。鍵盤用假的 visualViewport 模擬（真的鍵盤由 ios-app/uitest 測）。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/kb.mjs [網址] [截圖資料夾]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", shots = process.argv[3] || "";
const b = await chromium.launch(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const KB = 340; // 鍵盤（含上面那一排）的高度
for (const [name, boxed, w, h] of [["iPhone App", 1, 390, 844], ["iPhone App 窄", 1, 320, 640], ["Safari 分頁", 0, 390, 750]]) {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  await c.addInitScript((o) => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
    if (o.boxed) window.__API_BASE = "https://movietimetw.com", window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {} };
    const vv = new EventTarget(); let kb = 0; Object.defineProperties(vv, { height: { get: () => window.innerHeight - kb }, width: { get: () => window.innerWidth }, offsetTop: { get: () => 0 }, offsetLeft: { get: () => 0 }, pageTop: { get: () => 0 }, scale: { get: () => 1 } });
    Object.defineProperty(window, "visualViewport", { value: vv });
    const isTx = () => { const a = document.activeElement; return !!a && /^(TEXTAREA|INPUT)$/.test(a.tagName); };
    const set = () => setTimeout(() => { const k = isTx() ? o.KB : 0; if (k !== kb) { kb = k; vv.dispatchEvent(new Event("resize")); } }, 200);
    document.addEventListener("focusin", set); document.addEventListener("focusout", set);
  }, { boxed, KB });
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => r.abort());
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url + "?m=" + encodeURIComponent("神隱少女")); await p.waitForTimeout(2500);
  const btn = p.locator("#root button", { hasText: "不評分，直接記" }).first();
  if (!(await btn.count())) { ok(`${name}：找得到「不評分，直接記」`, false, (await p.locator("#root").innerText()).slice(0, 200)); continue; }
  await btn.click(); await p.waitForTimeout(1200);
  const at = () => p.evaluate(() => { const q = (s) => { const e = document.querySelector("#root " + s), r = e && e.getBoundingClientRect(); return r && r.height ? [Math.round(r.top), Math.round(r.bottom)] : null; }; return { foc: document.activeElement?.tagName || "", see: Math.round(visualViewport.height), page: q(".page.nw"), bar: q(".bar"), ta: q("textarea.nw-ta"), foot: q(".nw-foot"), bot: q(".lg-bot") }; });
  ok(`${name}：${boxed ? "" : "不"}是只捲裡面的那一種`, (await p.evaluate(() => document.documentElement.classList.contains("boxed"))) === !!boxed);
  let s = await at(); ok(`${name}：進來不跳鍵盤`, s.ta && s.foc !== "TEXTAREA" && s.see === h && s.bot, s);
  await p.locator("textarea.nw-ta").click(); await p.waitForTimeout(900); s = await at();
  const fine = (x) => x.page[1] <= x.see + 1 && x.bar[0] >= 0 && x.foot && x.foot[1] <= x.see && x.ta[0] >= x.bar[1] && x.ta[0] + 60 <= x.foot[0];
  ok(`${name}：點進去打字，框和工具列都在鍵盤上面`, fine(s), s);
  if (shots) await p.screenshot({ path: `${shots}/kb-${w}-${boxed}.png` });
  await p.keyboard.type("一二三四五六七八九十\n".repeat(5) + "最後一行"); await p.waitForTimeout(500); s = await at();
  const caret = await p.evaluate(() => { const t = document.querySelector("textarea.nw-ta"), r = t.getBoundingClientRect(); return Math.round(r.top + Math.min(t.clientHeight, t.scrollHeight - t.scrollTop)); });
  ok(`${name}：寫滿六行，最後一行還看得到`, s.foot[1] <= s.see && caret <= s.foot[0] + 2, { ...s, caret });
  if (shots) await p.screenshot({ path: `${shots}/kb-${w}-${boxed}-long.png` });
  await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(1100); s = await at();
  ok(`${name}：鍵盤收起來就還原`, s.page[1] >= h - 1 && s.bot && !s.foot, s);
  ok(`${name}：沒有程式錯誤`, !errs.length, errs); await c.close();
}
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
