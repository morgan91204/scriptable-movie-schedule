// 影集頁籤的清單（tv.json）：熱門、最近首播九組、即將播出。一天做一次，規則在 docs/rules/tv.md。
// 用法：TMDB_TOKEN=… node tools/tv.mjs <上次的 tv.json> <輸出 tv.json>（讀不到或結果太少就不寫檔，沿用上次的）
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import * as OpenCC from "opencc-js";
import SKIP from "./tv-skip.mjs";
import { TV_GENRES, briefOf, hasTwPoster, notOurs, pickPoster, showName, showPath, twProviders, zhName } from "./tv-core.mjs";

const toTw = OpenCC.Converter({ from: "cn", to: "tw" });
const flat = (t) => toTw(String(t || "")).replace(/臺/g, "台").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** 繁體中文常用字（Big5）以外的字 = 多半是簡體：比簡體字表更嚴，只用在清單 */
const big5 = (() => { const s = new Set(), d = new TextDecoder("big5"); for (let a = 0xa1; a <= 0xf9; a++) for (let b = 0x40; b <= 0xfe; b++) if (b < 0x7f || b > 0xa0) s.add(d.decode(Uint8Array.of(a, b))); return s; })();
export const trad = (t) => [...String(t || "")].every((c) => !/[㐀-鿿]/.test(c) || big5.has(c));

const day = (t) => new Date(t).toISOString().slice(0, 10);
export const GROUPS = (from, to) => {
  const first = { "first_air_date.gte": from, "first_air_date.lte": to }, drama = "10763,10764,10767,10762,10766";
  return [
    ["台劇", { with_origin_country: "TW", without_genres: drama, "vote_count.gte": 3, ...first }],
    ["韓劇", { with_origin_country: "KR", without_genres: drama, "vote_count.gte": 10, ...first }],
    ["日劇", { with_origin_country: "JP", without_genres: drama + ",16", "vote_count.gte": 5, ...first }],
    ["動畫", { with_origin_country: "JP", with_genres: "16", without_genres: drama, "vote_count.gte": 20, ...first }],
    ["歐美劇", { with_origin_country: "US|GB|FR|ES|DE|SE|DK|NO|CA|AU", without_genres: drama + ",16", "vote_count.gte": 50, ...first }],
    ["中劇", { with_origin_country: "CN", without_genres: drama + ",16", "vote_count.gte": 10, ...first }],
    ["紀錄片", { with_genres: "99", without_genres: drama + ",16", ...first }],
    ["實境", { with_genres: "10764", without_genres: "10762,10763,10766", ...first }],
    ["脫口秀", { with_genres: "10767", without_genres: "10762,10764,10766", "air_date.gte": from, "air_date.lte": to }], // 多半播了很多年，所以看最近一年有沒有播
  ];
};
/** 先看搜尋結果就知道不列的：不收的類別、沒有海報、簡介、類別、中文片名 */
export const basic = (x) => !notOurs(x) && !!x.poster_path && /[一-鿿]/.test(x.overview || "") && (x.genre_ids || []).some((g) => TV_GENRES[g]) && !!zhName(x.name) && trad(x.name);
/** 看得出跟台灣有關才列（d = 影集的完整資料）。回傳不列的原因，空字串 = 可以列 */
export function why(d, skip) {
  if (skip.hide.includes(d.id)) return "人工排除";
  const posters = d.images && d.images.posters, tw = hasTwPoster(posters, skip.poster);
  if (!pickPoster(posters, d.original_language, skip.poster)) return "沒有能用的海報";
  if ((d.origin_country || []).includes("CN")) return tw || twProviders(((d["watch/providers"] || {}).results || {}).TW).length ? "" : "中國出品，沒有台灣版海報也沒有台灣平台";
  if (d.original_language === "zh" || tw) return "";
  const zh = ((d.translations && d.translations.translations) || []).filter((z) => z.iso_639_1 === "zh"), name = (c) => String((zh.find((z) => z.iso_3166_1 === c) || { data: {} }).data.name || "");
  const cn = name("CN");
  return cn && flat(cn) === flat(name("TW") || d.name) ? "片名跟中國譯名一樣，又沒有台灣版海報" : "";
}
const enOf = (d) => String((((d.translations && d.translations.translations) || []).find((z) => z.iso_639_1 === "en" && z.data && z.data.name) || { data: {} }).data.name || (d.original_language === "en" ? d.original_name : "") || "").trim().slice(0, 100);
const watchable = (d) => twProviders(((d["watch/providers"] || {}).results || {}).TW).filter((p) => p.includes("sub", 2) || p.includes("free", 2));

