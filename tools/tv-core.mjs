// 影集的共用規則：鍵、片名、類別、海報、預告、平台、整理成影集頁要的欄位。資料流程（tools/tv.mjs）和伺服器（web/tv.js）用同一份。規則在 docs/rules/tv.md
import { AMBIGUOUS, SIMPLIFIED, cleanForeignIntro, cleanIntro } from "./intro-text.mjs";

/** 影集的鍵：tv:<TMDB 影集編號>。片名鍵會去掉冒號，所以不會跟電影撞 */
export const TV_KEY = /^tv:[1-9]\d{0,8}$/;
export const isTv = (k) => TV_KEY.test(String(k || ""));
export const tvKey = (id) => "tv:" + id;
export const tvId = (k) => (isTv(k) ? Number(k.slice(3)) : 0);

/** TMDB 的影集類別 → 繁體（TMDB 的中文會回簡體或英文，所以自己對） */
/** 同步上來的影集收藏、待看：只留格式對的（跟 src/core.ts 的 okShows 同一套），最多 200 部 */
export function okShows(list) {
  const out = [];
  for (const x of Array.isArray(list) ? list : []) {
    const id = Number(x && x.id), t = String((x && x.t) || "").slice(0, 100);
    if (!Number.isInteger(id) || id <= 0 || id > 999999999 || !t || isTv(t) || out.some((y) => y.id === id)) continue;
    const p = /^\/[\w.-]+$/.test(String(x.p || "")) ? String(x.p) : "", y = Number(x.y) || 0;
    out.push({ id, t, ...(p ? { p } : {}), ...(y > 1900 && y < 2200 ? { y } : {}), ...(x.a ? { a: 1 } : {}), at: Number(x.at) || 0 });
    if (out.length >= 200) break;
  }
  return out;
}
/** 比片名是不是完全相同用的：全形半形、大小寫、空白、標點不算 */
export const nameKey = (t) => String(t || "").normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
export const TV_GENRES = { 18: "劇情", 35: "喜劇", 9648: "懸疑", 80: "犯罪", 10765: "科幻奇幻", 10759: "動作冒險", 10751: "家庭", 10768: "戰爭政治", 37: "西部", 16: "動畫", 99: "紀錄片", 10764: "實境", 10767: "脫口秀" };
/** 不收：新聞、兒童、肥皂劇 */
const NO_GENRES = [10763, 10762, 10766];
export const notOurs = (x) => !!x.adult || (x.genre_ids || (x.genres || []).map((g) => g.id)).some((g) => NO_GENRES.includes(g));

const COUNTRY = { TW: "台灣", KR: "韓國", JP: "日本", CN: "中國", HK: "香港", US: "美國", GB: "英國", CA: "加拿大", AU: "澳洲", NZ: "紐西蘭", IE: "愛爾蘭", FR: "法國", DE: "德國", ES: "西班牙", IT: "義大利", PT: "葡萄牙", NL: "荷蘭", BE: "比利時", CH: "瑞士", AT: "奧地利", SE: "瑞典", NO: "挪威", DK: "丹麥", FI: "芬蘭", IS: "冰島", PL: "波蘭", CZ: "捷克", HU: "匈牙利", RO: "羅馬尼亞", GR: "希臘", UA: "烏克蘭", RU: "俄羅斯", TR: "土耳其", IL: "以色列", IN: "印度", TH: "泰國", SG: "新加坡", MY: "馬來西亞", PH: "菲律賓", ID: "印尼", VN: "越南", BR: "巴西", MX: "墨西哥", AR: "阿根廷", CO: "哥倫比亞", CL: "智利", ZA: "南非", NG: "奈及利亞", EG: "埃及", SA: "沙烏地阿拉伯", AE: "阿拉伯聯合大公國" };
export const countryOf = (c) => COUNTRY[(Array.isArray(c) ? c : [])[0]] || "";

