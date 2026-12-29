// 官方票房資料寫錯的上映日（使用者同意更正的，2026-12-29）。名單在 tools/box-fix.json：name 官方片名、from 官方寫的、to 正確的、why 怎麼查證的。
// 只收年份明顯不可能的；官方寫「第一次有票房那天」、跟正式上映日差幾天到幾週的不算（那種見 tools/release-log.mjs）。
// 上映日是年度排行、評分、海報、簡介的對照鍵，所以產生票房資料時就換掉（tools/boxoffice.mjs），評分和海報把舊鍵的資料搬到新鍵（moveKeys）。
import fs from "node:fs";
export const FIXES = JSON.parse(fs.readFileSync(new URL("./box-fix.json", import.meta.url), "utf8"));

/** 這一筆的正確上映日；不在名單上就照原本的 */
export const fixedDate = (name, release, fixes = FIXES) => (fixes.find((f) => f.name === String(name || "").trim() && f.from === release) || { to: release }).to;
/** 一串 { name, release }：換成正確的上映日，其他原樣 */
export const fixList = (list, fixes = FIXES) => (list || []).map((x) => { const to = fixedDate(x.name, x.release, fixes); return to === x.release ? x : { ...x, release: to }; });
/** 存檔（片名|上映日 → 那一筆）：改用正確的日期當鍵。官方自己更正過了（has 裡沒有舊日期）：我們改的那一筆也不留，免得變成重複的兩筆 */
export function fixArchive(films, has, fixes = FIXES) {
  const out = { ...films };
  for (const f of fixes) {
    const a = `${f.name}|${f.from}`, b = `${f.name}|${f.to}`;
    if (out[a]) { if (!out[b]) out[b] = { ...out[a], release: f.to }; delete out[a]; }
    if (!has(a) && out[b] && has(f.name)) delete out[b];
  }
  return out;
}
/** 照「片名鍵|年」存的資料（評分、海報、簡介…）搬到更正後的年份：新鍵還沒有就複製過去；票房資料已經換成新日期（seen 裡沒有舊鍵）才刪掉舊的，中間不會有空窗。
 *  keyOf(片名, 上映日) → 鍵。票房還沒換日期的那幾輪，新鍵先加進 seen，才不會被當成「排行上沒有」清掉 */
export function moveKeys(maps, seen, keyOf, fixes = FIXES) {
  for (const f of fixes) {
    const a = keyOf(f.name, f.from), b = keyOf(f.name, f.to);
    if (a === b) continue;
    if (seen.has(a)) seen.add(b);
    for (const m of maps) {
      if (m[a] !== undefined && m[b] === undefined) m[b] = m[a];
      if (seen.has(b) && !seen.has(a)) delete m[a];
    }
  }
}