/** 做出清單。get(path) 回 TMDB 的 JSON（沒有這一筆回 null） */
export async function build(get, now, skip) {
  const today = day(now), from = day(now - 365 * 864e5), to = today;
  const pool = async (list, n, f) => { const out = new Array(list.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { for (let j; (j = i++) < list.length; ) out[j] = await f(list[j], j); })); return out; };
  const pages = async (path, q, max) => {
    const url = (p) => path + "?" + new URLSearchParams({ language: "zh-TW", include_adult: "false", ...q, page: String(p) });
    const a = await get(url(1)); if (!a) throw new Error("TMDB 沒有回應 " + path);
    const rest = await pool(Array.from({ length: Math.max(0, Math.min(max, a.total_pages || 1) - 1) }, (_, i) => i + 2), 8, (p) => get(url(p)));
    const seen = new Set(); return [a, ...rest].flatMap((d) => (d && d.results) || []).filter((x) => x && !seen.has(x.id) && seen.add(x.id));
  };
  const pop = { sort_by: "popularity.desc" }, D = {};
  const groups = []; for (const [name, q] of GROUPS(from, to)) groups.push([name, (await pages("/discover/tv", { ...pop, ...q }, 25)).filter(basic)]);
  const trend = (await pages("/trending/tv/week", {}, 10)).filter(basic);
  const soon = (await pages("/discover/tv", { ...pop, "first_air_date.gte": day(now + 864e5), "first_air_date.lte": day(now + 180 * 864e5) }, 15)).filter(basic);
  const next = (await pages("/discover/tv", { ...pop, "air_date.gte": day(now + 864e5), "air_date.lte": day(now + 60 * 864e5), "first_air_date.lte": today }, 10)).filter(basic);
  const all = new Map([...groups.flatMap((g) => g[1]), ...trend, ...soon, ...next].map((x) => [x.id, x]));
  await pool([...all.values()], 10, async (x) => { const d = await get(showPath(x.id, x.original_language)); if (d) D[x.id] = d; });
  const drop = {}, ok = (x) => { const d = D[x.id]; if (!d) return false; const w = why(d, skip); if (w) drop[x.id] = [d.name, w]; return !w; };
  const hot = trend.filter((x) => ok(x) && watchable(D[x.id]).length).map((x) => x.id);
  const fresh = groups.map(([name, l]) => [name, l.filter(ok).map((x) => x.id)]);
  const up = [...soon.filter(ok).map((x) => [x.first_air_date, x.id, 0])];
  for (const x of new Map([...trend, ...next].map((y) => [y.id, y])).values()) {
    if (!ok(x) || !(x.first_air_date <= today)) continue;
    const s = (D[x.id].seasons || []).filter((z) => z.season_number > 1 && z.air_date > today && z.air_date <= day(now + 365 * 864e5)).sort((a, b) => (a.air_date < b.air_date ? -1 : 1))[0];
    if (s) up.push([s.air_date, x.id, s.season_number]);
  }
  up.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  const f = {};
  for (const id of new Set([...hot, ...fresh.flatMap((g) => g[1]), ...up.map((u) => u[1])])) {
    const d = D[id], b = briefOf({ ...all.get(id), name: d.name, poster_path: pickPoster(d.images.posters, d.original_language, skip.poster) }), pv = watchable(d)[0];
    f[id] = { t: b.t, d: d.first_air_date || "", c: b.c, p: b.p, g: (d.genres || []).map((g) => g.id).filter((g) => TV_GENRES[g]), ...(pv ? { w: pv[0] } : {}), ...(d.external_ids && /^tt\d{6,10}$/.test(d.external_ids.imdb_id || "") ? { im: d.external_ids.imdb_id } : {}), ...(showName(d) !== d.original_name ? { o: d.original_name } : {}), ...(enOf(d) ? { e: enOf(d) } : {}) };
  }
  return { out: { day: today, hot, new: fresh, up, f }, drop };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , prevF, outF] = process.argv, read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
  const prev = read(prevF), now = Date.now();
  if (prev && prev.day === day(now + 8 * 36e5) && !process.env.TV_FORCE) { console.log("影集清單今天做過了"); process.exit(0); }
  const token = String(process.env.TMDB_TOKEN || "").trim(), v3 = /^[0-9a-f]{32}$/i.test(token), base = process.env.TMDB_BASE || "https://api.themoviedb.org/3";
  if (!token) { console.log("沒有 TMDB_TOKEN，影集清單這次略過"); process.exit(0); }
  let asked = 0;
  const get = async (path) => {
    for (let i = 0; ; i++) {
      asked++;
      const r = await fetch(base + path + (v3 ? "&api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) }, signal: AbortSignal.timeout(30000) }).catch(() => null);
      if (r && r.ok) return r.json();
      if (r && r.status === 404) return null;
      if (i >= 2) throw new Error("TMDB " + (r ? r.status : "連不上")); // 429、5xx 是 TMDB 正式 API 的忙線，等一下再問
      await new Promise((z) => setTimeout(z, 3000 * (i + 1)));
    }
  };
  const { out, drop } = await build(get, now + 8 * 36e5, SKIP); // 台灣日期
  console.log(`問了 TMDB ${asked} 次；熱門 ${out.hot.length}、即將播出 ${out.up.length}；` + out.new.map(([n, l]) => n + " " + l.length).join("、"));
  console.log("不列的（前 40）：" + Object.values(drop).slice(0, 40).map(([t, w]) => `${t}（${w}）`).join("；"));
  const few = (a, b) => a.length < Math.min(5, b ? b.length : 5) || (b && a.length < b.length * 0.4);
  const bad = [["熱門", out.hot, prev && prev.hot], ...out.new.map(([n, l]) => [n, l, prev && ((prev.new || []).find((x) => x[0] === n) || [])[1]])].filter(([, a, b]) => few(a, b)).map((x) => x[0]);
  if (bad.length) { console.log("::warning::影集清單突然變很少（" + bad.join("、") + "），沿用上次的"); process.exit(1); }
  fs.writeFileSync(outF, JSON.stringify(out) + "\n");
}
