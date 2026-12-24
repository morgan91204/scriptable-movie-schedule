// 社群「為你推薦」的排序、少看、滑到過才算看過；推播合併（同一則貼文的回覆、同一位片友的新貼文）。不上網，評分伺服器和推送服務是假的。執行：node test/feed.mjs
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { PushHub } from "../web/push.js";
import { social, feedMark } from "../web/social.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const MIN = 60e3, H = 3600e3;
let now = Date.UTC(2026, 11, 24, 6, 0); // 台灣下午 2 點
const RealDate = Date;
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
const kv = new Map(); let alarm = null;
const storage = {
  sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k),
  setAlarm: async (t) => { alarm = t; }, getAlarm: async () => alarm,
  list: async ({ prefix, limit = 1000 }) => new Map([...kv].filter(([k]) => k.startsWith(prefix)).slice(0, limit)),
};
const uid = (n) => createHash("sha256").update(n).digest("hex"), tok = (n) => createHash("sha256").update("t" + n).digest("hex");
let target = "", noteId = 7;
const RATE = { idFromName: () => "x", get: () => ({}), notes: async () => ({ notes: [] }), noteReply: async () => ({ t: { a: target, id: noteId, x: "原文" }, notes: [] }), noteVote: async () => ({ t: { a: target, id: noteId, x: "原文" }, notes: [] }) };
const hub = new PushHub({ storage, waitUntil() {} }, {});
hub.env = { ...hub.env, RATE };
const names = ["me", "阿哲", "小美", "陌生", "同好", "新人", "丙", "丁"];
let first = true;
for (const n of names) {
  kv.set("t:" + createHash("sha256").update(tok(n)).digest("hex"), { uid: uid(n) });
  if (first) { await social(hub, "/social/me", { token: tok(n) }); first = false; }
  sql.exec("INSERT INTO users (uid, name, color, pub, at) VALUES (?, ?, 'blue', ?, 1)", uid(n), n, n === "丁" ? 0 : 1);
}
const call = async (who, op, b = {}) => { const r = await social(hub, "/social/" + op, { token: tok(who), ...b }); return { st: r.status, ...(await r.json()) }; };
const post = (n, k, ago, x = "一段心得") => sql.exec("INSERT INTO entries (uid, k, title, s, x, sp, seen, priv, at) VALUES (?, ?, ?, 8, ?, 0, '', 0, ?)", uid(n), k, k, x, now - ago);
const act = (to, k, actor, kind, ago = H) => sql.exec('INSERT INTO activity ("to", kind, actor, k, at) VALUES (?, ?, ?, ?, ?)', uid(to).slice(0, 40), kind, actor, k, now - ago);
const feed = async (more = {}) => { hub.socShare = {}; const r = await call("me", "feed", { tab: "rec", nosug: 1, ...more }); return { all: (r.list || []).map((e) => `${e.by.name}:${e.k}${e.old ? "*" : ""}`), raw: r }; };
const wipe = () => { for (const t of ["entries", "activity", "follows", "lesses", "feed_seen", "push_hold", "activity_seen", "bells"]) sql.exec("DELETE FROM " + t); sql.exec("DELETE FROM write_quota"); };
const follow = (...l) => l.forEach((n) => sql.exec("INSERT INTO follows (a, b, at) VALUES (?, ?, 1)", uid("me"), uid(n)));

