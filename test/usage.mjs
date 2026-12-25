// 用量統計：平台、App 版本、登入方式的統計，和用量提醒的文字（不上網，用記憶體裡的 SQLite 跑伺服器的 push.js）。執行：node test/usage.mjs
import { DatabaseSync } from "node:sqlite";
import { PushHub, usageAlertPlan } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };

const db = new DatabaseSync(":memory:");
const sql = { databaseSize: 1, exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
const kv = new Map();
const storage = {
  sql, get: async (k) => kv.get(k), put: async (k, v) => { if (typeof k === "object") for (const [a, b] of Object.entries(k)) kv.set(a, b); else kv.set(k, v); }, delete: async (k) => { for (const x of [].concat(k)) kv.delete(x); },
  list: async ({ prefix = "", startAfter = "", limit = 1000 } = {}) => new Map([...kv].filter(([k]) => k.startsWith(prefix) && k > startAfter).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, limit)),
};
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, {});
await new Promise((r) => setTimeout(r, 20));
const D = (n) => "AAAAAAAAAAA" + n, today = new Date().toISOString().slice(0, 10), yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10);

await hub.useEvent({ es: ["os-app", "v:s:0.1.0(131)"] }, D(1));
await hub.useEvent({ es: ["os-app", "v:s:0.1.0(131)"] }, D(1)); // 同一台重複送
await hub.useEvent({ es: ["os-app", "v:s:0.1.0(124)"] }, D(2));
await hub.useEvent({ es: ["og-app", "v:g:1.0.9"] }, D(3));
await hub.useEvent({ es: ["oi-web", "v:p:1.0", "v:s:<b>", "v:s:1:2", "亂寫"] }, D(4)); // 不認得的版本不收
const pick = (n) => Object.fromEntries(Object.entries(n).filter(([k]) => /^ver-|^ev-o.*-d$/.test(k)).sort());
const want = { "ev-og-app-d": 1, "ev-oi-web-d": 1, "ev-os-app-d": 2, "ver-g-1.0.9": 1, "ver-s-0.1.0(124)": 1, "ver-s-0.1.0(131)": 1 };
let r = await hub.usageRead();
eq("今天：iPhone App、Android App、瀏覽器分開，版本一台只算一次", pick(r.days[0].n), want);
await hub.useEvent({ es: ["v:s:0.1.0(190)", "w:s:2026.12.25-1131"] }, D(6)); await hub.useEvent({ es: ["w:s:2026.12.25-1131"] }, D(7)); await hub.useEvent({ es: ["w:s:2026.12.25-1131", "w:p:2026.12.25-1131", "w:s:1.0"] }, D(7));
r = await hub.usageRead();
eq("網頁程式的版本：跟 App 版本一起送、一台算一次、亂寫的不收", Object.entries(r.days[0].n).filter(([k]) => /^web-|190/.test(k)).sort(), [["ver-s-0.1.0(190)", 1], ["web-s-2026.12.25-1131", 2]]);
sql.exec("DELETE FROM usage_ids WHERE id LIKE 'w:%' OR id LIKE '%(190)%'"); r = await hub.usageRead();
eq("只送版本也收得到、沒有代號就不記", [await hub.useEvent({ es: ["v:g:1.0.9"] }, D(3)), await hub.useEvent({ e: "v:g:9.9" }, "")], [{ ok: true }, { ok: true }]);
eq("版本的紀錄不算進裝置數、帳號數", [r.days[0].devices, r.days[0].accounts], [0, 0]);
sql.exec("UPDATE usage_ids SET day = ?", yest); sql.exec("UPDATE usage SET day = ?", yest);
hub.usageAdd({ n: { shell: 5, preflight: 7, "ff-atm": 2 }, ids: [D(1)] });
r = await hub.usageRead();
eq("過了一天：只留數字", pick(r.days.find((d) => d.day === yest).n), want);
eq("過了一天：代號刪掉", db.prepare("SELECT COUNT(*) AS c FROM usage_ids WHERE day < ?").get(today).c, 0);
eq("App 的請求、先問的那一次、哪個網站抓不到", ["shell", "preflight", "ff-atm"].map((k) => r.days[0].n[k]), [5, 7, 2]);
for (let i = 0; i < 50; i++) await hub.useEvent({ es: [`v:s:9.${i}`] }, D(5));
eq("一天最多記 30 種版本", Object.keys((await hub.usageRead()).days[0].n).filter((k) => k.startsWith("ver-")).length, 30);

