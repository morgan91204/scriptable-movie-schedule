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

// ── 分享的特典照片：那部片設成只有自己看得到就不列、不能選用 ──
now += H; sql.exec("DELETE FROM write_quota");
{ const pic = "https://i.ibb.co/abc/p1.jpg", up = (w, m, url) => sql.exec("INSERT INTO uploads (uid, url, del, at, m, share, h, kind) VALUES (?, ?, '', ?, ?, 1, ?, '')", uid(w), url, now, m, url);
  up("小美", "G1", pic); await call("小美", "entry", { m: "G1", title: "G1片", seen: "?" });
  const seen = async (w, m = "G1") => (await call(w, "gift-shared", { m })).list.map((x) => x.name), add = async (w, op = "gift-add", more = {}) => (await call(w, op, { m: "G1", title: "G1片", kind: "card", img: pic, ...more }));
  eq("公開的片：別人看得到照片和暱稱", await seen("阿哲"), ["小美"]);
  const used = await add("阿哲"); eq("可以選用", used.st, 200);
  const plain = await call("me", "gift-add", { m: "G1", title: "G1片", kind: "card" });
  await call("小美", "entry", { m: "G1", title: "G1片", priv: true });
  eq("設成只有自己看得到：別人的清單沒有這張", [await seen("阿哲"), await seen("me")], [[], []]);
  eq("新增、修改都不能再選這張", [(await add("me")).st, (await add("me", "gift-set", { id: plain.gifts[0].id })).st], [400, 400]);
  eq("管理員換圖也一樣", (await call("站長", "gift-admin-img", { id: plain.gifts[0].id, img: pic })).st, 400);
  eq("已經選用的不動，改其他欄位照常", [(await add("阿哲", "gift-set", { id: used.gifts[0].id, name: "改名" })).st, sql.exec("SELECT img, name FROM gifts WHERE id = ?", used.gifts[0].id).toArray()[0]], [200, { img: pic, name: "改名" }]);
  eq("自己的照樣看得到、選得到", [(await call("小美", "gift-shared", { m: "G1" })).own, (await add("小美")).st], [{ [pic]: true }, 200]);
  await call("小美", "entry", { m: "G1", title: "G1片", priv: false });
  eq("改回公開：又出現、又能選", [await seen("me"), (await add("me")).st], [["小美"], 200]);
  sql.exec("UPDATE entries SET k = 'G1b', priv = 1 WHERE uid = ? AND k = 'G1'", uid("小美")); sql.exec("UPDATE gifts SET k = 'G1b' WHERE uid = ? AND k = 'G1'", uid("小美"));
  eq("同名的片分開之後（紀錄搬到新的鍵）照樣不列", await seen("阿哲"), []);
  up("密友", "G2", "https://i.ibb.co/abc/p2.jpg"); eq("不公開帳號照舊寫片友（空的暱稱）", await seen("阿哲", "G2"), [""]);
  sql.exec("DELETE FROM gifts"); sql.exec("DELETE FROM uploads"); }

