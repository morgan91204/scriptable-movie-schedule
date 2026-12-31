// 邀請朋友：算不算一位、滿 10 位成為會員、刪除帳號後的處理（不上網，用記憶體裡的 SQLite 跑伺服器的 social.js）。執行：node test/invite.mjs
import { DatabaseSync } from "node:sqlite";
import { social, socialInit } from "../web/social.js";
const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((x) => x.toString(16).padStart(2, "0")).join("");
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };

const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
socialInit(sql);
socialInit(sql); // 再跑一次不會壞（每次伺服器醒來都會跑）
const kv = new Map(), pushed = [];
const hub = {
  env: {}, bump() {}, usageAccount() {}, isAdmin: async () => false, adminSess: async () => false, adminPush: async () => 0,
  socialPush: async (to, kind, note) => { pushed.push({ to, kind, title: note.title, body: note.body }); return 1; },
  state: { waitUntil() {}, storage: { sql, get: async (k) => kv.get(k) } },
};
const call = async (token, op, body = {}) => { const r = await social(hub, "/social/" + op, { ...(token ? { token } : {}), ...body }); return { st: r.status, ...(await r.json()) }; };
const login = async (name) => { const token = await sha("token|" + name), uid = await sha("片刻|" + name); kv.set("t:" + (await sha(token)), { uid }); return token; };
const setName = (t, name, more = {}) => call(t, "profile-set", { name, pub: true, ...more });

const A = await login("a");
eq("還沒取暱稱不能邀請", (await call(A, "invite")).st, 409);
await setName(A, "光光");
const code = (await call(A, "invite")).code;
eq("邀請代號是 7 碼", /^[a-z0-9]{7}$/.test(code), true);
eq("沒登入看得到邀請人是誰", await call("", "invite-who", { code }).then((r) => [r.user.name, r.n, r.had]), ["光光", 0, undefined]);
eq("代號不對 → 找不到", (await call("", "invite-who", { code: "zzzzzzz" })).st, 404);

const B = await login("b");
eq("只登入、還沒取暱稱 → 不算", (await call(A, "invite")).n, 0);
const rb = await setName(B, "小美", { iv: code });
eq("取好暱稱 → 算第 1 位，告訴朋友邀請人是誰", [rb.inv.by.name, rb.inv.n], ["光光", 1]);
eq("通知邀請人", pushed.at(-1) && [pushed.at(-1).title, pushed.at(-1).body], ["小美 入座了", "還差 9 位，成為片刻會員。"]);
eq("通知頁有這一則、寫第幾位", await call(A, "activity").then((r) => [r.list[0].kind, r.list[0].seat, r.list[0].who[0].name]), ["invite", 1, "小美"]);
eq("取過暱稱再存一次不會重算", [(await setName(B, "小美", { iv: code })).inv, (await call(A, "invite")).n], [undefined, 1]);
eq("名單有暱稱、沒有帳號識別碼", await call(A, "invite").then((r) => [r.list.map((x) => x.name), JSON.stringify(r.list).includes("uid")]), [["小美"], false]);

const X = await login("x");
await setName(X, "先來的", {});
eq("沒帶邀請代號的不算", (await call(A, "invite")).n, 1);
const code2 = (await call(X, "invite")).code;
await setName(X, "先來的", { iv: code });
eq("早就有暱稱的人再點邀請連結不算", (await call(A, "invite")).n, 1);
eq("邀請自己不算", await (async () => { const t = await login("self"); await setName(t, "自己人"); const c = (await call(t, "invite")).code; await call(t, "wipe"); const r = await setName(t, "自己人二", { iv: c }); return r.inv; })(), undefined);
eq("代號亂填：暱稱照樣存好、不算", await (async () => { const t = await login("junk"); const r = await setName(t, "亂填的", { iv: "' OR 1=1" }); return [r.ok, r.inv]; })(), [true, undefined]);

