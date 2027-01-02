// TMDB 的資料不可以存超過 6 個月（使用條款 1.C）：定期照原本的編號重查一批，舊的先，使用者看不出差別。
// 這裡只放規則（不上網、不讀寫檔，要問 TMDB 的由呼叫的地方傳 get 進來），四個地方共用：
//   tools/ratings-years.mjs（評分總表＋簡介）、tools/posters.mjs（海報）、tools/streams.mjs（片長）、web/social.js 的 filmFresh（片庫）
// 每一份各有一個狀態 st，跟更新 IMDb、爛番茄分數的日期分開（天數都是從 1970 起算）：
//   { at: { 鍵: 哪一天向 TMDB 查到的 }, t: { 鍵: 上次試了沒成功的日子 }, x: { 鍵: 哪一天把 TMDB 內容拿掉的 }, run: { d: 這一批從哪一天開始, q: 要查幾筆, n: 已經查了幾筆 } }
// 測試 test/tmdb-fresh.mjs；試跑（不寫檔）tools/tmdb-try.mjs
import { cleanIntro, creditsOf, creditFields, introAny } from "./intro-text.mjs";

export const BASE_DAY = 20780; // 2026-11-23：沒有記日期的海報當成這一天查的
export const CYCLE = 140; // 平常多久輪完一遍
export const LATE = 150; // 滿幾天還沒重查成功：列給管理員看
export const DROP = 175; // 滿幾天：拿掉 TMDB 內容（6 個月最短 181 天，留幾天緩衝）
export const RETRY = 3; // 沒成功的隔幾天再試
export const GONE_RETRY = 30; // 已經拿掉的，隔幾天再試一次（TMDB 可能又有了）
export const DAY_MAX = 300; // 平均一天最多查幾筆
export const WEEK = 7; // App 會下載的檔（評分總表、簡介、海報、片長）一週集中查一次：內容一變手機就要重抓，不要天天變。片庫在伺服器上，照舊每天查
const FRESH = 14; // 這幾天內才查過的不用查
export const today = (now = Date.now()) => Math.floor(now / 864e5);

/** 這一批要查幾筆（every = 幾天查一批）：平常＝全部除以 CYCLE；舊的集中在同幾天查的（2026-11-23 那一批），照「每一筆都在滿 LATE 天之前輪到」算，要多查就多查 */
export function quotaOf(ats, day, every = 1) {
  const s = ats.slice().sort((a, b) => a - b);
  let q = Math.ceil((s.length * every) / CYCLE);
  s.forEach((a, i) => { q = Math.max(q, Math.ceil((i + 1) / Math.max(1, Math.floor((a + LATE - 1 - day) / every) + 1))); });
  return Math.min(DAY_MAX * every, q);
}
/** 這一輪要查哪幾筆：舊的先（同一天的照鍵排，順序固定）；沒成功的隔 RETRY 天；一批的量分給 parts 輪。滿 every 天才開始下一批；上一批沒查完的（TMDB 連不上）下一輪接著查 */
export function pickFresh(st, keys, atOf, day, parts = 1, every = 1) {
  st.at ||= {}; st.t ||= {}; st.x ||= {};
  const live = keys.filter((k) => !st.x[k]);
  if (!st.run || day - st.run.d >= every || day < st.run.d) st.run = { d: day, q: quotaOf(live.map(atOf), day, every), n: 0 };
  const left = Math.min(Math.ceil(st.run.q / parts), st.run.q - st.run.n);
  const wait = (k) => st.t[k] && day - st.t[k] < (st.x[k] ? GONE_RETRY : RETRY);
  const back = keys.filter((k) => st.x[k] && !wait(k)).slice(0, 2); // 已經拿掉的：偶爾再試，不佔一般的量
  const due = live.filter((k) => day - atOf(k) >= FRESH && !wait(k)).sort((a, b) => atOf(a) - atOf(b) || (a < b ? -1 : a > b ? 1 : 0));
  return [...due.slice(0, Math.max(0, left)), ...back];
}
export const markOk = (st, k, day) => { st.at[k] = day; delete st.t[k]; delete st.x[k]; };
export const markFail = (st, k, day) => { st.t[k] = day; };
export const markDrop = (st, k, day) => { st.x[k] = day; st.t[k] = day; delete st.at[k]; };
/** 滿 LATE 天還沒成功的（舊的先），和滿 DROP 天要拿掉的 */
export function overdue(st, keys, atOf, day) {
  const live = keys.filter((k) => !(st.x || {})[k]).sort((a, b) => atOf(a) - atOf(b));
  return { late: live.filter((k) => day - atOf(k) >= LATE), drop: live.filter((k) => day - atOf(k) >= DROP) };
}
/** 已經不在的鍵從狀態裡清掉；檔案裡的順序固定 */
export function tidy(st, keys) {
  const has = new Set(keys), sorted = (o) => Object.fromEntries(Object.keys(o || {}).filter((k) => has.has(k)).sort().map((k) => [k, o[k]]));
  return { at: sorted(st.at), t: sorted(st.t), x: sorted(st.x), ...(st.run ? { run: st.run } : {}) };
}

