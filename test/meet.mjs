// 揪人看電影：建立、回覆、決定、上限、隱私、過期、刪帳號（不上網，用記憶體裡的 SQLite 跑伺服器的 social.js）。執行：node test/meet.mjs
import { DatabaseSync } from "node:sqlite";
import { social, socialInit } from "../web/social.js";
import { meetSweep } from "../web/meet.js";
const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((x) => x.toString(16).padStart(2, "0")).join("");
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
socialInit(sql); socialInit(sql);
const kv = new Map(), pushed = [];
const hub = { env: {}, bump() {}, usageAccount() {}, isAdmin: async () => false, adminSess: async () => false, adminPush: async () => 0, socialPush: async (to, kind, note) => { pushed.push({ to, kind, ...note }); return 1; }, state: { waitUntil() {}, storage: { sql, get: async (k) => kv.get(k) } } };
const call = async (token, op, body = {}) => { const r = await social(hub, "/social/" + op, { ...(token ? { token } : {}), ...body }); return { st: r.status, ...(await r.json()) }; };
const login = async (name) => { const token = await sha("token|" + name), uid = await sha("片刻|" + name); kv.set("t:" + (await sha(token)), { uid }); return token; };
const dev = (n) => ({ d: ("device-" + n).padEnd(20, "x") });
const H = 3600e3, now = Date.now();
const sh = (h, more = {}) => ({ c: "vs-xinyi", d: "2026-12-27", t: "16:10", f: "沙丘:第三部", v: "數位", s: now + h * H, e: now + (h + 2.5) * H, i: "tt1234567", ...more });
const three = [sh(48), sh(24, { t: "14:20" }), sh(28, { t: "19:40", v: "4DX" })];

const A = await login("a");
eq("沒登入不能揪", (await call("", "meet-put", { ...dev(1), shows: three })).st, 401);
eq("沒暱稱不能揪", (await call(A, "meet-put", { shows: three })).st, 409);
await call(A, "profile-set", { name: "小美", pub: true });
eq("超過 5 場不收", (await call(A, "meet-put", { shows: [1, 2, 3, 4, 5, 6].map((h) => sh(h)) })).st, 400);
eq("已經開演的不收", (await call(A, "meet-put", { shows: [sh(-1)] })).st, 400);
eq("那一句不能放網址", (await call(A, "meet-put", { shows: three, note: "看 https://a.com" })).st, 422);
const id = (await call(A, "meet-put", { shows: three, note: "看完去吃火鍋" })).id;
eq("代號 10 碼", /^[A-Za-z0-9]{10}$/.test(id), true);
eq("同一份再送：同一個代號", (await call(A, "meet-put", { shows: three, note: "看完去吃火鍋" })).id, id);
const g = await call("", "meet-get", { ...dev(1), id });
eq("沒登入看得到、照時間排", [g.by.name, g.note, g.shows.map((x) => x.t), g.own, /^[a-z0-9]{7}$/.test(g.code)], ["小美", "看完去吃火鍋", ["14:20", "19:40", "16:10"], undefined, true]);
eq("代號不對 → 找不到", (await call("", "meet-get", { ...dev(1), id: "aaaaaaaaaa" })).st, 404);

const r1 = await call("", "meet-ans", { ...dev(1), id, name: "阿哲", picks: [0, 2, 9, 0] });
eq("填名字回覆；不存在的場次不算", r1.ans.map((a) => [a.name, a.picks, a.me]), [["阿哲", [0, 2], 1]]);
eq("通知揪的人", [pushed.at(-1).title, pushed.at(-1).body], ["1 位回覆了你的揪人", "阿哲回覆了《沙丘:第三部》"]);
eq("別人看不出哪一筆是我的", (await call("", "meet-get", { ...dev(2), id })).ans[0].me, undefined);
eq("沒填名字", (await call("", "meet-ans", { ...dev(2), id, name: " ", picks: [0] })).st, 400);
eq("名字太長", (await call("", "meet-ans", { ...dev(2), id, name: "一二三四五六七八九十一二三", picks: [0] })).st, 400);
eq("名字放聯絡方式", (await call("", "meet-ans", { ...dev(2), id, name: "line:abc", picks: [0] })).st, 422);
eq("名字跟別人、揪的人一樣", [(await call("", "meet-ans", { ...dev(2), id, name: "阿哲", picks: [0] })).st, (await call("", "meet-ans", { ...dev(2), id, name: "小美", picks: [0] })).st], [409, 409]);
await call("", "meet-ans", { ...dev(2), id, name: "大頭", picks: [], no: 1 });
const r2 = await call("", "meet-ans", { ...dev(1), id, name: "阿哲", picks: [1] });
eq("改回覆：還是同一筆", r2.ans.map((a) => [a.name, a.picks]), [["阿哲", [1]], ["大頭", []]]);
eq("改回覆不再通知；通知清單只有一列", [pushed.length, await call(A, "activity").then((r) => r.list.filter((x) => x.kind === "meet").map((x) => [x.n, x.x, x.k === id]))], [2, [[2, "大頭、阿哲", true]]]);
eq("揪的人不能回覆自己的", (await call(A, "meet-ans", { id, picks: [0] })).st, 400);

