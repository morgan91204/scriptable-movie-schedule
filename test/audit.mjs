// 「確認電影」（管理員）：要回答哪些（auditPlan，頁面、紅點、通知同一份）、先放著和處理過的清單（不連網）。執行：node test/audit.mjs
import { DatabaseSync } from "node:sqlite";
import { buildSync } from "esbuild";
import { PushHub } from "../web/push.js";
import { filmCan, socialInit, mergeLogAdd, mergeLogOf } from "../web/social.js";
let bad = 0;
const eq = (n, got, want) => { const y = JSON.stringify(got) === JSON.stringify(want); if (!y) bad++; console.log((y ? "✓ " : "✗ ") + n + (y ? "" : `\n    得到 ${JSON.stringify(got)}\n    應為 ${JSON.stringify(want)}`)); };
const YR = { "失樂園|2017": { id: "tt0120120", y: 1997 }, "失樂園|2026": { id: "tt38771856", y: 2026 }, "神隱少女|2001": { id: "tt0245429", y: 2001 }, "神隱少女25周年紀念|2026": { id: "tt0245429", y: 2001 } };
const box = { years: {} };
for (const k of Object.keys(YR)) { const [name, y] = k.split("|"); (box.years[y] ||= []).push({ name, release: `${y}-05-01`, total: 1 }); }
const files = { "ratings-years.json": { ratings: YR }, "boxoffice-years.json": box, "boxoffice.json": { list: [] }, "community10.json": { movies: { "認不出的片": {}, "tv:73223": {} } } };
const web = { over: { alias: {}, fw: {} }, down: false }, mem = {};
const b = buildSync({ stdin: { contents: 'export * from "./src/core"; export { setPlatform } from "./src/platform";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"t"' } });
const c = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
c.setPlatform({ fetchText: async (u) => { if (String(u).includes("/v2/genre-over")) { if (web.down) throw new Error("連不上"); return { status: 200, body: JSON.stringify(web.over) }; } const m = (String(u).match(/([\w-]+\.json)/) || [])[1]; return files[m] ? { status: 200, body: JSON.stringify(files[m]) } : { status: 404, body: "" }; }, runInWebView: async () => null, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, cachedImage: () => null, cacheImage: async () => null });
const rows = [{ k: "失樂園", title: "失樂園", diary: 4, fids: { tt0120120: 1 } }, { k: "神隱少女", title: "神隱少女", diary: 9 }, { k: "神隱少女25周年紀念", title: "神隱少女_25周年紀念", diary: 2 }, { k: "另一部", title: "另一部", diary: 1 }, { k: "沙丘沙丘第二部連映", title: "《沙丘》《沙丘：第二部》連映", diary: 1 }, { k: "tv:93405", title: "tv:93405", diary: 3 }];
const K = (id, t, im, o = t) => ({ id, t, o, y: 2026, p: "", g: [], im }), CAN = { 另一部: [K(9, "另一部片", true), K(1, "另一部", true)], 認不出的片: [K(2, "認不出的片", false), K(3, "別的", true)], 猜得到: [K(4, "有點像", true)] };
const asked = [], find = async (q) => { asked.push(q.length); return Object.fromEntries(q.filter((x) => x.k !== "沒查到").map((x) => [x.k, CAN[x.k] || []])); };
const plan = await c.auditPlan(rows, find), codes = (p) => p.items.map((x) => x.code);
eq("要回答的：認不出來、同一部、同名的；影集、連映場不問是哪一部", codes(plan).sort(), ["none|另一部", "merge|神隱少女25周年紀念|神隱少女", "split|失樂園"].sort());
eq("片名一樣的那一部還沒有 IMDb 編號：沒得選，不問、不通知", [plan.wait.map((w) => [w.row.k, w.ok]), (await c.auditTodo(rows, find)).filter((x) => /^none/.test(x))], [[["認不出的片", true]], ["none|另一部"]]);
{ const x = plan.items.find((y) => y.kind === "none"); eq("片名一樣的排前面、只有一部才直接問", [x.sure.id, x.cands.map((y) => y.id)], [1, [1, 9]]); }
{ const p = await c.auditPlan(["猜得到", "沒有的", "沒查到"].map((t) => ({ k: t, title: t })), find); eq("沒有片名一樣的：有得選才問；沒查到的不當成沒有", [codes(p).filter((x) => /^none/.test(x)), Object.fromEntries(p.wait.map((w) => [w.row.k, w.ok]))], [["none|猜得到"], { 認不出的片: true, 沒有的: true, 沒查到: false }]); eq("一次最多問 3 部", Math.max(...asked) <= 3, true); }
{ const p = await c.auditPlan(rows, async () => { throw new Error("x"); }); eq("伺服器查不到：不問，其他的照列", [codes(p).some((x) => /^none/.test(x)), codes(p).some((x) => /^merge/.test(x))], [false, true]); }
const mg = plan.items.find((x) => x.kind === "merge"), sp = plan.items.find((x) => x.kind === "split");
eq("合併：資料少的併到資料多的", [mg.row.k, mg.to.k, mg.fid], ["神隱少女25周年紀念", "神隱少女", "tt0245429"]);
eq("分開：同名的只算一件，兩個編號都能分出去", [sp.fids.slice().sort(), sp.years], [["tt0120120", "tt38771856"], { tt0120120: 2017, tt38771856: 2026 }]);
{ const hold = []; const l = await c.auditTodo(rows, async () => { throw new Error("x"); }, hold); eq("查不成：不通知，另外交給伺服器留著", [l.some((x) => /^none/.test(x)), hold.sort()], [false, ["none|另一部", "none|認不出的片"]]); }
eq("通知的代號照舊一個編號一項", (await c.auditTodo(rows, find)).filter((x) => /^split/.test(x)).sort(), ["split|失樂園|tt0120120", "split|失樂園|tt38771856"]);
web.over = { alias: { tt0120120: "失樂園〔2017〕" }, fw: { "神隱少女25周年紀念": "神隱少女" } };
eq("分開、合併過的不再列", codes(await c.auditPlan(rows, find)).filter((x) => !/^none/.test(x)), []);
web.down = true;
eq("讀不到管理員的認定：丟錯，不用空的算", await c.auditPlan(rows, find).then(() => "有", () => "丟錯"), "丟錯");

