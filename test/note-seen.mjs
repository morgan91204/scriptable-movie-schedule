// 通知頁看過了沒，同一個帳號的幾台裝置要一致（推播紀錄存在各台裝置上，看過的時間由伺服器傳）。伺服器是真的程式、資料在記憶體，不上網。
// 用法：先 ./build.sh，再 node test/note-seen.mjs [截圖資料夾]
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs"; import http from "node:http"; import crypto from "node:crypto";
import { PushHub, handleSocial } from "../web/push.js";
const { chromium } = createRequire(import.meta.url)("playwright"), out = process.argv[2] || "";
let bad = 0;
const eq = (n, g, w) => { const ok = JSON.stringify(g) === JSON.stringify(w); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : `\n    得到 ${JSON.stringify(g)}\n    應該 ${JSON.stringify(w)}`)); };
const db = new DatabaseSync(":memory:"), kv = new Map(), sha = (s) => crypto.createHash("sha256").update(s).digest("hex"), T = "0".repeat(64);
const storage = {
  sql: { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } },
  get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, structuredClone(kv.get(x))])) : structuredClone(kv.get(k))),
  put: async (k, v) => void (typeof k === "object" ? Object.entries(k).forEach(([x, y]) => kv.set(x, y)) : kv.set(k, structuredClone(v))),
  delete: async (k) => (Array.isArray(k) ? k : [k]).forEach((x) => kv.delete(x)), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {},
  list: async ({ prefix = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix))),
};
// 正式站現在的資料表沒有 dev 這一欄：先建舊的，確認會自己補上、舊資料還在
db.exec('CREATE TABLE activity_seen ("to" TEXT PRIMARY KEY, at INTEGER NOT NULL)'); db.exec("INSERT INTO activity_seen VALUES ('me', 5)");
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, {}), env = { PUSH: { idFromName: () => "hub", get: () => hub } };
kv.set("t:" + sha(T), { uid: "me", at: 1 });
const soc = async (op, body = {}) => (await handleSocial(new Request("https://x.invalid/api/social/" + op, { method: "POST", body: JSON.stringify({ token: T, ...body }) }), env, "/api/social/" + op)).json();
eq("還沒有裝置看過推播：不帶時間", (await soc("me")).dev, undefined);
eq("舊資料表補上欄位，原本的時間還在", { ...db.prepare("SELECT * FROM activity_seen").get() }, { to: "me", at: 5, dev: 0 });
await soc("activity"); eq("舊版 App（沒說有沒有開通知）打開通知頁：不影響推播", (await soc("me")).dev, undefined);

