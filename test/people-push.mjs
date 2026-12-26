// 收藏的影人有新片：剛收藏不補發、有新片一次、上映一次、跟電影通知不重複、合成一則、夜間不發、送失敗下次再送（不上網，推送服務是假的）。執行：node test/people-push.mjs
import { DatabaseSync } from "node:sqlite";
import { PushHub, peoplePlan, peopleNote } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const at = (day, hour) => Date.UTC(2026, 11, day, hour - 8, 5);
let now = at(24, 14);
const RealDate = Date;
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
const film = (t, r, p, more = {}) => ({ t, k: t, r, i: "tt0000001", p, ...more });
const A = 11, B = 22, C = 33;
let ppl = { 1: film("舊消息", "2027-01-08", [A]), 2: film("已上映", "2026-12-18", [A], { s: 1 }) };
const movies = () => Object.fromEntries(Object.values(ppl).filter((f) => f.s !== undefined).map((f) => [f.k, { t: f.t, s: f.s, c: 5, p: 5, r: f.r }]));
let up = true, status = 201; const sentTo = [];
globalThis.fetch = async (url) => {
  if (String(url).startsWith("https://data.test/")) return new Response(JSON.stringify({ updated: now, cs: [], cc: [], cn: [], movies: movies(), up: {}, fests: {}, ...(up ? { ppl } : {}) }));
  if (String(url).startsWith("https://api.github.com/")) return new Response("", { status: 503 }); // 排程落後的檢查（flowAlert）也跟著 run() 跑：不是推送，不算
  sentTo.push(String(url)); return new Response(null, { status });
};
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
const kv = new Map();
const storage = {
  sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k), setAlarm: async () => {},
  list: async ({ prefix, limit = 1000 }) => new Map([...kv].filter(([k]) => k.startsWith(prefix)).slice(0, limit).map(([k, v]) => [k, structuredClone(v)])),
};
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
const jwk = await crypto.subtle.exportKey("jwk", privateKey);
const hub = new PushHub({ storage, waitUntil() {} }, { NOTIFY_URL_TEST: "https://data.test/notify.json", VAPID_JWK: JSON.stringify(jwk) });
const dh = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
const b64 = (u) => Buffer.from(u).toString("base64url");
const keys = { p256dh: b64(await crypto.subtle.exportKey("raw", dh.publicKey)), auth: b64(crypto.getRandomValues(new Uint8Array(16))) };
const EP = "https://web.push.apple.com/test";
const sub = async (people, more = {}) => (await hub.fetch(new Request("https://x/subscribe", { method: "POST", body: JSON.stringify({ subscription: { endpoint: EP, keys }, prefs: { ppl: true, rel: true }, favs: [], ppl: people, ...more }) }))).json();
const rec = () => [...kv].find(([k]) => k.startsWith("s:"))[1];
const run = async () => { sentTo.length = 0; const r = await hub.run(); return r.skipped || sentTo.length; };
const a = { id: A, n: "甲" }, b = { id: B, n: "乙" };

await sub([a]);
eq("剛收藏：現況記下來", rec().pm, { 1: 1, 2: 2 });
eq("剛收藏：不補發", await run(), 0);
ppl[3] = film("新消息", "2027-03-12", [A, B]);
await sub([a, b]);
eq("還沒通知過的新片，剛好又收藏了另一位：不會被蓋掉", rec().pm[3], undefined);
now = at(24, 23);
eq("夜間不發", await run(), "night");
now = at(25, 9); status = 500;
eq("推送服務出錯：送了一次", await run(), 1);
eq("推送服務出錯：不記成送過", rec().pm[3], undefined);
status = 201;
eq("下一輪再送", await run(), 1);
eq("記成送過", rec().pm[3], 1);
eq("不重複送", await run(), 0);
up = false; eq("沒有名單的那一輪什麼都不做", await run(), 0); up = true;
ppl[3] = { ...ppl[3], r: "2026-12-25", s: 1 };
eq("上映時再一次", await run(), 1);
eq("上映只有一次", [await run(), rec().pm[3]], [0, 2]);
ppl[4] = film("電影也收藏了", "2026-12-25", [A], { s: 0 });
await run();
ppl[4].s = 1;
kv.set([...kv.keys()].find((k) => k.startsWith("s:")), { ...rec(), favs: [{ key: "電影也收藏了", title: "電影也收藏了" }], sent: { 電影也收藏了: { open: true, rel: true, end: false, fest: false, hi: 5, favc: false, fmt: [], pre: true, rate: false } } });
eq("收藏了那部片：上映只由電影通知發", [await run(), rec().pm[4]], [0, 2]);
await sub([]); 
eq("關掉或沒有收藏影人：伺服器不留名單", [rec().ppl, rec().pm], [undefined, undefined]);
await sub([a, { id: "x", n: "壞" }, { id: 5, n: "" }, { id: A, n: "甲" }]);
eq("格式不對、重複的不收", rec().ppl, [{ id: A, n: "甲", b: 1 }]);
await sub([a], { ppl: undefined });
eq("舊版 App 沒帶：當作沒有", rec().ppl, undefined);

const plan = (s, p) => peoplePlan(s, { ppl: p });
eq("沒收藏的人不管", plan({ ppl: [{ ...a, b: 1 }] }, { 9: film("別人", "2027-01-01", [C]) }).news.length, 0);
eq("名單是空的：不把新收藏的記成處理過", (() => { const s = { ppl: [{ ...a }] }; plan(s, {}); return s.ppl[0].b; })(), undefined);
const x = (tm, names, f) => ({ tm, f, names });
const N = (k, l, m = {}) => { const { title, body, tag, url } = peopleNote(k, l, { movies: m }); return [title, body, tag, url]; };
eq("消息", N("news", [x("3", ["甲", "乙"], film("片", "2027-03-12", []))]), ["甲、乙有新片", "《片》2027/3/12 在台灣上映，點這裡看介紹。", "ppl:3", "/?i=tt0000001&m=%E7%89%87"]);
eq("只知道哪一週、已經有場次", [N("news", [x("3", ["甲"], film("片", "2026-12-30", [], { a: 1 }))])[1], N("news", [x("3", ["甲"], film("片", "2026-12-30", [], { s: 0 }))])[1]], ["《片》12/30 當週在台灣上映，點這裡看介紹。", "《片》12/30 在台灣上映，已經可以查場次。"]);
eq("上映", N("rel", [x("3", ["甲", "乙", "丙"], film("片", "2026-12-25", [], { s: 1 }))], { 片: { c: 7 } }).slice(0, 2), ["甲、乙 等 3 位的新片上映了", "《片》今天有 7 間影城放映，點這裡找場次。"]);
eq("好幾部合成一則", N("news", [x("3", ["甲"], film("一", "2027-03-12", [])), x("4", ["乙"], film("二", "2027-03-12", []))]), ["你收藏的影人有 2 部新片", "甲《一》、乙《二》", "ppls:news:2026-12-25", "/?fav=p"]);
console.log(bad ? `${bad} 項不對` : "全部正確"); process.exit(bad ? 1 : 0);
