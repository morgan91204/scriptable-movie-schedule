// 片單：誰看得到、喜歡的計數和通知、上限、檢舉、刪除帳號、管理員合併再復原（不上網，用記憶體裡的 SQLite 跑伺服器）。執行：node test/lists.mjs
import { DatabaseSync } from "node:sqlite";
import { social, socialInit, socialAdmin, wipeRows, moveNote, filmMove, fidRetag, fidApply, mergePlan, mergeLogAdd, mergeLogOf, mergeUndo, mergeForget } from "../web/social.js";
const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((x) => x.toString(16).padStart(2, "0")).join("");
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
socialInit(sql); socialInit(sql);
const kv = new Map(), pushed = [];
const hub = { env: {}, bump() {}, usageAccount() {}, isAdmin: async () => false, adminSess: async () => false, adminPush: async (n) => { pushed.push(n); return 0; }, socialPush: async () => { throw new Error("片單不推播"); }, state: { waitUntil() {}, storage: { sql, get: async (k) => kv.get(k), put: async (k, v) => kv.set(k, v), delete: async (k) => kv.delete(k) } } };
const call = async (t, op, body = {}) => { const r = await social(hub, "/social/" + op, { ...(t ? { token: t } : { d: "device-0000-0000-0000" }), ...body }); return { st: r.status, ...(await r.json()) }; };
const uids = {};
const login = async (name, pub = true) => { const token = await sha("token|" + name), uid = await sha("片刻|" + name); uids[name] = uid; kv.set("t:" + (await sha(token)), { uid }); await call(token, "profile-set", { name, pub }); return token; };
const F = (t, i, y) => ({ k: t, t, ...(i ? { i } : {}), ...(y ? { y } : {}) });
const names = (r) => r.list && r.list.films.map((f) => f.t);

