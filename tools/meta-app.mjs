// 從 meta.json 分出手機讀的兩份檔（使用者同意的，2027-01-01）：
//   meta-app.json：開 App 就要讀的，拿掉演職員名單和只有資料流程自己用的欄位（壓縮後約三成大小）
//   cast-now.json：演職員（導演、演員、監製、編劇和人物編號），打開電影頁才讀；照 IMDb 編號記
// meta.json 照舊發佈：舊版 App、資料流程都還在讀它。
// 用法：node tools/meta-app.mjs <meta.json> <輸出 meta-app.json> <輸出 cast-now.json> [上一份 cast-now.json]
import fs from "node:fs";
import { pathToFileURL } from "node:url";

/** 只有資料流程用的欄位（查詢時間、比對的依據、查過沒有的記號）。列「要拿掉的」而不是「要留的」：
 *  以後 meta.mjs 新增欄位時，忘了改這裡只會讓檔案大一點，不會讓手機少一樣資料 */
export const FLOW_ONLY = ["seen", "imv", "ima", "imn", "imk", "imp", "ipa", "ipa2", "ipp", "ipq", "ada", "atq", "ha", "hk", "rda", "rta", "rds", "rdn", "pbl", "pba", "pok", "pev", "peq", "tma", "tv", "eni", "ira", "gq", "gk", "cbq", "cba", "twp", "twa"];
const TT = /^tt\d+$/;

/** meta.json 的內容 → { app, cast }。cast 的每一筆跟著電影編號走；同一個編號有好幾個片名時，用最近還在片單上的那一筆 */
export function splitMeta(meta) {
  const movies = {}, f = {}, seen = {};
  for (const [k, e] of Object.entries(meta.movies || {})) {
    const x = { ...e };
    for (const n of FLOW_ONLY) delete x[n];
    const id = e.im && TT.test(e.im.id || "") ? e.im.id : "";
    const { t: intro, ...abPeople } = e.ab || {}, { id: peId, tm, ...people } = e.pe || {};
    // 放得進 cast-now 的才從這裡拿掉（沒有編號、或演職員是照另一個編號查的，照原樣留著）
    if (id && e.ab) x.ab = intro ? { t: intro } : {};
    if (id && e.pe && peId === id) x.pe = tm ? { tm } : {};
    if (id) {
      const c = (f[id] ||= {});
      if (e.ab && Object.keys(abPeople).length && !(c.ab && seen[id] > (e.seen || 0))) c.ab = abPeople;
      if (e.pe && peId === id && Object.keys(people).length && !(c.pe && seen[id] > (e.seen || 0))) c.pe = people;
      if (!Object.keys(c).length) delete f[id]; else seen[id] = Math.max(seen[id] || 0, e.seen || 0);
    }
    movies[k] = x;
  }
  return { app: { ...meta, movies }, cast: { updated: meta.updated, f: Object.fromEntries(Object.entries(f).sort(([a], [b]) => (a < b ? -1 : 1))) } };
}
/** 名單跟上一份一樣、而且上一份不到一天：連更新時間都沿用，版本才不會變，手機不用每小時重抓 */
export const castKeep = (cast, prev) => (prev && prev.f && cast.updated - prev.updated < 86400e3 && cast.updated >= prev.updated && JSON.stringify(prev.f) === JSON.stringify(cast.f) ? prev : cast);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [metaPath, appPath, castPath, prevPath = ""] = process.argv.slice(2);
  const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  if (!meta || !meta.updated || Object.keys(meta.movies || {}).length < 20) throw new Error("meta.json 的內容不對，這次不分檔");
  let prev = null;
  try { prev = JSON.parse(fs.readFileSync(prevPath, "utf8")); } catch (_) {}
  const { app, cast } = splitMeta(meta);
  fs.writeFileSync(appPath, JSON.stringify(app));
  fs.writeFileSync(castPath, JSON.stringify(castKeep(cast, prev)));
  console.log(`手機用的電影資料 ${Object.keys(app.movies).length} 部、演職員 ${Object.keys(cast.f).length} 部`);
}
