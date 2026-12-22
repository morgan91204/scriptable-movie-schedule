// 備份使用者資料（片單、特典、收藏、評分、短評、管理員的認定、片庫）到一個資料夾，由「備份使用者資料」排程存進不公開的程式庫。
// 只讀不寫。金鑰都從環境變數來，不會印出來：
//   HUB_ADMIN_KEY  網頁版伺服器的管理金鑰（換一張這次用的登入憑證，做完就登出）
//   RATE_ADMIN_KEY 評分伺服器這一次臨時產生的金鑰（排程做完會換掉）
// 用法：node tools/backup.mjs <輸出資料夾>
import fs from "node:fs";
const SITE = process.env.BACKUP_SITE || "https://app.twmovietime.workers.dev";
const RATE = process.env.BACKUP_RATE || "https://movie-ratings.twmovietime.workers.dev";
const out = process.argv[2];
if (!out) throw new Error("要給輸出資料夾");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const save = (name, data) => { const p = `${out}/${name}`; fs.mkdirSync(p.slice(0, p.lastIndexOf("/")), { recursive: true }); fs.writeFileSync(p, JSON.stringify(data, null, 1) + "\n"); };
async function post(url, body, headers = {}) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) }).catch((e) => ({ status: 0, ok: false, json: async () => ({ error: String(e && e.message) }) }));
    if ((r.status === 429 || r.status >= 500 || r.status === 0) && i < 5) { await sleep(r.status === 429 ? 20000 : 4000); continue; }
    return { status: r.status, data: await r.json().catch(() => ({})) };
  }
}
const count = {};

// ── 網頁版伺服器：社群資料表、每個帳號同步的設定、意見回饋 ──
const hubKey = process.env.HUB_ADMIN_KEY || "";
if (hubKey.length < 16) throw new Error("沒有網頁版伺服器的管理金鑰（ADMIN_KEY）");
const login = await post(`${SITE}/api/sync/admin-key`, { key: hubKey });
if (login.status !== 200 || !login.data.token) throw new Error(`管理金鑰登入沒有成功（${login.status}）`);
const token = login.data.token;
try {
  const hub = async (body) => { const r = await post(`${SITE}/api/sync/users`, { token, body: { op: "backup", ...body } }); if (r.status !== 200) throw new Error(`匯出失敗（${r.status} ${r.data.error || ""}）`); return r.data; };
  const first = await hub({ part: "tables" });
  const { tables, prefixes } = first;
  if (!Array.isArray(tables) || !Array.isArray(prefixes)) throw new Error(`伺服器回的不是資料表清單（欄位：${Object.keys(first).join("、")}）：網頁版伺服器可能還是舊版`);
  for (const table of tables) {
    const rows = [];
    for (let after = 0; ; ) { const d = await hub({ part: "sql", table, after }); rows.push(...d.rows); if (!d.next) break; after = d.next; }
    save(`hub/sql/${table}.json`, rows); count[`hub/${table}`] = rows.length;
  }
  for (const prefix of prefixes) {
    const items = [];
    for (let after = ""; ; ) { const d = await hub({ part: "kv", prefix, after }); items.push(...d.items); if (!d.next) break; after = d.next; }
    save(`hub/kv/${prefix.replace(":", "")}.json`, Object.fromEntries(items)); count[`hub/kv ${prefix}`] = items.length;
  }
} finally {
  await post(`${SITE}/api/sync/logout`, { token }).catch(() => null); // 這次用的登入憑證不留著
}