for (const u of ["g1", "g2", "a1", "ab"]) kv.set("u:" + u, { data: {} });
kv.set("lm:a1", { main: "apple", alt: "" }); kv.set("lm:ab", { main: "apple", alt: "x" }); kv.set("lm:gone", { main: "apple", alt: "" });
const t = await hub.usageTotals();
eq("登入方式：全部、只用 Apple、兩種都連結", [t.accounts, t.apple, t.both], [4, 1, 1]);
eq("帳號明細：每個帳號用哪種登入", (await hub.usageDetail()).accounts.map((a) => [a.id, a.way]).sort(), [["a1", "apple"], ["ab", "both"], ["g1", "google"], ["g2", "google"]]);
kv.set("s:1", { endpoint: "https://api.push.apple.com/3/device/aa" }); kv.set("s:2", { endpoint: "https://web.push.apple.com/x" }); kv.set("s:3", { endpoint: "https://fcm.googleapis.com/x" });
eq("通知裝置：iPhone App 和網頁版分開", (await hub.usageDetail()).subs.map((x) => x.plat).sort(), ["apple", "google", "ios"]);

eq("總數也分得出是哪一種裝置", (await hub.usageTotals()).subsBy, { ios: 1, android: 0, apple: 1, google: 1, other: 0 });
// 伺服器收的功能事件，用量頁都要有一組放得下（漏了就看不到）
const { readFileSync } = await import("node:fs");
const evs = JSON.parse(readFileSync("web/push.js", "utf8").match(/const USE_EVENTS = (\[.*?\]);/)[1]).filter((e) => !/^(o[sgiap]-|lsfull-|fav[cmpi]$)/.test(e));
const main = readFileSync("src/main.tsx", "utf8"), shown = main.slice(main.indexOf("const USE_GROUPS"), main.indexOf("const USE_ACTS"));
eq("每個功能事件用量頁都列得出來", evs.filter((e) => !shown.includes(`["${e}", `)), []);

// 累計：滿 60 天的那幾天刪掉之前先加進 usage_old，次數不會變少；台數不累計
sql.exec("INSERT INTO usage (day, cat, n) VALUES ('2020-01-01', 'ev-ivshare', 5), ('2020-01-01', 'ev-ivshare-d', 3), ('2020-01-02', 'ev-ivshare', 2), ('2020-01-02', 'act-vote', 4), ('2020-01-02', 'fetch', 9)");
await hub.useEvent({ e: "ivshare" }, D(1)); await hub.useEvent({ e: "ivcopy" }, D(1));
const allOf = async () => { const a = (await hub.usageRead()).all; return [a["ev-ivshare"], a["ev-ivcopy"], a["act-vote"], a.fetch, a["ev-ivshare-d"], a["ev-os-app"]]; };
eq("累計次數", await allOf(), [8, 1, 4, undefined, undefined, undefined]);
hub.usageAdd({ n: {} }); hub.usageAdd({ n: {} });
eq("舊的刪掉後累計不變、不重複加", [db.prepare("SELECT COUNT(*) AS c FROM usage WHERE day < '2021'").get().c, ...(await allOf())], [0, 8, 1, 4, undefined, undefined, undefined]);