const TT = /^tt\d{6,10}$/, IMG = /^\/[\w.-]+$/;
/** 照編號問這一部（get：TMDB 的路徑 → 資料；404 回傳 null；連不上丟例外）。記的 TMDB 編號查不到、或已經是 IMDb 的另一部時，照 IMDb 編號找回來；不用片名找。
 *  回傳 TMDB 的資料，真的沒有這一部回傳 null。moved = 換了 TMDB 編號 */
export async function askFilm(get, tm, id, more = "credits,translations,external_ids") {
  const one = (n) => get(`/movie/${n}?language=zh-TW&append_to_response=${more}`);
  const d = tm ? await one(tm) : null, ok = TT.test(id || ""), im = d ? String((d.external_ids || {}).imdb_id || d.imdb_id || "") : "";
  if (d && (!ok || !im || im === id)) return { d, moved: 0 };
  if (!ok) return { d: null, moved: 0 };
  const f = await get(`/find/${id}?external_source=imdb_id&language=zh-TW`), hit = Number((((f || {}).movie_results || [])[0] || {}).id) || 0;
  if (hit && hit !== tm) { const e = await one(hit); if (e) return { d: e, moved: hit }; }
  return { d, moved: 0, ...(d && im !== id ? { other: im } : {}) }; // 對得到 TMDB、但 IMDb 編號不同又找不回來：照原本的 TMDB 編號，記下來給人看
}

/** 評分總表的一筆：只換 TMDB 的欄位（TMDB 評分 m／mn、類別 g、年份 y），IMDb、爛番茄的分數和更新日 a 都不動。
 *  新的是空白就留舊的，回傳哪幾樣是空白。keepYear：管理員認定的年份不動；year = 台灣上映年（比它晚一年以上的年份不收，見 ratings-years.mjs） */
