// 即將上映的第二個來源：TMDB 登記的台灣院線上映日（使用者定的，2026-12-28）。
//   1. 開眼還沒列、TMDB 已經有台灣院線日的片，補進 upcoming.json 的 more（films 不動：舊版 App 照舊只讀 films）。
//   2. 上映日的順序：場次通 → TMDB → 開眼。開眼列的片，TMDB 有還沒到的台灣院線日就用 TMDB 的（原本的記在 ar）。
//   3. tw：TMDB 電影編號 → 台灣上映日。片庫的電影頁照編號問這張表（沒有台灣片名、沒列進清單的片也有）。
// 寧缺勿錯：沒有台灣片名、簡體片名、轉播、連映、黑白版不列；跟開眼或有場次的片可能是同一部就不列。
// 一天查一次（tools/upcoming.mjs 呼叫）；moreKeep 不上網，每一輪寫檔前都跑。測試 test/upcoming-more.mjs。
import { creditsOf, notePeople, introAny, SIMPLIFIED, AMBIGUOUS } from "./intro-text.mjs";
import { atCodeCandidates, atCodeOf } from "./film-id.mjs";

const DAY = 86400e3, ISO = /^\d{4}-\d\d-\d\d$/, TT = /^tt\d{6,10}$/;
const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
const gap = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY;
const plain = (t) => String(t || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export const KEEP_DAYS = 7; // 過了上映日還沒有場次：tw 的日期多留幾天
/** 現場轉播類（跟 src/pick-now.ts 的 nowSkip 同一組字） */
const LIVE = /(現場|賽事|特別|同步)直播|轉播|LIVE\s*VIEWING/i;

/** TMDB 的各國上映日 → 台灣院線（type 3）的日期，由早到晚 */
export function twDays(results) {
  const out = new Set();
  for (const x of Array.isArray(results) ? results : []) if (x && x.iso_3166_1 === "TW") for (const r of x.release_dates || []) { const d = String((r && r.release_date) || "").slice(0, 10); if (r && r.type === 3 && ISO.test(d)) out.add(d); }
  return [...out].sort();
}
/** 還沒到的台灣院線日裡最早的一天；沒有是空字串（以前上映過的日期不算：那是上一次的） */
export const twDay = (results, today) => twDays(results).find((d) => d > today) || "";

/** 台灣片名：TMDB 有填 zh-TW 片名，或原文是中文而且出品國有台灣。港片、中國片的當地片名在台灣常另取片名，不收；簡體字的不收 */
export function twTitle(d) {
  const tr = (((d && d.translations) || {}).translations || []).find((x) => x && x.iso_639_1 === "zh" && x.iso_3166_1 === "TW");
  let t = String((tr && tr.data && tr.data.title) || "").trim();
  if (!t && /^(zh|cn)$/.test(String(d.original_language || "")) && (d.production_countries || []).some((c) => c && c.iso_3166_1 === "TW")) t = String(d.original_title || "").trim();
  if (!t || !/[\u4e00-\u9fff]/.test(t)) return "";
  if (t.replace(AMBIGUOUS, "").match(SIMPLIFIED)) return "";
  return t.slice(0, 80);
}
/** 這部片為什麼不列進清單（空字串 = 可以列） */
export function skipWhy(d, title, core, skip = []) {
  if (skip.includes(Number(d.id))) return "排除名單";
  if (d.adult) return "成人片";
  if (!title) return "沒有台灣片名";
  if (LIVE.test(title)) return "轉播";
  if (core.comboLike(title)) return "連映";
  if (core.isMono(title)) return "黑白版";
  return "";
}
/** 片名開頭（去掉「電影版」這種大家都有的字）：英文 8 個字母、其他 4 個字 */
const head = (t) => { const p = plain(t).replace(/^(電影版|劇場版|映画|the)/, ""); return /^[a-z0-9]{4}/.test(p) ? p.slice(0, 8) : p.slice(0, 4); };

/** 不上網：TMDB 補的片（more）裡，過了上映日的、跟開眼那一份或有場次的片可能是同一部的拿掉。
 *  films = 開眼那一份、tmdb = 開眼代號 → TMDB 查到的、movies = meta.json 的 movies。回傳 { keep, drop: [[片名, 原因]] } */
export function moreKeep(more, films, tmdb, movies, today, core) {
  const tms = new Set(), tts = new Set(), keys = new Set(), near = [];
  for (const f of films || []) {
    const code = atCodeOf(f.url), t = (tmdb || {})[code] || {};
    if (f.tm) tms.add(Number(f.tm));
    if (TT.test(t.tt || "")) tts.add(t.tt);
    for (const c of code ? atCodeCandidates(code) : []) tts.add(c);
    keys.add(core.communityKey(f.title));
    near.push([head(f.title), f.ar || f.release]);
  }
  const mKeys = new Set(), mTts = new Set();
  for (const [k, e] of Object.entries(movies || {})) { mKeys.add(core.communityKey(k)); if (e && e.im && TT.test(e.im.id || "")) mTts.add(e.im.id); }
  const keep = [], drop = [], seen = new Set();
  for (const m of Array.isArray(more) ? more : []) {
    if (!m || typeof m.title !== "string" || !ISO.test(m.release || "") || !(m.tm > 0)) continue;
    const k = core.communityKey(m.title), h = head(m.title);
    const why = m.release <= today ? "已經過了上映日"
      : seen.has(k) || seen.has(m.tm) ? "重複"
      : tms.has(Number(m.tm)) ? "開眼已列（TMDB 編號相同）"
      : m.tt && tts.has(m.tt) ? "開眼已列（IMDb 編號相同）"
      : keys.has(k) ? "開眼已列（片名相同）"
      : h.length >= 2 && near.some(([nh, d]) => nh === h && gap(d, m.release) <= 7) ? "開眼已列（同一週、片名開頭相同）"
      : (m.tt && mTts.has(m.tt)) || mKeys.has(k) ? "已經有場次" : "";
    if (why) { drop.push([m.title, why]); continue; }
    seen.add(k); seen.add(m.tm);
    keep.push(m);
  }
  keep.sort((a, b) => a.release.localeCompare(b.release) || a.title.localeCompare(b.title, "zh-Hant"));
  return { keep, drop };
}

/** 不上網：開眼那一份的上映日照「TMDB → 開眼」。TMDB 有還沒到的台灣院線日就用它，開眼原本的記在 ar（只知道哪一週的另記 aa）；
 *  TMDB 的日期沒了就用回開眼的。extra（上映前有特別場的片）的日期是照場次那邊查的，不動。回傳日期不同的 [[片名, 開眼, TMDB]] */
export function applyTw(films, tw, extra, today) {
  const diff = [];
  for (const f of films || []) {
    const at = f.ar || f.release, approx = f.ar ? !!f.aa : !!f.approx;
    const t = f.tm && !(extra || {})[atCodeOf(f.url)] ? (tw || {})[f.tm] : "";
    if (t && ISO.test(t) && t > today && t !== at) { f.release = t; f.approx = false; f.ar = at; if (approx) f.aa = 1; else delete f.aa; diff.push([f.title, at, t]); }
    else { f.release = at; f.approx = approx && !(t && t === at); delete f.ar; delete f.aa; }
  }
  return diff;
}

const enOf = (d) => (d.original_title && /[A-Za-zぁ-ヿ가-힣\u0600-\u06FF\u0400-\u04FF\u0E00-\u0E7F]/.test(d.original_title) ? String(d.original_title).slice(0, 120) : "");
/** TMDB 的一部片 → more 的一筆（欄位跟 films 一樣，多了 src、tt、y、gi） */
export async function moreEntry(get, d, title, release, fs) {
  const cr = creditsOf(d.credits || {});
  if (fs) notePeople(fs, cr);
  const io = await introAny(get, d.id, d.overview, d.original_language).catch(() => ({}));
  const p = /^\/[\w.-]+$/.test(d.poster_path || "") ? d.poster_path : "";
  const tt = TT.test(d.imdb_id || "") ? d.imdb_id : "";
  return {
    title, release, rating: "", runtime: Number(d.runtime) || 0, approx: false, en: enOf(d), poster: p ? "https://image.tmdb.org/t/p/w342" + p : "",
    ...(io.t ? { intro: io.t, ...(io.l ? { il: io.l } : {}) } : {}),
    ...(cr.director ? { director: cr.director } : {}), ...(cr.cast ? { cast: cr.cast } : {}), ...(cr.producer ? { producer: cr.producer } : {}), ...(cr.writer ? { writer: cr.writer } : {}), ...(cr.ids ? { pi: cr.ids } : {}),
    tm: Number(d.id), ...(tt ? { tt } : {}), y: Number(String(d.release_date || "").slice(0, 4)) || 0, gi: (d.genres || []).map((g) => Number(g.id)).filter((n) => n > 0),
    url: `https://www.themoviedb.org/movie/${d.id}?language=zh-TW`, src: "tmdb",
  };
}

/** 上網查一輪。get = TMDB 的讀取函式；prev = 上一份 upcoming.json；films = 開眼那一份（這一輪的）。
 *  回傳 { more, tw, log }；TMDB 連不上、或找到的片突然少一半以上回傳 { fail: 原因 }（沿用上一份）。
 *  要看的片 = discover 找到的 ＋ 上一份 more、tw 裡的（discover 照搜尋索引，會慢、會漏；上一份的照編號再問一次，去留看它自己的資料）＋ 開眼那一份有 TMDB 編號的（只問日期） */
export async function findMore({ get, prev, films, today, core, skip = [], known = null, fs = null, dry = false, wait = 60 }) {
  const log = [], pause = () => new Promise((r) => setTimeout(r, wait));
  const found = new Set();
  try {
    for (let page = 1, pages = 1; page <= pages && page <= 20; page++) {
      const d = await get(`/discover/movie?region=TW&with_release_type=3&release_date.gte=${addDays(today, 1)}&release_date.lte=${addDays(today, 365)}&include_adult=false&language=zh-TW&sort_by=primary_release_date.asc&page=${page}`);
      pages = Number(d.total_pages) || 1;
      for (const r of d.results || []) if (r && r.id > 0) found.add(Number(r.id));
      await pause();
    }
  } catch (e) { return { fail: "TMDB 的片單讀不到，沿用上一份：" + String((e && e.message) || e).slice(0, 80) }; }
  const prevMore = Array.isArray(prev.more) ? prev.more : [], prevTw = prev.tw && typeof prev.tw === "object" ? prev.tw : {};
  if (prevMore.length >= 6 && found.size < prevMore.length / 2) return { fail: `TMDB 這次只找到 ${found.size} 部（上一份補了 ${prevMore.length} 部），沿用上一份` };
  const atTm = new Set((films || []).map((f) => Number(f.tm)).filter((n) => n > 0));
  const ids = new Set([...found, ...prevMore.map((m) => Number(m.tm)), ...Object.keys(prevTw).map(Number)].filter((n) => n > 0 && !atTm.has(n)));
  const oldOf = new Map(prevMore.map((m) => [Number(m.tm), m]));
  const tw = {}, more = [], skipped = [];
  const keepOld = (id) => { const d = prevTw[id]; if (ISO.test(d || "") && d > addDays(today, -KEEP_DAYS)) tw[id] = d; }; // 日期剛過、或這次問不到：照記下來的那一天再留幾天
  // 開眼那一份：只問日期
  for (const id of atTm) {
    try { const d = twDay((await get(`/movie/${id}/release_dates`)).results, today); if (d) tw[id] = d; else if (prevTw[id] <= today) keepOld(id); } catch (_) { keepOld(id); }
    await pause();
  }
  for (const id of ids) {
    let d;
    try { d = await get(`/movie/${id}?language=zh-TW&append_to_response=release_dates,translations,credits`); } catch (_) { keepOld(id); if (oldOf.has(id) && tw[id] > today) more.push(oldOf.get(id)); continue; }
    await pause();
    const title = twTitle(d);
    let day = twDay((d.release_dates || {}).results, today);
    if (!day) { if (prevTw[id] <= today) keepOld(id); continue; } // 台灣院線日沒了（改期未定、被刪）：從清單和 tw 拿掉
    const fix = known && title ? known.releaseFix(title, day) : ""; // 管理員更正過的上映日
    if (fix && fix > today) day = fix;
    tw[id] = day;
    const why = skipWhy(d, title, core, skip);
    if (why) { skipped.push(`  不列（${why}）：${title || d.original_title || id}（${day}）TMDB ${id}`); continue; }
    const e = await moreEntry(get, d, title, day, fs);
    // 同名的舊片：只在新補進來那一次（和試跑）查，印在紀錄裡給人看
    if (dry || !oldOf.has(id)) {
      try {
        const res = (await get(`/search/movie?language=zh-TW&include_adult=false&query=${encodeURIComponent(title)}`)).results || [];
        const ys = [...new Set(res.filter((h) => h.id !== id && plain(h.title) === plain(title)).map((h) => Number(String(h.release_date || "").slice(0, 4)) || 0).filter((y) => y && Math.abs(y - (e.y || Number(day.slice(0, 4)))) > 1))].sort();
        if (ys.length) log.push(`  有同名舊片：${title}（${day}）TMDB 上同片名的還有 ${ys.join("、")} 年的`);
        await pause();
      } catch (_) { /* 只是提醒 */ }
    }
    if (!oldOf.has(id)) log.push(`  新補：${title}（${day}）TMDB ${id}${e.tt ? " " + e.tt : "（沒有 IMDb 編號）"}${e.y && Number(day.slice(0, 4)) - e.y > 3 ? `；${e.y} 年的片` : ""}${e.poster ? "" : "；沒有海報"}`);
    else if (oldOf.get(id).release !== day) log.push(`  改期：${title} ${oldOf.get(id).release} → ${day}`);
    more.push(e);
  }
  for (const m of prevMore) if (!more.some((x) => x.tm === m.tm) && m.release > today) log.push(`  拿掉：${m.title}（${m.release}）TMDB 已經沒有還沒到的台灣院線日，或不符合規則了`);
  if (dry) log.push(...skipped);
  return { more, tw, log };
}
