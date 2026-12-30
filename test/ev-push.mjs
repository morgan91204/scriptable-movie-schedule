// 特別場通知：認出特別場、文字、一種只發一次、併進開放場次和上映、不補發、範圍（不連網，推送是假的）。執行：node test/ev-push.mjs
import { DatabaseSync } from "node:sqlite";
import { buildSync } from "esbuild";
import { parseHTML } from "linkedom";
import { PushHub } from "../web/push.js";
import { evNote, evPlan, evRows, evScope } from "../web/push-ev.js";
import { eventDays, eventKinds, evReady } from "../tools/notify-ev.mjs";
import { stripEventWords } from "../src/event-name.ts";
let bad = 0;
const eq = (n, got, want) => { const y = JSON.stringify(got) === JSON.stringify(want); if (!y) bad++; console.log((y ? "✓ " : "✗ ") + n + (y ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const b = buildSync({ stdin: { contents: 'export * from "./src/core"; export { setPlatform } from "./src/platform"; export { parseSpotHs } from "./src/parsers";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"t"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
const { parseSpotHs } = core;

// ── 資料流程：從各份場次認出特別場 ──
const mv = (title, ...v) => ({ title, runtime: 100, rating: "", versions: v.map(([label, ...times]) => ({ label, times })) }), T = "2026-12-30", F = "2027-01-02";
const near = { days: { "vscinemas-a": { [T]: { movies: [mv("甲", ["海報場 數位", "10:00"], ["數位", "12:00"])] } }, "showtimes-a": { [T]: { movies: [mv("甲", ["特別場 數位", "10:00"])] } }, "skcinemas-a": { [T]: { movies: [mv("甲", ["特別場", "10:00"])] } } } };
const far = { days: { "vscinemas-a": { [T]: { movies: [] }, [F]: { movies: [mv("甲", ["應援場", "10:00"])] } } } }, show = { cinemas: { "showtimes-a": { schedules: { [T]: [mv("甲", ["數位", "10:00"])] } } } }, off = { cinemas: { spot: { schedules: { "2026-12-29": [mv("甲", ["海報場", "9:00"])], [F]: [mv("海報場 甲乙", ["1 廳", "19:00"])] } } } };
const seen = eventDays(core, { near, far, show, off }, T).flatMap(([id, d, l]) => l.flatMap((m) => eventKinds(core, id, d, m).map((k) => `${id} ${d} ${k}`))).sort();
eq("官網為準、近期蓋過遠期、片名上寫的、過去的不算、新光沒有官網不算", seen, ["spot 2027-01-02 海報場", "vscinemas-a 2026-12-30 海報場", "vscinemas-a 2027-01-02 應援場"]);
{
  const n1 = mv("甲", ["跨年搶先場", "00:30"]);
  const wrap = (d) => ({ [d]: { movies: [n1] } }), E31 = "2026-12-31", E1 = "2027-01-01";
  eq("凌晨場只算前一晚：威秀場次通、官網、秀泰場次通、開眼", eventDays(core, { near: { days: { "vscinemas-a": wrap(E31), "showtimes-b": wrap(E1) } }, far: null, off: null, show: { cinemas: { "vscinemas-a": { schedules: { [E1]: [n1] } }, "at-a": { schedules: { [E31]: [n1] } } } } }, T).filter(([, , l]) => l.length).map(([id, d]) => `${id} ${d}`).sort(), ["at-a 2026-12-31", "showtimes-b 2026-12-31", "vscinemas-a 2026-12-31"]);
}
eq("今天已經開演的不算，凌晨場算", [eventKinds(core, "x", T, mv("甲", ["海報場", "10:00"]), "11:00"), eventKinds(core, "x", T, mv("甲", ["海報場", "10:00", "00:30"]), "11:00")], [[], ["海報場"]]);
eq("少一份場次就不判斷", [evReady({ near, far, show }), evReady({ near, far: null, show }), evReady({ near, far, show: { cinemas: {} } })], [true, false, false]);

// 光點華山的「(特殊場)」：另訂票價、送海報的場次，算特別場；寫在片名下一行也要讀到（使用者同意的，2026-12-30）
eq("特殊場：認得出來、對到同一部片", ["完美家庭風暴 (特殊場)", "東京教父:4K數位修復版(特殊場)"].map((t) => [core.eventWordOf(t), stripEventWords(t)]), [["特殊場", "完美家庭風暴"], ["特殊場", "東京教父:4K數位修復版"]]);
{
  const row = (t, cell) => `<tr><td>${t}</td><td>${cell}</td><td>115</td><td>C/E</td><td>普</td></tr>`;
  const doc = parseHTML(`<html><body><div><table id="20270101"><tbody>${row("18:20", "琳達！琳達！4K數位修復版<br>\n(特殊場)<br />Linda Linda Linda")}${row("20:55", "金獅-身分不明的女人 (特殊場) <br />Woman Unknown")}${row("10:30", "跑趴男孩<br />Club Kid")}${row("12:00", "黑球<br />(2026)")}</tbody></table></div></body></html>`).document;
  eq("光點華山時刻表：下一行的「(特殊場)」接在片名後面，別的括號不接；獎項開頭去掉", parseSpotHs(doc).schedules["2027-01-01"].map((m) => m.title), ["琳達！琳達！4K數位修復版 (特殊場)", "身分不明的女人 (特殊場)", "跑趴男孩", "黑球"]);
}

// ── 文字 ──
const D = { evAt: 1, cs: ["tc", "cc", "nh", "wp"], cn: ["台中大遠百威秀影城", "台北長春國賓影城", "新莊晶冠國賓影城", "王牌映画影城"], cc: ["台中市", "台北市", "新北市", "台中市"] };
const all = evScope(null), fav = evScope({ fav: true }), say = (ev, sc = all, mine = ["tc", "cc"]) => { const r = evRows({ ev }, D, sc, mine, "2026-12-30"); if (!r.length) return null; const n = evNote(r, D); return [n.kind, n.body, n.day]; };
eq("寫的日期是那一間自己的", say({ 台詞應援場: { "2027-01-01": [1], "2027-01-02": [2], "2026-12-31": [2] } }), ["台詞應援場", "台詞應援場 1/1：台北長春國賓影城，另外 1 間也有特別場。", "2027-01-01"]);
eq("好幾種", say({ 特別場: { "2027-01-02": [0] }, 跨年場: { "2026-12-31": [0] } }), ["特別場", "跨年場 12/31，特別場 1/2：台中大遠百威秀影城。", "2026-12-31"]);
eq("只有一間、不是收藏的：補縣市", say({ 海報場: { "2027-01-02": [3], "2027-01-03": [3], "2027-01-07": [3] } }), ["海報場", "海報場 1/2、1/3、1/7：台中市王牌映画影城。", "2027-01-02"]);
eq("超過三天", say({ 海報場: { "2027-01-02": [3], "2027-01-03": [3], "2027-01-07": [3], "2027-01-08": [3] } })[1], "海報場 1/2 起：台中市王牌映画影城。");
eq("三種、收藏的影城沒有", say({ 甲場: { "2026-12-31": [2, 3] }, 乙場: { "2026-12-31": [3] }, 丙場: { "2026-12-31": [3] } })[1], "甲場、乙場等 3 種，12/31：2 間影城，各間場次不同。");
eq("範圍：收藏影城、縣市、兩個一起", [say({ 海報場: { "2027-01-02": [2, 3] } }, fav), say({ 海報場: { "2027-01-02": [1, 2, 3] } }, evScope({ cities: ["新北市"] }))[1], say({ 海報場: { "2027-01-02": [1, 2, 3] } }, evScope({ fav: true, cities: ["新北市"] }))[1]], [null, "海報場 1/2：新北市新莊晶冠國賓影城。", "海報場 1/2：台北長春國賓影城，另外 1 間也有特別場。"]);
eq("過了的日期不算", say({ 海報場: { "2026-12-29": [1] } }), null);

// ── 哪幾種該發 ──
const P = (rows, had) => { const p = evPlan(rows, had, "2026-12-30"); return [p.fresh, p.all]; }, R = (k, d, mine = false) => ({ i: 0, d, k, mine });
eq("發過的加場不再發，只記到哪一天", P([R("海報場", "2027-01-05")], { 海報場: ["2027-01-01", 0] }), [[], { 海報場: ["2027-01-05", 0] }]);
eq("第一次排進收藏影城：再發一次", P([R("海報場", "2027-01-05", true)], { 海報場: ["2027-01-01", 0] })[0], ["海報場"]);
eq("都演完又排了新的：再發一次", P([R("海報場", "2027-01-05")], { 海報場: ["2026-12-29", 1] })[0], ["海報場"]);
eq("日期往前改一天（凌晨場改列前一晚）：不重發", P([R("跨年場", "2026-12-31", true)], { 跨年場: ["2027-01-01", 1] })[0], []);
eq("這一輪少讀到：留著，再出現不算新的", P([], { 海報場: ["2027-01-01", 0] }), [[], { 海報場: ["2027-01-01", 0] }]);

// ── 推播伺服器 ──
const at = (d, h) => Date.UTC(2026, 11, d, h - 8, 5); let now = at(30, 14); const RD = Date;
globalThis.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
let film = null, ok = true, status = 201;
globalThis.fetch = async (u) => (String(u).startsWith("https://data.test/") ? new Response(JSON.stringify({ ...D, ...(ok ? { evAt: now } : { evAt: undefined }), updated: now, up: {}, fests: {}, ppl: {}, movies: film ? { 甲: { t: "甲", r: "2026-12-01", s: 1, c: 5, p: 5, ...film } } : {} })) : new Response("", { status: 503 }));
const { privateKey } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), JWK = JSON.stringify(await crypto.subtle.exportKey("jwk", privateKey));
const PF = { open: true, rel: true, pre: true, favc: true, ev: true };
function mk() {
  const db = new DatabaseSync(":memory:"), kv = new Map(), said = [];
  const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
  const storage = { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k), setAlarm: async () => {}, list: async ({ prefix, startAfter = "", limit = 1000 }) => new Map([...kv].filter(([k]) => k.startsWith(prefix) && k > startAfter).slice(0, limit)) };
  const hub = new PushHub({ storage, waitUntil() {} }, { NOTIFY_URL_TEST: "https://data.test/notify.json", VAPID_JWK: JWK, RATINGS: { admin: async () => ({ ok: true }) } });
  hub.deliver = async (id, x, p) => { said.push([p.title, p.body, p.url]); return status; };
  const sub = (o = {}) => hub.fetch(new Request("https://x/subscribe", { method: "POST", body: JSON.stringify({ subscription: { endpoint: "https://web.push.apple.com/t", keys: { p256dh: "a", auth: "b" } }, prefs: { ...PF, ...o.prefs }, opt: { cinemas: ["tc", "cc"], ev: { fav: true, cities: [] }, ...o.opt }, favs: [{ key: "甲", title: "甲" }] }) }));
  return { sub, kv, run: async (f, h = 1) => { film = f; now += h * 3600e3; said.length = 0; await hub.run(); return said.map((x) => x.slice()); } };
}
const start = async (f, o) => { now = at(30, 9); film = f; ok = true; status = 201; const h = mk(); await h.sub(o); return h; };
const E = (o, more = {}) => ({ j: [0, 1], ev: o, ...more }), T1 = (r) => r.map((x) => x[0]);
let h = await start(E({}));
let r = await h.run(E({ 海報場: { "2027-01-02": [1, 2] } }));
eq("排出海報場：發一則，帶日期", r, [["《甲》有海報場了", "海報場 1/2：台北長春國賓影城。", "/?fav=1&d=2027-01-02"]]);
eq("加場不再發", T1(await h.run(E({ 海報場: { "2027-01-02": [1, 2], "2027-01-05": [0] } }))), []);
eq("同一天又有另一種：先不發", T1(await h.run(E({ 海報場: { "2027-01-02": [1] }, 應援場: { "2027-01-06": [0] } }))), []);
eq("隔天再發，只說新的那一種", (await h.run(E({ 海報場: { "2027-01-02": [1] }, 應援場: { "2027-01-06": [0] } }), 24)).map((x) => x[1]), ["應援場 1/6：台中大遠百威秀影城。"]);
h = await start(E({ 海報場: { "2027-01-02": [1] } }));
eq("剛收藏時已經有的不補發", T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }))), []);
h = await start(E({}), { prefs: { ev: false } });
eq("關著不發", T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }))), []);
await h.sub(); eq("之後才開：不補發", T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }))), []);
h = await start(E({})); ok = false;
eq("場次沒讀齊的那一輪不發", T1(await h.run(E({}))), []); ok = true;
eq("讀齊了再發", T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }))), ["《甲》有海報場了"]);
h = await start(E({ 海報場: { "2027-01-02": [2] } })); await h.sub({ opt: { ev: { fav: false, cities: [] } } });
eq("改成全台：已經有的不補發", T1(await h.run(E({ 海報場: { "2027-01-02": [2] } }))), []);
eq("改成全台之後，別間的新種類會發", (await h.run(E({ 海報場: { "2027-01-02": [2] }, 應援場: { "2027-01-03": [2] } }))).map((x) => x[1]), ["應援場 1/3：新北市新莊晶冠國賓影城。"]);
h = await start(null);
eq("剛開放場次就有特別場：併成一則，也不再發收藏影城開始放映", await h.run(E({ 特別場: { "2026-12-31": [1] } }, { s: 0, r: "2027-01-20" })), [["《甲》開放場次了", "已經可以查場次。特別場 12/31：台北長春國賓影城。", "/?fav=1"]]);
h = await start(null, { prefs: { open: false } });
eq("開放場次關著：特別場自己發", T1(await h.run(E({ 特別場: { "2026-12-31": [1] } }, { s: 0, r: "2027-01-20" }))), ["《甲》有特別場了"]);
h = await start(E({}, { s: 0, r: "2026-12-31" }), { prefs: { pre: false } });
eq("併進上映", (await h.run(E({ 特別場: { "2027-01-01": [1] } }), 24)).map((x) => x.slice(0, 2)), [["《甲》上映了", "今天有 5 間影城放映。特別場 1/1：台北長春國賓影城。"]]);
h = await start(E({}, { s: 0, r: "2027-01-03" }));
eq("併進上映前提醒", (await h.run(E({ 特別場: { "2027-01-01": [1] } }, { s: 0, r: "2027-01-03" }), 24)).map((x) => x.slice(0, 2)), [["《甲》再 3 天上映", "1/3 上映，已經可以查場次。特別場 1/1：台北長春國賓影城。"]]);
h = await start(E({}, { j: [] }));
eq("寫過收藏影城：不再發收藏影城開始放映", [T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }))), T1(await h.run(E({ 海報場: { "2027-01-02": [1] } })))], [["《甲》有海報場了"], []]);
h = await start(E({})); status = 500;
eq("送失敗：下一輪再送", [T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }))).length, (status = 201, T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }))).length)], [1, 1]);
h = await start(E({}));
eq("夜間不發、早上補", [T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }), 14)), T1(await h.run(E({ 海報場: { "2027-01-02": [1] } }), 10)).length], [[], 1]);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
