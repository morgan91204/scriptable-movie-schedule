// 從「不公開的備份」（backup-user.yml 存的 ratings/movies.json）挑出看得到的貼文，整理成「短評管理」import 要的格式。
// 用法：node tools/notes-of-backup.mjs <ratings/movies.json> <輸出檔>。執行紀錄是公開的：只印筆數。測試 test/notes-backup.mjs
import fs from "node:fs";
import { pathToFileURL } from "node:url";

/** 備份裡每部片的資料表 → 片名鍵 → [{ id, x 文字, sp 有雷, s 分數, at 時間 }]。刪除的、隱藏的不要；不帶作者 */
export function notesOf(movies) {
  const out = {};
  for (const [k, d] of Object.entries(movies || {})) {
    const score = new Map((d.votes || []).map((v) => [v.dev, v.score]));
    const list = (d.notes || []).filter((n) => n.x && !n.del && !n.hidden).sort((a, b) => b.at - a.at || b.id - a.id)
      .map((n) => ({ id: n.id, x: n.x, sp: n.sp ? 1 : 0, s: score.get(n.dev) ?? n.rs ?? 0, at: n.at }));
    if (list.length) out[k] = list;
  }
  return out;
}
/** 伺服器現在看得到的（now＝/v2/notes-all 的 movies）就不用匯回，剩下的才是要匯的。同一則（編號和發文時間都一樣）改過文字的也算還在，不要變成新舊兩則。
 *  片友在備份之後自己刪掉的分不出來：所以要先用 import-check 看筆數，伺服器資料真的出事才匯 */
export function missing(movies, now) {
  const out = {};
  for (const [k, list] of Object.entries(movies || {})) {
    const have = (now && now[k]) || [], left = list.filter((n) => !have.some((h) => h.x === n.x || (h.id === n.id && h.at === n.at)));
    if (left.length) out[k] = left;
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const movies = notesOf(JSON.parse(fs.readFileSync(process.argv[2], "utf8")));
  fs.writeFileSync(process.argv[3], JSON.stringify({ movies }) + "\n");
  console.log(`備份裡看得到的貼文：${Object.keys(movies).length} 部片、${Object.values(movies).reduce((a, l) => a + l.length, 0)} 則`);
}