// 刪帳號不倒扣、同一個 Google 帳號重來不重算
await call(B, "wipe");
eq("朋友刪帳號：人數不倒扣、名單上不再有他", await call(A, "invite").then((r) => [r.n, r.list.length]), [1, 0]);
eq("刪掉後不留帳號識別碼", db.prepare("SELECT uid FROM invites").all().map((r) => r.uid), [""]);
eq("同一個 Google 帳號重來 → 不再算（這個人或別人都不算）", [(await setName(B, "小美二", { iv: code })).inv, (await call(A, "invite")).n, (await call(X, "invite")).n], [undefined, 1, 0]);

// 不公開帳號也算，邀請人看得到暱稱
const P = await login("p");
await setName(P, "不公開的", { pub: false, iv: code });
eq("不公開帳號也算一位", await call(A, "invite").then((r) => [r.n, r.list.map((x) => x.name)]), [2, ["不公開的"]]);

// 滿 10 位
for (let i = 3; i <= 9; i++) await setName(await login("f" + i), "朋友" + i, { iv: code });
eq("9 位還不是會員", await call(A, "invite").then((r) => [r.n, r.mem]), [9, 0]);
await setName(await login("f10"), "朋友10", { iv: code });
eq("第 10 位 → 會員，通知寫 10 位都到了", [pushed.at(-1).body, (await call(A, "invite")).mem > 0, (await call(A, "me")).user.mem > 0], ["10 位都到了，你是片刻會員了。", true, true]);
const mem = (await call(A, "invite")).mem;
const f11 = await login("f11"); await setName(f11, "朋友11", { iv: code });
eq("第 11 位照算、會員時間不變、通知換一句", [(await call(A, "invite")).n, (await call(A, "invite")).mem === mem, pushed.at(-1).body], [11, true, "謝謝你又帶一位朋友來。"]);
const yr = new Date(Date.now() + 288e5).getUTCFullYear(), seen = async () => (await call("", "invite-who", { code })).user.mb;
eq("會員外框：別人看得到年份", await seen(), yr);
eq("關掉外框：別人看不到、自己還是會員", [(await call(A, "member-set", { frame: false })).ok, await seen(), await call(A, "me").then((r) => [r.user.mb, r.user.mh, r.user.mem > 0])], [true, undefined, [undefined, 1, true]]);
eq("再打開", [(await call(A, "member-set", { frame: true })).ok, await seen()], [true, yr]);
eq("不是會員不能設、沒登入也不能", [(await call(f11, "member-set", { frame: true })).st, (await call("", "member-set", { frame: true })).st >= 400], [400, true]);
eq("邀請頁給朋友看的人數最多 10", (await call("", "invite-who", { code })).n, 10);

// 封鎖、停用、一天上限
const Z = await login("z"); await setName(Z, "被停用的"); const cz = (await call(Z, "invite")).code;
db.prepare("UPDATE users SET hidden = 1 WHERE name = '被停用的'").run();
eq("被停用的人邀請不算、連結也打不開", [(await setName(await login("z1"), "路人一", { iv: cz })).inv, (await call("", "invite-who", { code: cz })).st], [undefined, 404]);
let n = 0; for (let i = 0; i < 33; i++) if ((await setName(await login("m" + i), "量產" + i, { iv: code2 })).inv) n++;
eq("一天最多算 30 位", n, 30);

// 邀請人刪帳號
await call(A, "wipe");
eq("邀請人刪帳號：不再記得他邀請過誰", db.prepare("SELECT COUNT(*) AS c FROM invites WHERE by = ?").get(await sha("片刻|a")).c, 0);
const again = await setName(A, "光光回來"); void again;
eq("邀請人刪掉重來：從 0 開始、不是會員", await call(A, "invite").then((r) => [r.n, r.mem]), [0, 0]);
const appleOne = await login("apple-one"), appleBy = await login("apple-by");
kv.set("lm:" + (await sha("片刻|apple-one")), { main: "apple", alt: "" });
await setName(appleBy, "邀蘋果的");
const appleCode = (await call(appleBy, "invite")).code;
eq("用 Apple 註冊的也算一位", [(await setName(appleOne, "蘋果", { iv: appleCode })).inv.n, (await call(appleBy, "invite")).n], [1, 1]);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過");
process.exit(bad ? 1 : 0);