// ── 把我拿掉：沒標到我的，不管對方是誰、有沒有紀錄，回應都一樣 ──
now += H; sql.exec("DELETE FROM write_quota");
{ const ask = async (name, m) => { const r = await social(hub, "/social/entry-untag", { token: tok("me"), name, m }); return [r.status, await r.text()]; };
  sql.exec("INSERT INTO users (uid, name, color, pub, at, bn, code) VALUES (?, '封鎖我的', 'blue', 1, 1, 0, 'fffffff')", uid("封鎖我的"));
  const row = (w, k, priv = 0, wth = "", more = "") => sql.exec("INSERT INTO entries (uid, k, title, seen, priv, wth, more, at) VALUES (?, ?, ?, '2026-12-01', ?, ?, ?, ?)", uid(w), k, k, priv, wth, more, now);
  row("小美", "H1"); row("密友", "H1"); row("阿哲", "H1", 1); row("封鎖我的", "H1"); row("小美", "H2", 0, uid("阿哲"), JSON.stringify([{ seen: "2026-11-01", wth: uid("阿哲") }]));
  sql.exec("INSERT INTO blocks (a, b, at) VALUES (?, ?, 1)", uid("封鎖我的"), uid("me"));
  const base = await ask("沒有這個人", "H1");
  for (const [n, w] of [["公開", "小美"], ["不公開", "密友"], ["只有自己看得到", "阿哲"], ["已封鎖", "封鎖我的"]]) eq(`${n}：有紀錄、沒紀錄、沒這個人的回應相同`, [await ask(w, "H1"), await ask(w, "沒看過的片")], [base, base]);
  eq("標的是別人：一樣的回應，別人的標記不動", [await ask("小美", "H2"), sql.exec("SELECT wth FROM entries WHERE uid = ? AND k = 'H2'", uid("小美")).toArray()[0].wth], [base, uid("阿哲")]);
  row("小美", "H3", 0, uid("阿哲") + "," + uid("me"), JSON.stringify([{ seen: "2026-11-01", wth: uid("me") }])); const get = () => sql.exec("SELECT wth, more FROM entries WHERE uid = ? AND k = 'H3'", uid("小美")).toArray()[0];
  sql.exec("INSERT INTO activity (\"to\", kind, actor, k, at) VALUES (?, 'tag', ?, 'H3', ?)", to40("me"), uid("小美"), now);
  eq("真的標到我：先拿掉最近那一次，通知一起拿掉", [(await ask("小美", "H3"))[0], get().wth, get().more.includes(uid("me")), sql.exec("SELECT COUNT(*) AS c FROM activity WHERE kind = 'tag'").toArray()[0].c], [200, uid("阿哲"), true, 0]);
  eq("再按一次：拿掉較早那一次", [(await ask("小美", "H3"))[0], get().more.includes(uid("me"))], [200, false]);
  sql.exec("DELETE FROM entries WHERE k IN ('H1', 'H2', 'H3')"); sql.exec("DELETE FROM blocks"); sql.exec("DELETE FROM users WHERE name = '封鎖我的'"); }

