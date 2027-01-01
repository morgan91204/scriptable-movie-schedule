// 用量統計：公告、通知、每月主題、首頁海報這些入口，點一次真的送出對的事件（資料讀正式網站的，/api/ 都攔下來，不會算進真的用量）。
// 用法：./build.sh 之後 node test/use-clicks.mjs [截圖資料夾]
import fs from "node:fs";
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
const site = "https://movietimetw.com", root = new URL("../web/", import.meta.url).pathname, out = process.argv[2];
if (out) fs.mkdirSync(out, { recursive: true });
const b = await launch(), d = await demo(); let bad = 0;
d.social.month = { mon: { m: "2027-01", th: "ama", n: 0, need: 2, left: 20, f: [] }, todo: [] };
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const bb = { newContext: async (o) => { const c = await b.newContext({ ...o, serviceWorkers: "block" }); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => r.fulfill({ path: new URL(r.request().url()).pathname === "/" ? root + "site/index.html" : root + "public/app.js" })); return c; } };
async function start(url = "/", set = {}, dd = d, inn = true) {
  const p = await open(bb, dd, { site, url, inn, set: { homeRail: "week", railIntro: 1, favTab: "c", ...set }, scale: 1, w: 390, scheme: "light" });
  p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); return p;
}
const NOISE = /^(o[sgiap]-|fav[cmpi]$|v:|w:|lsfull)/;
/** 做一件事，回傳這段時間送出的事件 */
async function sent(p, act, wait = 2500) {
  const got = [], on = (r) => { if (/\/api\/push\/(use|notice)$/.test(r.url())) { const q = r.postDataJSON() || {}; got.push(...[].concat(q.es || q.e || [])); } };
  p.on("request", on); await act(); await p.waitForTimeout(wait); p.off("request", on); return got.filter((e) => !NOISE.test(e)).sort();
}
const same = (n, a, w) => ok(`${n}：${w.join("、") || "不記"}`, JSON.stringify(a) === JSON.stringify(w.slice().sort()), a);
const push = (url, tag) => (p) => p.evaluate(([u, t]) => window.__openPush(u, t), [url, tag]);
const jobs = [
  async () => { // 推播：公告開每月主題、片單點電影、寫貼文
    const p = await start(); await p.locator('[data-k^="wk-"] .hwk-c img').first().waitFor(); await settle(p, 1000);
    same("公告推播開每月主題", await sent(p, () => push("/?tab=month", "news:123")(p)), ["ncpush", "month", "monthnews"]);
    await p.locator(".mp-n").first().waitFor(); if (out) await p.screenshot({ path: `${out}/month.png` });
    same("主題片單點電影", await sent(p, () => p.locator(".mp-n").first().click()), ["monthfilm"]);
    ok("沒有程式錯誤", !p.errs.length, p.errs); await p.context().close();
  },
  async () => {
    const p = await start(); await p.locator('[data-k^="wk-"] .hwk-c img').first().waitFor(); await settle(p, 1000);
    for (const [n, url, tag, w] of [["特別場通知", "/?fav=1", "ev:x", ["ntev"]], ["收藏電影通知", "/?fav=1", "open:x", ["ntfav"]], ["影人通知", "/?fav=p", "ppls:new:2027-01-01", ["ntppl"]], ["本週新片通知", "/?tab=soon", "week:2027-01-01", ["ntweek"]], ["影展通知", "/?tab=fest", "flist:a", ["ntfest"]], ["社群推播", "/?tab=activity", "reply:x", ["ntsoc"]], ["測試公告", "/?tab=log", "news-test", []], ["管理員通知", "/?tab=log", "admin-flow", []], ["回饋通知", "/?tab=log", "fb:x", []]])
      same(n, await sent(p, () => push(url, tag)(p), 1200), w);
    await p.context().close();
  },
  async () => { // 直接開連結：不算公告
    let p = null; const c = await sent0("/?tab=month"); p = c.p; same("直接開每月主題的連結", c.got, ["month"]); await p.context().close();
    const e = await sent0("/?tab=month&nt=news%3A9"); same("App 沒開著時點公告推播", e.got, ["ncpush", "month", "monthnews"]); await e.p.context().close();
  },
  async () => { // 首頁公告卡片
    const dd = { ...d, social: { ...d.social, "push/notice": { notice: { id: 5, title: "測試公告", body: "內文", url: "/?tab=month" } } } };
    const p = await start("/", {}, dd); const go = p.locator(".nb", { hasText: "測試公告" }).locator(".nb-go"); await go.waitFor();
    same("首頁公告卡片", await sent(p, () => go.click()), ["nccard", "month", "monthnews"]); await p.context().close();
  },
  async () => { // 首頁海報
    const p = await start(), S = '[data-k="wk-week"]'; await p.locator(S + " img").first().waitFor(); await settle(p, 2500);
    const t = await p.locator(".hwk-t").first().textContent();
    same("點本週新片", await sent(p, () => p.locator(S + " .hwk-c").first().click()), [/^下週/.test(t) ? "railnext" : "railfilm"]);
    await p.locator("#root .bar .back").last().click(); await settle(p, 1000);
    if (/・下週/.test(t)) { same("點下週新片", await sent(p, () => p.locator(S + " .hwk-c").last().click()), ["railnext"]); await p.locator("#root .bar .back").last().click(); await settle(p, 1000); }
    same("按即將上映", await sent(p, () => p.locator(".hwk-more", { hasText: "即將上映" }).click()), ["railall"]);
    ok("首頁沒有程式錯誤", !p.errs.length, p.errs); await p.context().close();
    const q = await start("/", { homeRail: "hot" }); await q.locator('[data-k="wk-hot"] img').first().waitFor(); await settle(q, 1500);
    same("點熱映中", await sent(q, () => q.locator('[data-k="wk-hot"] .hwk-c').first().click()), ["railpop"]); await q.context().close();
  },
  async () => { // 影城地址
    const p = await start("/?c=vscinemas-xinyi"); const a = p.locator('[aria-label="複製地址"]').first(); await a.waitFor();
    same("複製影城地址", await sent(p, () => a.click()), ["addrcopy"]); await p.context().close();
  },
];
async function sent0(url) { // 一打開就送出的：從開頁前就開始聽
  const got = []; const wrap = { newContext: async (o) => { const c = await bb.newContext(o); c.on("request", (r) => { if (/\/api\/push\/(use|notice)$/.test(r.url())) { const q = r.postDataJSON() || {}; got.push(...[].concat(q.es || q.e || [])); } }); return c; } };
  const p = await open(wrap, d, { site, url, inn: true, set: { railIntro: 1 }, scale: 1, w: 390, scheme: "light" }); await settle(p, 4000);
  return { p, got: got.filter((e) => !NOISE.test(e)).sort() };
}
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()().catch((e) => ok("沒跑完：" + String(e.message).slice(0, 400), false)); }));
await b.close(); console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