// ── 伺服器：先放著、處理過的 ──
const kv = new Map(), db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const l = /^\s*(SELECT|PRAGMA|WITH)/i.test(q) ? st.all(...a) : (st.run(...a), []); return { toArray: () => l, [Symbol.iterator]: () => l[Symbol.iterator]() }; } };
const hub = Object.create(PushHub.prototype); hub.state = { storage: { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => { kv.set(k, structuredClone(v)); } } };
const mark = async (x) => { const r = await hub.auditMark(x); return { s: r.status, ...(await r.json()) }; };
eq("先放著：同一件只記一次", [await mark({ later: "none|甲", on: 1 }), await mark({ later: "none|甲", on: 1 })].map((r) => r.marks.later), [["none|甲"], ["none|甲"]]);
const d = (await mark({ add: { c: "none|甲", k: "甲", t: "甲", name: "甲！", i: "tt123", g: [18, 10770, "x", -1], p: "/abc123.jpg", who: "小美" } })).marks;
eq("認定過的：從先放著拿掉，類別和海報留著，不記是誰", [d.later, d.done.map(({ at, ...x }) => x)], [[], [{ c: "none|甲", k: "甲", t: "甲", name: "甲！", i: "tt123", g: [18, 10770], p: "/abc123.jpg" }]]);
eq("復原後拿掉", (await mark({ drop: "none|甲" })).marks.done, []);
eq("亂寫的不收", [(await mark({ later: "x|甲", on: 1 })).s, (await mark({})).s, (await mark({ add: { c: "none|甲" } })).s, (await mark({ add: { c: "none|乙", k: "乙", p: "https://x.y/z.jpg" } })).marks.done[0].p], [400, 400, 400, ""]);
for (let i = 0; i < 320; i++) await mark({ later: "none|" + i, on: 1 });
eq("最多記 300 件", kv.get("audit-mark").later.length, 300);
// 放在一起時沒有資料可搬：也要留一筆，才能復原
const sq = (() => { const d2 = new DatabaseSync(":memory:"); return { exec(q, ...a) { const st = d2.prepare(q); const l = /^\s*(SELECT|PRAGMA|WITH)/i.test(q) ? st.all(...a) : (st.run(...a), []); return { toArray: () => l, [Symbol.iterator]: () => l[Symbol.iterator]() }; } }; })();
socialInit(sq); const none0 = { uids: [], both: 0, gifts: [], favs: [], devs: [], notes: [] };
mergeLogAdd(sq, "甲特別版", "甲", "tt1", none0); mergeLogAdd(sq, "甲特別版", "甲", "tt1", none0);
eq("沒搬到資料的合併：可以復原，重搬不重複記", [(mergeLogOf(sq, "甲特別版", "甲") || {}).fid, sq.exec("SELECT COUNT(*) AS n FROM move_log").toArray()[0].n], ["tt1", 1]);
// 伺服器查候選有沒有 IMDb 編號
{ const real = globalThis.fetch, hits = []; globalThis.fetch = async (u) => { u = decodeURIComponent(String(u)); hits.push(u); if (/query=壞/.test(u)) return new Response("x", { status: 500 }); return Response.json(/search\/movie/.test(u) ? { results: /query=甲$/.test(u) ? [{ id: 5, title: "甲" }, { id: 6, title: "甲二" }] : [] } : { title: "x", external_ids: { imdb_id: /movie\/6\?/.test(u) ? "tt1234567" : null } }); };
  const ask = () => filmCan({ TMDB_TOKEN: "t" }, sq, [{ k: "甲", t: ["甲電影版", "甲"] }, { k: "乙", t: ["乙"] }, { k: "壞", t: ["壞"] }, { k: "第四", t: ["丁"] }]), r = (await ask()).found;
  eq("候選帶有沒有 IMDb 編號；找不到是空的、查壞是 null；一次最多 3 部", [r["甲"].map((x) => [x.id, x.im]), r["乙"], r["壞"], "第四" in r], [[[5, false], [6, true]], [], null, false]);
  const n = hits.length; await ask(); eq("查過的不重查", hits.slice(n).every((u) => /壞/.test(u)), true); globalThis.fetch = real; }
// 通知：先放著的不通知
kv.clear(); kv.set("todo", { seen: {}, wait: ["split|乙|tt1"], day: "" }); kv.set("audit-mark", { later: ["none|甲", "split|乙"], done: [] });
const said = []; hub.adminPush = async (m) => { said.push(m.body); }; hub.env = { RATINGS: { admin: async () => ({ pend: [] }) } }; const RealNow = Date.now; Date.now = () => Date.parse("2027-01-04T06:00:00Z");
await hub.todo(["none|甲", "split|乙|tt1"]); eq("先放著的不通知", said, []);
await hub.todo(["none|甲", "split|乙|tt1", "none|丙"]); eq("別的照樣通知", said, ["1 部認不出是哪一部"]);
said.length = 0; await hub.todo(["none|丁"]); await hub.todo([], ["none|丁"]); eq("等著通知、這次查不成的：留著，不當成處理掉了", ((await hub.state.storage.get("todo")).wait || []).includes("none|丁"), true); await hub.todo([]); eq("真的沒有了才拿掉", ((await hub.state.storage.get("todo")).wait || []).includes("none|丁"), false); Date.now = RealNow;
console.log(bad ? `\n${bad} 項不符` : "\n全部通過"); process.exit(bad ? 1 : 0);