// 邀請、徽章、各種紀錄：照資料庫現在的內容算
const empty = (await hub.usageRead()).grow;
eq("什麼都沒有時全部是 0", [empty.invite.n, empty.invite.top, empty.badge.any, empty.badge.got, empty.rec.gift], [0, [], 0, { first: 0, moon: 0, night: 0 }, [0, 0]]);
const usr = (uid, name, o = {}) => sql.exec("INSERT INTO users (uid, name, at, bn, ng, mem, bd) VALUES (?, ?, 1, ?, ?, ?, ?)", uid, name, o.bn || 0, o.ng || 0, o.mem || 0, o.bd || "");
usr("p1", "小美", { bn: 6, mem: 5 }); usr("p2", "阿哲", { bn: 1, bd: "off" }); usr("p3", "小安", { ng: 9 }); usr("p4", "大寶"); usr("p5", "阿月");
const inv = (who, uid, by, ago) => sql.exec("INSERT INTO invites (who, uid, by, at) VALUES (?, ?, ?, ?)", who, uid, by, Date.now() - ago * 864e5);
inv("w1", "p2", "p1", 0); inv("w2", "p3", "p1", 0); inv("w3", "p4", "p1", 40); inv("w4", "p5", "p2", 1); inv("w5", "", "", 3); // w5：兩邊都刪了帳號，人數照算
sql.exec("INSERT INTO month_got (uid, m, th, f, at) VALUES ('p5', '2027-01', 'start', '[]', 1), ('p1', '2027-01', 'start', '[]', 1)");
sql.exec("INSERT INTO entries (uid, k, seen, tm, at) VALUES ('p2', 'a', '2026-12-01', '23:30', 1), ('p2', 'b', '?', '', 1), ('p1', 'a', '', '', 1)");
sql.exec("INSERT INTO gifts (uid, k, kind, at) VALUES ('p2', 'a', 'poster', 1), ('p2', 'b', 'poster', 1)");
const g = (await hub.usageRead()).grow;
eq("邀請：總數、每天、邀請人、主題色、會員、加入後有記錄的", [g.invite.n, g.invite.days[today], g.invite.days[yest], g.invite.by, g.invite.theme, g.invite.mem, g.invite.use], [5, 2, 1, 2, 1, 1, 1]);
eq("誰邀請最多", g.invite.top.map((x) => [x.name, x.n, x.mem]), [["小美", 3, 1], ["阿哲", 1, undefined]]);
eq("徽章：有的人、不放的、每一枚、每月", g.badge, { any: 4, off: 1, got: { first: 2, moon: 1, night: 1 }, months: [{ id: "m2027-01:start", n: 2 }] });
eq("記了什麼", [g.rec.seen, g.rec.time, g.rec.gift], [[1, 2], [1, 1], [1, 2]]);
for (const t of ["users", "invites", "month_got", "entries", "gifts"]) sql.exec("DELETE FROM " + t);

// 手機 App 第一次打開：新裝的、統計前就裝了的分開；同一台重送不重複算
for (const [e, d] of [["new-s", 1], ["new-s", 1], ["new-s", 2], ["new-g", 3], ["was-s", 4], ["new-x", 5]]) await hub.useEvent({ e }, D(d));
await hub.useEvent({ e: "new-s" }, "");
const tw = (n) => new Date(Date.now() + 8 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
sql.exec("INSERT INTO app_new (day, k, n) VALUES (?, 'new-s', 7)", tw(40));
let at = (await hub.usageRead()).app;
eq("App 新加入：今天、累計（40 天前的也算在累計）", [at.days, at.all, at.group], [{ [tw(0)]: { "new-s": 2, "new-g": 1, "was-s": 1 } }, { "new-s": 9, "new-g": 1, "was-s": 1 }, null]);
const before = (await hub.usageRead()).days[0].devices;
eq("第一次打開的紀錄不算進裝置數", before, 1);
eq("測試群組人數：格式不對的不收", (await hub.testersPut({ n: "x" })).status, 400);
await hub.testersPut({ n: 5, by: { INSTALLED: 3, "<b>": 1 } });
kv.get("testers").days = { [tw(1)]: 3, [tw(0)]: 5 };
at = (await hub.usageRead()).app.group;
eq("測試群組人數：跟前一天比", [at.n, at.was, at.wasDay, at.by], [5, 3, tw(1), { INSTALLED: 3 }]);

const now = Date.parse("2026-12-23T06:00:00Z"), plan = (cf, sent = {}, night = false) => usageAlertPlan(cf, sent, now, night);
const day = (o) => ({ app: 0, ratings: 0, other: 0, dobj: 0, rr: 0, rw: 0, ...o });
const text = (p) => p.notes.map((n) => [n.title, n.body]);
eq("提醒的字", text(plan({ "2026-12-23": day({ rr: 3.1e6 }) })), [["資料庫讀取用了 62%", "310 萬／500 萬列，早上 8 點重算"]]);
eq("兩項超過：最滿的當標題", text(plan({ "2026-12-23": day({ app: 61234, rr: 4.2e6 }) })), [["緊急：資料庫讀取用了 84%", "420 萬／500 萬列，早上 8 點重算；伺服器請求 61%（6.1 萬／10 萬個）"]]);
eq("昨天超過、早上補發", text(plan({ "2026-12-22": day({ rw: 81000 }) })), [["緊急：12/22 資料庫寫入用了 81%", "8.1 萬／10 萬列，今天早上 8 點已經重算"]]);
eq("同一級不重發、夜間不發、沒超過不發", [plan({ "2026-12-23": day({ rr: 3.1e6 }) }, { "2026-12-23": 1 }), plan({ "2026-12-23": day({ rr: 3.1e6 }) }, {}, true), plan({ "2026-12-23": day({ rr: 1e6 }) })].map((p) => p.notes.length), [0, 0, 0]);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