// 登入的片友：帶暱稱；同一支手機先匿名、後登入算同一筆
const B = await login("b"); await call(B, "profile-set", { name: "小安", pub: false });
const r3 = await call(B, "meet-ans", { ...dev(3), id, picks: [2], name: "亂填" });
eq("登入的帶暱稱、不能亂填", r3.ans.at(-1).user.name + r3.ans.at(-1).name, "小安小安");
const C = await login("c"); await call(C, "profile-set", { name: "哲哲", pub: true });
eq("匿名回覆過、登入後改 → 同一筆換成暱稱", (await call(C, "meet-ans", { ...dev(1), id, picks: [2] })).ans.map((a) => a.name), ["哲哲", "大頭", "小安"]);
eq("不輸出帳號識別碼、裝置代號", /uid|who|"d:|device-/.test(JSON.stringify(await call(A, "meet-get", { id }))), false);

// 只有揪的人能做的
eq("別人不能決定、拿掉、刪除", [(await call(B, "meet-pick", { id, n: 2 })).st, (await call("", "meet-kick", { ...dev(1), id, aid: 1 })).st, (await call(B, "meet-del", { id })).st], [404, 401, 404]);
const before = pushed.length, p = await call(A, "meet-pick", { id, n: 2 });
eq("決定：通知登入、有勾的人", [p.pick, pushed.slice(before).map((x) => x.title).sort()], [2, ["小美 決定了場次", "小美 決定了場次"]]);
eq("再按同一場不重複通知", (await call(A, "meet-pick", { id, n: 2 }), pushed.length), before + 2);
const aid = p.ans.find((a) => a.name === "大頭").id;
eq("拿掉一筆回覆", (await call(A, "meet-kick", { id, aid })).ans.map((a) => a.name), ["哲哲", "小安"]);
eq("自己刪掉回覆", (await call(B, "meet-unans", { ...dev(3), id })).ans.map((a) => a.name), ["哲哲"]);
eq("我的清單：揪的人和回覆的人都有", [(await call(A, "meet-mine")).list.map((x) => [x.own, x.n, x.pick && x.pick.t]), (await call(C, "meet-mine")).list.map((x) => x.by)], [[[1, 1, "16:10"]], ["小美"]]);
await call(A, "block", { name: "哲哲", on: true });
eq("封鎖的人打不開", (await call(C, "meet-get", { id })).st, 404);

// 上限
for (let i = 0; i < 19; i++) await call("", "meet-ans", { ...dev("n" + i), id, name: "朋友" + i, picks: [0] });
eq("滿 20 位不再收；已經回覆的可以改", [(await call("", "meet-ans", { ...dev("z"), id, name: "晚到", picks: [0] })).st, (await call("", "meet-ans", { ...dev("n1"), id, name: "朋友1", picks: [1] })).st], [409, 200]);
let last = 200; for (let i = 0; i < 12 && last === 200; i++) last = (await call(A, "meet-put", { shows: [sh(30 + i)] })).st;
eq("一天最多揪 10 次", [last, db.prepare("SELECT COUNT(*) AS c FROM meets").get().c], [429, 10]);

// 開演後、過期、刪除
const old = (await call(await (async () => { const t = await login("e"); await call(t, "profile-set", { name: "阿強", pub: true }); return t; })(), "meet-put", { shows: [sh(1), sh(5, { t: "21:00" })] })).id;
await call("", "meet-ans", { ...dev(1), id: old, name: "阿哲", picks: [0] });
const row = JSON.parse(db.prepare("SELECT shows FROM meets WHERE id = ?").get(old).shows); row[0].s = now - H;
db.prepare("UPDATE meets SET shows = ? WHERE id = ?").run(JSON.stringify(row), old);
eq("開演的不能再勾；之前勾的留著", [(await call("", "meet-ans", { ...dev(2), id: old, name: "大頭", picks: [0, 1] })).ans.at(-1).picks, (await call("", "meet-ans", { ...dev(1), id: old, name: "阿哲", picks: [0, 1] })).ans[0].picks], [[1], [0, 1]]);
eq("沒過期的不刪", meetSweep(sql), 0);
db.prepare("UPDATE meets SET exp = ? WHERE id = ?").run(now - 1, old);
eq("過期：打不開、整筆刪掉", [(await call("", "meet-get", { ...dev(1), id: old })).st, meetSweep(sql), db.prepare("SELECT COUNT(*) AS c FROM meet_ans WHERE mid = ?").get(old).c], [404, 1, 0]);
await call(C, "wipe");
eq("回覆的人刪帳號：回覆一起刪", db.prepare("SELECT COUNT(*) AS c FROM meet_ans WHERE uid != ''").get().c, 0);
await call(A, "wipe");
eq("揪的人刪帳號：揪的、回覆、通知都刪", ["meets", "meet_ans"].map((t) => db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c).concat(db.prepare("SELECT COUNT(*) AS c FROM activity WHERE kind LIKE 'meet%'").get().c), [0, 0, 0]);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
