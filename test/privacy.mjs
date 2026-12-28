// 隱私：刪掉或改成只有自己看得到的貼文不再推播、通知頁不露出有雷的內容、不公開帳號的徽章、揪人看不進備份、刪除帳號刪乾淨。
// 網頁伺服器和評分伺服器都是真的程式，資料庫在記憶體裡，推送服務是假的，不上網。執行：node test/privacy.mjs
import { DatabaseSync } from "node:sqlite";
import { register } from "node:module";
import crypto from "node:crypto";
const stub = "data:text/javascript," + encodeURIComponent("export class DurableObject { constructor(c, e) { this.ctx = c; this.env = e; } } export class WorkerEntrypoint { constructor(c, e) { this.ctx = c; this.env = e; } }");
register("data:text/javascript," + encodeURIComponent(`export const resolve = (s, c, n) => s === "cloudflare:workers" ? { url: ${JSON.stringify(stub)}, shortCircuit: true } : n(s, c);`));
const { Movie, Index, AccountRpc } = await import("../worker/index.js");
const { PushHub } = await import("../web/push.js");
const { social } = await import("../web/social.js");
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const MIN = 60e3, H = 3600e3, RealDate = Date;
let now = RealDate.UTC(2026, 11, 24, 2, 0); // 台灣上午 10 點
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
const sqlOf = () => { const db = new DatabaseSync(":memory:"); return { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; } }; };
// 評分伺服器
const memKv = () => { const m = new Map(); return { get: async (k) => m.get(k), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k), getAlarm: async () => null, setAlarm: async () => {} }; };
const renv = {}, space = (Cls) => { const live = {}; return { live, idFromName: (n) => n, get: (n) => (live[n] ||= new Cls({ storage: { ...memKv(), sql: sqlOf(), transactionSync: (f) => f() }, blockConcurrencyWhile: (f) => f() }, renv)) }; };
renv.MOVIE = space(Movie); renv.INDEX = space(Index);
const RATE = new AccountRpc({}, renv);
// 網頁伺服器
const sql = sqlOf(), kv = new Map(); let alarm = null;
const storage = {
  sql, get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, structuredClone(kv.get(x))])) : structuredClone(kv.get(k))),
  put: async (k, v) => void (typeof k === "object" ? Object.entries(k).forEach(([a, b]) => kv.set(a, structuredClone(b))) : kv.set(k, structuredClone(v))),
  delete: async (k) => (Array.isArray(k) ? k : [k]).forEach((x) => kv.delete(x)), getAlarm: async () => alarm, setAlarm: async (t) => { alarm = t; }, deleteAlarm: async () => { alarm = null; },
  list: async ({ prefix = "", limit = 1000, startAfter = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix) && k > startAfter).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, limit)),
};
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex"), uid = sha, tok = (n) => sha("t" + n), to40 = (n) => uid(n).slice(0, 40);
const sent = [];
globalThis.fetch = async (u, o = {}) => { sent.push(JSON.parse(o.body).aps?.alert); return new Response("{}", { status: 200 }); };
const key = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" });
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, { RATE, ADMIN_EMAILS: "a@b.co", APNS_KEY_P8: key, APNS_KEY_ID: "K", APNS_TEAM_ID: "T" });
const code = { me: "aaaaaaa", 小美: "bbbbbbb", 密友: "ccccccc", 阿哲: "ddddddd", 站長: "eeeeeee" };
const call = async (w, op, b = {}) => { const r = await social(hub, "/social/" + op, { ...(w ? { token: tok(w) } : {}), ...b }); return { st: r.status, ...(await r.json()) }; };
const sync = async (w, p, b = {}) => (await hub.fetch(new Request("https://x" + p, { method: "POST", body: JSON.stringify({ token: tok(w), ...b }) }))).json();
for (const n in code) kv.set("t:" + sha(tok(n)), { uid: uid(n), at: now, ...(n === "站長" ? { adm: "a@b.co" } : {}) });
await call("me", "me");
for (const n in code) sql.exec("INSERT INTO users (uid, name, color, pub, at, bn, code) VALUES (?, ?, 'blue', ?, 1, ?, ?)", uid(n), n, n === "密友" ? 0 : 1, n === "密友" ? 6 : 0, code[n]);
const sub = (w, hex, opt) => hub.fetch(new Request("https://x/subscribe", { method: "POST", body: JSON.stringify({ subscription: { endpoint: "https://api.push.apple.com/3/device/" + hex.repeat(32), keys: {} }, token: tok(w), d: ("dev" + hex).padEnd(18, "A"), prefs: { reply: true, follow: true }, favs: [], ...(opt ? { opt } : {}) }) }));
await sub("me", "aa");
await call("me", "follow", { name: "小美", on: true }); await call("me", "bell", { name: "小美", on: true });
const post = async (w, k, x, more = {}) => { now += MIN; await RATE.vote(k, "u_" + to40(w), 8); const r = await call(w, "note-add", { m: k, title: k + "片", x, ...more }); return Math.max(...r.notes.filter((n) => n.mine && !!n.r === !!more.r).map((n) => n.id)); };
const reply = async (w, k, r, x, more = {}) => { now += MIN; const o = await call(w, "note-reply", { m: k, title: k + "片", r, x, ...more }); return Math.max(...o.notes.filter((n) => n.mine && n.r).map((n) => n.id)); };
const ring = async () => { sent.length = 0; now = Math.max(now, alarm || 0) + 1000; alarm = null; await hub.alarm(); return sent.map((a) => a.title + "｜" + a.body); };
const reset = () => { now += 26 * H; for (const t of ["push_hold", "activity", "write_quota"]) sql.exec("DELETE FROM " + t); for (const k of [...kv.keys()]) if (/^(pn|pq|nl):/.test(k)) kv.delete(k); sent.length = 0; alarm = null; };
const acts = async (w = "me") => (await call(w, "activity")).list;

