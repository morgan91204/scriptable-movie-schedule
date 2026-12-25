// 每天清晨自動放給手機 App：哪幾天要放、暫停和收回、沒成功的通知（不上網）。執行：node test/live-auto.mjs
import { DatabaseSync } from "node:sqlite";
import { decide } from "../tools/live-auto.mjs";
import { PushHub } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const H = 3600e3, now = Date.parse("2026-12-26T21:00:00Z");
// 提交寫成「程式-流水號」：同一個字母開頭的，App 用到的程式一樣
const go = (head, last, runs) => decide({ head, last, now, runs: runs.map(([sha, h]) => ({ sha, at: now - h * H })), same: (a, b) => a[0] === b[0] });
eq("跑滿 6 小時：放", go("b1", "a1", [["b1", 7], ["a1", 30]]).go, true);
eq("還沒滿 6 小時：不放", go("b1", "a1", [["b1", 5], ["a1", 30]]).go, false);
eq("只改伺服器又部署過：從 App 的程式上線那次算起", go("b3", "a1", [["b3", 1], ["b2", 3], ["b1", 8], ["a1", 30]]).go, true);
eq("換過又換回來：中間那段不算", go("b2", "a1", [["b2", 2], ["c1", 5], ["b1", 20]]).go, false);
eq("跟上次放出（或剛收回）的一樣：不放", go("b2", "b1", [["b2", 20]]).go, false);
eq("還沒部署到網站：不放", go("b1", "a1", [["a1", 30]]).go, false);
eq("不知道上次放的是哪個：照 6 小時判斷", go("b1", "", [["b1", 7]]).go, true);

const kv = new Map(), db = new DatabaseSync(":memory:"), sent = [], calls = [];
const sql = { exec: (q, ...a) => { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; } };
const hub = new PushHub({ storage: { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)) }, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, { GH_DISPATCH_TOKEN: "x", ASSETS: { fetch: async () => new Response("{}", { status: 404 }) } });
hub.adminPush = async (n) => { sent.push(n.title); return 1; };
let runs = [], start = 204;
globalThis.fetch = async (u, o) => { if (o && o.method === "POST") { calls.push(JSON.parse(o.body).inputs.op); return new Response(null, { status: start }); } return Response.json({ workflow_runs: runs }); };
const T = Date.now(), at = (t) => new Date(t).toISOString(), look = async () => (await (await hub.appLive("")).json()).auto;
eq("一開始就是打開的", await look(), true);
await hub.fetch(new Request("https://hub/__live", { method: "POST", body: '{"op":"auto"}' })); eq("清晨啟動「自動」", calls, ["自動"]);
await hub.liveAuto(T); runs = [{ created_at: at(T + 5000), status: "completed", conclusion: "success" }];
eq("成功：不通知", [await hub.liveCheck(T + 3 * H), sent.length], [false, 0]);
await hub.liveAuto(T); runs = [{ created_at: at(T + 2 * H), status: "completed", conclusion: "success" }, { created_at: at(T + 5000), status: "completed", conclusion: "failure" }, { created_at: at(T - H), status: "completed", conclusion: "success" }];
eq("清晨那次失敗：通知一次", [await hub.liveCheck(T + 3 * H), await hub.liveCheck(T + 4 * H), sent.length], [true, false, 1]);
start = 500; await hub.liveAuto(T); eq("連啟動都失敗：也通知", [await hub.liveCheck(T + 3 * H), sent.length], [true, 2]); start = 204;
calls.length = 0; runs = [];
await hub.appLive("auto-off"); eq("暫停後清晨不啟動", [await look(), await hub.liveAuto(T), calls.length], [false, false, 0]);
await hub.appLive("auto-on"); eq("再打開", [await look(), await hub.liveAuto(T)], [true, true]);
await hub.appLive("back"); eq("收回：一起暫停", [calls.at(-1), await look()], ["收回", false]);
eq("亂寫的指令不收", (await hub.appLive("xx")).status, 400);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
