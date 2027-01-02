// 管理員「貼文管理」：每一則是誰發的要對，而且不可以一部片一部片輪流去問。不上網，資料庫是記憶體裡的。node test/admin-notes.mjs
import { DatabaseSync } from "node:sqlite";
import { register } from "node:module";
const stub = "data:text/javascript," + encodeURIComponent("export class DurableObject { constructor(c, e) { this.ctx = c; this.env = e; } } export class WorkerEntrypoint { constructor(c, e) { this.ctx = c; this.env = e; } }");
register("data:text/javascript," + encodeURIComponent(`export const resolve = (s, c, n) => s === "cloudflare:workers" ? { url: ${JSON.stringify(stub)}, shortCircuit: true } : n(s, c);`));
const { Movie, Index, AdminRpc } = await import("../worker/index.js");
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應為 ${JSON.stringify(want)}`)); };
const LAG = 50; // 叫醒一部片的資料庫要等多久（毫秒）
let asked = [], busy = 0, peak = 0;
const env = {};
const space = (Cls, slow) => {
  const live = {};
  return { live, idFromName: (n) => n, get: (n) => {
    if (!live[n]) {
      const db = new DatabaseSync(":memory:");
      const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; } };
      live[n] = new Cls({ storage: { sql, transactionSync: (f) => f() }, blockConcurrencyWhile: (f) => f() }, env);
    }
    return new Proxy(live[n], { get: (o, f) => async (...a) => {
      if (slow && f === "noteAuthors") { asked.push(n); peak = Math.max(peak, ++busy); await new Promise((r) => setTimeout(r, LAG)); busy--; }
      return structuredClone(await o[f](...a));
    } });
  } };
};
env.MOVIE = space(Movie, true); env.INDEX = space(Index, false);
const admin = async (b) => { asked = []; peak = 0; return new AdminRpc({}, env).admin(b); };
const acct = (c) => "u_" + c.repeat(40);
let at = 1000;
const add = (k, dev, x, parent = 0, hidden = 0) => { env.MOVIE.get(k); env.MOVIE.live[k].sql.exec("INSERT INTO notes (dev, x, at, parent, hidden) VALUES (?, ?, ?, ?, ?)", dev, x, at++, parent, hidden); };
const films = Array.from({ length: 30 }, (_, i) => "片" + String(i).padStart(2, "0"));
films.forEach((k, i) => add(k, i % 3 ? acct("a") : "guest-device-" + i, "貼文" + i));
for (const k of films.slice(0, 10)) add(k, acct("b"), "留言" + k, 1);
add("片29", acct("c"), "被隱藏的", 0, 1);
add("片28", acct("d"), "被隱藏的留言", 1, 1);
for (const k of films) await env.MOVIE.live[k].syncNotes(k, true);
const who = (rows) => Object.fromEntries(rows.map((n) => [n.x, n.a ? n.a[0] : ""]));
const want = { ...Object.fromEntries(films.map((k, i) => ["貼文" + i, i % 3 ? "a" : ""])), ...Object.fromEntries(films.slice(0, 10).map((k) => ["留言" + k, "b"])) };
const sort = (o) => Object.entries(o).sort();

let r = await admin({ op: "recent" });
eq("補登完之前：每一則是誰發的都對", sort(who(r.recent)), sort(want));
await env.INDEX.get("all").postsReady(true);
r = await admin({ op: "recent" });
eq("每一則是誰發的都對（帳號、訪客、留言）", sort(who(r.recent)), sort(want));
eq("新的在前、總數對", [r.recent[0].x, r.total], ["留言片09", 40]);
eq("只問有留言的片", asked.sort(), films.slice(0, 10));
eq("同時問，不是輪流", peak, 10);
r = await admin({ op: "flagged" });
eq("待複查：被隱藏的貼文、留言都認得出是誰", who(Object.values(r.flagged).flat()), { 被隱藏的留言: "d", 被隱藏的: "c" });
eq("待複查：總表有的不用問", asked, ["片28"]);
{ // 處理過的不再算待處理：管理員隱藏、按沒問題都算；自動隱藏的還要審
  const at = (r, x) => Object.entries(r.flagged).flatMap(([m, l]) => l.map((n) => ({ ...n, m }))).find((n) => n.x === x), n = at(r, "被隱藏的");
  eq("自動隱藏的還沒處理", [n.hidden, n.keep], [1, 0]);
  await admin({ op: "hide", m: n.m, id: n.id }); const h = at(await admin({ op: "flagged" }), "被隱藏的"); eq("按「維持隱藏」：處理過了、照樣隱藏", [h.hidden, h.keep], [1, 1]);
  await env.MOVIE.get(n.m).report(acct("b"), n.id, "spam", n.m); eq("隱藏的又被檢舉：不用再審", at(await admin({ op: "flagged" }), "被隱藏的").keep, 1);
  await admin({ op: "restore", m: n.m, id: n.id }); eq("恢復：看得到了", ((y) => [y.hidden, y.keep])(at(await admin({ op: "flagged" }), "被隱藏的")), [0, 1]);
  for (const c of "efghij") await env.MOVIE.get(n.m).report(acct(c), n.id, "abuse", n.m); eq("按過沒問題又被檢舉：要再審，但不自動隱藏", ((y) => [y.hidden, y.keep])(at(await admin({ op: "flagged" }), "被隱藏的")), [0, 0]);
}
// 用量「評分」「貼文」點進去的明細：跟合計同一份資料
{
  const ix = env.INDEX.get("index") && env.INDEX.live[Object.keys(env.INDEX.live)[0]];
  ix.sql.exec("DELETE FROM summary"); for (const [k, d] of [["甲", "0,0,0,0,0,0,0,2,0,1"], ["乙", "1,0,0,0,0,0,0,0,0,0"], ["丙", "0,0,0,0,0,0,0,0,0,0"]]) ix.sql.exec("INSERT INTO summary (k, d) VALUES (?, ?)", k, d);
  const { more, error } = await admin({ op: "stats-more" }), sum = more.notes.reduce((a, x) => a + x.n, 0);
  eq("評分明細：1～10 分各幾次、最多人評分的片、平均", [error, more.dist, more.votes], [undefined, [1, 0, 0, 0, 0, 0, 0, 2, 0, 1], [{ k: "甲", n: 3, avg: 8.7 }, { k: "乙", n: 1, avg: 1 }]]);
  eq("貼文明細：多的在前", [more.notes.length > 0 && more.notes.every((x, i) => !i || more.notes[i - 1].n >= x.n), sum >= more.notes.length], [true, true]);
}
console.log(bad ? `${bad} 項不對` : "全部通過");
process.exit(bad ? 1 : 0);
