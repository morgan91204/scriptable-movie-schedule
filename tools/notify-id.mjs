// 通知資料檔（tools/notify.mjs）的每一筆是哪一部片：電影編號（id）、出品年（y），還有同名的兩部各自的代號。
// 規則跟 App 的收藏一樣（src/core.ts 的 favApart）：兩邊都有編號、編號不同、出品年差超過一年，才是兩部；少一樣就當同一部。
import { atCodeOf } from "./film-id.mjs";
const TT = /^tt\d{6,10}$/;
const yearOf = (d) => Number(String(d || "").slice(0, 4)) || 0;
const near = (a, b) => !a || !b || Math.abs(a - b) <= 1;

/** 片名＋上映日 → { id, y }，認不出來回傳 {}。順序照 docs/rules/film-id.md：管理員 → 這一輪的資料 → 歷年 */
export function idFinder(core, { meta, up, off, known }) {
  const movies = (meta && meta.movies) || {}, tmdb = (up && up.tmdb) || {}, ratings = (known && known.ratings) || {}, years = {}, soon = {}, offBy = {};
  for (const r of Object.values(ratings)) if (r && TT.test(r.id || "") && r.y) years[r.id] = Number(r.y);
  for (const f of [...((up && up.films) || []), ...((up && up.more) || [])]) {
    const x = tmdb[atCodeOf(f.url)] || {}, id = f.tt || x.tt || "", y = Number(f.y || x.y) || 0;
    if (!TT.test(id)) continue;
    if (y) years[id] = y;
    (soon[core.communityKey(f.title || "")] ||= []).push({ id, rel: yearOf(f.release) });
  }
  for (const r of Object.values((off && off.ident) || {})) if (r && r.t && TT.test(r.id || "")) { offBy[core.communityKey(r.t)] = { id: r.id, rel: yearOf(r.rel) }; if (r.y) years[r.id] ||= Number(r.y); }
  for (const e of Object.values(movies)) if (e.im && TT.test(e.im.id || "") && e.im.year) years[e.im.id] = Number(e.im.year);
  return (title, release) => {
    if (core.comboIs(title) || core.isMono(title) || core.isAudio(title)) return {}; // 連映不是一部片；黑白版是另一部作品；口述影像場自己一筆
    const k = core.communityKey(title), y = yearOf(release), e = movies[core.normTitle(title)] || movies[k];
    const adm = known && known.identOf(title, y, ["admin"]);
    const s = (soon[k] || []).find((x) => near(x.rel, y)), o = offBy[k], old = known && known.identOf(title, y, ["years"]);
    const id = (adm && adm.id) || (e && e.im && TT.test(e.im.id || "") && near(yearOf(e.rd), y) ? e.im.id : "") || (s && s.id) || (o && near(o.rel, y) ? o.id : "") || (old && old.id) || "";
    const py = (adm && adm.id === id && adm.year) || years[id] || 0;
    return id ? { id, ...(py ? { y: py } : {}) } : {};
  };
}
export const apart = (a, b) => !!a.id && !!b.id && a.id !== b.id && !!a.y && !!b.y && Math.abs(a.y - b.y) > 1;
/** 上一輪有編號、這一輪剛有場次卻還沒編號：片名鍵和上映日都一樣才沿用（多半是同一輪資料還沒跟上） */
export function carry(prev, k, r, got) {
  if (got.id || !r) return got;
  for (const t of ["movies", "up"]) { const o = ((prev && prev[t]) || {})[k]; if (o && o.id && o.r === r) return { id: o.id, ...(o.y ? { y: o.y } : {}) }; }
  return got;
}
/** 同一個片名鍵底下的幾筆分成幾部：出品年最早的那一部用原本的鍵，其他的加〔出品年〕——只看資料、不看順序，每一輪都一樣。
 *  沒有編號的跟著原本的鍵走。list = [{ k, id, y }]，回傳同樣順序的鍵 */
export function slots(list) {
  const first = {};
  for (const x of list) if (x.id && x.y && (!first[x.k] || x.y < first[x.k].y || (x.y === first[x.k].y && x.id < first[x.k].id))) first[x.k] = x;
  return list.map((x) => (first[x.k] && apart(x, first[x.k]) ? `${x.k}〔${x.y}〕` : x.k));
}