export function putRating(rec, d, { year = 0, keepYear = false } = {}) {
  const blank = [];
  rec.tm = Number(d.id);
  if (Number(d.vote_count) > 0 && Number(d.vote_average) > 0) { rec.m = Math.round(Number(d.vote_average) * 10) / 10; rec.mn = Number(d.vote_count); } else { delete rec.m; delete rec.mn; }
  const g = (Array.isArray(d.genres) ? d.genres.map((x) => Number(x && x.id)) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6);
  if (g.length) { rec.g = g; delete rec.gq; } else if (rec.g) blank.push("類別");
  const y = Number(String(d.release_date || "").slice(0, 4)) || 0;
  if (!keepYear && y && !(year && y > year + 1)) { rec.y = y; delete rec.yq; }
  return blank;
}
/** TMDB 每次回的工作人員順序不一定一樣，監製這類又只取前三位：原本列的人還在就排前面、照原本的順序，免得什麼都沒改卻換了人 */
const JOBS = { Director: 0, Producer: 2, Screenplay: 3, Writer: 3 };
function sameOrder(credits, ids) {
  if (!credits || !Array.isArray(credits.crew) || !Array.isArray(ids)) return credits;
  const at = (c) => { const i = (ids[JOBS[c && c.job]] || []).indexOf(Number(c && c.id)); return i < 0 ? 999 : i; };
  return { ...credits, crew: credits.crew.map((c, i) => [at(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]) };
}
const GROUPS = [["d", "導演", 120], ["c", "演員", 420], ["pr", "監製", 120], ["w", "編劇", 120]];
/** 簡介檔的一筆（t 簡介、l 語言、d／c／pr／w 演職員、i 人物編號、o 原文片名）換成新的；新的是空白（或原本有中文、現在只剩外文）的那一項留舊的。
 *  回傳 { e: 新的一筆, blank: [留舊的項目], cr } */
export async function putIntro(old, d, origOf = (x) => x) {
  const was = typeof old === "string" ? { t: old } : old || {}, blank = [], e = {};
  const io = await introAny(async () => d.translations || {}, d.id, d.overview);
  if (io.t && !(io.l && was.t && !was.l)) { e.t = io.t; if (io.l) e.l = String(io.l).slice(0, 8); }
  else if (was.t) { e.t = was.t; if (was.l) e.l = was.l; blank.push("簡介"); }
  const cr = creditsOf(sameOrder(d.credits, was.i)), n = creditFields(cr), ids = [[], [], [], []];
  GROUPS.forEach(([f, label, max], i) => {
    if (n[f]) { e[f] = n[f].slice(0, max); ids[i] = (n.i || [])[i] || []; }
    else if (was[f]) { e[f] = was[f]; ids[i] = (was.i || [])[i] || []; blank.push(label); }
  });
  if (ids.some((l) => l.length)) e.i = ids;
  const o = origOf(String(d.original_title || "").replace(/\s+/g, " ").trim().slice(0, 120), String(d.title || ""));
  if (o || (!d.original_title && was.o)) e.o = o || was.o;
  return { e, blank, cr };
}
/** 拿掉一筆的 TMDB 內容，留下編號（之後再查用）、IMDb 和爛番茄的分數 */
export function stripRating(rec, keepYear = false) {
  for (const f of ["m", "mn", "g"]) delete rec[f];
  if (!keepYear) { delete rec.y; rec.yq = 1; }
  rec.gq = 1; rec.mq = 1; rec.o = 3; rec.pq = 2; rec.oq = 1; // 問過了：其他步驟不要馬上又去問
}
const isTw = (x) => !!x && x.iso_639_1 === "zh" && x.iso_3166_1 === "TW";
/** 這張海報還要不要用。原本那張還在 TMDB 就不換，只有一個例外：原本的不是台灣版、現在的主海報是台灣版，就換成台灣版（使用者同意的，2027-01-02）；
 *  不在了才換成現在的主海報；都沒有回傳空字串（先留舊的再試）。d 是問到的那一部（要用 language=zh-TW 問，主海報才會是台灣的那一張） */
export async function checkPoster(get, d, old) {
  const now = IMG.test(d.poster_path || "") ? d.poster_path : "";
  if (!old || now === old) return now;
  const all = await get(`/movie/${d.id}/images`);
  const list = (all || {}).posters || [], of = (p) => list.find((x) => x && x.file_path === p), had = of(old);
  if (had) return isTw(of(now)) && !isTw(had) ? now : old;
  return now;
}
/** TMDB 上這一部沒有連到我們記的 IMDb 編號、評分總表也沒有 TMDB 編號的：海報就是從這個編號來的（同一張圖），直接寫明。只有這一部 */
export const PIN = { "月老|2021": 783740 };
/** 海報表的鍵 → 照哪個編號查：評分總表那一筆 → 同一個片名、別的上映年、同一張海報的那一筆（「海上花|2026」跟「海上花|2022」是同一部）→ 別的階段認定的 IMDb 編號（identOf） */
export function posterFilm(k, posters, ratings, identOf) {
  const r = ratings[k];
  if (r && (r.tm || r.id)) return { tm: r.tm || PIN[k] || 0, id: r.id || "" };
  const [name, year] = k.split("|");
  const sib = posters[k] && Object.keys(ratings).find((x) => x !== k && x.startsWith(name + "|") && posters[x] === posters[k] && ratings[x].tm);
  if (sib) return { tm: ratings[sib].tm, id: ratings[sib].id || "", sib };
  const io = identOf(name, Number(year) || 0);
  return io && !io.nt ? { tm: 0, id: io.id } : null;
}
/** 問 TMDB 用的 get：404 → null，其他錯誤丟例外；太快（429）等一下再試 */
export const tmdbGet = (token, onLimit = () => {}) => async (path) => {
  for (let i = 0; ; i++) {
    const r = await fetch("https://api.themoviedb.org/3" + path, { headers: { accept: "application/json", Authorization: "Bearer " + token }, signal: AbortSignal.timeout(25000) });
    if (r.status === 404) return null;
    if (r.status === 429 && i < 3) { onLimit(); await new Promise((f) => setTimeout(f, 2000 * (i + 1))); continue; }
    if (!r.ok) throw new Error("TMDB " + r.status);
    return r.json();
  }
};

/** 評分總表＋簡介：查一筆。回傳 ok／blank／gone（沒有這一部）；連不上丟例外（不記，下一輪再試） */
export async function freshRating(get, { k, rec, intro, admin, origOf, force = false }) {
  const { d, moved, other } = await askFilm(get, rec.tm || PIN[k], rec.id);
  if (!d) return { how: "gone" };
  const year = Number(k.split("|").pop()) || 0, r2 = { ...rec }, b1 = putRating(r2, d, { year, keepYear: admin }), p = await putIntro(intro, d, origOf);
  let e = p.e, blank = [...b1, ...p.blank];
  if (blank.length && force) { // 快滿 6 個月、還是空白：那一項就當作 TMDB 沒有了，不再留舊的
    if (b1.length) { delete r2.g; r2.gq = 1; }
    e = (await putIntro(null, d, origOf)).e; blank = [];
  }
  return { how: blank.length ? "blank" : "ok", rec: r2, intro: e, blank, cr: p.cr, d, ...(moved ? { moved } : {}), ...(other ? { other } : {}) };
}
/** 一輪：挑出來的一筆一筆查。one(k, force) 回傳 "ok"／"blank"／"gone"；drop(k) 拿掉 TMDB 內容。連續 5 筆連不上就停。
 *  滿 DROP 天的不管這一輪有沒有查到都要處理：查得到就收下，查不到就拿掉。回傳 { ok, blank, gone, err, dropped, late } */
export async function freshRun(st, keys, atOf, day, { one, drop, gap = 60, parts = 1, every = 1 }) {
  const out = { ok: 0, blank: 0, gone: 0, err: 0, dropped: [], late: [] };
  const list = pickFresh(st, keys, atOf, day, parts, every), must = overdue(st, keys, atOf, day).drop.filter((k) => !list.includes(k));
  let streak = 0;
  for (const k of [...list, ...must.slice(0, 60)]) {
    if (streak >= 5) break;
    try {
      const how = await one(k, day - atOf(k) >= DROP); streak = 0; out[how]++; if (!st.x[k]) st.run.n++;
      if (how === "ok") markOk(st, k, day); else markFail(st, k, day);
    } catch (_) { out.err++; streak++; }
    if (gap) await new Promise((f) => setTimeout(f, gap));
  }
  const o = overdue(st, keys, atOf, day);
  for (const k of o.drop) { drop(k); markDrop(st, k, day); out.dropped.push(k); }
  out.late = o.late.filter((k) => !o.drop.includes(k));
  return out;
}
/** 印在流程紀錄上的一行；有快到期的另外印警告 */
export function report(what, st, out) {
  console.log(`TMDB 定期重查（${what}）：這一批要查 ${st.run.q}、已經查 ${st.run.n}；這一輪成功 ${out.ok}、有空白先留舊的 ${out.blank}、查不到 ${out.gone}、連不上 ${out.err}`);
  if (out.late.length) console.log(`::warning::${what}：滿 ${LATE} 天還沒重查成功的 ${out.late.length} 筆：${out.late.slice(0, 60).join("、")}`);
  if (out.dropped.length) console.log(`::warning::${what}：滿 ${DROP} 天，拿掉 TMDB 內容的 ${out.dropped.length} 筆：${out.dropped.slice(0, 60).join("、")}`);
}