// ── 排序 ──
follow("阿哲", "小美");
post("阿哲", "甲", H); post("小美", "乙", H);
for (let i = 0; i < 5; i++) act("阿哲", "甲", "d:1", "reply");
act("小美", "乙", "d:1", "reply"); act("小美", "乙", "d:2", "reply");
eq("同一個人回 5 次只算一次：兩個人回的排前面", (await feed()).all, ["小美:乙", "阿哲:甲"]);
wipe(); follow("阿哲", "小美"); post("阿哲", "甲", H); post("小美", "乙", H);
act("阿哲", "甲", "d:1", "up"); act("小美", "乙", "d:1", "reply");
eq("留言比推重要", (await feed()).all, ["小美:乙", "阿哲:甲"]);
wipe(); follow("阿哲", "小美"); post("阿哲", "甲", H); post("小美", "乙", 2 * H);
act("阿哲", "甲", "d:1", "down");
eq("只有一個人噓：順序不變", (await feed()).all, ["阿哲:甲", "小美:乙"]);
act("阿哲", "甲", "d:2", "down");
eq("兩個人噓、沒人推：往後排但還在", (await feed()).all, ["小美:乙", "阿哲:甲"]);
wipe(); follow("阿哲"); post("阿哲", "甲", H); post("陌生", "乙", H); post("同好", "丙", 2 * H);
for (const k of ["a", "b", "c"]) { sql.exec("INSERT INTO entries (uid, k, title, s, at) VALUES (?, ?, ?, 8, 1), (?, ?, ?, 8, 1)", uid("me"), k, k, uid("同好"), k, k); }
eq("沒追蹤的人：看過同樣片的排前面", (await feed()).all.filter((x) => !x.startsWith("阿哲")), ["同好:丙", "陌生:乙"]);
// 少看
eq("少看陌生人、少看自己不行", [(await call("me", "less", { name: "同好", on: true })).less, (await call("me", "less", { name: "me", on: true })).st], [true, 404]);
eq("少看沒追蹤的：不推薦", (await feed()).all.some((x) => x.startsWith("同好")), false);
post("小美", "丁", 20 * H); follow("小美"); await call("me", "less", { name: "阿哲", on: true });
eq("少看追蹤中的：往後排、沒有不見", (await feed()).all.filter((x) => /阿哲|小美/.test(x)), ["小美:丁", "阿哲:甲"]);
eq("追蹤中不受影響", (await call("me", "feed", {})).list.map((e) => e.by.name).slice(0, 2), ["阿哲", "小美"]);
eq("名單只有自己的", [(await call("me", "lesses")).list.map((x) => x.name).sort(), (await call("阿哲", "lesses")).list], [["同好", "阿哲"].sort(), []]);
await call("me", "less", { name: "同好", on: false });
eq("取消後回來", (await feed()).all.some((x) => x.startsWith("同好")), true);
// 滑到過才算看過
wipe(); follow("阿哲", "小美"); post("阿哲", "甲", H); post("小美", "乙", 2 * H);
await feed(); now += 30 * MIN;
eq("舊版 App 沒帶：照上次打開的時間分", (await feed()).all, ["阿哲:甲*", "小美:乙*"]);
const a = sql.exec("SELECT at FROM entries WHERE k = '甲'").toArray()[0].at;
eq("新版：只有滑到過的算看過", (await feed({ seen: [feedMark("阿哲", "甲", a)] })).all, ["小美:乙", "阿哲:甲*"]);
sql.exec("UPDATE entries SET at = ? WHERE k = '甲'", now);
eq("同一筆寫了新貼文：又是新的", (await feed({ seen: [feedMark("阿哲", "甲", a)] })).all, ["阿哲:甲", "小美:乙"]);
eq("亂送不會出錯", (await feed({ seen: [1, null, {}, "x".repeat(999)] })).all.length, 2);
// App 那一份算法要一樣
const src = fs.readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8"), body = /const feedMark = \(e: DiaryEntry\): string => \{([\s\S]*?)\n\};/.exec(src)[1].replace("(0)!", "(0)");
eq("App 和伺服器的短代號一樣", new Function("e", body)({ by: { name: "阿哲😀" }, k: "甲", at: 5 }), feedMark("阿哲😀", "甲", 5));
// 新人的位置
wipe(); follow("阿哲", "小美", "丙", "丁");
["阿哲", "小美", "丙", "丁"].forEach((n, i) => ["1", "2", "3"].forEach((k) => { post(n, k + n, (i + 1) * H); act(n, k + n, "d:1", "reply"); act(n, k + n, "d:2", "reply"); }));
post("新人", "新", 30 * H);
{ const l = (await feed()).all; eq("還沒人互動的貼文排在第 5 則", l.indexOf("新人:新"), 4); }

