// 資料庫醒來時的欄位檢查：做過就跳過、改了程式或沒做完會再做（不上網，用記憶體裡的 SQLite）。執行：node test/schema.mjs
import { DatabaseSync } from "node:sqlite";
import { socialInit } from "../web/social.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const open = () => {
  const db = new DatabaseSync(":memory:"), o = { db, n: 0, fail: "" };
  o.sql = { exec(q, ...a) { o.n++; if (o.fail && q.includes(o.fail)) throw new Error("模擬出錯"); const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
  o.wake = () => { o.n = 0; socialInit(o.sql); return o.n; };
  o.shape = () => db.prepare("SELECT name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name + (r.sql.startsWith("CREATE TABLE") ? ":" + db.prepare(`SELECT name FROM pragma_table_info('${r.name}') ORDER BY name`).all().map((c) => c.name).join(",") : ""));
  o.ver = () => (db.prepare("SELECT v FROM schema_ver").get() || {}).v || "";
  return o;
};
const a = open(); a.wake();
const full = a.shape();
eq("第一次醒來會記下版本", a.ver() !== "", true);
eq("第二次醒來只問一次版本（兩個指令），不檢查欄位", a.wake(), 2);

a.db.exec("ALTER TABLE users DROP COLUMN mh; DROP TABLE bells; UPDATE schema_ver SET v = 'old'");
a.db.exec("INSERT INTO users (uid, name, at) VALUES ('u1', '小美', 1)");
eq("版本不同：缺的欄位、資料表補回來", (a.wake(), a.shape()), full);
eq("原本的資料還在", a.db.prepare("SELECT name, mh FROM users").all().map((r) => [r.name, r.mh]), [["小美", 0]]);

const live = open(); live.wake(); live.db.exec("DROP TABLE schema_ver"); // 這次改版前就在線上的資料庫：欄位都有，只是沒有版本
eq("改版前的資料庫照樣接得上", [live.wake() > 50, live.wake(), live.shape().join() === full.join()], [true, 2, true]);

const f = open(); f.fail = "TABLE IF NOT EXISTS bells"; let threw = false; try { f.wake(); } catch (_) { threw = true; }
eq("做到一半出錯：不記版本", [threw, f.ver()], [true, ""]);
f.fail = ""; eq("下次醒來補完", (f.wake(), [f.shape().join() === full.join(), f.ver() !== ""]), [true, true]);

const big = open(); big.wake(); // 資料很多：索引一天只建一個，全部建好之前不可以記成做完
big.db.exec("DROP INDEX activity_at; DROP INDEX entries_uid_at; DROP INDEX activity_actor; DROP TABLE schema_ver; WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 30001) INSERT INTO entries (uid, k, at) SELECT 'u', i, i FROM n");
const real = Date.now, vers = [];
for (let d = 0; d < 3; d++) { Date.now = () => real() + d * 864e5; big.wake(); vers.push(big.ver() !== ""); }
Date.now = real;
eq("索引分三天建：第三天全部建好才記版本", [vers, big.wake(), big.shape().join() === full.join()], [[false, false, true], 2, true]);
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