// ── 等著合併的推播 ──
await post("小美", "甲", "第一則"); let id = await post("小美", "乙", "馬上刪掉的內容");
eq("第一則馬上送、第二則先等", sent.map((a) => a.body), ["第一則"]);
await call("小美", "note-del", { m: "乙", title: "乙片", id });
eq("等的時候刪掉：不送", await ring(), []);
eq("通知頁也沒有了", (await acts()).map((a) => a.k), ["甲"]);
reset(); await post("小美", "丙", "第一則"); await post("小美", "丁", "不給人看的"); await call("小美", "entry", { m: "丁", title: "丁片", priv: true });
eq("等的時候改成只有自己看得到：不送、通知頁拿掉", [await ring(), (await acts()).map((a) => a.k)], [[], ["丙"]]);
reset(); await post("小美", "戊", "第一則"); id = await post("小美", "己", "改之前"); await call("小美", "note-edit", { m: "己", title: "己片", id, x: "改之後", sp: 0 });
eq("等的時候改了內容：送新的", await ring(), ["小美 發了《己片》的貼文｜改之後"]);
reset(); await post("小美", "庚", "第一則"); id = await post("小美", "辛", "兇手是管家"); await call("小美", "note-spoil", { m: "辛", title: "辛片", id, sp: 1 });
eq("等的時候補標有雷：不露出內容", await ring(), ["小美 發了《辛片》的貼文｜（有雷，點進去看）"]);
reset(); await post("小美", "A1", "一"); await post("小美", "A2", "二"); id = await post("小美", "A3", "三"); sql.exec("UPDATE activity SET at = at - 864e5"); await post("小美", "A4", "四"); await call("小美", "note-del", { m: "A3", title: "A3片", id });
eq("好幾則裡刪掉一則：只寫剩下的", await ring(), ["小美 又發了 2 則貼文｜《A2片》、《A4片》"]);
reset(); await post("小美", "B1", "一"); await post("小美", "B2", "取消評分的那部"); await call("小美", "vote", { m: "B2", title: "B2片", s: 0 });
eq("取消評分（貼文跟著沒了）：不送", await ring(), []);
reset(); const mine = await post("me", "壬", "我的貼文"); await reply("小美", "壬", mine, "第一則留言"); id = await reply("阿哲", "壬", mine, "後悔的留言"); await call("阿哲", "note-del", { m: "壬", title: "壬片", id });
eq("留言刪掉：不送、通知頁拿掉", [await ring(), (await acts()).map((a) => a.x)], [[], ["第一則留言"]]);

