// 票根樣式回報：審核頁怎麼寫、伺服器的三種狀態（還沒審、處理完、等著畫）和照片什麼時候刪。不上網。node test/stub-review.mjs
import { buildSync } from "esbuild"; import { DatabaseSync } from "node:sqlite";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { social, socialInit } from "../web/social.js";
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(a)}\n    應該 ${JSON.stringify(b)}`}`); };
const o = path.join(os.tmpdir(), `stub-review-${process.pid}.mjs`);
buildSync({ entryPoints: [new URL("../src/stub-review.ts", import.meta.url).pathname], bundle: true, format: "esm", outfile: o, logLevel: "error" });
const r = await import(o); fs.unlinkSync(o);
const x = { id: 1, cinema: "甲", paper: "card", dir: "h", color: "#F3DE8A", year: 2025, note: "", url: "u", at: 0, done: 0, name: "" }, DAY = 864e5;
eq("寫法：有名字的顏色寫名字、照片抓的寫色碼", [r.stubFacts(x), r.stubFacts({ ...x, color: "#3A5FA8", year: 0 })], ["黃・紙卡・橫式・2025 年", "#3A5FA8・紙卡・橫式"]);
eq("照片剩幾天", [r.stubLeft(x, 0), r.stubLeft(x, 29.5 * DAY), r.stubLeft(x, 31 * DAY), r.stubLeft({ ...x, url: "" }, 0)], [30, 1, 0, -1]);

const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((y) => y.toString(16).padStart(2, "0")).join("");
const db = new DatabaseSync(":memory:"), sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
socialInit(sql);
const kv = new Map(); let boss = false;
const hub = { env: {}, bump() {}, usageAccount() {}, isAdmin: async () => boss, adminSess: async () => boss, adminPush: async () => 0, socialPush: async () => 0, state: { waitUntil() {}, storage: { sql, get: async (k) => kv.get(k) } } };
const call = async (op, body = {}) => { const q = await social(hub, "/social/" + op, { token, ...body }); return { st: q.status, ...(await q.json()) }; };
const token = await sha("token|a"), uid = await sha("片刻|a"); kv.set("t:" + (await sha(token)), { uid });
const up = (url, at = Date.now()) => { const cols = sql.exec("PRAGMA table_info(uploads)").toArray(), v = { uid, url, del: "", kind: "stub", at, gone: 0 }, use = cols.filter((c) => c.name in v || (c.notnull && c.dflt_value === null && !c.pk)); sql.exec(`INSERT INTO uploads (${use.map((c) => c.name)}) VALUES (${use.map(() => "?")})`, ...use.map((c) => v[c.name] ?? (/INT/.test(c.type) ? 0 : ""))); };
const gone = (url) => sql.exec("SELECT gone FROM uploads WHERE url = ?", url).toArray()[0].gone;
for (const u of ["p1", "p2"]) { up(u); eq("回報 " + u, (await call("stub-report", { cinema: "甲影城", paper: "card", dir: "h", color: "#F3DE8A", url: u })).st, 200); }
eq("一般人看不到、不能處理", [(await call("stub-list")).st, (await call("stub-done", { id: 1, to: 2 })).st], [403, 403]);
boss = true;
const list = async () => (await call("stub-list")).list.map((y) => [y.id, y.done, y.url]);
eq("等著畫：不算待處理，照片還在", [(await call("stub-done", { id: 1, to: 2 })).st, (await call("stub-list", { count: 1 })).open, gone("p1"), await list()], [200, 1, 0, [[2, 0, "p2"], [1, 2, "p1"]]]);
eq("亂給的狀態不收", [(await call("stub-done", { id: 2, to: 0 })).st, (await call("stub-done", { id: 2, to: "2" })).st], [400, 400]);
eq("畫好了：照片刪掉", [(await call("stub-done", { id: 1, to: 1 })).st, gone("p1"), await list()], [200, 1, [[2, 0, "p2"], [1, 1, ""]]]);
eq("處理完的、不存在的不能放回等著畫，會說原因", [await call("stub-done", { id: 1, to: 2 }).then((y) => [y.st, y.error]), (await call("stub-done", { id: 99, to: 2 })).st, (await list())[1]], [[409, "這則已經處理過了"], 409, [1, 1, ""]]);
eq("舊版 App 沒帶狀態：照舊是處理完", [(await call("stub-done", { id: 2 })).st, gone("p2"), (await call("stub-list", { count: 1 })).open], [200, 1, 0]);
up("p3"); await call("stub-report", { cinema: "乙影城", paper: "card", dir: "v", color: "#F3DE8A", url: "p3" }); await call("stub-done", { id: 3, to: 2 });
sql.exec("UPDATE uploads SET at = ? WHERE url = 'p3'", Date.now() - 31 * DAY); await call("stub-list"); eq("等著畫的照片滿 30 天照樣刪，那一則留著", [gone("p3"), (await list()).find((y) => y[0] === 3)], [1, [3, 2, ""]]);
console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
