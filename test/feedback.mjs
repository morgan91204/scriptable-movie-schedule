// 意見回饋附上的系統版本：判斷、改選時先問、送出的內容、伺服器收下的樣子。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/feedback.mjs [網址] [截圖資料夾]
import { buildSync } from "esbuild"; import { DatabaseSync } from "node:sqlite"; import os from "node:os"; import path from "node:path"; import fs from "node:fs"; import { createRequire } from "node:module";
import { PushHub } from "../web/push.js";
const src = new URL("../src", import.meta.url).pathname, out = path.join(os.tmpdir(), `fb-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: src, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { IS_WEB: "true", APP_VERSION: '"t"', RETIRED: "false" } });
const { osDetect, osMatch, osLabel, OS_CHOICES } = await import(out); fs.unlinkSync(out);
let bad = 0; const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };
const IP = (v, tail) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${v} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${tail}`, SAF = (v) => `Version/${v} Mobile/15E148 Safari/604.1`;
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) ", AND = (v) => `Mozilla/5.0 (Linux; Android ${v}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36`;
eq("iPhone App：照系統給的", osDetect({ ua: IP("18_7", "Mobile/15E148"), native: "26.1.1", new26: true }), "iOS 26.1");
eq("舊的 App、主畫面版：不抄假的 18.7", osDetect({ ua: IP("18_7", "Mobile/15E148"), new26: true }), "iOS 26+");
eq("Safari 26：看 Version", osDetect({ ua: IP("18_6", SAF("26.2")), new26: true }), "iOS 26.2");
eq("真的 iOS 18.6、17", [osDetect({ ua: IP("18_6", SAF("18.6")) }), osDetect({ ua: IP("17_5", "Mobile/15E148") })], ["iOS 18.6", "iOS 17.5"]);
eq("iPad 自稱 Mac", [osDetect({ ua: MAC + "Version/18.3 Safari/605.1.15", touch: true }), osDetect({ ua: MAC, touch: true, native: "26.0" })], ["iPadOS 18.3", "iPadOS 26.0"]);
eq("Android：Chrome 的 10; K 不是真的", [osDetect({ ua: AND("10; K"), chP: "Android", chV: "16.0.0" }), osDetect({ ua: AND("10; K") }), osDetect({ ua: AND("14; Pixel 8") })], ["Android 16", "Android", "Android 14"]);
eq("電腦", [osDetect({ ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", chP: "Windows", chV: "15.0.0" }), osDetect({ ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", chP: "Windows", chV: "10.0.0" }), osDetect({ ua: "Mozilla/5.0 (Windows NT 10.0)" }), osDetect({ ua: MAC, chP: "macOS", chV: "15.1.0" }), osDetect({ ua: MAC })], ["Windows 11", "Windows 10", "Windows", "macOS 15.1", "macOS"]);
eq("對得起來的不問", [osMatch("iOS 26", "iOS 26.1"), osMatch("iOS 27", "iOS 26+"), osMatch("Android 15", "Android"), osMatch("", "iOS 26.1"), osMatch("iOS 26", "")], [true, true, true, true, true]);
eq("對不起來的要問", [osMatch("iOS 18", "iOS 26.1"), osMatch("iOS 18", "iOS 26+"), osMatch("iPadOS 26", "iOS 26.1"), osMatch("Android 16", "iOS 26.1")], [false, false, false, false]);
eq("畫面上的寫法", [osLabel("iOS 26+"), osLabel(""), osLabel("Android 16")], ["iOS 26 以上", "沒有附上", "Android 16"]);
// 伺服器
const kv = new Map(), db = new DatabaseSync(":memory:");
const sql = { exec: (q, ...a) => { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; } };
const hub = new PushHub({ storage: { sql, get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, kv.get(x)])) : structuredClone(kv.get(k))), put: async (k, v) => { if (typeof k === "object") for (const x in k) kv.set(x, structuredClone(k[x])); else kv.set(k, structuredClone(v)); }, list: async (o) => new Map([...kv].filter(([k]) => k.startsWith(o.prefix))) }, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, {});
hub.adminPush = async () => 0;
const send = async (more) => { await hub.feedback("/feedback/send", { d: "a".repeat(32), cat: "bug", text: "測試一下這個", plat: "ios-app", ver: "1", ...more }); return [...kv].filter(([k]) => k.startsWith("f:")).pop()[1]; };
eq("伺服器收下，怪字拿掉、有長度上限", [(await send({ os: "iOS 26+" })).os, (await send({ os: "<b>" + "9".repeat(60) })).os.length, "os" in (await send({}))], ["iOS 26+", 20, false]);
eq("管理員清單帶得出來", (await (await hub.adminFeedback({ op: "list" })).json()).list.map((f) => f.os).sort()[2] !== undefined, true);
// 畫面
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", shots = process.argv[3] || "", b = await chromium.launch();
for (const [w, h, dark] of [[390, 844, 0], [320, 640, 1], [1024, 800, 0]]) {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: w, height: h }, colorScheme: dark ? "dark" : "light", userAgent: IP("18_7", "Mobile/15E148") }), sent = [];
  await c.addInitScript(() => {
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "month", "people", "record", "text", "time", "os", "fbr"].map((k) => [k + "TourSeen", 1]));
    if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
    window.__API_BASE = "https://movietimetw.com"; window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: { Live: { os: async () => ({ v: "26.1" }), ready: async () => ({}), addListener() {} } } };
  });
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
  await c.route((x) => x.hostname !== "localhost" || x.pathname.startsWith("/api/"), (r) => { const p = new URL(r.request().url()).pathname; if (p.endsWith("/feedback/send")) sent.push(JSON.parse(r.request().postData())); return p.includes("/api/feedback/") ? r.fulfill({ headers: cors, json: { ok: true, list: [] } }) : r.abort(); });
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  const row = () => p.locator(".fb-os b").innerText(), T = 500, shot = (n) => (shots ? p.screenshot({ path: `${shots}/${n}-${w}.png` }) : 0), cell = (t) => p.locator(".sh .fs-c", { hasText: new RegExp(`^${t}$`) });
  await p.goto(url + "?tab=feedback"); await p.waitForSelector(".fb-os"); await p.waitForTimeout(T);
  eq(`${w}：自動帶入`, await row(), "iOS 26.1"); await shot("fb-1");
  await p.locator("#root textarea").fill("寫到一半的內容"); await p.locator(".fb-cats button").first().click(); await p.waitForTimeout(T);
  await p.locator(".fb-os").click(); await p.waitForTimeout(T); await shot("fb-2");
  await cell("Android 15").click(); await p.waitForTimeout(T); await shot("fb-3");
  eq(`${w}：不是這台的先問`, [await p.locator(".dlg").count(), await row()], [1, "iOS 26.1"]);
  await p.locator(".dlg button", { hasText: "先不要" }).click(); await p.waitForTimeout(T); eq(`${w}：先不要 → 不改`, [await p.locator(".dlg").count(), await row()], [0, "iOS 26.1"]);
  await p.locator(".fb-os").click(); await p.waitForTimeout(T); await cell("Android 15").click(); await p.waitForTimeout(T); await p.locator(".dlg button", { hasText: "確定要改" }).click(); await p.waitForTimeout(T);
  eq(`${w}：確定 → 改了，寫的字還在`, [await row(), await p.locator("#root textarea").inputValue()], ["Android 15", "寫到一半的內容"]);
  await p.locator("#root .nt-form > .btn").click(); await p.waitForTimeout(T); eq(`${w}：送出帶著選的版本`, sent.map((x) => x.os), ["Android 15"]); eq(`${w}：送出後回到自動帶入`, await row(), "iOS 26.1");
  await p.locator(".fb-os").click(); await p.waitForTimeout(T); await p.locator(".fb-osw .item").click(); await p.waitForTimeout(T); await p.locator(".sh .sh-grab").click(); await p.waitForTimeout(T);
  eq(`${w}：關掉自動帶入`, await row(), "沒有附上"); await p.reload(); await p.waitForSelector(".fb-os"); await p.waitForTimeout(T); eq(`${w}：重開還是關著`, await row(), "沒有附上");
  eq(`${w}：沒有程式錯誤、沒有橫向捲動`, [errs, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)], [[], false]); await c.close();
}
await b.close(); console.log(bad ? `✗ ${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
