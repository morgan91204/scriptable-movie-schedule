// 防惡搞：沒登入的檢舉不會自動隱藏貼文，沒登入的留言、推噓、檢舉照來源 IP 和每則貼文限次數，登入的不受影響。
// 兩個伺服器都是真的程式，資料庫在記憶體裡，不上網。執行：node test/abuse.mjs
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
const { Limit, HOSTS, ipKey, default: site } = await import("../worker/index.js");
renv.LIMIT = space(Limit);
const from = async (ip, w, op, b = {}) => { const r = await hub.fetch(new Request("https://hub/social/" + op, { method: "POST", headers: { "x-ip": ip }, body: JSON.stringify({ ...(w ? { token: tok(w) } : {}), ...b }) })); return { st: r.status, ...(await r.json()) }; };
const dev = (i) => "fakedevice" + String(i).padStart(8, "0"), seen = async (m) => (await call("小美", "notes", { m })).notes;
const post = async (m) => { await call("me", "vote", { m, title: m, s: 9 }); await call("me", "note-add", { m, title: m, x: "這是正常的貼文" }); return (await seen(m))[0].id; };

{ const id = await post("甲"), r = [];
  for (let i = 0; i < 5; i++) r.push((await from("1.1.1.1", "", "report", { m: "甲", id, why: i % 2 ? "abuse" : "spoiler", d: dev(i) })).st);
  const n = await seen("甲");
  eq("沒登入的檢舉 5 次：收下，貼文還在、沒被標有雷", [r, n.length, n[0].sp], [[200, 200, 200, 200, 200], 1, 0]);
  eq("沒登入的檢舉管理員看得到", (await renv.INDEX.get("all").flagged())["甲"][0].why, { abuse: 2, spoiler: 3 });
  for (const w of ["小美", "密友"]) await from("1.1.1.1", w, "report", { m: "甲", id, why: "abuse" });
  eq("2 個帳號檢舉：還在", (await seen("甲")).length, 1);
  await from("1.1.1.1", "阿哲", "report", { m: "甲", id, why: "abuse" });
  eq("3 個帳號檢舉：自動隱藏", (await call("站長", "notes", { m: "甲" })).notes.length, 0); }
{ const id = await post("乙"), n = { 200: 0, 429: 0 };
  for (let i = 0; i < 14; i++) n[(await from("2.2.2.2", "", "note-reply", { m: "乙", title: "乙", r: id, x: "洗版" + i, d: dev(100 + i) })).st]++;
  eq("同一個 IP 換裝置代號留言：10 分鐘 10 則", n, { 200: 10, 429: 4 });
  eq("同一個 IP 登入的人照樣能留言", (await from("2.2.2.2", "小美", "note-reply", { m: "乙", title: "乙", r: id, x: "我有登入" })).st, 200);
  const kid = (await seen("乙")).find((x) => x.r).id; let ok = 0;
  for (let i = 0; i < 20; i++) if ((await from("3.3.3." + i, "", "note-reply", { m: "乙", title: "乙", r: i % 2 ? id : kid, x: "換IP" + i, d: dev(200 + i) })).st === 200) ok++;
  eq("一直換 IP、改回覆留言：整串一天共 20 則", ok, 10);
  eq("滿了之後登入的人照樣能留言", (await from("9.9.9.9", "阿哲", "note-reply", { m: "乙", title: "乙", r: id, x: "我也有登入" })).st, 200);
  now += 24 * H;
  eq("隔天又可以", (await from("4.4.4.4", "", "note-reply", { m: "乙", title: "乙", r: id, x: "隔天", d: dev(300) })).st, 200); }
{ const id = await post("丙"); let ok = 0;
  for (let i = 0; i < 80; i++) if ((await from("5.5.5." + (i % 4), "", "note-vote", { m: "丙", id, v: -1, d: dev(400 + i) })).st === 200) ok++;
  eq("沒登入的噓：一則貼文一天 50 個", [ok, (await seen("丙"))[0].p], [50, -50]);
  eq("滿了之後收回自己的、登入的人推都可以", [(await from("5.5.5.0", "", "note-vote", { m: "丙", id, v: 0, d: dev(400) })).st, (await from("5.5.5.0", "小美", "note-vote", { m: "丙", id, v: 1 })).st], [200, 200]); }
{ const id = await post("丁"), hit = (path, b) => site.fetch(new Request("https://r/v2/" + path, { method: "POST", headers: { "cf-connecting-ip": "6.6.6.6" }, body: JSON.stringify({ m: "丁", ...b }) }), renv).then((r) => r.status), out = [];
  for (let i = 0; i < 12; i++) out.push(await hit("note-add", { d: dev(500 + i), x: "直接打" + i, r: id }));
  eq("繞過網頁、直接打評分伺服器：一樣擋", out.filter((x) => x === 200).length, 10);
  for (let i = 0; i < 4; i++) await hit("report", { d: dev(600 + i), id, why: "abuse" });
  eq("直接打檢舉：貼文還在", (await seen("丁")).filter((x) => !x.r).length, 1); }
eq("IPv6 同一段算同一個來源", [ipKey("2001:db8:1:2:a::1"), ipKey("2001:0db8:1:2:ffff:1:2:3"), ipKey("2001:db8::1"), ipKey("1.2.3.4"), ipKey("")], ["2001:db8:1:2::/64", "2001:db8:1:2::/64", "2001:db8:0:0::/64", "1.2.3.4", "unknown"]);
{ const w = [], cx = { waitUntil: (p) => w.push(p) }, get = (h) => site.fetch(new Request(`https://${h}/v2/genre-over`), renv, cx);
  HOSTS.o = HOSTS.c = 0; HOSTS.at = Date.now();
  await get("movie-ratings.x.workers.dev"); await get("ratings.movietimetw.com"); await get("ratings.movietimetw.com");
  eq("新舊網址計次：還沒滿不寫", w.length, 0);
  now += 6 * 60e3; await get("ratings.movietimetw.com"); await Promise.all(w);
  eq("過 5 分鐘寫一次：舊 1、新 3", (await renv.INDEX.get("all").stats()).hosts[new Date().toISOString().slice(0, 10)], [1, 3]); }
delete RATE.anonOk; Object.getPrototypeOf(RATE).anonOk = () => { throw new Error("舊版沒有"); };
eq("問不到次數時放行", (await from("7.7.7.7", "", "report", { m: "丁", id: 1, why: "abuse", d: dev(700) })).st, 200);
console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