// ── 評分伺服器：總表（管理員的認定在這裡）和每一部片的評分、短評 ──
const rateKey = process.env.RATE_ADMIN_KEY || "";
if (rateKey.length < 32) throw new Error("沒有評分伺服器的管理金鑰");
async function admin(body) {
  for (let i = 0; i < 12; i++) { // 金鑰剛設上去要幾秒才生效：對不上（404）就等一下再試
    const r = await post(`${RATE}/admin`, body, { "x-admin-key": rateKey });
    if (r.status === 404) { await sleep(5000); continue; }
    if (r.status !== 200) throw new Error(`評分伺服器回應 ${r.status}：${r.data.error || ""}`);
    return r.data;
  }
  throw new Error("評分伺服器的金鑰一直沒有生效");
}
// 一個儲存區的全部資料表。新版評分伺服器一頁一頁給（一頁 5000 列）並附上每張表實際有幾列（n）：拿到的比它少就是不完整，整次備份當失敗。
// 舊版伺服器（還沒部署新版時）一張表最多只給 50000 列、超過不會講：剛好拿到 50000 列就當作被截斷。
const OLD_CAP = 50000, WARN_ROWS = 40000;
const big = [];
async function dumpAll(body, what) {
  const first = await admin({ ...body, pg: 1 });
  if (first.error || !first.dump) throw new Error(`評分伺服器沒有給資料（${what}：${first.error || "沒有 dump"}）`);
  const d = first.dump;
  for (const t of Object.keys(d)) {
    let n = first.n ? first.n[t] : d[t].length; // 新版：還有下一頁的表第一頁不給列數（undefined），最後一頁才給
    for (let after = first.next && first.next[t]; after; ) {
      const p = await admin({ ...body, t, after });
      if (!Array.isArray(p.rows)) throw new Error(`評分伺服器沒有給下一頁（${what} 的 ${t}：${p.error || "沒有 rows"}）`);
      d[t].push(...p.rows); after = p.next;
      if (p.n != null) n = p.n; // 列數只有最後一頁有（那一刻的列數，讀到一半有人新增、刪除不會誤判）
    }
    if (!first.n && d[t].length >= OLD_CAP) throw new Error(`${what} 的 ${t} 有 ${d[t].length} 列，到了舊版評分伺服器一次能給的上限，後面的可能沒拿到。這次的備份不完整，不存（先部署新版評分伺服器）`);
    if (first.n && !Number.isFinite(n)) throw new Error(`${what} 的 ${t} 沒有拿到列數，沒辦法確認有沒有拿完整。這次的備份不完整，不存`);
    if (d[t].length < n) throw new Error(`${what} 的 ${t} 應該有 ${n} 列，只拿到 ${d[t].length} 列。這次的備份不完整，不存`);
    if (d[t].length >= WARN_ROWS) big.push(`${what} 的 ${t}：${d[t].length} 列`);
  }
  return d;
}
const index = await dumpAll({ op: "dump-index" }, "總表");
save("ratings/index.json", index);
for (const t of Object.keys(index)) count[`ratings/index ${t}`] = index[t].length;
const keys = Array.from(new Set(["summary", "genre_over", "genre_pending", "notes"].flatMap((t) => (index[t] || []).map((r) => String(r.k || ""))))).filter((k) => k && k.length <= 120).sort();
const movies = {};
let votes = 0, notes = 0, skipped = 0;
for (let i = 0; i < keys.length; i += 6) {
  await Promise.all(keys.slice(i, i + 6).map(async (k) => {
    try {
      const d = await dumpAll({ op: "dump", m: k }, "一部片");
      if (Object.values(d).every((rows) => !rows.length || (rows[0] && "k" in rows[0] && "v" in rows[0] && Object.keys(rows[0]).length === 2))) return; // 只有設定、沒有任何人的資料
      movies[k] = d; votes += (d.votes || []).length; notes += (d.notes || []).length;
    } catch (e) { skipped++; console.log(`讀不到一部片（${String(e.message).slice(0, 80)}）`); }
  }));
}
save("ratings/movies.json", movies);
count["ratings/movies"] = Object.keys(movies).length; count["ratings/votes"] = votes; count["ratings/notes"] = notes;
if (skipped) throw new Error(`有 ${skipped} 部片讀不到，這次的備份不完整，不存`);

save("manifest.json", { at: new Date().toISOString(), count });
console.log("備份內容（只有筆數）：");
for (const [k, v] of Object.entries(count)) console.log(`  ${k}: ${v}`);
for (const x of big) console.log(`::warning::資料表到了 ${WARN_ROWS} 列以上（${x}）。備份已經分頁讀完整，但該檢查這張表為什麼這麼大`);