// ── 刪除帳號 ──
const onlyReply = await post("me", "E1", "我的貼文"); const rid = await reply("小美", "E1", onlyReply, "只留過言的片"); await reply("阿哲", "E1", rid, "回小美");
await RATE.noteAdd("E2", "u_" + to40("小美"), "沒評分、片單上也沒有的貼文", 0);
for (let i = 0; i < 90; i++) { const k = "Z" + String(i).padStart(3, "0"); await RATE.noteAdd(k, "u_" + to40("阿哲"), "貼文", 0); await RATE.noteReply(k, "u_" + to40(i === 85 ? "小美" : "me"), "留言" + i, 0, 1); }
await call("小美", "entry", { m: "壞鍵".repeat(200), title: "鍵太長的舊紀錄", seen: "?" });
sql.exec("DELETE FROM write_quota"); await sub("小美", "bb"); const idB = (await storage.get("pu:" + to40("小美")))[0].slice(2);
kv.set("nl:" + idB, [{ at: now, title: "你的意見回饋：已處理", tag: "fb:other" }, { at: now, title: "你有 2 則新通知", tag: "digest" }, { at: now, title: "公告", tag: "news:1" }]);
// 意見回饋：登入時送的（兩種登入方式都有）、沒登入時送的、別人送的
const alt = uid("小美的 Apple"), alt40 = alt.slice(0, 40), D = (c) => ("fbdev" + c).padEnd(20, "0"), fb = async (path, b, w) => (await hub.feedback("/feedback/" + path, { ...(w ? { token: tok(w) } : {}), ...b })).json();
kv.set("t:" + sha(tok("alt")), { uid: alt, at: now }); await fb("send", { d: D("1"), cat: "bug", text: "連結之前用 Apple 送的" }, "alt"); kv.delete("t:" + sha(tok("alt")));
kv.set("lk:" + alt, uid("小美")); kv.set("lm:" + uid("小美"), { main: "google", alt }); kv.set("s:applesub", { endpoint: "https://api.push.apple.com/3/device/" + "cc".repeat(32), u: alt40, prefs: {} }); kv.set("pu:" + alt40, ["s:applesub"]);
sql.exec("INSERT INTO write_quota (uid, start, n) VALUES (?, 1, 1)", alt);
now += MIN; await fb("send", { d: D("1"), cat: "bug", text: "小美登入後送的" }, "小美"); now += MIN; await fb("send", { d: D("1"), cat: "bug", text: "同一台、沒登入送的" }); now += MIN; await fb("send", { d: D("2"), cat: "idea", text: "阿哲送的回饋" }, "阿哲");
const mineFb = [...kv].find(([k, v]) => k.startsWith("f:") && v.text === "小美登入後送的")[1].id;
kv.set("pd:" + D("1"), ["s:out"]); kv.set("pq:s:out", [{ title: "你的意見回饋", body: "回覆的內容", tag: "fb:" + mineFb }, { title: "公告", tag: "news:2" }]);
await hub.adminSeen(uid("小美"), "a@b.co"); hub.usageAccount(uid("小美")); await hub.useEvent({ es: ["share"], token: tok("小美") }, "").catch(() => 0);
await call("小美", "upload-report", { url: "x" }); sql.exec("INSERT INTO upload_reports (url, by, at) VALUES ('x', ?, 1)", uid("小美"));
const day = sql.exec("SELECT COUNT(DISTINCT id) AS c FROM usage_ids").toArray()[0].c;
const dev = "u_" + to40("小美"), left = () => Object.entries(renv.MOVIE.live).filter(([, m]) => m.sql.exec("SELECT 1 FROM notes WHERE dev = ? UNION SELECT 1 FROM votes WHERE dev = ?", dev, dev).toArray().length).map(([k]) => k);
eq("準備：刪除前有東西", left().length > 5, true);
let turns = 0; for (; turns < 20; turns++) if (!(await call("小美", "wipe")).left) break;
await sync("小美", "/sync/wipe");
eq("分數、貼文、留言、代號都沒有了（只留過言的、排在很後面的也是）", [left(), turns < 20], [[], true]);
const find = (x) => [...[...kv].filter(([k, v]) => (k + JSON.stringify(v)).includes(x)).map(([k]) => k), ...sql.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").toArray().map((r) => r.name).filter((n) => JSON.stringify(sql.exec(`SELECT * FROM "${n}"`).toArray()).includes(x))];
eq("儲存空間和每一張資料表都找不到帳號識別碼（兩種登入方式）", [find(to40("小美")), find(alt40)], [[], []]);
eq("回饋：他登入時送的整則刪掉，沒登入送的、別人的都在", [...kv].filter(([k]) => k.startsWith("f:")).map(([, f]) => f.text), ["同一台、沒登入送的", "阿哲送的回饋"]);
eq("那台裝置的清單、總數、等著送的處理通知一起清", [kv.get("fd:" + D("1")).length, kv.get("fn"), kv.get("pq:s:out").map((n) => n.title)], [1, 2, ["公告"]]);
eq("別人照樣看得到自己的回饋", (await fb("mine", { d: D("3") }, "阿哲")).list.map((f) => f.text), ["阿哲送的回饋"]);
eq("今天的帳號人數不變", sql.exec("SELECT COUNT(DISTINCT id) AS c FROM usage_ids").toArray()[0].c, day);
// 以前刪掉的帳號留下的回饋：先算筆數，go 才刪
{ const F = (id, u) => { kv.set("f:" + id, { id, d: D("9"), cat: "bug", text: id, at: 1, status: "new", ...(u ? { u } : {}) }); kv.set("fd:" + D("9"), [...(kv.get("fd:" + D("9")) || []), id]); };
  F("1-old", to40("早就刪掉的")); F("1-old2", to40("早就刪掉的")); F("1-anon"); F("1-back", to40("me"));
  const gone = async (go) => { const { ok, ...r } = await (await hub.adminFeedback({ op: "gone", go })).json(); return r; };
  eq("只算不刪", [await gone(), kv.has("f:1-old")], [{ gone: 2, accounts: 1, back: 1, deleted: 0 }, true]);
  eq("真的刪", [await gone(true), kv.get("fd:" + D("9"))], [{ gone: 2, accounts: 1, back: 1, deleted: 2 }, ["1-anon", "1-back"]]);
  eq("再跑一次沒有了", (await gone(true)).gone, 0); }
eq("底下還有別人回覆的留下空殼，別人的都在", (await RATE.notes("E1", "")).notes.map((n) => [n.x, n.del || 0]).sort(), [["", 1], ["回小美", 0], ["我的貼文", 0]]);
eq("找到哪裡的記號清掉", [...kv.keys()].filter((k) => k.startsWith("wn:")), []);
eq("揪的人的通知：不再有他的名字，人數也對", (await acts()).filter((a) => a.kind === "meet").map((a) => [a.x, a.n]), [["王小明", 1]]);
eq("手機還沒拿的通知只留公告", kv.get("nl:" + idB).map((n) => n.title), ["公告"]);
await call("", "meet-unans", { id: meet.id, d: "devZZZZZZZZZZZZZZZZ" });
eq("最後一位也收回：那一筆通知拿掉", (await acts()).filter((a) => a.kind === "meet"), []);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
