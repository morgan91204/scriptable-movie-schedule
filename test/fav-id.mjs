// 同名的兩部電影：收藏、待看、通知照電影編號和出品年分開（不連網）。執行：node test/fav-id.mjs
import { DatabaseSync } from "node:sqlite";
import { buildSync } from "esbuild";
import { PushHub, entryOf, favOnce } from "../web/push.js";
import { idFinder, carry, slots } from "../tools/notify-id.mjs";
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? "✓" : "✗", n); };
const eq = (n, got, want) => { const y = JSON.stringify(got) === JSON.stringify(want); ok(n + (y ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`), y); };

// ── App：收藏、待看 ──
const YR = { "失樂園|2017": { id: "tt0120120", y: 1997 }, "重映片|2016": { id: "tt0000100", y: 1990 }, "重映片|2026": { id: "tt0000100", y: 1990 } };
const box = { years: { 2017: [{ name: "失樂園", release: "2017-09-08", total: 1 }], 2016: [{ name: "重映片", release: "2016-05-01", total: 1 }], 2026: [{ name: "失樂園", release: "2026-05-29", total: 1 }, { name: "重映片", release: "2026-05-01", total: 1 }] } };
YR["失樂園|2026"] = { id: "tt38771856", y: 2026 };
const files = { "ratings-years.json": { ratings: YR }, "boxoffice-years.json": box, "boxoffice.json": { list: [] } };
const mem = {}; let saved = 0;
const b = buildSync({ stdin: { contents: 'export * from "./src/core"; export { setPlatform } from "./src/platform";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"t"' } });
const c = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
c.setPlatform({ fetchText: async (u) => { const m = (String(u).match(/([\w-]+\.json)/) || [])[1]; return files[m] ? { status: 200, body: JSON.stringify(files[m]) } : { status: 404, body: "" }; }, runInWebView: async () => null, loadSettingsJSON: async () => null, saveSettingsJSON() { saved++; }, cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, cachedImage: () => null, cacheImage: async () => null });
const O = { title: "失樂園", release: "2017-09-08" }, N = { title: "失樂園", release: "2026-05-29" };
const oldFav = { key: "失樂園", title: "失樂園", fid: "tt0120120", at: 5 }, S = (l) => ({ favorites: [], favMovies: l.map((x) => ({ ...x })), watch: l.map((x) => ({ ...x })) });
ok("索引還沒讀好：照舊當同一部", !c.filmIndexReady() && c.isFavMovie(S([oldFav]), N));
await c.loadFilmIndex();
ok("索引讀好了", c.filmIndexReady());
let s = S([oldFav]);
ok("收舊片：舊片亮、新片不亮", c.isFavMovie(s, O) && !c.isFavMovie(s, N) && c.isWatch(s, O) && !c.isWatch(s, N));
ok("只收一部：不寫年份", c.favTwin(s.favMovies, s.favMovies[0]) === "");
ok("新片按愛心：加入，舊片還在", c.toggleFavMovie(s, N) === true && s.favMovies.length === 2 && c.isFavMovie(s, O) && c.isFavMovie(s, N));
eq("兩筆代號都帶年份", s.favMovies.map((f) => f.key), ["失樂園〔2026〕", "失樂園〔1997〕"]);
eq("兩筆都寫哪一年的片", s.favMovies.map((f) => c.favTwin(s.favMovies, f)), ["2026 年的片", "1997 年的片"]);
eq("送給通知的帶編號和出品年", c.notifyFavs(s).map((f) => [f.key, f.fid, f.y]), [["失樂園〔2026〕", "tt38771856", 2026], ["失樂園〔1997〕", "tt0120120", 1997], ["失樂園", "tt0120120", 1997]].slice(0, c.notifyFavs(s).length));
eq("收藏和待看各有一筆的同一部，只送一次", c.notifyFavs(s).length, 2);
ok("還沒編號的特別場頁按一下：最多少一部", (() => { const q = S(s.favMovies); c.toggleFavMovie(q, { title: "失樂園", release: "" }); return q.favMovies.length === 1; })());
ok("從清單拿掉一部：另一部留著", (() => { const q = S(s.favMovies); c.toggleFavMovie(q, s.favMovies[1]); return q.favMovies.length === 1 && q.favMovies[0].fid === "tt38771856" && c.isFavMovie(q, N) && !c.isFavMovie(q, O); })());
s = S([{ key: "重映片", title: "重映片", fid: "tt0000100", at: 1 }]);
ok("同一個編號隔十年重映：照亮", c.isFavMovie(s, { title: "重映片", release: "2026-05-01" }) && c.toggleFavMovie(s, { title: "重映片", release: "2026-05-01" }) === false);
ok("沒有編號也沒有年份的舊收藏：照舊看片名", c.isFavMovie(S([{ key: "失樂園", title: "失樂園", at: 1 }]), N));
ok("在重映頁收的（出品年 1997）：新片不亮", (() => { const q = S([]); c.toggleFavMovie(q, O); return q.favMovies[0].y === 1997 && !c.isFavMovie(q, N); })());
s = S([oldFav]); saved = 0;
ok("舊收藏補出品年：只多一格、只存一次", c.favFill(s) && s.favMovies[0].y === 1997 && s.favMovies[0].key === "失樂園" && s.favMovies[0].at === 5 && saved === 1 && !c.favFill(s) && saved === 1);
const newFav = { key: "失樂園", title: "失樂園", fid: "tt38771856", at: 6 };
ok("兩台裝置各收一部：合起來兩部都在", c.syncMerge(S([oldFav]), { favorites: [], favMovies: [newFav], watch: [newFav] }).favMovies.length === 2);
ok("同一部一邊有年份一邊沒有：合成一筆", c.favJoin([{ ...oldFav, key: "失樂園〔1997〕" }], [oldFav]).length === 1);
ok("片名不同的同一部（特別場）：合併時兩筆都留", c.favJoin([{ key: "甲", title: "甲", at: 1 }], [{ key: "特別場甲", title: "特別場-甲", at: 2 }]).length === 2);

// ── 通知資料檔 ──
const core = { communityKey: (t) => t.replace(/\s/g, ""), normTitle: (t) => t, comboIs: () => false, isMono: (t) => /黑白版/.test(t), isAudio: (t) => /口述/.test(t) };
const find = idFinder(core, { meta: { movies: { 失樂園: { im: { id: "tt38771856", year: 2026 }, rd: "2026-05-29" } } }, up: { films: [{ title: "將來", release: "2027-01-10", url: "x", tt: "tt0000300", y: 2025 }], tmdb: {} }, off: null, known: null });
eq("照上映年認編號", [find("失樂園", "2026-05-29"), find("失樂園", "2017-09-08"), find("將來", "2027-01-10"), find("失樂園 黑白版", "2026-05-29"), find("沒有這部", "")], [{ id: "tt38771856", y: 2026 }, {}, { id: "tt0000300", y: 2025 }, {}, {}]);
const prev = { movies: {}, up: { 甲: { r: "2027-01-10", id: "tt0000001", y: 2024 } } };
eq("剛有場次還沒編號：上映日一樣才沿用上一輪的", [carry(prev, "甲", "2027-01-10", {}), carry(prev, "甲", "2027-02-10", {}), carry(prev, "甲", "2027-01-10", { id: "tt0000009" })], [{ id: "tt0000001", y: 2024 }, {}, { id: "tt0000009" }]);
const A = { k: "甲", id: "tt1", y: 1997 }, B = { k: "甲", id: "tt2", y: 2026 }, B1 = { k: "甲", id: "tt2", y: 2026 };
eq("同名兩部各自的代號，跟順序無關", [slots([A, B, B1]), slots([B, A]), slots([B]), slots([A, { k: "甲" }])], [["甲", "甲〔2026〕", "甲〔2026〕"], ["甲〔2026〕", "甲"], ["甲"], ["甲", "甲"]]);

// ── 推播伺服器 ──
const at = (d, h) => Date.UTC(2026, 11, d, h - 8, 5); let now = at(24, 14); const RD = Date;
globalThis.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
let data = {};
globalThis.fetch = async (u) => (String(u).startsWith("https://data.test/") ? new Response(JSON.stringify({ updated: now, cs: [], cc: [], cn: [], up: {}, fests: {}, ppl: {}, movies: {}, ...data })) : new Response("", { status: 503 }));
const { privateKey } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), JWK = JSON.stringify(await crypto.subtle.exportKey("jwk", privateKey));
function mk() {
  const db = new DatabaseSync(":memory:"), kv = new Map(), said = [];
  const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
  const storage = { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k), setAlarm: async () => {}, list: async ({ prefix, startAfter = "", limit = 1000 }) => new Map([...kv].filter(([k]) => k.startsWith(prefix) && k > startAfter).slice(0, limit).map(([k, v]) => [k, structuredClone(v)])) };
  const hub = new PushHub({ storage, waitUntil() {} }, { NOTIFY_URL_TEST: "https://data.test/notify.json", VAPID_JWK: JWK, RATINGS: { admin: async () => ({ ok: true }) } });
  hub.deliver = async (id, x, p) => { said.push(p.title); return 201; };
  return { hub, kv, sub: async (favs) => (await hub.fetch(new Request("https://x/subscribe", { method: "POST", body: JSON.stringify({ subscription: { endpoint: "https://web.push.apple.com/t", keys: { p256dh: "a", auth: "b" } }, prefs: { open: true, rel: true, pre: true }, favs }) }))).json(), run: async () => { said.length = 0; await hub.run(); return said.length; }, said };
}
const nw = (o = {}) => ({ t: "失樂園", r: "2027-01-10", id: "tt38771856", y: 2027, ...o });
const S1 = { up: { 失樂園: nw() } }, S2 = { movies: { 失樂園: nw({ s: 0, c: 0, p: 0 }) } }, S3 = { movies: { 失樂園: nw({ s: 1, c: 9, p: 9 }) } }, S2x = { movies: { 失樂園: { t: "失樂園", r: "2027-01-10", s: 0, c: 0, p: 0 } } };
const FO = { key: "失樂園", title: "失樂園", fid: "tt0120120", y: 1997 }, FN = { key: "失樂園", title: "失樂園", fid: "tt38771856", y: 2027 }, FB = { key: "失樂園", title: "失樂園" };
const go = async (favs, steps = [S1, S2, S3]) => { now = at(24, 14); data = {}; const h = mk(); await h.sub(favs); let n = 0; for (const x of steps) { data = x; now += 3600e3; n += await h.run(); } return n; };
eq("只收舊片：新片的通知一則都不發", await go([FO]), 0);
eq("只收新片：開放場次、上映", await go([FN]), 2);
eq("兩部都收：只發新片的", await go([{ ...FO, key: "失樂園〔1997〕" }, { ...FN, key: "失樂園〔2027〕" }]), 2);
eq("沒有編號的舊收藏：照舊看片名", await go([FB]), 2);
eq("新片先沒編號、後來補到：等的時候不發，認出來也不補發", await go([FO], [S2x, S2, S3]), 0);
const Q = { key: "屍變終夜", title: "屍變終夜", fid: "tt28821371", y: 2024 }, q = (o) => ({ movies: { 屍變終夜: { t: "屍變終夜", r: "2027-01-10", s: 0, c: 0, p: 0, id: "tt28821371", y: 2024, ...o } } });
eq("國外早出品的新片（編號有跟上）：照常發", await go([Q], [{ up: { 屍變終夜: { t: "屍變終夜", r: "2027-01-10", id: "tt28821371", y: 2024 } } }, q({}), q({ s: 1, c: 9, p: 9 })]), 2);
eq("同一個編號兩種片名：先用收藏的那個片名", entryOf({ key: "甲", fid: "tt1", y: 2026 }, { movies: { 甲: { id: "tt1", t: "甲" }, 特別場甲: { id: "tt1", t: "乙" } } }).m.t, "甲");
{ now = at(24, 14); data = S3; const h = mk(); await h.sub([FB]); now += 3600e3; await h.sub([{ ...FO, key: "失樂園〔1997〕" }, { ...FN, key: "失樂園〔2027〕" }]); now += 3600e3; eq("舊訂閱換成帶編號的：不補發", await h.run(), 0); }
// 同一部片用三種片名收過（使用者回報：《跑趴男孩》的通知一次來兩則）：只發一次、片名不帶「特別場」
{
  const id = { fid: "tt38058097", y: 2026 }, R3 = [{ key: "跑趴男孩", title: "跑趴男孩 (特別場)", ...id }, { key: "特別場跑趴男孩", title: "特別場-跑趴男孩", ...id }, { key: "海報場跑趴男孩", title: "海報場 跑趴男孩", ...id }];
  const e = (o) => ({ movies: { 跑趴男孩: { t: "跑趴男孩", r: "2026-12-31", s: 0, c: 0, p: 0, id: id.fid, y: 2026, ...o } } });
  now = at(24, 14); data = {}; const h = mk(); await h.sub(R3); const all = [];
  for (const x of [e({}), e({}), e({ s: 1, c: 9, p: 9 }), e({ s: 1, c: 9, p: 9 })]) { if (x.movies.跑趴男孩.s) now = Math.max(now, at(31, 14)); data = x; now += 3600e3; await h.run(); all.push([...h.said]); }
  eq("三種片名：每種通知只發一則", all, [["《跑趴男孩》開放場次了"], [], ["《跑趴男孩》上映了"], []]);
  const sent = { 跑趴男孩: { open: true, rel: false, hi: 3, fmt: ["IMAX"] }, 特別場跑趴男孩: { open: false, rel: true, hi: 5, fmt: [] } };
  const g = favOnce([...R3.slice(0, 2), { key: "日光", title: "日光" }], sent, e({}));
  eq("發過的紀錄合在一起，別部片分開", [g.length, sent.跑趴男孩, sent.特別場跑趴男孩], [2, { open: true, rel: true, hi: 5, fmt: ["IMAX"] }, { open: true, rel: true, hi: 5, fmt: ["IMAX"] }]);
  const st = (l) => ({ favorites: [], favMovies: l.map((x) => ({ ...x, at: 1 })), watch: [] });
  eq("App 只傳一筆、片名統一", c.notifyFavs(st([R3[1], R3[0], R3[2]])), [{ key: "跑趴男孩", title: "跑趴男孩", ...id }]);
  eq("只有其中一筆有編號：帶著編號傳", c.notifyFavs(st([{ key: "特別場跑趴男孩", title: "特別場-跑趴男孩" }, R3[0]])).map((f) => [f.key, f.fid]), [["跑趴男孩", id.fid]]);
  eq("編號不同的兩部照舊各傳一筆、鍵不撞", c.notifyFavs(st([{ key: "特別場燕尾蝶", title: "特別場-燕尾蝶", fid: "tt0000001" }, { key: "燕尾蝶", title: "燕尾蝶", fid: "tt0000002" }])).map((f) => f.key), ["特別場燕尾蝶", "燕尾蝶"]);
}
// 同步、復原「分開」（管理員的 film-move）
{
  const h = mk(), tok = "a".repeat(64), hex = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tok))).toString("hex");
  h.hub.isAdmin = async () => true; h.kv.set("t:" + hex, { uid: "u1", at: now, adm: "x@example.com" });
  const call = async (path, body) => (await h.hub.fetch(new Request("https://x" + path, { method: "POST", body: JSON.stringify({ token: tok, ...body }) }))).json();
  const put = (favMovies) => call("/sync/put", { data: { favMovies } }), favs = () => h.kv.get("u:u1").data.favMovies.map((f) => [f.key, f.fid || "", f.y || 0]);
  await put([{ ...FO, at: 5 }]); await put([{ key: "失樂園", title: "失樂園", at: 5 }]);
  eq("同步：同一筆少了編號，沿用伺服器的", favs(), [["失樂園", "tt0120120", 1997]]);
  await put([{ key: "失樂園", title: "失樂園", at: 9 }]);
  eq("同步：另外加的一筆，不蓋上舊片的編號", favs(), [["失樂園", "", 0]]);
  const two = [{ ...FO, at: 1 }, { ...FN, key: "失樂園〔2027〕", at: 2 }], un = { op: "film-move", kind: "unsplit", from: "失樂園〔2027〕", to: "失樂園", fid: FN.fid, go: true };
  await put(two); let r = await call("/sync/users", { body: un });
  eq("復原分開：兩部都收的，兩筆都留著", [r.ok, favs()], [true, [["失樂園", "tt0120120", 1997], ["失樂園〔2027〕", "tt38771856", 2027]]]);
  await put([two[1]]); r = await call("/sync/users", { body: un });
  eq("復原分開：只收一部的，搬回原本的代號", favs(), [["失樂園", "tt38771856", 2027]]);
  await put([two[1]]); r = await call("/sync/users", { body: { op: "film-move", kind: "retag", from: "失樂園", fid: FN.fid, nf: "tt9000001", go: true } });
  eq("改記成另一部：編號換掉、出品年重查", [r.ok, favs()], [true, [["失樂園〔2027〕", "tt9000001", 0]]]);
  await put(two); await call("/sync/users", { body: { op: "film-move", kind: "retag", from: "失樂園", fid: FN.fid, nf: FO.fid, go: true } });
  eq("改記成已經收藏的那一部：只留一筆", favs(), [["失樂園", "tt0120120", 1997]]);
}
if (bad) console.log(bad + " 項不對"); else console.log("全部通過"); process.exit(bad ? 1 : 0);