const srv = http.createServer((q, r) => { const f = "web/public" + (q.url.split("?")[0].replace(/^\/$/, "/index.html")); try { r.setHeader("content-type", f.endsWith("html") ? "text/html" : f.endsWith("js") ? "text/javascript" : "application/octet-stream"); r.end(f.endsWith("/app.js") ? fs.readFileSync(f, "utf8").replace("async syncStart(){", "async syncStart(){globalThis.__app=this;") : fs.readFileSync(f)); } catch (_) { r.statusCode = 404; r.end(); } }).listen(0);
const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), D = Date.now();
const note = (title, ago) => ({ title, body: "已經可以查場次。", at: D - ago, tag: "fav:" + title, url: "/" });
const old = [note("《甲》開放場次了", 5 * 864e5), note("《乙》開放場次了", 6e5)];
const TOUR = Object.fromEntries(["badge", "watch", "pick", "pickNow", "box", "card", "fav", "stream", "fest", "invite", "less", "log", "meetFilm", "meet", "month", "people", "record", "text", "time"].map((k) => [k + "TourSeen", 1]));
const device = async (push, scheme = "light") => {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, colorScheme: scheme, ...(push ? { hasTouch: true, isMobile: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15" } : {}) });
  const L = { list: [...old], errs: [] };
  await c.addInitScript(([push, T, TOUR, tok, first]) => {
    window.__API_BASE = "https://movietimetw.com";
    if (!localStorage.getItem("movie-schedule:settings")) localStorage.setItem("movie-schedule:settings", JSON.stringify({ ...TOUR, installSeen: true, installOff: true, firstRunAsked: true, seenLog: "9999", railIntro: 1, notifyAsked: 1, noticeSeen: first, testAsk: { n: 2, at: Date.now(), done: true } }));
    localStorage.setItem("ms:sync-token", T);
    if (!push) return;
    localStorage.setItem("ms:push-on", "1"); localStorage.setItem("ms:apns-token", tok);
    const on = {};
    window.Capacitor = { getPlatform: () => "ios", Plugins: { PushNotifications: { addListener: (n, f) => { on[n] = f; }, checkPermissions: async () => ({ receive: "granted" }), register: async () => { setTimeout(() => on.registration({ value: tok }), 20); }, getDeliveredNotifications: async () => ({ notifications: [] }), removeAllDeliveredNotifications: async () => {} } } };
  }, [push, T, TOUR, "ab".repeat(32), D - 6 * 864e5]);
  await c.route((u) => u.hostname !== "localhost" || u.pathname.startsWith("/api/"), async (r) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, u = new URL(r.request().url()), body = r.request().postData() || "{}";
    if (r.request().method() === "OPTIONS") return r.fulfill({ headers });
    if (/^\/api\/social\/(me|activity)$/.test(u.pathname)) { if (u.pathname.endsWith("activity")) asks++; const x = await handleSocial(new Request(u.href, { method: "POST", body }), env, u.pathname); return r.fulfill({ status: x.status, headers, contentType: "application/json", body: await x.text() }).catch(() => {}); }
    if (u.pathname === "/api/push/log") return r.fulfill({ headers, json: { ok: true, list: L.list.filter((n) => n.at > (JSON.parse(body).got || 0)) } });
    return u.pathname.startsWith("/api/") ? r.fulfill({ headers, json: { ok: true, list: [], notes: [], map: {}, tops: {} } }) : r.abort();
  });
  const p = (L.p = await c.newPage()); p.on("pageerror", (e) => L.errs.push(e.message));
  L.open = async () => { await p.goto(url); await p.waitForFunction(() => window.__openPush); await p.locator('.bell[aria-label^="通知"]').first().waitFor(); await p.waitForTimeout(1500); };
  L.bell = () => p.locator('.bell[aria-label^="通知"] .bell-n').first().evaluate((e) => (e.classList.contains("off") ? 0 : Number(e.textContent)));
  L.look = async () => { await p.locator('.bell[aria-label^="通知"]').first().click(); await p.getByText("通知設定", { exact: true }).first().waitFor({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(300); return L.fresh(); };
  L.fresh = () => p.locator(".ac.fresh .ac-text b").allInnerTexts();
  await L.open(); return L;
};
let asks = 0; // 通知頁問伺服器幾次
const [A, B, C] = await Promise.all([device(true), device(true, "dark"), device(false)]);
eq("兩台開了通知的都有 2 則沒看過", [await A.bell(), await B.bell()], [2, 2]);
await C.look(); eq("沒開通知的裝置真的打開過", asks, 1); await B.open();
eq("在沒開通知的裝置打開通知頁：別台的不算看過（那台看不到推播）", await B.bell(), 2);
eq("在這台打開：兩則是新的", (await A.look()).sort(), old.map((n) => n.title).sort());
const n0 = asks; await A.p.evaluate(() => window.__app.ui.refresh()); await A.p.waitForTimeout(800); eq("真的重畫、又問了一次伺服器", asks > n0, true);
eq("看的時候畫面重畫：還是標新的", (await A.fresh()).length, 2);
await B.open(); eq("另一台再打開：鈴鐺沒有數字", await B.bell(), 0);
eq("另一台的通知頁：沒有新的，紀錄都在", [await B.look(), await B.p.locator(".ac-text", { hasText: "開放場次了" }).count()], [[], 2]);
if (out) { fs.mkdirSync(out, { recursive: true }); await A.p.screenshot({ path: out + "/a.png" }); await B.p.screenshot({ path: out + "/b.png" }); }
// 看過之後才來的新通知：另一台照樣算新的
B.list.push({ ...note("《丙》開放場次了", 0), at: Date.now() + 1000 }); await B.p.waitForTimeout(1100); await B.p.evaluate(() => localStorage.removeItem("ms:push-log-at")); await B.open();
eq("之後才收到的：照樣是沒看過的", [await B.bell(), await B.look()], [1, ["《丙》開放場次了"]]);
eq("沒有程式錯誤", [A.errs, B.errs, C.errs], [[], [], []]);
await b.close(); srv.close(); console.log(bad ? `\n${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
