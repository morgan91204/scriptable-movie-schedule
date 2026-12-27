// 通知頁的紀錄：沒打開 App 時收到的不能漏、時間要是送出的時間（iPhone 由伺服器補齊、Android 由原生那一端補）。不上網，Apple 是假的。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/note-log.mjs [網址]
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import { PushHub } from "../web/push.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    要是 ${JSON.stringify(want)}`)); };
// ── 伺服器 ──
const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
const env = { APNS_KEY_P8: privateKey.export({ type: "pkcs8", format: "pem" }), APNS_KEY_ID: "K", APNS_TEAM_ID: "T", PUSH_ANY_HOUR: "1" };
const real = Date.now; let shift = 0; Date.now = () => real() + shift;
let sent = [], status = 200;
globalThis.fetch = async (u, o = {}) => { sent.push(JSON.parse(o.body)); return new Response("{}", { status }); };
const db = new DatabaseSync(":memory:"), kv = new Map();
const storage = {
  sql: { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } },
  get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k), getAlarm: async () => null, setAlarm: async () => {},
  list: async ({ prefix, limit = 1000, startAfter = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix) && k > startAfter).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, limit)),
};
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, env);
const call = async (p, b) => (await hub.fetch(new Request("https://x.invalid" + p, { method: "POST", body: JSON.stringify(b) }))).json();
const TOK = "ab".repeat(32), AT = "https://api.push.apple.com/3/device/" + TOK, H = 3600e3;
await call("/subscribe", { subscription: { endpoint: AT, keys: {} }, prefs: { admin: true, reply: true } });
const id = [...kv.keys()].find((k) => k.startsWith("s:")), sub = { ...kv.get(id), u: "me" };
kv.set(id, sub); kv.set("pu:me", [id]);
const push = (ago, note, kind = "admin") => { shift = -ago; return hub.socialPush("me", kind, { url: "/?tab=admin", ...note }).finally(() => { shift = 0; }); };
const up = { title: "有人換了大頭貼", body: "到 管理員專區 看看。", tag: "admin:upload" };
await push(6 * H + 2000, up); await push(6 * H + 1000, up); await push(6 * H, up);
await push(5 * H, { title: "有人回覆你", body: "x", tag: "reply:a" }, "reply");
const l1 = (await call("/log", { endpoint: AT, got: 0 })).list;
eq("同一種連續三則都在；社群的不另外存", l1.map((n) => n.tag), ["admin:upload", "admin:upload", "admin:upload"]);
eq("通知帶的時間跟紀錄的一樣", sent.slice(0, 3).map((x) => x.at), l1.map((n) => n.at));
eq("別台的位址拿不到", (await call("/log", { endpoint: "https://api.push.apple.com/3/device/" + "cd".repeat(32), got: 0 })).list, []);
status = 500; await push(0, up); status = 200;
eq("沒送出去的不記", kv.get("nl:" + id.slice(2)).length, 3);
kv.set("pq:" + id, [{ title: "甲回覆你", tag: "reply:a" }, { title: "公告", tag: "news" }]); await hub.flushSocial();
eq("合併的混了公告：通知頁列得出來", sent.at(-1).tag, "digest");
kv.set("pq:" + id, [{ title: "甲回覆你", tag: "reply:a" }, { title: "乙回覆你", tag: "reply:b" }]); await hub.flushSocial();
eq("合併的全是社群：照舊", sent.at(-1).tag, "social:digest");
const all = (await call("/log", { endpoint: AT, got: 0 })).list, web = [...all];
eq("拿到的下次就刪掉", [(await call("/log", { endpoint: AT, got: all[1].at })).list.length, kv.get("nl:" + id.slice(2)).length], [all.length - 2, all.length - 2]);
shift = 31 * 24 * H; await hub.noteSweep(); shift = 0;
eq("滿 30 天的刪掉", kv.has("nl:" + id.slice(2)), false);
for (let i = 0; i < 60; i++) await push(0, up);
eq("最多 50 則", kv.get("nl:" + id.slice(2)).length, 50);
await call("/unsubscribe", { endpoint: AT });
eq("關掉通知：一起刪", kv.has("nl:" + id.slice(2)), false);
// ── App（假的原生外掛）──
Date.now = real;
const b = await chromium.launch();
const app = async (droid, got) => {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: droid ? "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36" : "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15" });
  await c.addInitScript(([droid, got, tok]) => {
    window.__API_BASE = "https://movietimetw.com";
    const seen = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
    localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...seen, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, testAsk: { n: 2, at: Date.now(), done: true } }));
    localStorage.setItem("ms:push-on", "1"); localStorage.setItem("ms:apns-token", tok);
    let left = got; const on = {}; window.__on = on;
    window.Capacitor = { getPlatform: () => (droid ? "android" : "ios"), Plugins: { PushNotifications: {
      addListener: (n, f) => { on[n] = f; }, checkPermissions: async () => ({ receive: "granted" }), register: async () => { setTimeout(() => on.registration({ value: tok }), 20); },
      getDeliveredNotifications: async () => ({ notifications: left }), removeAllDeliveredNotifications: async () => { left = []; } } } };
  }, [droid, got, droid ? "T".repeat(142) : TOK]);
  const asks = [];
  await c.route((u) => u.hostname !== "localhost" || u.pathname.startsWith("/api/"), (r) => {
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (r.request().url().includes("/api/push/log")) { const q = JSON.parse(r.request().postData() || "{}"); asks.push(q.got); return r.fulfill({ headers: cors, json: { ok: true, list: web.filter((n) => n.at > (q.got || 0)) } }); }
    return /\/api\//.test(r.request().url()) ? r.fulfill({ headers: cors, json: { ok: true, list: [], notes: [], map: {}, tops: {} } }) : r.abort();
  });
  const p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url); await p.waitForFunction(() => window.__openPush); await p.waitForTimeout(1500);
  return { p, asks, errs, rows: async () => (await p.evaluate(() => window.__push.log(true))).map((n) => [n.title, n.at]), close: () => c.close() };
};
const want = [...web].reverse().map((n) => [n.title, n.at]);
{ // 通知中心只剩同一種的最後一則，而且那一則帶著時間
  const last = web[2], a = await app(false, [{ id: "admin:upload", title: last.title, body: last.body, data: { tag: last.tag, url: last.url, at: last.at } }]);
  eq("iPhone：每一則都有、時間是送出的時間、不重複", await a.rows(), want);
  await a.p.evaluate((n) => window.__on.pushNotificationActionPerformed({ notification: { id: "x", title: n.title, body: n.body, data: { tag: n.tag, url: "/?tab=home", at: n.at } } }), last);
  await a.p.waitForTimeout(300);
  eq("iPhone：點了通知也不會多一則", await a.rows(), want);
  eq("iPhone：第二次只問新的", a.asks.at(-1), web.at(-1).at);
  await a.p.evaluate(() => window.__push.clearLog());
  eq("iPhone：清除之後不會又跑回來", await a.rows(), []);
  eq("iPhone：沒有程式錯誤", a.errs, []);
  await a.close();
}
{ // 舊版先用打開的時間記過同一則（沒帶 at），換新版後第一次補齊
  const n = web[2], a = await app(false, []);
  await a.p.evaluate(async (n) => { await window.__push.clearLog(); localStorage.removeItem("ms:push-log-at"); for (const x of [n, { title: "更早的", body: "", tag: "week:1", url: "/" }]) window.__on.pushNotificationReceived({ id: "x", title: x.title, body: x.body, data: { tag: x.tag, url: x.url } }); await new Promise((r) => setTimeout(r, 300)); }, n);
  const got = await a.rows();
  eq("iPhone：舊版記錯時間的那一則換掉，其他的留著", [got[0][0], got.slice(1)], ["更早的", want]);
  await a.close();
}
{
  const a = await app(false, []);
  await a.p.evaluate(() => window.__openPush("/?tab=activity", "social:digest"));
  await a.p.locator(".ac-text", { hasText: "有人換了大頭貼" }).nth(2).waitFor({ timeout: 8000 }).catch(() => {});
  const t = await a.p.locator(".ac-text", { hasText: "有人換了大頭貼" }).allInnerTexts();
  eq("iPhone 通知頁：三則都寫 6 小時", t.map((x) => /・6 小時/.test(x)), [true, true, true]);
  await a.close();
}
{
  const kept = web.map((n) => ({ title: n.title, body: n.body, at: n.at, data: { tag: n.tag, url: n.url } })), a = await app(true, kept);
  eq("Android：內容一樣的三則都在、時間正確", await a.rows(), want);
  eq("Android：不問伺服器", a.asks, []);
  await a.close();
}
{
  const n = web[0], a = await app(true, []);
  await a.p.evaluate((n) => { window.Capacitor.Plugins.PushNotifications.getDeliveredNotifications = async () => ({ notifications: [{ title: n.title, body: n.body, at: n.at, data: { tag: n.tag, url: n.url } }] }); return window.__on.pushNotificationActionPerformed({ notification: { title: n.title, body: n.body, data: { tag: n.tag, url: "/?tab=home" } } }); }, n);
  await a.p.waitForTimeout(500);
  eq("Android：點通知進來，時間是收到的、不多一則", await a.rows(), [[n.title, n.at]]);
  await a.close();
}
await b.close(); console.log(bad ? `\n${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
