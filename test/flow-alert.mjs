// 資料排程太久沒成功的通知（不上網）。執行：node test/flow-alert.mjs
import { DatabaseSync } from "node:sqlite";
import { PushHub, flowAlertPlan } from "../web/push.js";
import { flowState } from "../web/flows.js";
import { DATA_FLOWS } from "../src/flows.ts";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const now = Date.parse("2026-12-24T06:00:00Z"), H = 3600e3;
const SIX = ["meta", "boxoffice", "community", "ratings", "backup-user", "backup"];
const lateH = Object.fromEntries(DATA_FLOWS.map((f) => [f.id, f.lateH]));
/** 各排程上次成功是幾小時前（沒寫的 = 1 小時前）；"x" = 問不到 */
const st = (o = {}, t = now) => SIX.map((id) => (o[id] === "x" ? { id, error: 403 } : { id, ok: t - (o[id] ?? 1) * H }));
const run = (s, sent = {}, night = false, t = now) => flowAlertPlan(s, sent, t, night);
eq("管的就是這六個", DATA_FLOWS.filter((f) => !f.own).map((f) => f.id), SIX);
eq("都正常：不通知", run(st()), { note: null, sent: {} });
for (const id of SIX) eq(`${id}：剛好 ${lateH[id]} 小時不算、多 1 毫秒就算`, [run(st({ [id]: lateH[id] })).note, Object.keys(run(st({ [id]: lateH[id] }), {}, false, now + 1).sent)], [null, [id]]);
const one = run(st({ meta: 4 }));
eq("一個落後：標題寫哪一個，點了開排程狀況", one.note, { title: "資料排程落後：場次與電影資料", body: "最後一次成功：12/24 10:00", url: "/?tab=admin", tag: "admin-flow" });
eq("重複檢查：不再通知", run(st({ meta: 5 }, now + H), one.sent, false, now + H), { note: null, sent: one.sent });
const back = run(st({}, now + 2 * H), one.sent, false, now + 2 * H);
eq("恢復：忘掉、不出聲", back, { note: null, sent: {} });
eq("恢復後再壞：重新通知", !!run(st({ meta: 4 }, now + 9 * H), back.sent, false, now + 9 * H).note, true);
eq("夜裡恢復過又壞（沒看到恢復）：早上也重新通知", !!run(st({ meta: 6 }, now + 18 * H), one.sent, false, now + 18 * H).note, true);
eq("夜間：不發、不記，早上補", [run(st({ meta: 4 }), {}, true), !!run(st({ meta: 9 }, now + 5 * H), {}, false, now + 5 * H).note], [{ note: null, sent: {} }, true]);
eq("問不到：不通知", run(st(Object.fromEntries(SIX.map((id) => [id, "x"])))), { note: null, sent: {} });
eq("問不到：不當作恢復", run(st({ meta: "x" }), one.sent), { note: null, sent: one.sent });
eq("沒有成功紀錄：不判斷", run([{ id: "meta", ok: 0, fails: 12 }]), { note: null, sent: {} });
const many = run(st({ meta: 4, boxoffice: 5, community: "x", backup: 300 }));
eq("好幾個同時落後：合成一則", [many.note.title, many.note.body, Object.keys(many.sent)], ["有 3 個資料排程落後", "最後一次成功：場次與電影資料 12/24 10:00、票房 12/24 09:00、電影資料備份 12/12 02:00", ["meta", "boxoffice", "backup"]]);
eq("已經通知過一個、又多一個：只說新的", run(st({ meta: 4, ratings: 15 }), one.sent).note.title, "資料排程落後：歷年電影評分");
eq("手機 App 換新版、Mac 有自己的通知：不管", run([{ id: "app-live", ok: 1 }, { id: "mac", ok: 1 }]).note, null);

// 向 GitHub 查
let asks = [], reply;
globalThis.fetch = async (u, o) => { const q = new URL(u), a = { id: /workflows\/(.+)\.yml/.exec(q.pathname)[1], ok: q.searchParams.get("status") === "success", token: !!o.headers.authorization }; asks.push(a); return reply(a); };
const T = Date.now(), r = (conclusion, h) => ({ status: conclusion ? "completed" : "in_progress", conclusion, created_at: new Date(T - h * H).toISOString(), updated_at: new Date(T - h * H).toISOString() });
const runs = (...x) => Response.json({ workflow_runs: x }), env = { GH_DISPATCH_TOKEN: "x" };
const look = async (f) => { asks = []; reply = f; const x = await flowState("meta", env); return [x.state.error ?? "", x.state.ok ? Math.round((T - x.state.ok) / H) : 0, x.state.fails ?? "", x.asked === asks.length && x.asked]; };
eq("正在跑、失敗、上次成功", await look(() => runs(r("", 0), r("failure", 1), r("success", 2))), ["", 2, 1, 1]);
eq("最近幾次全失敗：另外問最後一次成功", await look((a) => (a.ok ? runs(r("success", 20)) : runs(...Array.from({ length: 12 }, (_, i) => r("failure", i))))), ["", 20, 12, 2]);
eq("權杖失效：不帶權杖再問", await look((a) => (a.token ? new Response("", { status: 401 }) : runs(r("success", 5)))), ["", 5, 0, 2]);
eq("GitHub 出錯：問不到", await look(() => new Response("", { status: 502 })), [502, 0, "", 1]);
eq("連不上：問不到", await look(() => { throw new Error("x"); }), [0, 0, "", 1]);
eq("回的內容不對：問不到", await look(() => Response.json({})), [0, 0, "", 1]);

// 接到推播：先記再發、第二輪不重發
const hubOf = (env) => {
  const kv = new Map(), db = new DatabaseSync(":memory:"), sent = [];
  const sql = { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } };
  const hub = new PushHub({ storage: { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)) }, waitUntil() {} }, env);
  hub.adminPush = async (n) => { sent.push(n.title); return 1; };
  return { hub, sent, kv };
};
{
  const { hub, sent, kv } = hubOf({ PUSH_ANY_HOUR: "1" });
  reply = (a) => runs(r("success", a.id === "meta" || a.id === "boxoffice" ? 4 : 0));
  eq("通知管理員一次（回傳連了幾次）", [await hub.flowAlert(), await hub.flowAlert(), sent], [7, 6, ["有 2 個資料排程落後"]]);
  reply = () => runs(r("success", 0)); await hub.flowAlert(); eq("恢復後清掉", kv.get("flowalert"), {});
}
{
  const { hub, sent } = hubOf({}), real = Date.now;
  reply = () => runs(r("success", 999)); asks = [];
  Date.now = () => Date.parse("2026-12-24T18:00:00Z"); // 台灣時間凌晨 2 點
  const n = await hub.flowAlert(), q = asks.length; Date.now = real;
  eq("夜間：不查也不發", [n, q, sent], [0, 0, []]);
}
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
