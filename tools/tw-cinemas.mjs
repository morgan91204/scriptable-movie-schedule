// 場次通的影城清單存一份（data 分支的 tw-cinemas.json，只有資料流程讀）：場次通連不上時，後面的步驟（備援場次、通知資料）用上一份，
// 不然 notify.json 會變成「沒有一間影城有明細」的不完整檔。由 tools/tw.mjs 寫，路徑放在環境變數 TW_CINEMAS。
import fs from "node:fs";
export const MIN_CINEMAS = 30; // 比這少就是沒讀完整（平常六十幾間）
/** 把上一份清單放進 core 的暫存（mem＝cacheGet／cacheSet 用的那一個）：core 照樣先問場次通，問不到才用這一份 */
export function seedCinemas(mem, path = process.env.TW_CINEMAS || "") {
  try { const l = JSON.parse(fs.readFileSync(path, "utf8")).list; if (Array.isArray(l) && l.length >= MIN_CINEMAS) mem["cinemas.json"] = JSON.stringify(l); } catch (_) {}
}
