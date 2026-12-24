// Facebook 場次圖讀出來的場次跟開眼比（tools/fbsched.mjs 用；只算、不上網。測試 test/fbsched.mjs）
export const DAILY_V = 2; // 每天紀錄的比對規則版本：改了規則就加一，舊規則記的不算（1 只比片名，把「復仇者聯盟5」當成別部片）
export const PASS_DAYS = 14; // 連續幾天全部對上才算通過（使用者定的，2026-12-25）
/** 片名比對用：全形半形、標點、空白、大小寫、括號裡的版本（國語版、數位…）不算 */
const FORMAT = /(imax|4dx|mx4d|screenx|dolby|luxe|數位|3d|2d|國語版?|中文版?|英語版?|英文版?|日語版?|日文版?|韓語版?|台語版?|特別場)/gi;
export const titleKey = (t) => {
  const s = String(t || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return s.replace(FORMAT, "") || s;
};
export const sameTitle = (a, b) => {
  const x = titleKey(a), y = titleKey(b);
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 2 && (x.includes(y) || y.includes(x))));
};
/** mine、theirs：[["10:30", "片名"], …]。時間和片都一樣才算對上（同一時間同一部片只算一場）。
 *  idOf(片名) → 資料流程已經認定的 IMDb 編號（tools/film-id.mjs；沒有就空的）：兩邊都有編號就只看編號（開眼會把片名寫成「復仇者聯盟5」），不然才比片名 */
export function compareDay(mine, theirs, idOf = () => "") {
  const same2 = (p, q) => { const x = idOf(p), y = idOf(q); return x && y ? x === y : sameTitle(p, q); };
  const uniq = (l) => { const s = new Set(); return l.filter(([t, n]) => { const k = `${t}|${titleKey(n)}`; return !s.has(k) && s.add(k); }); };
  const a = uniq(mine), left = uniq(theirs), fb = a.length, at = left.length, onlyFb = [];
  let same = 0;
  // 先配完全一樣的，再配「一邊的片名包含另一邊」的，免得同一時間的兩部片配錯
  const rest = [];
  for (const x of a) { const i = left.findIndex((y) => y[0] === x[0] && titleKey(y[1]) === titleKey(x[1])); if (i >= 0) { left.splice(i, 1); same++; } else rest.push(x); }
  for (const x of rest) { const i = left.findIndex((y) => y[0] === x[0] && same2(x[1], y[1])); if (i >= 0) { left.splice(i, 1); same++; } else onlyFb.push(x); }
  const show = (l) => l.map((x) => `${x[0]} ${x[1]}`).sort();
  return { fb, at, same, onlyFb: show(onlyFb), onlyAt: show(left) };
}
/** 到昨天為止連續幾天全部對上（daily：{ 日期: { ok } }，只記當天的結果；開眼沒有資料的日子沒有紀錄，不算也不中斷） */
export function streakOf(daily, today) {
  let n = 0;
  for (const d of Object.keys(daily || {}).filter((x) => x < today && daily[x].v === DAILY_V).sort().reverse()) { if (!daily[d].ok) break; n++; }
  return n;
}
/** 新讀到的圖可不可以蓋掉那一天：粉絲專頁的圖由新到舊排，那一天現在用的圖還在清單上而且排得比較前面（比較新），就不蓋 */
export const mayReplace = (list, from, key) => { const i = list.findIndex((x) => x.key === from), j = list.findIndex((x) => x.key === key); return !(i >= 0 && i < j && list[i].from === list[j].from); };
