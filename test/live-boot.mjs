// 要放給手機 App 的那一份（ios-app/www），用真的瀏覽器照 App 的樣子打開：畫面出得來、會回報自己的版本、進度條每一種狀態都對。放出之前一定跑（app-live.yml）
// 用法：node ios-app/prepare.mjs && node test/live-boot.mjs ios-app/www [截圖資料夾]
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
const need = createRequire(import.meta.url);
let pw; try { pw = need("playwright-core"); } catch (_) { pw = need("playwright"); }
const www = path.resolve(process.argv[2] || "ios-app/www"), shots = process.argv[3], v = JSON.parse(fs.readFileSync(path.join(www, "live.json"), "utf8")).v;
const TYPE = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json" };
const srv = http.createServer((q, r) => { let p = new URL(q.url, "http://x").pathname; if (!path.extname(p)) p = "/index.html"; const f = path.join(www, path.normalize(p)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(p)] || "application/octet-stream" }); r.end(fs.readFileSync(f)); }).listen(0);
await new Promise((d) => srv.on("listening", d));
const url = `http://localhost:${srv.address().port}/`, b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let bad = 0;
const ok = (name, y, more = "") => { if (!y) bad++; console.log(y ? "✓" : "✗", name, y ? "" : typeof more === "string" ? more : JSON.stringify(more)); };
const start = async ({ first = false, offline = false, width = 390, scheme = "light", fs: size = 0 } = {}) => {
  const c = await b.newContext({ viewport: { width, height: 760 }, hasTouch: true, isMobile: true, colorScheme: scheme, deviceScaleFactor: 2 }), errs = [];
  await c.addInitScript(([first, size]) => {
    window.__live = { ready: [], apply: 0 };
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "time"].map((k) => [k + "TourSeen", 1]));
    if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify({ installSeen: true, installOff: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, ...(size ? { textSize: size } : {}), ...seen }));
    window.Capacitor = { Plugins: { Live: { ready: async (o) => { window.__live.ready.push(o.v); return { first }; }, apply: async () => { window.__live.apply++; }, addListener: (n, f) => { window.__say = (state, percent) => f({ state, percent }); } } } };
  }, [first, size]);
  await c.route((u) => u.hostname !== "localhost", (r) => (offline || new URL(r.request().url()).hostname.endsWith("movietimetw.com") ? r.abort() : r.continue())); // 不碰正式伺服器
  const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url);
  return { p, errs, done: () => c.close() };
};
const ready = (p) => p.waitForFunction(() => window.__live.ready.length, null, { timeout: 18000 }).then(() => p.evaluate(() => window.__live.ready), () => []); // App 等 20 秒
const pic = async (p, n) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(shots, n + ".png") }); } };

await Promise.all([
(async () => { const { p, errs, done } = await start({ first: true });
  ok("打開後回報自己的版本", (await ready(p)).join() === v, await p.evaluate(() => window.__live));
  ok("第一次換上：說一聲", await p.waitForSelector("text=已換成新版", { timeout: 1500 }).then(() => true, () => false));
  await p.waitForSelector(".tabbar", { timeout: 15000 }); await p.waitForTimeout(1500);
  ok("沒有程式錯誤", !errs.length, errs.join(" | "));
  await done(); })(),
(async () => { const { p, done } = await start({ offline: true }); ok("沒有網路時也會回報，不會被誤認成壞掉", (await ready(p)).join() === v); await done(); })(),
... [["390", {}], ["320-dark", { width: 320, scheme: "dark" }], ["320-xl", { width: 320, fs: 1.5 }], ["1024", { width: 1024 }]].map(async ([n, o]) => {
  const { p, errs, done } = await start(o);
  await ready(p); await p.waitForSelector(".tabbar", { timeout: 15000 }); await p.waitForTimeout(800);
  if (o.fs) await p.evaluate((x) => document.documentElement.style.setProperty("--fs", x), o.fs);
  const say = (s, x) => p.evaluate(([s, x]) => window.__say(s, x), [s, x]), has = () => p.evaluate(() => (document.querySelector(".lv") || { textContent: "" }).textContent);
  await say("load", 0); const t0 = await has(); await say("load", 45); await p.waitForTimeout(500);
  ok(`${n}：0.3 秒後才出現進度`, t0 === "" && /正在下載新版45%/.test(await has()), await has());
  // 不蓋到頁籤列、不超出畫面、框裡的字上下留白一樣
  const fit = () => p.evaluate(() => { const l = document.querySelector(".lv"), r = l.getBoundingClientRect(), t = document.querySelector(".tabbar").getBoundingClientRect(), s = l.querySelector("span").getBoundingClientRect(); return { gap: t.top - r.bottom, left: r.left, right: innerWidth - r.right, mid: Math.abs((s.top + s.bottom) / 2 - (r.top + r.bottom) / 2), wide: l.scrollWidth <= l.clientWidth + 1 }; });
  const good = (f) => f.gap >= 4 && f.left >= 8 && f.right >= 8 && f.mid <= 0.6 && f.wide;
  let f = await fit(); ok(`${n}：進度的位置`, good(f), f); await pic(p, n + "-load");
  await say("done", 100); f = await fit(); ok(`${n}：下載好的位置`, /下次打開會換上現在換/.test(await has()) && good(f), { f, t: await has() }); await pic(p, n + "-done");
  await p.locator(".lv button").tap(); ok(`${n}：按「現在換」`, (await p.evaluate(() => window.__live.apply)) === 1 && /正在換成新版/.test(await has())); await pic(p, n + "-go");
  await say("load", 0); await say("load", 60); await say("fail", 0); await p.waitForTimeout(500); ok(`${n}：下載失敗就收起來`, (await has()) === "");
  ok(`${n}：沒有程式錯誤`, !errs.length, errs.join(" | ")); await done();
}),
]);
await b.close(); srv.close(); console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
