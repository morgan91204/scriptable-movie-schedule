// 從不公開的備份匯回貼文（tools/notes-of-backup.mjs）：評分伺服器是真的程式，備份是它自己匯出的那一份。不上網。執行：node test/notes-backup.mjs
import { DatabaseSync } from "node:sqlite";
import { register } from "node:module";
import { missing, notesOf } from "../tools/notes-of-backup.mjs";
const stub = "data:text/javascript," + encodeURIComponent("export class DurableObject { constructor(c, e) { this.ctx = c; this.env = e; } } export class WorkerEntrypoint { constructor(c, e) { this.ctx = c; this.env = e; } }");
register("data:text/javascript," + encodeURIComponent(`export const resolve = (s, c, n) => s === "cloudflare:workers" ? { url: ${JSON.stringify(stub)}, shortCircuit: true } : n(s, c);`));
const { Movie, Index } = await import("../worker/index.js");
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(a)}\n    應該 ${JSON.stringify(b)}`}`); };
const sqlOf = () => { const db = new DatabaseSync(":memory:"); return { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; } }; };
const server = () => {
  const env = {}, space = (Cls) => { const live = {}; return { idFromName: (n) => n, get: (n) => { const m = new Map(); return (live[n] ||= new Cls({ storage: { get: async (k) => m.get(k), put: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k), getAlarm: async () => null, setAlarm: async () => {}, sql: sqlOf(), transactionSync: (f) => f() }, blockConcurrencyWhile: (f) => f() }, env)); } }; };
  env.MOVIE = space(Movie); env.INDEX = space(Index);
  return { movie: (k) => env.MOVIE.get(k), notes: () => env.INDEX.get("all").allNotes() };
};
const K = "測試片", a = server(), m = a.movie(K), put = (dev, x, sp, at, more = {}) => m.sql.exec("INSERT INTO notes (dev, x, sp, at, hidden, del, rs) VALUES (?, ?, ?, ?, ?, ?, ?)", dev, x, sp, at, more.hidden || 0, more.del || 0, more.rs || 0);
m.sql.exec("INSERT INTO votes (dev, score, at) VALUES (?, ?, ?)", "d1", 8, 1);
put("d1", "好看", 0, 1000); put("d2", "結局有雷", 1, 2000, { rs: 6 }); put("d3", "被隱藏的", 0, 3000, { hidden: 1 }); put("d4", "刪掉的", 0, 4000, { del: 1 });
const dump = (await m.dump({ pg: 1 })).dump, got = notesOf({ [K]: dump, 空的: { votes: [], notes: [] } });
eq("只挑看得到的，分數、有雷、時間都對，不帶作者", got, { [K]: [{ id: 2, x: "結局有雷", sp: 1, s: 6, at: 2000 }, { id: 1, x: "好看", sp: 0, s: 8, at: 1000 }] });
eq("跟現在的比：還在的、改過文字的不用匯；不見的要匯", missing(got, { [K]: [{ id: 1, x: "好看（改過）", at: 1000 }] }), { [K]: [got[K][0]] });
eq("編號一樣、但是另一則（伺服器重建後從 1 開始編）：照樣要匯", missing(got, { [K]: [{ id: 1, x: "新的一則", at: 9999 }, { id: 2, x: "結局有雷", at: 5 }] }), { [K]: [got[K][1]] });
const b = server(), r1 = await b.movie(K).importNotes(got[K], K), r2 = await b.movie(K).importNotes(got[K], K);
eq("匯進空的伺服器：2 則；再匯一次不重複", [r1.added, r2.added], [2, 0]);
eq("匯回後看到的跟原本一樣", ((await b.notes())[K] || []).map((n) => [n.x, n.sp, n.s, n.at]), [["結局有雷", 1, 6, 2000], ["好看", 0, 8, 1000]]);
console.log(bad ? `${bad} 項沒過` : "都通過");
process.exit(bad ? 1 : 0);