// ── 夜間、勿擾時段先記著的 ──
reset(); now = RealDate.UTC(2026, 11, 29, 16, 0); // 台灣半夜 12 點
id = await post("小美", "C1", "半夜發的，馬上刪掉"); const pn = () => [...kv.keys()].filter((k) => k.startsWith("pn:")).length;
eq("夜間先記著", [sent.length, pn()], [0, 1]);
await call("小美", "note-del", { m: "C1", title: "C1片", id }); now = RealDate.UTC(2026, 11, 30, 1, 0); await hub.flushSocial();
eq("早上之前刪掉：不送，記著的也清掉", [sent.length, pn()], [0, 0]);
reset(); now = RealDate.UTC(2027, 0, 2, 16, 0); await post("小美", "C2", "半夜發的"); now += 9 * H; await hub.flushSocial();
eq("沒刪的照樣早上送", sent.map((a) => a.title + "｜" + a.body), ["小美 發了《C2片》的貼文｜半夜發的"]);

// ── 有雷的不露出來 ──
reset(); await post("小美", "D1", "兇手是管家", { sp: 1 }); const m2 = await post("me", "D2", "我的貼文"); await reply("阿哲", "D2", m2, "兇手是律師", { sp: 1 }); await post("阿哲", "D3", "@me 兇手是司機", { sp: 1 });
const list = await acts();
eq("通知頁三種都不露出內容", [list.map((a) => a.kind + a.x), /兇手/.test(JSON.stringify(list))], [["mention（有雷，點進去看）", "reply（有雷，點進去看）", "post（有雷，點進去看）"], false]);
eq("還找得到是哪一則", list.map((a) => !!a.note), [true, true, true]);
eq("推播也不露出", /兇手/.test(JSON.stringify(sent)), false);
// ── 匿名的留言 ──
reset(); await call("阿哲", "entry", { m: "D2", title: "D2片", seen: "?", priv: true }); await reply("阿哲", "D2", m2, "匿名的留言");
eq("那一筆只有自己看得到：推播、通知頁都不說是誰", [sent.map((a) => a.title), (await acts()).map((a) => a.who)], [["有人回覆了你在《D2片》的貼文"], [[]]]);

// ── 不公開帳號的徽章 ──
eq("邀請連結：沒登入、沒追蹤的看不到，自己看得到", [(await call("", "invite-who", { code: "ccccccc" })).user.bg, (await call("me", "invite-who", { code: "ccccccc" })).user.bg, (await call("密友", "invite-who", { code: "ccccccc" })).user.bg], [undefined, undefined, "moon"]);
sql.exec("INSERT INTO invites (who, uid, by, at) VALUES ('w', ?, ?, 1)", uid("密友"), uid("me"));
eq("邀請名單：沒追蹤的看不到", (await call("me", "invite")).list.map((u) => [u.name, u.bg]), [["密友", undefined]]);
sql.exec("INSERT INTO follows (a, b, at) VALUES (?, ?, 1)", uid("me"), uid("密友"));
eq("追蹤了就看得到", (await call("me", "invite")).list[0].bg, "moon");