const txt = (t, n) => String(t || "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const han = (t) => /[一-鿿]/.test(t), kana = (t) => /[぀-ヿ가-힯]/.test(t);
export const simplified = (t) => !!String(t || "").replace(AMBIGUOUS, "").match(SIMPLIFIED);
const unquote = (t) => t.replace(/^《([^《》]+)》$/, "$1");
/** 台灣看得懂的中文片名；沒有就回空字串（簡體、日文、韓文的不算） */
export const zhName = (t) => { const s = unquote(txt(t, 100)); return s && han(s) && !kana(s) && !simplified(s) ? s : ""; };
/** 顯示的片名：繁中片名 → 原文片名（不顯示簡體：原文也是簡體的回空字串） */
export const showName = (x) => zhName(x.name) || (simplified(x.original_name) ? "" : unquote(txt(x.original_name, 100)));

const IMG = /^\/[\w.-]+\.(jpg|png)$/;
/** 海報：台灣版 → 原文版（中文的跳過）→ 沒有字的 → 英文版；標成中國、香港、新加坡的不用。skip = 人工排除的那幾張 */
export function pickPoster(posters, lang, skip = []) {
  const ps = (Array.isArray(posters) ? posters : []).filter((p) => p && IMG.test(p.file_path || "") && !skip.includes(p.file_path));
  const of = (f) => (ps.find(f) || {}).file_path || "";
  return of((p) => p.iso_639_1 === "zh" && p.iso_3166_1 === "TW") || (lang && lang !== "zh" && lang !== "cn" ? of((p) => p.iso_639_1 === lang) : "") || of((p) => !p.iso_639_1) || of((p) => p.iso_639_1 === "en");
}
export const hasTwPoster = (posters, skip = []) => (Array.isArray(posters) ? posters : []).some((p) => p && p.iso_639_1 === "zh" && p.iso_3166_1 === "TW" && !skip.includes(p.file_path));

/** 預告：台灣版 → 英文 → 原文；同一種語言裡正式預告優先、片名沒寫季數的優先。只收 YouTube 的預告和前導。回傳 { k, t, l } 或 null */
export function pickTrailer(videos, lang) {
  const vs = (Array.isArray(videos) ? videos : []).filter((v) => v && v.site === "YouTube" && /^[\w-]{11}$/.test(v.key || "") && (v.type === "Trailer" || v.type === "Teaser"));
  const season = (t) => (/第\s*[\d一二三四五六七八九十]+\s*季|season\s*\d|\bS\d{1,2}\b|시즌\s*\d|シーズン\s*\d/i.test(t || "") ? 1 : 0);
  for (const is of [(v) => v.iso_639_1 === "zh" && v.iso_3166_1 === "TW", (v) => v.iso_639_1 === "en", (v) => lang !== "zh" && v.iso_639_1 === lang]) {
    const v = vs.filter(is).sort((a, b) => (a.type === "Trailer" ? 0 : 1) - (b.type === "Trailer" ? 0 : 1) || season(a.name) - season(b.name) || (a.official === b.official ? 0 : a.official ? -1 : 1))[0];
    if (v) return { k: v.key, t: txt(v.name, 120), l: v.iso_639_1 };
  }
  return null;
}

/** TMDB watch/providers 的台灣那一份 → [[平台, 圖示路徑, 方式…]]；方式是 sub 訂閱、free 免費、rent 租借、buy 購買。電影、影集共用 */
export function twProviders(tw) {
  const by = new Map();
  for (const [src, how] of [["flatrate", "sub"], ["free", "free"], ["ads", "free"], ["rent", "rent"], ["buy", "buy"]]) {
    for (const x of Array.isArray(tw && tw[src]) ? tw[src] : []) {
      const name = String((x && x.provider_name) || "").trim().slice(0, 40);
      if (!name) continue;
      const o = by.get(name) || { p: /^\/[\w.-]+$/.test(x.logo_path || "") ? x.logo_path : "", n: Number(x.display_priority) || 0, h: [] };
      if (!o.h.includes(how)) o.h.push(how);
      by.set(name, o);
    }
  }
  return [...by].sort((a, b) => a[1].n - b[1].n).slice(0, 30).map(([name, o]) => [name, o.p, ...o.h]);
}

const DATE = /^\d{4}-\d\d-\d\d$/;
const date = (d) => (DATE.test(d || "") ? d : "");
/** 正式的季（不含特別篇）、已經開播、有集數的：[第幾季, 集數, 年, 自己的名字（跟「第 N 季」一樣的不帶）] */
export const seasonsOf = (d, today) => (d.seasons || []).filter((s) => s.season_number > 0 && s.episode_count > 0 && date(s.air_date) && s.air_date <= today)
  .map((s) => { const n = txt(s.name, 40), own = han(n) && !simplified(n) && !/^第\s*[\d一二三四五六七八九十]+\s*季$/.test(n); return [s.season_number, s.episode_count, Number(s.air_date.slice(0, 4)), ...(own ? [n] : [])]; });
/** 狀態：2 已完結（TMDB 標完結、而且沒有還沒播的季）、1 播出中（查得到下一集）、0 不寫 */
export function stateOf(d, today) {
  const wait = (d.seasons || []).some((s) => s.season_number > 0 && (!s.episode_count || !date(s.air_date) || s.air_date > today));
  if (/^(Ended|Canceled)$/.test(d.status || "") && !wait) return 2;
  return d.next_episode_to_air ? 1 : 0;
}
const people = (l, max) => { const out = [], seen = new Set(); for (const c of Array.isArray(l) ? l : []) { const n = txt(c && c.name, 40).replace(/、/g, " "); if (!n || !(c.id > 0) || seen.has(c.id)) continue; seen.add(c.id); out.push([c.id, n]); if (out.length >= max) break; } return out; };
const TR_LANGS = "zh-TW,zh,en,ja,ko,null";
/** 影集頁的資料一次問完：演職員、外部編號、預告、海報、平台、各語言簡介 */
export const showPath = (id, lang = "") => `/tv/${id}?language=zh-TW&append_to_response=credits,external_ids,videos,images,translations,watch/providers&include_video_language=${TR_LANGS}${lang ? "," + lang : ""}&include_image_language=zh,en,ja,ko,null${lang ? "," + lang : ""}`;
/** TMDB 的一部影集 → 影集頁要的欄位（沒有的不帶）。today = YYYY-MM-DD */
export function showOf(d, today, skip = []) {
  const t = showName(d), orig = txt(d.original_name, 100), lang = String(d.original_language || "");
  const tr = (d.translations && d.translations.translations) || [], ov = (l, c) => { for (const x of tr) if (x.iso_639_1 === l && (!c || x.iso_3166_1 === c)) return String((x.data && x.data.overview) || ""); return ""; };
  let x = cleanIntro(d.overview) || cleanIntro(ov("zh", "TW")) || cleanIntro(ov("zh", "HK")), xl = "";
  if (!x && (x = cleanForeignIntro(ov("en")))) xl = "en";
  if (!x && lang && lang !== "zh" && (x = cleanForeignIntro(ov(lang)))) xl = lang;
  const cr = d.credits || {}, im = (d.external_ids && d.external_ids.imdb_id) || "", en = tr.find((z) => z.iso_639_1 === "en" && z.data && z.data.name);
  const o = {
    id: d.id, t: t || orig || "影集", o: orig && orig !== t && !simplified(orig) ? orig : "", e: txt((en && en.data.name) || (lang === "en" ? orig : ""), 100), d: date(d.first_air_date), st: stateOf(d, today),
    g: (d.genres || []).map((g) => g.id).filter((g) => TV_GENRES[g]).slice(0, 3), c: countryOf(d.origin_country), s: seasonsOf(d, today), x, xl,
    cb: people(d.created_by, 3), dr: people((cr.crew || []).filter((c) => c && c.job === "Director"), 3), ca: people((cr.cast || []).slice().sort((a, b) => (a.order ?? 999) - (b.order ?? 999)), 30),
    v: d.vote_count > 0 ? Math.round(d.vote_average * 10) / 10 : 0, n: d.vote_count || 0, p: pickPoster(d.images && d.images.posters, lang, skip), im: /^tt\d{6,10}$/.test(im) ? im : "",
    tr: pickTrailer(d.videos && d.videos.results, lang), pv: twProviders(((d["watch/providers"] || {}).results || {}).TW),
  };
  for (const k of Object.keys(o)) if (o[k] === "" || o[k] === 0 || o[k] === null || (Array.isArray(o[k]) && !o[k].length && k !== "pv")) delete o[k];
  return o;
}
/** 清單、搜尋結果的一列：[編號, 片名, 首播年, 國家, 海報, 是不是動畫, 原文片名] */
export const briefOf = (x) => ({ id: x.id, t: showName(x), y: Number(String(x.first_air_date || "").slice(0, 4)) || 0, c: countryOf(x.origin_country), p: IMG.test(x.poster_path || "") ? x.poster_path : "", a: (x.genre_ids || []).includes(16) ? 1 : 0, o: txt(x.original_name, 100) });
/** SQL 條件：只算電影（c = 存片名鍵的欄位） */
export const FILM_SQL = (c = "k") => `substr(${c}, 1, 3) != 'tv:'`;
/** 從要回給舊版 App 的資料裡拿掉影集（舊版不認得，點了會開到別部片）：清單裡 k、m 是影集鍵的那幾筆整筆拿掉 */
export function noTv(x) {
  if (Array.isArray(x)) return x.filter((v) => !(v && typeof v === "object" ? isTv(v.k) || isTv(v.m) : isTv(v))).map(noTv);
  if (x && typeof x === "object") { const o = {}; for (const k of Object.keys(x)) o[k] = noTv(x[k]); return o; }
  return x;
}
