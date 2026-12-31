// 人工挑的每月片單（tools/ama.json、tools/hist.json）→ 發佈用的 theme-<代號>.json。給 tools/month.mjs 用，測試在 test/month.mjs
/** t 編號、k 片名鍵、f 要列出來的每一部。只放站長核對過語言來源的（ok 有日期） */
export function picksOf(list, keyOf) {
  const f = list.filter((x) => x.ok).map((x) => ({ t: x.t, k: x.k || keyOf(x.n) + (x.dup ? `〔${x.y}〕` : ""), n: x.n, y: x.y, ...(x.l ? { l: x.l } : {}), ...(x.c ? { c: x.c } : {}), s: x.s, ...(x.w ? { w: x.w } : {}), ...(x.v ? { v: x.v } : {}) }));
  return { t: f.map((x) => x.t), k: [...new Set(f.map((x) => x.k))].sort(), f };
}
/** 人工片單有哪些、從哪一天起只加不刪（檔名是 tools/<代號>.json） */
export const PICKS = [["ama", "2027-01-01"], ["hist", "2027-02-01"]];
/** 開始之後只加不刪：已經發佈的片有一部不見了（拿到徽章的人會被收回），就沿用發佈的那一份 */
export const keepOld = (old, next, started) => !!(started && old && Array.isArray(old.t) && old.t.some((t) => !next.t.includes(t)));

const D = 864e5, IMG = /^\/[\w.-]+$/, WAY = { h: "Hami Video", f: "friDay 影音", l: "LiTV" };
/** 海報、片長（TMDB）、台灣哪裡看得到（JustWatch，透過 TMDB；加上 streams-tw.json 的本土平台）→ theme-<代號>-x.json 的一部：
 *  { p 海報, m 分鐘, s 訂閱或免費的平台, r 只能租的平台, b 只能買的平台, d 哪一天查的 }。d = /movie/<編號>?append_to_response=watch/providers 的回應 */
export function extraOf(d, tw, day) {
  const at = (((d["watch/providers"] || {}).results || {}).TW) || {}, id = String(d.id), s = new Set(), r = new Set(), b = new Set();
  for (const k of ["flatrate", "free", "ads"]) for (const x of at[k] || []) if (x.provider_name) s.add(String(x.provider_name).trim());
  for (const x of at.rent || []) if (x.provider_name) r.add(String(x.provider_name).trim());
  for (const x of at.buy || []) if (x.provider_name) b.add(String(x.provider_name).trim());
  for (const [k, n] of [["hami", WAY.h], ["fri", WAY.f], ["litv", WAY.l]]) { const x = tw && tw[k] && Object.hasOwn(tw[k], id) ? String(tw[k][id][1]) : ""; if (/[sf]/.test(x)) s.add(n); else if (/r/.test(x)) r.add(n); else if (/b/.test(x)) b.add(n); }
  return { ...(IMG.test(d.poster_path || "") ? { p: d.poster_path } : {}), ...(d.runtime > 0 ? { m: Number(d.runtime) } : {}), s: [...s], r: [...r].filter((x) => !s.has(x)), b: [...b].filter((x) => !s.has(x) && !r.has(x)), d: day };
}
/** 今天查過的不用再查；這次沒查到的留舊的，滿 150 天（TMDB 的資料不可以存超過 6 個月）整筆拿掉；已經不在片單的也拿掉。old、got：{ 編號: 上面那一筆 } */
export function mergeExtra(old, got, ids, day) {
  const f = {};
  for (const t of ids) { const x = got[t] || (old || {})[t]; if (x && day - x.d < 150) f[t] = x; }
  return f;
}
export const today = (now = Date.now()) => Math.floor((now + 8 * 3600e3) / D);