// ── 推播合併 ──
wipe();
const sent = []; hub.socialPush = async (to, kind, n) => { sent.push(n); return 1; };
target = uid("me").slice(0, 40);
const reply = (n) => call(n, "note-reply", { m: "甲", title: "甲片", id: 7, r: 7, x: "回覆內容" + n });
await reply("阿哲");
eq("第一則馬上送", sent.map((n) => n.title), ["阿哲 回覆了你在《甲片》的貼文"]);
now += MIN; await reply("小美"); now += MIN; await reply("丁"); now += MIN; await reply("小美");
eq("30 分鐘內不再響、計時器設好", [sent.length, alarm - now], [1, 27 * MIN]);
now = alarm; alarm = null; await hub.alarm();
eq("時間到合成一則", [sent.length, sent[1].title, sent[1].body], [2, "小美 和另外 1 人回覆了你在《甲片》的貼文", "有 3 則新回覆"]);
now += MIN; await reply("丙");
eq("合併之後 30 分鐘內照樣先記著", sent.length, 2);
now = alarm; alarm = null; await hub.alarm();
eq("只有一則：跟平常一樣的內容", [sent.length, sent[2].title, sent[2].body, "nid" in sent[2]], [3, "丙 回覆了你在《甲片》的貼文", "回覆內容丙", false]);
now += MIN; await reply("小美"); now += MIN; sql.exec("INSERT INTO activity_seen (\"to\", at) VALUES (?, ?)", target, now);
now = alarm; alarm = null; await hub.alarm();
eq("已經看過通知頁：不送", sent.length, 3);
now += 40 * MIN; noteId = 8; await reply("丁");
eq("另一則貼文自己算；不公開帳號不寫名字", [sent.length, sent[3].title], [4, "有人回覆了你在《甲片》的貼文"]);
await reply("小美"); await call("me", "block", { name: "小美", on: true }); now += 31 * MIN; alarm = null; await hub.alarm();
eq("等的時候封鎖了：不送", sent.length, 4);
sql.exec("DELETE FROM blocks");
// 到期了計時器沒響：下一則來的時候一起合
await reply("阿哲"); now += MIN; await reply("小美"); now += 40 * MIN; await reply("丙");
eq("計時器沒響：下一則連同記著的合成一則", [sent.length, sent[5].title, sent[5].body], [6, "小美 和另外 1 人回覆了你在《甲片》的貼文", "有 2 則新回覆"]);
// 開了鈴鐺的片友連續發文
{
  sql.exec("DELETE FROM push_hold"); sql.exec("DELETE FROM activity"); sql.exec("DELETE FROM write_quota"); sent.length = 0; alarm = null;
  sql.exec("INSERT OR IGNORE INTO follows (a, b, at) VALUES (?, ?, 1)", uid("me"), uid("阿哲")); sql.exec("INSERT INTO bells (a, b, at) VALUES (?, ?, 1)", uid("me"), uid("阿哲"));
  let n = 100; RATE.noteAdd = async () => ({ notes: [{ id: ++n, mine: 1, x: "這部真的很好看", sp: 0, s: 8, at: now }] });
  const write = async (k) => { sql.exec("INSERT OR IGNORE INTO entries (uid, k, title, s, at) VALUES (?, ?, ?, 8, ?)", uid("阿哲"), k, k, now); return call("阿哲", "note-add", { m: k, title: k, x: "這部真的很好看", v: 8 }); };
  const r1 = await write("一"); if (r1.st !== 200) console.log("    發文回應", r1);
  eq("鈴鐺：第一則馬上送", sent.map((x) => x.title), ["阿哲 發了《一》的貼文"]);
  now += MIN; await write("二"); now += MIN; await write("三");
  eq("鈴鐺：連續發文先記著", sent.length, 1);
  if (alarm) { now = alarm; alarm = null; } await hub.alarm();
  eq("鈴鐺：合成一則", sent.slice(1).map((x) => [x.title, x.body]), [["阿哲 又發了 2 則貼文", "《二》、《三》"]]);
}
// 計時器共用：更早的不蓋掉；沒有別的事不跑整輪
alarm = now + 1000; await hub.wakeAt(now + 9e5); eq("不蓋掉更早的計時器", alarm, now + 1000);
let ran = 0; hub.run = async () => { ran++; }; alarm = null; await hub.alarm(); eq("只有合併時不跑整輪檢查", ran, 0);
kv.set("rq", { n: 0 }); await hub.alarm(); eq("上一輪沒送完照樣接著跑", ran, 1); kv.delete("rq");
eq("推播合併的紀錄裡沒有多的", sql.exec("SELECT COUNT(*) AS c FROM push_hold WHERE one != ''").toArray()[0].c, 0);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
