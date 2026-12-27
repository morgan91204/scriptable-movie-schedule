// 刪除帳號後，其他裝置的推播不再連著帳號；收藏電影的通知照舊。不上網，推送服務是假的。執行：node test/wipe-push.mjs
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import { PushHub } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
const env = { APNS_KEY_P8: privateKey.export({ type: "pkcs8", format: "pem" }), APNS_KEY_ID: "K", APNS_TEAM_ID: "T", PUSH_ANY_HOUR: "1" };
const notify = { updated: Date.now(), movies: {}, fests: {}, up: {}, ppl: {}, cs: [], cc: [], cn: [] };
const sent = [];
globalThis.fetch = async (u, o = {}) => { if (/notify\.json/.test(String(u))) return Response.json(notify); sent.push([String(u).slice(-2), JSON.parse(o.body).aps?.alert?.title || ""]); return new Response("{}", { status: 200 }); };
const db = new DatabaseSync(":memory:"), kv = new Map();
const storage = {
  sql: { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } },
  get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => kv.has(x)).map((x) => [x, structuredClone(kv.get(x))])) : structuredClone(kv.get(k))),
  put: async (k, v) => void (typeof k === "object" ? Object.entries(k).forEach(([a, b]) => kv.set(a, structuredClone(b))) : kv.set(k, structuredClone(v))),
  delete: async (k) => (Array.isArray(k) ? k : [k]).forEach((x) => kv.delete(x)), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {},
  list: async ({ prefix = "", limit = 1000, startAfter = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix) && k > startAfter).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, limit)),
};
const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, env);
const call = async (p, b) => { const r = await hub.fetch(new Request("https://x.invalid" + p, { method: "POST", body: JSON.stringify(b) })); return { st: r.status, ...(await r.json()) }; };
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const uid = sha("me"), other = sha("other"), U = uid.slice(0, 40), tok = (n) => sha("tok" + n);
for (const [n, who] of [["A", uid], ["B", uid], ["C", other]]) kv.set("t:" + sha(tok(n)), { uid: who, at: Date.now() });
kv.set("u:" + uid, { data: {}, at: 1 });
const ep = (n) => "https://api.push.apple.com/3/device/" + n.repeat(32), dev = { A: "devAAAAAAAAAAAAA", B: "devBBBBBBBBBBBBB", C: "devCCCCCCCCCCCCC" };
const join = (n, hex) => call("/subscribe", { subscription: { endpoint: ep(hex), keys: {} }, token: tok(n), d: dev[n], prefs: { open: true, rel: true, reply: true, follow: true }, favs: [{ key: "測試片", title: "測試片" }] });
await join("A", "aa"); await join("B", "bb"); await join("C", "cc");
const subs = () => [...kv].filter(([k]) => k.startsWith("s:")), byEp = (hex) => subs().find(([, s]) => s.endpoint === ep(hex));
const [idA] = byEp("aa"), [idB] = byEp("bb"), [idC] = byEp("cc");
eq("準備：兩台連著同一個帳號", [kv.get("pu:" + U).length, byEp("aa")[1].u, byEp("bb")[1].u], [2, U, U]);
const before = structuredClone(byEp("bb")[1]);
kv.set("f:mine", { id: "mine", d: dev.B }); kv.set("f:else", { id: "else", d: dev.A });
kv.set("pq:" + idA, [{ title: "甲回覆你", tag: "reply:1" }]);
kv.set("pq:" + idB, [{ title: "乙追蹤你", tag: "follow:1" }, { title: "公告", tag: "news:1" }, { title: "管理員", tag: "admin-mac" }, { title: "這台的回饋", tag: "fb:mine" }, { title: "別台的回饋", tag: "fb:else" }]);
kv.set("pn:" + idB, [{ title: "丙發了貼文", tag: "post:1" }]);
kv.set("pq:" + idC, [{ title: "丁回覆你", tag: "reply:2" }]);
eq("從 A 刪除帳號", (await call("/sync/wipe", { token: tok("A") })).st, 200);
eq("兩台訂閱都還在、都沒有 u", [byEp("aa"), byEp("bb")].map(([, s]) => [!!s, "u" in s]), [[true, false], [true, false]]);
eq("索引不存在", kv.has("pu:" + U), false);
const { u: _u, ...rest } = before;
eq("收藏電影、開了哪幾種通知都沒動", byEp("bb")[1], rest);
eq("還沒送出的：社群、管理員的拿掉，公告和這台自己的回饋留著", [kv.has("pq:" + idA), kv.get("pq:" + idB).map((n) => n.title), kv.has("pn:" + idB)], [false, ["公告", "這台的回饋"], false]);
eq("別的帳號不受影響", [byEp("cc")[1].u, kv.get("pu:" + other.slice(0, 40)), kv.get("pq:" + idC).length], [other.slice(0, 40), [idC], 1]);
await hub.socialPush(U, "reply", { title: "回覆", tag: "reply:9" });
eq("之後有人回覆，兩台都收不到", sent, []);
kv.delete("pq:" + idB); kv.delete("pq:" + idC);
notify.movies["測試片"] = { t: "測試片", s: 1, c: 30, p: 30 }; notify.updated = Date.now(); hub.data = null; hub.dataAt = 0;
await hub.run();
eq("收藏的片上映：兩台都還收得到", ["aa", "bb"].map((x) => sent.some(([to, t]) => to === x && /測試片/.test(t))), [true, true]);
await join("B", "bb");
eq("B 之後打開 App（登入已經失效）也不會再連回去", ["u" in byEp("bb")[1], kv.has("pu:" + U)], [false, false]);
// 超過 10 台：擠出索引的也要清
kv.set("t:" + sha(tok("A")), { uid, at: Date.now() });
for (let i = 0; i < 12; i++) { kv.set("s:z" + i, { endpoint: ep("dd"), u: U, prefs: {} }); }
kv.set("pu:" + U, Array.from({ length: 10 }, (_, i) => "s:z" + (i + 2)));
await call("/sync/wipe", { token: tok("A") });
eq("登入過 12 台：全部都清掉", subs().filter(([, s]) => s.u === U).length, 0);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
