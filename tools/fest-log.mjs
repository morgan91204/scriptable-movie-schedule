// 影展紀錄（fest-log.json，幾十 KB）：每個片名參加過哪些台灣的影展（含往年的），電影頁資訊欄的桂冠、收藏的片在影展結束後該開哪一頁都看這一份。
// 用法：node tools/fest-log.mjs <這次的 festival.json> <輸出檔>；環境變數 FESTIVAL_BASE = data 分支的網址（讀上一份、往年的存檔、歷年評分的電影編號）
//  { updated, fests: [[影展代碼, 名稱, 開始日, 結束日]…]（新的在前）, films: { 片名鍵: [[fests 的第幾個, 片長]…] }, yr: { 片名鍵: 上映年 } }
//  yr：同一個片名在台灣有兩部不同的片上映過（《炎上》1958 年的老片和 2026 年的新片，片長也差不多），只有這一年上映的那一部才算
//  updated 只在內容有變時才換：沒變就跟上一份一模一樣，手機不用重抓
import fs from "node:fs";
import path from "node:path";

/** prev = 上一份（沒有就 null）；lists = 這次讀到的影展（今年的主檔、往年的存檔）；box = 歷年票房 { 年: [{name, release}] }；idOf(片名鍵, 上映年) = 電影編號 */
export function buildFestLog(prev, lists, box, idOf, keyOf, now) {
  const fests = new Map(), films = {};
  const add = (k, id, mins) => { const l = (films[k] ||= []); const o = l.find((x) => x[0] === id); if (!o) l.push([id, mins]); else if (!o[1]) o[1] = mins; };
  for (const f of lists.flat()) {
    if (!f || !/-\d{4}$/.test(f.id || "") || !(f.films || []).length || !(f.sessions || []).length) continue;
    fests.set(f.id, [f.id, f.name, f.start, f.end]);
    for (const m of f.films) { const k = keyOf(m.title); if (k) add(k, f.id, Number(m.mins) || 0); }
  }
  // 這次沒讀到的影展（往年的）照上一份留著；這次有讀到的以這次為準
  const old = prev && Array.isArray(prev.fests) && prev.films ? prev : { fests: [], films: {} };
  const kept = new Set(old.fests.filter((f) => !fests.has(f[0])).map((f) => f[0]));
  for (const f of old.fests) if (kept.has(f[0])) fests.set(f[0], f);
  for (const [k, l] of Object.entries(old.films)) for (const [i, mins] of l) if (old.fests[i] && kept.has(old.fests[i][0])) add(k, old.fests[i][0], mins);
  const order = [...fests.values()].sort((a, b) => b[2].localeCompare(a[2]) || a[0].localeCompare(b[0]));
  const at = new Map(order.map((f, i) => [f[0], i]));
  const out = {}, yr = {}, rel = {};
  for (const l of Object.values(box || {})) for (const x of l) { const k = keyOf(x.name), y = Number(String(x.release || "").slice(0, 4)); if (films[k] && y) (rel[k] ||= new Set()).add(y); }
  for (const k of Object.keys(films).sort()) {
    out[k] = films[k].map(([id, mins]) => [at.get(id), mins]).sort((a, b) => a[0] - b[0]);
    const ys = [...(rel[k] || [])];
    if (ys.length < 2 || new Set(ys.map((y) => idOf(k, y) || "?" + y)).size < 2) continue; // 只上映過一次，或每一次都是同一部片（重映）
    const fy = Number(order[out[k][0][0]][2].slice(0, 4));
    yr[k] = ys.sort((a, b) => Math.abs(a - fy) - Math.abs(b - fy) || b - a)[0];
  }
  const body = { fests: order, films: out, yr };
  const same = prev && JSON.stringify({ fests: prev.fests, films: prev.films, yr: prev.yr }) === JSON.stringify(body);
  return { updated: same ? prev.updated : now, ...body };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [festPath, outPath] = process.argv.slice(2);
  const { buildSync } = await import("esbuild");
  const tmp = path.join(fs.mkdtempSync("/tmp/festlog-"), "core.mjs");
  buildSync({ entryPoints: [new URL("../src/core.ts", import.meta.url).pathname], bundle: true, format: "esm", outfile: tmp, logLevel: "error" });
  const { communityKey } = await import(tmp);
  const base = process.env.FESTIVAL_BASE || "";
  // 404 = 還沒有這個檔（null）；連不上就停下來、這次不寫：上一份沒讀到就重建，往年的紀錄會不見
  const get = async (f) => { const r = await fetch(`${base}/${f}?t=${Date.now()}`, { signal: AbortSignal.timeout(30000) }); if (r.status === 404) return null; if (!r.ok) throw new Error(`${f}：${r.status}`); return r.json(); };
  const fest = JSON.parse(fs.readFileSync(festPath, "utf8"));
  const prev = await get("fest-log.json");
  const lists = [fest.festivals || []];
  const have = new Set((fest.festivals || []).map((f) => String(f.end).slice(0, 4)));
  for (const y of fest.years || []) if (!have.has(String(y))) { const d = await get(`festival-${y}.json`); if (d) lists.push(d.festivals || []); }
  const ids = (await get("ratings-years.json"))?.ratings || {};
  const box = JSON.parse(fs.readFileSync(new URL("../dist/boxoffice-years.json", import.meta.url), "utf8")).years;
  const out = buildFestLog(prev, lists, box, (k, y) => (ids[`${k}|${y}`] || {}).id || "", communityKey, Date.now());
  fs.writeFileSync(outPath, JSON.stringify(out) + "\n");
  console.log(`影展紀錄：${out.fests.length} 個影展、${Object.keys(out.films).length} 個片名（同名要認年份的：${Object.entries(out.yr).map(([k, y]) => `${k} ${y}`).join("、") || "無"}），${Math.round(fs.statSync(outPath).size / 1024)}KB${prev && prev.updated === out.updated ? "，內容沒變" : ""}`);
}
