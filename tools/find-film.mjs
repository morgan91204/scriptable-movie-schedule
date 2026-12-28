// TMDB 搜得到、但片名看起來不一樣的片：比對別名和各國譯名（上映中、即將上映、官網來源、歷年海報、歷年評分共用）。
// TMDB 沒有登記台灣片名的片，搜尋結果的片名會是原文（《馬屁王》→「아부의 왕」），只比顯示片名和原文片名會當成沒找到；
// 可是 TMDB 是用別名搜到它的，把別名拿出來比就知道是同一部。片名要一字不差（標點、空白不算），再用上映年或片長確認；兩部一樣有把握就放棄。
import fs from "node:fs";
const yearOf = (x) => Number(String((x && x.release_date) || "").slice(0, 4)) || 0;

/** 片長對得上嗎：null = 沒得比。slack：戲院給的是「開始到結束」的時段（含休息、映後），可以比片長多幾分鐘 */
export function runtimeOk(film, shown, slack = 3) {
  if (!(film > 0) || !(shown > 0)) return null;
  return shown - film <= slack && film - shown <= 3;
}

/** 從候選裡挑出那一部，挑不出來回傳 null。cands：[{ year, regions: [別名相同的國家], rt: runtimeOk 的結果 }] */
export function pickAlias(cands, year, short = false) {
  const ok = cands.filter((c) => c.regions.length && c.rt !== false && !(year && c.year > year + 1));
  // 上映年差一年以內：哪一國的別名都算；有兩部時挑年份比較近、比較多國家這樣叫的
  const near = year ? ok.filter((c) => c.year && Math.abs(c.year - year) <= 1) : [];
  if (near.length) {
    const rank = (c) => [Math.abs(c.year - year), -c.regions.length];
    near.sort((a, b) => rank(a)[0] - rank(b)[0] || rank(a)[1] - rank(b)[1]);
    return near[1] && String(rank(near[0])) === String(rank(near[1])) ? null : near[0];
  }
  // 年份對不上（老片重映）或不知道：台灣就叫這個名字，或片長也對得上，而且只有一部。
  // 一兩個字的片名（short）太容易撞名（泰國片《永恆》≠ 漫威《永恆族》的別名「永恆」），一定要片長也對得上
  const sure = ok.filter((c) => (c.regions.includes("TW") && (!short || c.rt === true)) || (!year && c.rt === true));
  return sure.length === 1 ? sure[0] : null;
}

/** pool：TMDB 搜尋結果。get(路徑)：問 TMDB。回傳搜尋結果的那一筆，或 null */
export async function aliasFind(core, get, title, pool, { year = 0, runtime = 0, slack = 3, poster = false } = {}) {
  const same = (s) => core.normTitle(String(s || "")).replace(/[^\p{L}\p{N}]/gu, "").replace(/臺/g, "台").replace(/祕/g, "秘").replace(/爲/g, "為");
  const want = new Set([title, ...core.searchTitles(title)].map(same).filter((s) => s.length >= (/[\u3400-\u9fff]/.test(s) ? 2 : 4)));
  if (!want.size) return null;
  // 片名中間的點、標點各家寫法不同（「愛・慕」「愛‧慕」）：TMDB 照原樣搜不到時，把標點換成空白再搜一次
  const q = core.baseTitle(title).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (!pool.length && q && q !== title) pool = ((await get(`/search/movie?language=zh-TW&query=${encodeURIComponent(q)}`)).results || []).slice(0, 5);
  const seen = new Set(), cands = [];
  for (const x of pool) {
    if (!x || !x.id || seen.has(x.id) || seen.size >= 8) continue;
    seen.add(x.id);
    if ((poster && !x.poster_path) || (year && yearOf(x) > year + 1)) continue;
    const d = await get(`/movie/${x.id}?append_to_response=alternative_titles,translations`);
    if (!d) continue;
    const names = [...((d.alternative_titles || {}).titles || []).map((a) => [a.iso_3166_1, a.title]), ...((d.translations || {}).translations || []).map((a) => [a.iso_3166_1, a.data && a.data.title])];
    for (const t of [x.title, x.original_title]) names.push(["-", t]);
    const regions = [...new Set(names.filter((n) => n[1] && want.has(same(n[1]))).map((n) => n[0]))];
    cands.push({ x, year: yearOf(x), regions, rt: runtimeOk(Number(d.runtime) || 0, runtime, slack) });
  }
  const hit = pickAlias(cands, year, /[\u3400-\u9fff]/.test(title) && Math.max(...[...want].map((s) => s.length)) <= 2);
  return hit ? hit.x : null;
}

// ── 人工查證過的片（tools/film-hint.json）：TMDB 連中文別名都沒有，規則認不出來。t 片名（標點不算）、rt 片長（片名太短時用，要一樣）、ry 台灣上映年（歷年電影用，要一樣）、
//    id IMDb 編號、tm／tv TMDB 的電影／影集編號（影集只拿海報）、y 推出的年份（TMDB 記的可能是別國後來上映的那年）、why 怎麼查證的。管理員的認定優先
const HINTS = JSON.parse(fs.readFileSync(new URL("./film-hint.json", import.meta.url), "utf8"));
export function hintOf(core, title, runtime = 0, year = 0) {
  const plain = (s) => core.normTitle(s).replace(/[^\p{L}\p{N}]/gu, ""), k = plain(title);
  return HINTS.find((h) => plain(h.t) === k && (!h.rt || h.rt.includes(Number(runtime) || 0)) && (!h.ry || h.ry === Number(year))) || null;
}
/** 問 TMDB 這一筆（電影或影集），語言繁中 */
export const hintFilm = (get, h) => get(h.tm ? `/movie/${h.tm}?language=zh-TW` : `/tv/${h.tv}?language=zh-TW`);

export const KANA = /[\u3040-\u30ff]/;
/** TMDB 的中文片名。沒有中文片名時它回原文：日文片名也有漢字，不可以當成中文（《死靈陷阱》變成「死霊の罠」）。沒有就回空字串 */
export function twTitle(x) {
  const t = String((x && x.title) || "");
  if (!/[\u3400-\u9fff]/.test(t) || KANA.test(t)) return "";
  return t === x.original_title && x.original_language && !/^(zh|cn|nan)/.test(x.original_language) ? "" : t;
}
