// 快速紀錄的伺服器（quick-set、list-add、lists 的 has）：只動單純的紀錄、重送不變、私人、上限、刪帳號（不上網，用記憶體裡的 SQLite）
import { DatabaseSync } from "node:sqlite";
import { social, socialInit, wipeRows } from "../web/social.js";
const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((x) => x.toString(16).padStart(2, "0")).join("");
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
socialInit(sql);
const kv = new Map(), votes = {}; let down = false;
const RATE = { vote: async (k, d, s) => { if (down) throw new Error("down"); votes[k] = s; return { ok: true }; } };
const hub = { env: { RATE }, bump() {}, usageAccount() {}, isAdmin: async () => false, adminSess: async () => false, adminPush: async () => 0, socialPush: async () => { throw new Error("不可以推播"); }, state: { waitUntil() {}, storage: { sql, get: async (k) => kv.get(k), put: async (k, v) => kv.set(k, v), delete: async (k) => kv.delete(k) } } };
const call = async (t, op, body = {}) => { const r = await social(hub, "/social/" + op, { token: t, ...body }); return { st: r.status, ...(await r.json()) }; };
const login = async (name) => { const token = await sha("token|" + name), uid = await sha("片刻|" + name); kv.set("t:" + (await sha(token)), { uid }); await call(token, "profile-set", { name, pub: true }); return [token, uid]; };
const [A, ua] = await login("阿哲"), [B] = await login("小美");
const it = (m, o = {}) => ({ m, title: m, fid: "", seen: true, s: 0, was: [], ...o }), set = (items, o = {}) => call(A, "quick-set", { items, ...o }).then((r) => (r.list || [r.error]).map((x) => (x.r ? [x.r, x.seen, x.s] : x)));
const row = (k) => { const e = db.prepare("SELECT seen, s, priv, fid, x, at FROM entries WHERE uid = ? AND k = ?").get(ua, k); return e ? { ...e } : null; };