sql.exec("UPDATE users SET bn = 6 WHERE uid = ?", uid("阿哲")); await call("阿哲", "follow", { name: "me", on: true }); await call("密友", "follow", { name: "me", on: true });
const bgOf = async () => Object.fromEntries((await acts()).filter((a) => a.kind === "follow").flatMap((a) => a.who.map((w) => [w.name, w.bg || ""])));
eq("通知頁有徽章；不公開的只有追蹤了才看得到", [await bgOf(), (sql.exec("DELETE FROM follows WHERE a = ? AND b = ?", uid("me"), uid("密友")), await bgOf())], [{ 密友: "moon", 阿哲: "moon" }, { 密友: "", 阿哲: "moon" }]);
await call("阿哲", "follow", { name: "me", on: false });
// ── 揪人看 ──
reset(); const s = now + 864e5, meet = await call("me", "meet-put", { shows: [{ c: "vs-1", d: "2027-01-05", t: "20:00", f: "甲片", v: "", s, e: s + 2 * H }], note: "" });
await call("小美", "meet-ans", { id: meet.id, picks: [0] }); now += MIN; await call("", "meet-ans", { id: meet.id, picks: [0], name: "王小明", d: "devZZZZZZZZZZZZZZZZ" }); await call("me", "meet-pick", { id: meet.id, n: 0 });
sent.length = 0; for (let i = 0; i < 12; i++) { await call("", "meet-unans", { id: meet.id, d: "devZZZZZZZZZZZZZZZZ" }); await call("", "meet-ans", { id: meet.id, picks: [0], name: "王小明", d: "devZZZZZZZZZZZZZZZZ" }); }
eq("同一個人反覆收回再回覆：不再推播，通知清單照樣有他", [sent.length, (await acts()).filter((a) => a.kind === "meet").map((a) => [a.x, a.n])], [0, [["王小明、小美", 2]]]);
const bk = async (table) => (await sync("站長", "/sync/users", { body: { op: "backup", part: "sql", table } })).rows;
await call("阿哲", "follow", { name: "me", on: true });
eq("備份：揪人看的通知不匯出，其他的照舊", [(await bk("activity")).map((r) => r.kind), sql.exec("SELECT COUNT(*) AS c FROM activity WHERE kind LIKE 'meet%'").toArray()[0].c], [["follow"], 2]);

// ── 刪除帳號 ──
const onlyReply = await post("me", "E1", "我的貼文"); const rid = await reply("小美", "E1", onlyReply, "只留過言的片"); await reply("阿哲", "E1", rid, "回小美");
await RATE.noteAdd("E2", "u_" + to40("小美"), "沒評分、片單上也沒有的貼文", 0);
for (let i = 0; i < 90; i++) { const k = "Z" + String(i).padStart(3, "0"); await RATE.noteAdd(k, "u_" + to40("阿哲"), "貼文", 0); await RATE.noteReply(k, "u_" + to40(i === 85 ? "小美" : "me"), "留言" + i, 0, 1); }
await call("小美", "entry", { m: "壞鍵".repeat(200), title: "鍵太長的舊紀錄", seen: "?" });
sql.exec("DELETE FROM write_quota"); await sub("小美", "bb"); const idB = (await storage.get("pu:" + to40("小美")))[0].slice(2);
kv.set("nl:" + idB, [{ at: now, title: "你的意見回饋：已處理", tag: "fb:other" }, { at: now, title: "你有 2 則新通知", tag: "digest" }, { at: now, title: "公告", tag: "news:1" }]);
const dev = "u_" + to40("小美"), left = () => Object.entries(renv.MOVIE.live).filter(([, m]) => m.sql.exec("SELECT 1 FROM notes WHERE dev = ? UNION SELECT 1 FROM votes WHERE dev = ?", dev, dev).toArray().length).map(([k]) => k);
eq("準備：刪除前有東西", left().length > 5, true);
let turns = 0; for (; turns < 20; turns++) if (!(await call("小美", "wipe")).left) break;
await sync("小美", "/sync/wipe");
eq("分數、貼文、留言、代號都沒有了（只留過言的、排在很後面的也是）", [left(), turns < 20], [[], true]);
eq("底下還有別人回覆的留下空殼，別人的都在", (await RATE.notes("E1", "")).notes.map((n) => [n.x, n.del || 0]).sort(), [["", 1], ["回小美", 0], ["我的貼文", 0]]);
eq("找到哪裡的記號清掉", [...kv.keys()].filter((k) => k.startsWith("wn:")), []);
eq("揪的人的通知：不再有他的名字，人數也對", (await acts()).filter((a) => a.kind === "meet").map((a) => [a.x, a.n]), [["王小明", 1]]);
eq("手機還沒拿的通知只留公告", kv.get("nl:" + idB).map((n) => n.title), ["公告"]);
await call("", "meet-unans", { id: meet.id, d: "devZZZZZZZZZZZZZZZZ" });
eq("最後一位也收回：那一筆通知拿掉", (await acts()).filter((a) => a.kind === "meet"), []);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
