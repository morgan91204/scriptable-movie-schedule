// 站長公告：草稿、先算會送給幾台、夜間、今天幾則、發送、首頁卡片（不上網，推送服務是假的）。執行：node test/news.mjs
import { DatabaseSync } from "node:sqlite";
import { PushHub } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const at = (hour) => Date.UTC(2026, 11, 24, hour - 8, 30); // 台灣時間 12/24 幾點半
let now = at(14);
Date.now = () => now;
const RealDate = Date;
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
const kv = new Map(); let alarm = 0;
const storage = {
  sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k), getAlarm: async () => null, setAlarm: async (t) => { alarm = t; },
  list: async ({ prefix, limit = 1000, startAfter = "" }) => new Map([...kv].filter(([k]) => k.startsWith(prefix) && k > startAfter).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, limit)),
};
const hub = new PushHub({ storage, waitUntil() {} }, {});
const bc = async (x) => { const r = await hub.broadcast(x, { uid: "admin" }); return { st: r.status, ...(await r.json()) }; };
// 三台裝置：兩台登入、一台沒登入；其中一台關掉站長公告
for (const [i, s] of [{ u: "a" }, { u: "b", prefs: { news: false } }, {}].entries()) kv.set("s:" + i, { endpoint: "https://example.invalid/" + i, ...s });

const first = await bc({ list: true });
eq("預先放好的草稿兩份", first.drafts.length, 2);
now += 1000; // 草稿編號用時間：跟預先放好的錯開
const saved = await bc({ draft: "save", title: "測試", body: "", url: "/?tab=fest", aud: "in", inapp: false });
eq("草稿記得「也放在首頁」關著", (await bc({ list: true })).drafts[0].inapp, false);
await bc({ draft: "save", id: saved.id, title: "測試", body: "內文", url: "/?tab=fest", aud: "in", inapp: true });
eq("同一份草稿再存：不多一份、開關跟著改", await bc({ list: true }).then((r) => [r.drafts.length, r.drafts[0].inapp]), [3, true]);

const dry = await bc({ title: "一", body: "內文", aud: "all" });
eq("先算幾台：不會發", [dry.dry, dry.total, dry.today, dry.max, dry.each, dry.night, dry.notice, (await bc({ list: true })).log.length], [true, 2, 0, 6, 2, false, null, 0]);
eq("首頁卡片到 7 天後", dry.until, now + 7 * 864e5);
eq("沒寫內文不行", (await bc({ title: "一", body: " ", go: true })).st, 400);

now = at(23);
eq("夜間先說", (await bc({ title: "一", body: "內文" })).night, true);
const go = await bc({ id: saved.id, title: "一", body: "內文", aud: "all", go: true });
eq("夜間發：先排著", [go.total, go.night, alarm > now], [2, true, true]);
const l1 = await bc({ list: true });
eq("列表寫夜間排著、草稿拿掉、放在首頁", [l1.log[0].night, l1.log[0].done, l1.drafts.length, l1.notice.title], [true, false, 2, "一"]);
eq("同一則馬上又送來：當作同一則", await bc({ title: "一", body: "內文", aud: "all", go: true }).then(async (r) => [r.st, r.again, (await bc({ list: true })).log.length]), [200, true, 1]);
eq("還沒送完不能再發", (await bc({ title: "二", body: "內文", go: true })).st, 409);
const d2 = await bc({ title: "二", body: "內文", aud: "in" });
eq("再算一次：今天 1 則、會換掉哪一張", [d2.total, d2.today, d2.notice.title], [1, 1, "一"]);
now = at(32);
await hub.broadcastStep();
const l2 = await bc({ list: true });
eq("早上送完", [l2.log[0].done, l2.log[0].night, l2.job], [true, undefined, null]);
await bc({ notice: "off" });
eq("從首頁收掉", (await bc({ list: true })).notice, null);
await bc({ title: "三", body: "內文", aud: "all", inapp: false, go: true });
for (let i = 0; i < 5; i++) await bc({ title: "多" + i, body: "內文", inapp: true, aud: "all", go: true });
eq("一天最多 6 則", [(await bc({ title: "七", body: "內文" })).today, (await bc({ title: "七", body: "內文", go: true })).st], [6, 429]);

// App 測試頁：請大家安裝 App 的公告不送給已經在用 iPhone App 的裝置
now = at(14 + 48);
kv.set("s:9", { endpoint: "https://api.push.apple.com/3/device/" + "a".repeat(64), u: "c" });
eq("App 測試頁：iPhone App 不算、不送；別的公告照送", [(await bc({ title: "測", body: "內文", url: "/test/" })).total, (await bc({ title: "測", body: "內文", url: "/" })).total], [2, 3]);
const t = await bc({ title: "測", body: "內文", url: "/test/", go: true });
eq("網址存得進去、只處理兩台", await bc({ list: true }).then((r) => [t.total, r.log[0].url, r.notice.url, kv.has("bn:0"), kv.has("bn:9")]), [2, "/test/", "/test/", true, false]);
let sentUrl = null; const f0 = hub.bcWants.bind(hub); hub.bcWants = (s, a, u) => { sentUrl = u; return f0(s, a, u); };
now += 200e3; await hub.broadcastStep(); kv.delete("bc:job"); kv.delete("bc:log");
await bc({ title: "測二", body: "內文", url: "/test/", go: true });
eq("App 測試頁的推播打開片刻、不直接開 /test/", sentUrl, "/?tab=apptest");
// 本月主題片單：伺服器認得這一頁；沒登入的也讀得到主題，但碰不到別的要登入的功能
await bc({ draft: "save", title: "片單", body: "內文", url: "/?tab=month" });
eq("公告可以開本月主題片單", (await bc({ list: true })).drafts[0].url, "/?tab=month");
{ const { social, socialInit } = await import("../web/social.js"); socialInit(sql); now = Date.UTC(2027, 0, 1, 1);
  const r = await social(hub, "/social/month", {}), d = await r.json();
  eq("沒登入也讀得到這個月的主題", [r.status, d.mon.th, d.mon.n, d.todo], [200, "ama", 0, []]);
  eq("沒登入：徽章照樣要登入", (await social(hub, "/social/badges", {})).status, 401); }
console.log(bad ? `${bad} 項沒過` : "全部通過");
process.exit(bad ? 1 : 0);