const A = await login("阿哲"), B = await login("小美"), P = await login("不公開", false), G = await login("路人");
// ── 存檔 ──
eq("沒登入不能新增", (await call("", "list-save", { t: "x", films: [F("甲")] })).st, 401);
{ const token = await sha("token|沒暱稱"); kv.set("t:" + (await sha(token)), { uid: await sha("片刻|沒暱稱") }); eq("還沒取暱稱不能新增", (await call(token, "list-save", { t: "x", films: [F("甲")] })).error, "no profile"); }
const l1 = await call(A, "list-save", { t: " 坐第五排  哭出來的片 ", x: "第一行\n\n第二行", films: [F("甲", "tt1000001"), F("乙", "tt1000002", 1999), F("甲", "tt1000001"), F("丙", "", 2020), F("丙", "", 1990), { k: "", t: "壞的" }] }), code = l1.list.code;
eq("名稱、介紹整理過", [l1.list.t, l1.list.x], ["坐第五排 哭出來的片", "第一行\n第二行"]);
eq("同一部只留一筆，同名不同年是兩部，格式不對的不收", l1.list.films.map((f) => [f.t, f.y || 0]), [["甲", 0], ["乙", 0], ["丙", 2020], ["丙", 1990]]);
eq("有編號的不存年份", JSON.parse(db.prepare("SELECT films FROM lists").get().films)[1], { k: "乙", t: "乙", i: "tt1000002" });
eq("輸出沒有帳號識別碼", JSON.stringify(l1).includes(uids["阿哲"].slice(0, 20)), false);
for (const [n, body, err] of [["沒名稱", { t: " ", films: [F("甲")] }, "no name"], ["沒有片", { t: "a", films: [] }, "no films"], ["名稱 31 字", { t: "字".repeat(31), films: [F("甲")] }, "too long"], ["介紹 201 字", { t: "a", x: "字".repeat(201), films: [F("甲")] }, "too long"], ["放網址", { t: "看 https://a.b", films: [F("甲")] }, "no links"], ["放 LINE", { t: "a", x: "加賴：abc", films: [F("甲")] }, "no links"], ["放 @帳號", { t: "a", x: "找 @abc", films: [F("甲")] }, "no links"], ["101 部", { t: "a", films: Array.from({ length: 101 }, (_, i) => F("片" + i)) }, "too many films"]]) eq(n + "：擋下", await call(A, "list-save", body).then((r) => [r.st, r.error]), [422, err]);
eq("剛好 30 字、100 部可以", await call(B, "list-save", { t: "字".repeat(30), films: Array.from({ length: 100 }, (_, i) => F("片" + i)) }).then((r) => r.list.nf), 100);
eq("別人不能改", (await call(B, "list-save", { code, t: "偷改", films: [F("甲")] })).st, 404);
eq("別人不能刪", (await call(B, "list-del", { code })).st, 404);
eq("排序照送來的", names(await call(A, "list-save", { code, t: "坐第五排哭出來的片", films: [F("乙", "tt1000002"), F("甲", "tt1000001")] })), ["乙", "甲"]);
// ── 誰看得到 ──
eq("公開帳號：沒登入也看得到", await call("", "list-get", { code }).then((r) => [r.st, r.list.by.name, r.list.my, r.list.mine]), [200, "阿哲", undefined, undefined]);
const priv = (await call(A, "list-save", { t: "偷偷的", films: [F("丁")], priv: 1 })).list.code;
eq("只有自己看得到：自己看得到、別人看不到", [(await call(A, "list-get", { code: priv })).st, (await call(B, "list-get", { code: priv })).st, (await call("", "list-get", { code: priv })).st], [200, 404, 404]);
eq("清單：自己兩份、別人一份", [(await call(A, "lists")).list.length, (await call(B, "lists", { name: "阿哲" })).list.length], [2, 1]);
eq("個人頁數字：自己兩份、別人一份，別人的有那一排", [(await call(A, "me")).counts.lists, ...(await call(B, "profile", { name: "阿哲" }).then((r) => [r.counts.lists, r.lists.map((x) => x.t)]))], [2, 1, ["坐第五排哭出來的片"]]);
const pc = (await call(P, "list-save", { t: "不公開的片單", films: [F("甲")] })).list.code;
eq("不公開帳號：沒追蹤的看不到片單、清單、數字", [(await call(B, "list-get", { code: pc })).st, (await call(B, "lists", { name: "不公開" })).st, (await call(B, "year-list", { name: "不公開" })).st, ...(await call(B, "profile", { name: "不公開" }).then((r) => [r.locked, "lists" in r.counts, "year" in r.counts, "lists" in r]))], [404, 403, 403, true, false, false, false]);
await call(B, "follow", { name: "不公開", on: true }); await call(P, "follow-answer", { name: "小美", ok: true });
eq("同意追蹤之後看得到，標成不能公開分享", await call(B, "list-get", { code: pc }).then((r) => [r.st, r.list.pub]), [200, undefined]);
eq("各種看不到的回應都一樣", [await call(G, "list-get", { code: pc }), await call(G, "list-get", { code: priv }), await call(G, "list-get", { code: "zzzzzzzz" }), await call(G, "list-get", { code: "' OR 1" })].map((x) => JSON.stringify(x)).filter((x, i, a) => a.indexOf(x) === i).length, 1);
// ── 喜歡 ──
eq("沒登入不能按", (await call("", "list-like", { code, on: true })).st, 401);
eq("自己不能按自己的", (await call(A, "list-like", { code, on: true })).error, "own list");
eq("看不到的不能按", (await call(B, "list-like", { code: priv, on: true })).st, 404);
eq("按了 1 人、再按一次還是 1 人", [(await call(B, "list-like", { code, on: true })).n, (await call(B, "list-like", { code, on: true })).n, (await call(B, "list-get", { code })).list.my], [1, 1, 1]);
await call(P, "list-like", { code, on: true });
const acts = async () => (await call(A, "activity")).list.filter((x) => x.kind === "llike").map((x) => [x.k, x.title, x.n, x.who.map((w) => w.name), !!x.fresh]);
eq("通知：合成一列，不公開帳號不寫名字", await acts(), [[code, "坐第五排哭出來的片", 2, ["小美"], true]]);
await call(B, "list-like", { code, on: false }); await call(P, "list-like", { code, on: false });
eq("收回：數字減回來、通知拿掉", [(await call(A, "list-get", { code })).list.n, await acts()], [0, []]);
await call(B, "list-like", { code, on: true });
eq("看過之後收回再按：不重複通知", [await acts().then((l) => l.map((x) => x[4])), (await call(A, "me")).unread], [[false], 0]);
eq("喜歡的片單列得出來、寫作者", (await call(B, "lists", { liked: 1 })).list.map((x) => [x.t, x.by.name]), [["坐第五排哭出來的片", "阿哲"]]);
await call(A, "list-save", { code, t: "坐第五排哭出來的片", films: [F("乙", "tt1000002")], priv: 1 });
eq("改成只有自己看得到：從喜歡的片單消失", (await call(B, "lists", { liked: 1 })).list, []);
await call(A, "list-save", { code, t: "坐第五排哭出來的片", films: [F("乙", "tt1000002"), F("甲", "tt1000001")] });
eq("改回公開：喜歡還在", await call(B, "lists", { liked: 1 }).then((r) => r.list.map((x) => x.n)), [1]);
await call(A, "block", { name: "小美", on: true });
eq("封鎖：看不到、喜歡拿掉、數字減回來", [(await call(B, "list-get", { code })).st, (await call(A, "list-get", { code })).list.n, (await call(B, "lists", { liked: 1 })).list], [404, 0, []]);
await call(A, "block", { name: "小美", on: false });
// ── 檢舉、管理員隱藏 ──
eq("檢舉一份（重複的不再通知管理員）", [(await call(G, "list-report", { code })).ok, (await call(G, "list-report", { code })).ok, pushed.filter((x) => x.title === "有片單被檢舉").length], [true, true, 1]);
const adm = async (b) => (await socialAdmin(hub, b)).json();
eq("管理員看得到是哪一份", (await adm({ op: "lists" })).list.map((x) => [x.t, x.by, x.rep]), [["坐第五排哭出來的片", "阿哲", 1]]);
eq("管理員看得到裡面全部的片", ((x) => [x.films.length, x.films.length === x.nf])((await adm({ op: "lists" })).list[0]), [(await call(A, "list-get", { code })).list.films.length, true]);
await adm({ op: "list-hide", code, on: true });
eq("只隱藏那一份：別人看不到、作者看得到並知道、帳號照常", [(await call(B, "list-get", { code })).st, (await call(A, "list-get", { code })).list.hidden, (await call(B, "profile", { name: "阿哲" })).counts.lists], [404, 1, 0]);
await adm({ op: "list-hide", code, on: false });
eq("恢復", [(await call(B, "list-get", { code })).st, (await adm({ op: "lists" })).list], [200, []]);
sql.exec("UPDATE users SET hidden = 1 WHERE name = '阿哲'");
eq("帳號停用：片單看不到", (await call(B, "list-get", { code })).st, 404);
sql.exec("UPDATE users SET hidden = 0 WHERE name = '阿哲'");
// ── 管理員合併、復原、改編號 ──
{
  const c = (await call(G, "list-save", { t: "合併測試", films: [F("舊名", "tt2000001"), F("新名", "tt2000001"), F("新名 黑白版", "tt2000001"), F("沒編號")] })).list;
  eq("同一個編號算同一部，黑白版另算", c.films.map((f) => f.t), ["舊名", "新名 黑白版", "沒編號"]);
  const c2 = (await call(G, "list-save", { t: "兩種片名", films: [F("片甲"), F("片乙"), F("片丙")] })).list, now = () => call(G, "list-get", { code: c2.code }).then((r) => r.list.films.map((f) => f.k + "|" + f.t));
  mergeLogAdd(sql, "片甲", "片乙", "", { ...mergePlan(sql, "片甲", "片乙"), favs: [], devs: [], notes: ["x"] }); filmMove(sql, "片甲", "片乙"); moveNote(sql, "merge", "", "片甲", "片乙");
  eq("合併：讀的時候併成一筆、用現在的鍵", await now(), ["片乙|片甲", "片丙|片丙"]);
  const got = (await call(G, "list-get", { code: c2.code })).list;
  await call(G, "list-save", { code: c2.code, t: "兩種片名改過", films: [got.films[1], got.films[0]] }); // 合併期間換過順序
  const log = mergeLogOf(sql, "片甲", "片乙"); mergeUndo(sql, log, "片甲", "片乙"); mergeForget(sql, "片甲", "片乙", "");
  eq("復原：原本的鍵回來了", await now(), ["片丙|片丙", "片甲|片甲"]);
  fidRetag(sql, "舊名", "tt2000001", "tt2000009");
  eq("改記編號：只改那個鍵的", (await call(G, "list-get", { code: c.code })).list.films.map((f) => f.i || ""), ["tt2000009", "tt2000001", ""]);
  fidApply(sql, [{ k: "沒編號", fid: "tt2000003" }]);
  eq("管理員補了編號：讀的時候帶上", (await call(G, "list-get", { code: c.code })).list.films[2].i, "tt2000003");
}
// ── 哪幾部是自己設成只有自己看得到的（編輯頁的提醒）──
sql.exec("INSERT INTO entries (uid, k, title, at, priv) VALUES (?, '甲', '甲', 1, 1), (?, '乙', '乙', 1, 0)", uids["小美"], uids["小美"]);
eq("只回自己的、不公開的那幾部", (await call(B, "list-priv", { films: [F("甲"), F("乙"), F("丙")] })).pv, ["甲"]);
eq("別人問不到", [(await call(A, "list-priv", { films: [F("甲")] })).pv, (await call("", "list-priv", { films: [F("甲")] })).st], [[], 401]);
// ── 上限 ──
for (let i = 0; i < 12; i++) await call(P, "list-save", { t: "第" + i, films: [F("甲")] });
eq("一天最多新增 10 份", db.prepare("SELECT COUNT(*) AS c FROM lists WHERE uid = ?").get(uids["不公開"]).c, 10);
sql.exec("UPDATE lists SET at = 1 WHERE uid = ?", uids["不公開"]);
for (let i = 0; i < 10; i++) sql.exec("INSERT INTO lists (code, uid, t, at, up) VALUES (?, ?, 'x', 1, 1)", "aaaaaaa" + "abcdefghjk"[i], uids["不公開"]), sql.exec("INSERT INTO lists (code, uid, t, at, up) VALUES (?, ?, 'x', 1, 1)", "bbbbbbb" + "abcdefghjk"[i], uids["不公開"]);
eq("一個人最多 30 份", (await call(P, "list-save", { t: "31", films: [F("甲")] })).error, "too many lists");
// ── 刪除 ──
await call(B, "list-like", { code, on: true }); await call(G, "list-like", { code, on: true });
wipeRows(sql, uids["小美"]);
eq("按過喜歡的人刪帳號：數字減回來", (await call(A, "list-get", { code })).list.n, 1);
await call(G, "list-report", { code });
wipeRows(sql, uids["阿哲"]);
eq("作者刪帳號：片單、喜歡、檢舉、通知都清掉", ["SELECT COUNT(*) AS c FROM lists WHERE uid = ?", "SELECT COUNT(*) AS c FROM list_likes WHERE by != ?", "SELECT COUNT(*) AS c FROM list_reports WHERE by != ?", "SELECT COUNT(*) AS c FROM activity WHERE kind = 'llike' AND actor != ?"].map((q) => db.prepare(q).get(uids["阿哲"]).c), [0, 0, 0, 0]);
{ const c = (await call(G, "lists")).list[0].code; await call(G, "list-del", { code: c }); eq("自己刪一份", [(await call(G, "list-get", { code: c })).st, (await call(G, "lists")).list.length], [404, 1]); }
console.log(bad ? `\n${bad} 項不對` : "\n全部正確");
process.exit(bad ? 1 : 0);