eq("看過、沒給分", await set([it("甲", { fid: "tt1000001" })]), [["ok", 1, 0]]);
eq("沒有日期、記了編號、時間排到三個月前", [row("甲").seen, row("甲").fid, Date.now() - row("甲").at > 89 * 864e5], ["?", "tt1000001", true]);
eq("給分、重送一次結果一樣", [await set([it("甲", { s: 8 })]), await set([it("甲", { s: 8 })]), votes.甲], [[["ok", 1, 8]], [["ok", 1, 8]], 8]);
eq("自己剛給的分數可以改", [await set([it("甲", { s: 9, was: [8] })]), votes.甲], [[["ok", 1, 9]], 9]);
eq("別的裝置改過的分數不動", await set([it("甲", { s: 3, was: [8] })]), [["have", 1, 9]]);
eq("取消評分：看過留著", [await set([it("甲", { s: 0, was: [9] })]), votes.甲, row("甲").seen], [[["ok", 1, 0]], 0, "?"]);
eq("取消看過：拿掉那一筆，再送一次一樣", [await set([it("甲", { seen: false })]), row("甲"), await set([it("甲", { seen: false })])], [[["ok", 0, 0]], null, [["ok", 0, 0]]]);
// 原本就有內容的不動
await call(A, "entry", { m: "乙", title: "乙", seen: "2026-05-01" }); await call(A, "entry", { m: "丙", title: "丙", seen: "?", loc: "o|家裡" }); await call(A, "gift-add", { m: "丁", title: "丁", kind: "poster" });
const before = JSON.stringify([row("乙"), row("丙"), row("丁")]);
eq("有日期、地點、特典的一律不動", [await set(["乙", "丙", "丁"].map((k) => it(k, { s: 5 }))), await set(["乙", "丙", "丁"].map((k) => it(k, { seen: false }))), JSON.stringify([row("乙"), row("丙"), row("丁")]) === before], [[["have", 1, 0], ["have", 1, 0], ["have", 1, 0]], [["have", 1, 0], ["have", 1, 0], ["have", 1, 0]], true]);
// 只有自己看得到
await set([it("戊", { s: 7 })], { priv: 1 });
eq("整輪只有自己看得到", [row("戊").priv, (await call(B, "profile", { name: "阿哲" })).counts.films], [1, 3]);
await set([it("戊", { s: 6, was: [7] })], { priv: 0 });
eq("公開那一輪不會把原本私人的變公開", row("戊").priv, 1);
// 評分伺服器連不上
down = true;
eq("分數沒存成：回 fail 和現況", await set([it("己", { s: 8 })]), [["fail", 1, 0]]);
down = false;
eq("再送一次就好", await set([it("己", { s: 8 })]), [["ok", 1, 8]]);
eq("格式不對的不收", await set([it("", {}), it("tv:1", {}), it("庚", { s: 11 }), it("庚", { s: 5, seen: false }), null]), [["bad", null, null], ["bad", null, null], ["bad", null, null], ["bad", null, null], ["bad", null, null]].map((x) => [x[0], undefined, undefined]));
eq("一批只收 15 部", (await set(Array.from({ length: 20 }, (_, i) => it("批" + i)))).length, 15);
await call(B, "follow", { name: "阿哲", on: true });
eq("追蹤者的動態：排在真的最近的紀錄後面，也不通知", [((await call(B, "feed")).list || []).map((x) => x.k).slice(0, 3).filter((k) => /批|己/.test(k)), db.prepare("SELECT COUNT(*) AS c FROM activity WHERE k != ''").get().c], [[], 0]);
db.prepare("UPDATE quick_day SET n = 500 WHERE uid = ?").run(ua); db.prepare("DELETE FROM write_quota").run();
eq("一天新增滿了：新的不收，已經有的照樣能改", await set([it("滿"), it("己", { s: 9, was: [8] })]), [["full", 0, 0], ["ok", 1, 9]]);
eq("記過哪些：給鍵和編號，不含影集", await call(A, "quick-have").then((r) => [r.list.some((x) => x[0] === "甲片") || r.list.length > 3, r.list.every((x) => x.length === 2 && !/^tv:/.test(x[0]))]), [true, true]);
eq("沒登入不行", (await call("x".repeat(64), "quick-set", { items: [it("甲")] })).st, 401);
// 加入片單
const F = (t, i) => ({ k: t, t, ...(i ? { i } : {}) });
const l = (await call(A, "list-save", { t: "週末", films: [F("甲", "tt1000001")] })).list.code, has = async (f) => (await call(A, "lists", { has: f })).list.map((x) => [x.t, x.nf, !!x.on]);
eq("面板：這部在不在裡面", [await has(F("甲", "tt1000001")), await has(F("乙"))], [[["週末", 1, true]], [["週末", 1, false]]]);
eq("加入、重按一次不重複、拿出來", [await call(A, "list-add", { code: l, film: F("乙"), on: true }).then((r) => [r.on, r.nf]), await call(A, "list-add", { code: l, film: F("乙"), on: true }).then((r) => r.nf), await call(A, "list-add", { code: l, film: F("甲", "tt1000001"), on: false }).then((r) => r.nf), await has(F("乙"))], [[true, 2], 2, 1, [["週末", 1, true]]]);
eq("別人的片單不能加", (await call(B, "list-add", { code: l, film: F("丙"), on: true })).st, 404);
await call(A, "list-save", { code: l, t: "週末", films: Array.from({ length: 100 }, (_, i) => F("片" + i)) });
eq("滿 100 部不收", (await call(A, "list-add", { code: l, film: F("多的"), on: true })).error, "too many films");
wipeRows(sql, ua);
eq("刪除帳號：今天幾部的計數也清掉", db.prepare("SELECT COUNT(*) AS c FROM quick_day WHERE uid = ?").get(ua).c, 0);
process.exit(bad ? 1 : 0);
