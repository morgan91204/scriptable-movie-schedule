// 電影資料總表：把上映中與票房榜電影的海報、預告、三大評分、片長查好，存成 meta.json，
// App 一個請求就拿到全部，不用每部片各打十幾個請求。直接重用 App 的資料層（src/core.ts）。
// 用法：node tools/meta.mjs <上一次的 meta.json（可以不存在）> <輸出檔> [上一次的 intro-now.json] [簡介的輸出檔]
//   GitHub Actions 每小時跑一次；每筆資料有自己的查詢時間，還新的不重查，所以平常每次只查少數幾部。
//   USE_CURL=1：改用 curl 連線（本機測試、需要走代理時用）
import fs from "node:fs";
import { execFile } from "node:child_process";
import { buildSync } from "esbuild";
import { loadKnown, atCodeOf, atCodeCandidates } from "./film-id.mjs";
import { findFilm, hintFilm, hintOf } from "./find-film.mjs";
import { checkPoster } from "./tmdb-fresh.mjs";
import { cleanIntro, creditsOf, creditFields, notePeople, introAny } from "./intro-text.mjs";
import { DOMParser } from "linkedom";

const [prevPath, outPath = "meta.json", prevIntroPath = "", introOutPath = ""] = process.argv.slice(2);
const HOUR = 3600e3, DAY = 86400e3;

const viaCurl = (url, headers, opts) =>
  new Promise((res, rej) =>
    execFile("curl", ["-sS", "-m", "25", "-X", opts?.method || "GET", ...Object.entries(headers || {}).flatMap(([k, v]) => ["-H", `${k}: ${v}`]), ...(opts?.body ? ["--data-binary", opts.body] : []), "-w", "\n__CODE__%{http_code}", url],
      { maxBuffer: 30e6 }, (e, out) => {
        if (e) return rej(e);
        const i = out.lastIndexOf("\n__CODE__");
        res({ status: Number(out.slice(i + 9)), body: out.slice(0, i) });
      }));
const viaFetch = async (url, headers, opts) => {
  try {
    const r = await fetch(url, { headers, method: opts?.method || "GET", body: opts?.body, signal: AbortSignal.timeout(25000) });
    return { status: r.status, body: await r.text() };
  } catch (e) {
    // Node 內建的 fetch 遇到回應標頭太大的網站（YouTube）會直接失敗：這類改用 curl 再試一次
    if (/youtube\.com/.test(url)) return viaCurl(url, headers, opts);
    throw e;
  }
};
const mem = {};
const platform = {
  fetchText: process.env.USE_CURL ? viaCurl : viaFetch,
  runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
  loadSettingsJSON: async () => null,
  saveSettingsJSON() {},
  cacheGet: (k) => mem[k] ?? null,
  cacheSet: (k, v) => { mem[k] = v; },
  cachedImage: () => null,
  cacheImage: async () => null,
};

const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
core.setPlatform(platform);
core.setMetaEnabled(false);

let prev = { movies: {} };
try {
  prev = JSON.parse(fs.readFileSync(prevPath, "utf8"));
} catch (_) {}
const movies = prev.movies && typeof prev.movies === "object" ? prev.movies : {};
// 劇情簡介（intro-now.json，另外一個檔：只有電影頁要用、而且要用時才讀，不加重打開 App 時讀的 meta.json）：
// 片名鍵 → { id 照哪個 IMDb 編號拿的, a 查的時間, t 簡介, l 語言（中文不寫） }
let intros = {};
try { const d = JSON.parse(fs.readFileSync(prevIntroPath, "utf8")); if (d && d.f && typeof d.f === "object") intros = d.f; } catch (_) {}
const now = Date.now();

// 只在官網場次出現的片（秀泰、誠品、光點、開眼的戲院…）也要列進來，評分、海報、預告由這裡查好，手機就不用各自去查。
// 這幾份是上一輪發佈到 data 分支的（GitHub 直接給，不經過網頁伺服器）；讀不到就跟以前一樣只列場次通的片
for (const [name, url] of [["showtimes", core.SHOWTIMES_URL], ["official", core.OFFICIAL_URL], ["at", core.AT_DATA_URL]]) {
  try {
    const r = await fetch(url + "?t=" + Date.now(), { signal: AbortSignal.timeout(30000) });
    if (r.ok) core.setServedLocal(name, await r.json());
  } catch (e) { console.log(`${name}.json 讀不到，只列場次通的片：`, String(e.message || e)); }
}

// 片單：場次通上映中＋即將上映（加上只在官網場次出現的片），加上票房榜上場次通沒有的片
// 場次通連不上時這裡會出錯、整支停下來不寫檔，由 tools/keep-prev.sh 沿用上一份。回得來但幾乎是空的也一樣：不要只用官網場次的片組出不完整的總表
const list = await core.loadMovies();
if (list.filter((m) => !core.isChainSlug(m.slug)).length < 20) throw new Error("場次通的片單太短，可能是暫時有問題，這次不更新");
console.log(`片單：場次通 ${list.filter((m) => !core.isChainSlug(m.slug)).length} 部、只在官網場次的 ${list.filter((m) => core.isChainSlug(m.slug)).length} 部`);
const todo = list.map((m) => ({ title: m.title, slug: m.slug, en: m.en, runtime: m.runtime, soon: m.comingSoon, slot: (m.onlyAt || []).includes("tfai") }));
try {
  for (const x of (await core.loadBoxOffice()).list) if (!core.matchBoxOffice(x.name, list)) todo.push({ title: x.name, runtime: 0 });
} catch (e) {
  console.log("票房榜讀不到，這次略過：", String(e.message || e));
}
if (todo.length < 20) throw new Error("片單太短（" + todo.length + "），可能是來源暫時有問題，這次不更新");

// TMDB 金鑰（GitHub Actions 的密鑰 TMDB_TOKEN）：只用來查片長，只放在送給 TMDB 的請求標頭裡，不印出來、不寫進任何檔案
const TMDB_TOKEN = (process.env.TMDB_TOKEN || "").trim();
// 模組層級的 TMDB 查詢（類別補查用；tmdbIdentify 裡另有一個同樣的，只是作用域不同）
const tmdbGet = async (path) => {
  const r = await fetch("https://api.themoviedb.org/3" + path, { headers: { accept: "application/json", Authorization: "Bearer " + TMDB_TOKEN }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error("TMDB " + r.status);
  return r.json();
};
/** 用 TMDB 確認「這是哪一部片」：中文片名要完全相同才算（不拿搜尋結果第一筆），寧可沒有也不要配錯。
 *  挑法在 tools/find-film.mjs 的 findFilm（歷年評分、歷年海報共用）：同名的有好幾部時看台灣上映日、國別、片長、年份，分不出來就留空。
 *  回傳 IMDb 編號、英文片名、年份（查評分用）、片長、海報；找不到回傳 null */
async function tmdbIdentify(title, en, releaseYear, runtime = 0, slack = 3, release = "") {
  title = core.origTitle(title); // 黑白版照原版找
  const call = async (path) => {
    const r = await fetch("https://api.themoviedb.org/3" + path, { headers: { accept: "application/json", Authorization: "Bearer " + TMDB_TOKEN }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw new Error("TMDB " + r.status);
    return r.json();
  };
  const yearOf = (x) => Number(String(x.release_date || "").slice(0, 4)) || 0;
  const detail = async (hit) => {
  const d = await call(`/movie/${hit.id}?language=en-US&append_to_response=external_ids`);
  const rt = Number(d.runtime) || 0;
  const img = hit.poster_path || d.poster_path || "";
  return {
    id: /^tt\d+$/.test((d.external_ids || {}).imdb_id || "") ? d.external_ids.imdb_id : "",
    name: String(d.title || d.original_title || en || ""),
    year: yearOf(d) || yearOf(hit),
    tm: Number(hit.id) || 0,
    runtime: rt >= 20 && rt <= 400 ? rt : 0,
    poster: /^\/[\w.-]+$/.test(img) ? "https://image.tmdb.org/t/p/w500" + img : "",
    g: (Array.isArray(d.genres) ? d.genres.map((x) => Number(x && x.id)) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6), // 類別代號
  };
  };
  const box = releaseYear ? (boxByKey[core.yearRatingKey(title, String(releaseYear))] || [])[0] : null; // 票房資料有這一筆的：國別、登記日一起拿來比
  const hit = await findFilm(core, call, title, { release: release || (box && box.release) || "", year: releaseYear, country: (box && box.country) || "", runtime, slack });
  return hit ? detail(hit) : null;
}

// 這部片是不是已經認定過是哪一部（管理員認定、其他階段的資料流程認定）：見 tools/film-id.mjs。
// 認定過就照那個 IMDb 編號拿資料，不再用片名去猜——同一部片各項資料要出自同一個來源
const known = await loadKnown(core, ["meta"]);
const adminOf = (title, year) => known.identOf(title, year, ["admin"]);
const noTrailer = [];
/** 開眼電影頁上的「上映日期」（沒有回傳空字串） */
export function atReleaseOf(html) {
  const d = String(html || "").match(/上映日期[：:]\s*(?:<[^>]*>\s*)*(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  return d ? `${d[1]}-${d[2].padStart(2, "0")}-${d[3].padStart(2, "0")}` : "";
}
const todayTW = new Date(now + 8 * 3600e3).toISOString().slice(0, 10);
/** 即將上映片單上同一部的上映日（e.rd）、原文片名（e.en，場次通沒寫的才存） */
function soonFill(e, m, known) {
  if (!known.hasUpcoming) return; // 這一輪讀不到片單：照舊
  const s = known.soonOf(m.title, e.im);
  if (!e.rd || e.rds === "up") {
    const d = (s && s.release) || "", fix = d ? known.releaseFix(m.title, d) : "";
    if (d) { e.rd = fix || d; if (fix) e.rd0 = d; else delete e.rd0; e.rds = "up"; }
    else if (e.rd && (e.rd0 || e.rd) > todayTW) { delete e.rd; delete e.rd0; delete e.rds; }
  }
  if (m.en) { delete e.en; delete e.eni; }
  else if (s && s.en && s.en !== m.title) { e.en = s.en; e.eni = (e.im && e.im.id) || ""; }
  else if (e.en && e.eni !== ((e.im && e.im.id) || "")) { delete e.en; delete e.eni; } // 換了認定：上一部的原文片名不留
}
const stat = { extras: 0, ratings: 0, runtime: 0, release: 0, fail: 0 };
/** 場次通沒有上映日的片：到開眼那部片自己的頁面查（規則見下面呼叫的地方）。title 沒給＝這一輪片單上已經沒有這部片（場次結束了）：
 *  片名照認定的編號向 TMDB 問繁中片名，問不到用片名鍵 */
async function atRel(e, title, key = "", slot = "atRel") {
  if (!((!e.rd || e.rds === "at") && e.im && e.im.id && (stat[slot] || 0) < 20 && (!e.ada || now - e.ada > (e.rd ? 7 : 3) * DAY))) return;
  const code = atCodeOf(e.p) || atCodeOf(e.pok);
  if (!code || !atCodeCandidates(code).includes(e.im.id)) return;
  stat[slot] = (stat[slot] || 0) + 1;
  await new Promise((r) => setTimeout(r, 1200));
  try {
    const r = await fetch(`https://www.atmovies.com.tw/movie/${code}/`, { headers: { "user-agent": "Mozilla/5.0", accept: "text/html" }, signal: AbortSignal.timeout(30000) });
    if (r.ok) {
      const d = atReleaseOf(await r.text());
      const fix = d ? known.releaseFix(title || e.rdn || key, d) : "";
      if (d && (fix || d) >= new Date(now + 8 * 3600e3 - 30 * DAY).toISOString().slice(0, 10)) {
        if (fix) { e.rd0 = d; e.rd = fix; } else { e.rd = d; delete e.rd0; }
        e.rds = "at";
        if (title) e.rdn = core.stripEventWords(title);
        else if (!e.rdn) { const hit = TMDB_TOKEN ? ((await tmdbGet(`/find/${e.im.id}?external_source=imdb_id&language=zh-TW`).catch(() => ({}))).movie_results || [])[0] : null; const cjk = (t) => /[\u4e00-\u9fff]/.test(t || "");
          // TMDB 沒有繁中片名時 title 會是原文：有漢字、而且（華語片或跟原文片名不同）才當成台灣片名；不然用片名鍵（全是漢字的才用，不然不放進即將上映）
          const tw = hit && cjk(hit.title) && (/^(zh|cn)$/.test(hit.original_language || "") || hit.title !== hit.original_title) ? hit.title : "";
          const nm = tw || (/^[\u4e00-\u9fff]+$/.test(key) ? key : "");
          if (nm) e.rdn = nm; }
      } else if (!d && e.rds === "at") { delete e.rd; delete e.rd0; delete e.rds; delete e.rdn; } // 那一頁的日期拿掉了才清；採用過的日期不因為過了 30 天就丟
    }
  } catch (_) { /* 連線出錯：照下面的時間再查 */ }
  e.ada = now; // 讀不到（404、403、連線出錯）也記：不要每一輪都去問同一頁
}
// 上映中的舊片（重映、老片第一次上映）：這一次是哪天上映的、以前在台灣上映過沒有（e.rr；App 的 oldFilm 讀）。
// 證據只收兩種：官方票房 300 天以前就有同一部片（3 間戲院以上，零星的影展場、特映不算），或 TMDB 有更早的台灣院線日（類型 2、3，備註是影展的不算）。
// TMDB 沒有台灣日期不代表沒上映過，所以查不到就不寫「重映」，只寫是哪一年的片。7 天再問一次，一輪最多 20 部
const dayAgo = (n) => new Date(now + 8 * 3600e3 - n * DAY).toISOString().slice(0, 10);
const boxByKey = {}; // 「片名鍵|年」→ 票房的各筆
try { const b = JSON.parse(fs.readFileSync(new URL("../dist/boxoffice-years.json", import.meta.url), "utf8")); for (const l of Object.values(b.years)) for (const x of l) if (x.release) (boxByKey[core.yearRatingKey(x.name, x.release)] ||= []).push({ ...x, country: (b.countries || [])[x.c] || "" }); } catch (_) { console.log("票房資料讀不到，重映只看 TMDB"); }
/** TMDB 的台灣日期 → { r 以前上映過, d 這一次的上映日 } */
export function twRuns(dates, boxDays, today) {
  const ago = (n) => new Date(Date.parse(today) - n * DAY).toISOString().slice(0, 10), far = ago(300);
  const tm = (dates || []).filter((x) => (x.type === 2 || x.type === 3) && !/festival|影展/i.test(x.note || "")).map((x) => String(x.release_date).slice(0, 10));
  const d = [tm, boxDays].map((l) => l.filter((x) => x > far && x <= today).sort().pop()).find(Boolean) || "";
  return { ...([...tm, ...boxDays].some((x) => x <= far) ? { r: 1 } : {}), ...(d ? { d } : {}) };
}
async function oldRun(e, m) {
  const y = Number(e.im && e.im.year) || 0, old = !m.soon && e.im && e.im.id && !core.isMono(m.title) && ((e.rd && e.rd <= dayAgo(300)) || (y && Number(dayAgo(0).slice(0, 4)) - y >= 2));
  if (!old) { delete e.rr; return; }
  if (e.rr && e.rr.id === e.im.id && now - (e.rr.a || 0) < 7 * DAY) return;
  if (!TMDB_TOKEN || (stat.rerun || 0) >= 20) return;
  stat.rerun = (stat.rerun || 0) + 1;
  try {
    const hit = ((await tmdbGet(`/find/${e.im.id}?external_source=imdb_id`)).movie_results || [])[0];
    const tw = hit && hit.id ? ((await tmdbGet(`/movie/${hit.id}/release_dates`)).results || []).find((x) => x.iso_3166_1 === "TW") : null;
    const box = known.byImdb(e.im.id).years.flatMap((k) => boxByKey[k] || []).filter((x) => !core.isMono(x.name) && x.theaters >= 3).map((x) => x.release.slice(0, 10));
    e.rr = { id: e.im.id, a: now, ...twRuns(tw && tw.release_dates, box, dayAgo(0)) };
  } catch (_) { stat.fail++; } // 沒查成：留著上一次的，下一輪再問
}
/** TMDB 的影片清單挑一支預告：z = 台灣版（正式預告 → 前導，官方的優先），沒有才挑其他語言；沒有預告回傳 null */
export function pickTmdbTrailer(tw, all) {
  const minor = (v) => (/前導|短版|首支|英語|法語|國際版|英文/.test(v.name || "") ? 1 : 0);
  const best = (l) => (l || []).filter((v) => v.site === "YouTube" && /^[\w-]{11}$/.test(v.key || "") && (v.type === "Trailer" || v.type === "Teaser") && !/\bAXN\b|\bHBO\b|電影台/.test(v.name || "")).sort((a, b) => minor(a) - minor(b) || (a.type === "Teaser") - (b.type === "Teaser") || !!b.official - !!a.official || String(b.published_at || "").localeCompare(String(a.published_at || "")));
  const z = best((tw || []).filter((v) => v.iso_3166_1 === "TW")), o = best(all);
  return [...z.map((v) => ({ k: v.key, n: v.name || "預告片", z: 1 })), ...o.map((v) => ({ k: v.key, n: v.name || "預告片" }))];
}
/** 用片名找到、而且標題寫明是台灣正式預告的：留著不換（TMDB 那支可能只是前導或外語版）。只有片名的不算——會是同名的別部作品（《遮蔽的天空》） */
export const sureTrailer = (name) => /正式|官方|台灣|台版|全台|中文|國語|上映/.test(name || "") && !/片段|線上看|串流/.test(name || "");
/** 預告跟著同一個認定走：照 IMDb 編號向 TMDB 拿（e.tv）。台灣版的優先於用片名找的；其他語言的只在用片名找不到時用。一週問一次 */
async function idTrailer(e, title) {
  const id = e.im && e.im.id, own = (k) => k && String(e.t || "").includes(k);
  if (e.tv && (e.tv.id !== id || core.isMono(title))) { if (own(e.tv.k)) { delete e.t; delete e.tn; } delete e.tv; }
  if (!id || !TMDB_TOKEN || core.isMono(title)) return; // 黑白版是另一部作品
  if (!e.tv || now - e.tv.a > 7 * DAY) {
    try {
      const hit = ((await tmdbGet(`/find/${id}?external_source=imdb_id`)).movie_results || [])[0];
      const list = async (l) => (hit ? (await tmdbGet(`/movie/${hit.id}/videos?language=${l}`)).results : []);
      let got = null;
      for (const v of pickTmdbTrailer(await list("zh-TW"), await list("en-US")).slice(0, 4)) { // 影片已經刪掉、設成不公開的不用（不准嵌入的回 401，照樣看得到）
        const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + v.k)}`, { signal: AbortSignal.timeout(15000) });
        if (r.ok || r.status === 401) { got = v; break; }
      }
      if (e.tv && e.tv.k && own(e.tv.k) && (!got || got.k !== e.tv.k)) { delete e.t; delete e.tn; }
      e.tv = { id, a: now, ...(got || {}) };
      stat.idTrailer = (stat.idTrailer || 0) + 1;
    } catch (_) { stat.fail++; } // 沒查成：留著上一次的，下一輪再問
  }
  if (e.tv && e.tv.k && (!e.tn || core.trailerOther(e.tn, title) || (e.tv.z && !sureTrailer(e.tn)))) {
    if (/ytimg\.com\/vi\//.test(e.p || "") && !e.p.includes(e.tv.k)) e.p = `https://i.ytimg.com/vi/${e.tv.k}/hqdefault.jpg`; // 暫代海報的預告縮圖跟著換
    e.t = `https://www.youtube.com/watch?v=${e.tv.k}`; e.tn = e.tv.n;
  }
}
const has = (r) => !!(r && (r.imdb || r.tomato || r.popcorn));
// 連映場（兩部以上排在同一場）：不是一部片，不用整串片名去猜評分、海報（會配到別部片）。只記「排的是哪幾部」（cb）：
// 管理員指定的照指定的；沒有指定、片名把每一部都用《》寫出來的自動拆——每一部都要在 TMDB 找到片名一字不差的才算，有一部找不到就整筆不拆，等管理員指定。
// 每一部的片長、IMDb 分數 7 天更新一次
const combosAdmin = await core.combosAdmin().catch(() => ({}));
const comboTodo = []; // 看起來是連映、還沒認定的片名（通知管理員用）
async function refreshCombo(m, e) {
  for (const key of Object.keys(e)) if (["seen", "cb", "cba", "cbq"].indexOf(key) < 0) delete e[key];
  const adm = combosAdmin[core.communityKey(m.title)];
  const sig = adm ? "a:" + adm.map((x) => x.id).join(",") : "t:" + m.title;
  if (e.cbq === sig && e.cba && now - e.cba < (e.cb ? 7 : 1) * DAY) { if (!e.cb) comboTodo.push(m.title); return; }
  let parts = null;
  try {
    if (adm) parts = adm.map((x) => ({ ...x }));
    else if (TMDB_TOKEN) {
      const names = [...String(m.title).matchAll(/《([^》]+)》/g)].map((x) => core.tidyTitle ? core.tidyTitle(x[1]) : x[1].trim()).filter(Boolean);
      if (names.length >= 2 && names.length <= 12 && new Set(names).size === names.length) {
        const got = [];
        for (const name of names) {
          const who = await tmdbIdentify(name, "", 0); // 不知道年份：只接受片名一字不差的，同名的有好幾部就不拆、等管理員指定
          if (!who || !who.id || got.some((x) => x.id === who.id)) { got.length = 0; break; }
          got.push({ id: who.id, name: who.name, year: who.year, t: name, ...(/image\.tmdb\.org\/t\/p\/w500(\/[\w.-]+)$/.test(who.poster) ? { p: RegExp.$1 } : {}), ...(who.tm ? { tm: who.tm } : {}), ...(who.runtime ? { rt: who.runtime } : {}) });
        }
        if (got.length === names.length) parts = got;
      }
    }
    if (parts) for (const x of parts) {
      if (!x.rt && x.tm && TMDB_TOKEN) { try { const d = await tmdbGet(`/movie/${x.tm}?language=zh-TW`); const rt = Number(d.runtime) || 0; if (rt >= 20 && rt <= 400) x.rt = rt; } catch (_) {} }
      try { const r = await core.ratingsOfIdent({ id: x.id, name: x.name, year: x.year }); if (r && r.imdb && r.imdb.score) x.s = r.imdb.score; } catch (_) {}
    }
  } catch (_) { stat.fail++; return; }
  e.cbq = sig; e.cba = now;
  if (parts) { e.cb = parts; stat.combos = (stat.combos || 0) + 1; } else { delete e.cb; comboTodo.push(m.title); }
}
/** 人工查證過的（tools/film-hint.json）。名單上帶台灣上映年（ry）的是歷年電影，也包括還在演的：上映年用這部片的上映日；
 *  場次通沒寫上映日的，用票房資料裡這個片名最近一次（400 天內）的登記日 */
function hintFor(title, runtime, year) {
  if (!year) for (const l of Object.values(boxByKey)) for (const x of l) if (x.release >= dayAgo(400) && core.normTitle(x.name) === core.normTitle(title)) year = Math.max(year, Number(x.release.slice(0, 4)));
  return hintOf(core, title, runtime, year);
}
/** 歷年名單上沒有 IMDb 編號的（或 no）：評分留空，不用片名猜。沒帶上映年的照舊 */
const loneHint = (h) => !!h && !h.id && !!(h.no || (h.tm && h.ry));
/** 照人工查證的那一部。跟原本認定的不同就整組換掉：編號、類別、海報、評分、片長、演職員都不留上一部的。
 *  沒有 IMDb 編號的（TMDB 沒連到 IMDb，或 no：TMDB 上沒有這一部）不記編號，下面也不再用片名去猜（imk = "hint"） */
async function useHint(e, hint) {
  const hk = hint.no ? "no" : hint.tm ? "m" + hint.tm : "tv" + hint.tv;
  const other = hint.id ? !(e.im && e.im.id === hint.id) : loneHint(hint) && !!((e.im && e.im.id) || (e.r && e.r.imdb));
  if (other) {
    if (/image\.tmdb\.org|m\.media-amazon\.com/.test(e.p || "")) { delete e.p; delete e.xa; }
    if (e.rf === "TMDB") { delete e.rt; delete e.rf; delete e.rta; }
    for (const f of ["im", "g", "gq", "gk", "imp", "ha", "ra", "tma", "pe", "peq", "ab", "rr"]) delete e[f];
    e.r = {};
    if (hint.id) e.im = { id: hint.id, name: hint.t, year: hint.y };
    e.ima = now;
  }
  if (hint.id || loneHint(hint)) e.imk = "hint";
  if (hint.no) { delete e.imp; e.gq = 1; return; }
  if (e.ha && now - e.ha <= 7 * DAY && e.hk === hk) return;
  try {
    const d = await hintFilm(tmdbGet, hint);
    if (/^\/[\w.-]+$/.test(d.poster_path || "")) e.imp = "https://image.tmdb.org/t/p/w500" + d.poster_path; else delete e.imp;
    const g = hint.tm ? (d.genres || []).map((x) => Number(x && x.id)).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6) : [];
    if (g.length) { e.g = g; delete e.gq; }
    e.ha = now; e.hk = hk; stat.byHint = (stat.byHint || 0) + 1;
  } catch (_) { stat.fail++; }
}
/** TMDB 的海報：第一次抓到時常常還沒有台灣版，之後補上了就換過去（規則在 checkPoster）。照認定的編號問，一天一次；海報換了別張就馬上再問 */
async function twPoster(e, title) {
  const old = (/^https:\/\/image\.tmdb\.org\/t\/p\/\w+(\/[\w.-]+)$/.exec(e.p || "") || [])[1], tm = e.im && e.pe && e.pe.id === e.im.id ? Number(e.pe.tm) || 0 : 0;
  if (!TMDB_TOKEN || !old || !tm || (e.twp === old && e.twa && now - e.twa < DAY)) return;
  try {
    const p = await checkPoster(tmdbGet, await tmdbGet(`/movie/${tm}?language=zh-TW`), old);
    if (p && p !== old) { e.p = e.imp = "https://image.tmdb.org/t/p/w500" + p; stat.twPoster = (stat.twPoster || 0) + 1; console.log(`海報換成現在的主海報：${title}（${old} → ${p}）`); }
    e.twp = p || old; e.twa = now;
  } catch (_) { stat.fail++; }
}
async function refresh(m) {
  const k = core.normTitle(m.title);
  if (!k) return;
  const e = (movies[k] ||= {});
  e.seen = now;
  if (combosAdmin[core.communityKey(m.title)] || core.comboLike(m.title)) return refreshCombo(m, e);
  if (e.cb || e.cbq) { delete e.cb; delete e.cba; delete e.cbq; }
  const recheck = process.env.RECHECK === "1"; // 手動執行時勾選「重新查」：全部重查（比對、挑選規則改過時用）
  // 先確認是哪一部片（TMDB，中文片名完全相同）。確認過就記著不再問（im）；找不到的 14 天再試，試過 3 次就 60 天一次
  // 管理員認定的編號跟目前的不一樣：整組照認定的換（類別、TMDB 海報、評分），之後不再用片名重新確認
  // 來源把上映日給錯、管理員更正過的片：rd0 留來源給的日期，rd 用更正後的（更正拿掉了就還原）
  { const src = e.rd0 || e.rd, fix = src ? known.releaseFix(m.title, src) : "";
    if (fix) { e.rd0 = src; e.rd = fix; } else if (e.rd0) { e.rd = e.rd0; delete e.rd0; } }
  const relY = Number(String(e.rd || core.releaseOf(m.title) || "").slice(0, 4)) || 0;
  const io = adminOf(m.title, relY);
  if (TMDB_TOKEN && io && !(e.im && e.im.id === io.id && e.imo)) {
    try {
      const d = await tmdbGet(`/find/${io.id}?external_source=imdb_id&language=zh-TW`);
      const hit = (d.movie_results || [])[0] || null;
      if (e.im && e.im.id !== io.id) { delete e.g; delete e.gq; if (e.rf === "TMDB") { delete e.rt; delete e.rf; delete e.rta; } } // 換了一部：上一部的類別、片長不留
      // TMDB 沒有這個編號的片：之前照別部片記下的類別、TMDB 海報、片長、演職員都不能留
      if (!hit) { delete e.g; delete e.gq; delete e.gk; delete e.imp; delete e.pe; delete e.peq; if (e.rf === "TMDB") { delete e.rt; delete e.rf; delete e.rta; } if (/image\.tmdb\.org/.test(e.p || "")) { delete e.p; delete e.xa; } }
      e.im = { id: io.id, name: String(io.name || (hit && hit.title) || ""), year: Number(io.year) || Number(String((hit && hit.release_date) || "").slice(0, 4)) || 0 };
      e.imo = 1; // 這一筆是管理員認定的
      e.ima = now;
      const g = (hit && Array.isArray(hit.genre_ids) ? hit.genre_ids.map(Number) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6);
      if (g.length) { e.g = g; delete e.gq; }
      const img = (hit && hit.poster_path) || "";
      if (/^\/[\w.-]+$/.test(img)) e.imp = "https://image.tmdb.org/t/p/w500" + img;
      // 簡介、導演、演員也照認定的那一部（平常上映中的片用場次通的文案；管理員認定過的要整組出自同一部）
      const ab = { t: cleanIntro(hit ? hit.overview : "") };
      if (hit && hit.id) { try { const cr = creditsOf(await tmdbGet(`/movie/${hit.id}/credits?language=zh-TW`)); notePeople(fs, cr); Object.assign(ab, creditFields(cr)); e.pe = { id: io.id, tm: Number(hit.id), ...creditFields(cr) }; e.pev = 2; } catch (_) {} }
      if (ab.t || ab.d || ab.c) e.ab = ab; else delete e.ab;
      delete e.ra; // 評分馬上照新的編號重查
      stat.byAdmin = (stat.byAdmin || 0) + 1;
    } catch (_) { stat.fail++; }
  }
  // 管理員標記「TMDB 沒有這部片」的：海報照認定的 IMDb 編號向 IMDb 拿（一天問一次），拿不到才用開眼的
  if (io && io.nt && (e.ipq !== io.id || !e.ipa2 || now - e.ipa2 > DAY)) {
    try { const x = await core.imdbById(io.id); e.ipq = io.id; e.ipa2 = now; if (x && x.poster) e.ipp = x.poster; else delete e.ipp; stat.imdbPoster = (stat.imdbPoster || 0) + 1; } catch (_) { stat.fail++; }
  }
  // 管理員認定的那一部的片長（irt；App 的順序：管理員填的 → 選「照 TMDB」的用 TMDB 的、只用 IMDb 的用 IMDb 的 → 不顯示）。
  // 照認定的編號查，不用片名猜；認定換了就重查，查到的 30 天、沒查到的 1 天後再問
  if (io && (io.nt || io.tr) && (e.irq !== io.id || !e.ira || now - e.ira > (e.irt ? 30 : 1) * DAY)) {
    try {
      let n = 0;
      if (io.nt) n = await core.imdbRuntime(io.id);
      else if (TMDB_TOKEN) {
        const hit = ((await tmdbGet(`/find/${io.id}?external_source=imdb_id`)).movie_results || [])[0];
        const d = hit && hit.id ? await tmdbGet(`/movie/${hit.id}`) : null;
        n = d && d.imdb_id === io.id && Number.isInteger(d.runtime) && d.runtime > 0 && d.runtime <= 600 ? d.runtime : 0;
      }
      e.irq = io.id; e.ira = now;
      if (n) e.irt = n; else delete e.irt;
      stat.identRuntime = (stat.identRuntime || 0) + (n ? 1 : 0);
    } catch (_) { stat.fail++; }
  }
  if (!(io && (io.nt || io.tr)) && (e.irt || e.irq)) { delete e.irt; delete e.irq; delete e.ira; }
  // 這種片的類別由管理員自己勾、片長用場次來源的：之前照別部片（或片名猜的）記下的不留
  if (io && io.nt) { delete e.g; e.gq = 1; if (e.rf === "TMDB") { delete e.rt; delete e.rf; delete e.rta; } }
  if (!(io && io.nt) && e.ipp) { if (e.p === e.ipp) { delete e.p; delete e.xa; } delete e.ipp; delete e.ipq; delete e.ipa2; }
  // 認定被拿掉了：照那一部記下的編號、類別、海報、片長、演職員、評分都不留，回到自動確認（只拿掉記號的話，認錯的編號會一直沿用）。
  // 這次讀不到管理員的認定就先不動
  if (!io && e.imo && known.overOk) {
    const img = e.imp; for (const k of ["imo", "ima", "imn", "ab", "im", "imk", "imp", "g", "gq", "gk", "pe", "peq", "pev", "ra"]) delete e[k];
    if (e.rf === "TMDB") { delete e.rt; delete e.rf; delete e.rta; }
    if (img && e.p === img) { delete e.p; delete e.xa; }
    e.r = {}; stat.adminOff = (stat.adminOff || 0) + 1;
  }
  // 片名只多了放映格式的（「復仇者聯盟:末日崛起(INFINITY VISION)」）：跟去掉格式後那一筆是同一部，照它的認定，不另外用片名搜尋（那一筆換了認定也跟著換）
  const fmtT = core.stripFormatWords(core.filmTitle(m.title)); // 口述影像場也照原片的認定
  if (!io && fmtT !== m.title && (e.imk === "fmt" || !(e.im && e.im.id))) {
    const sib = movies[core.normTitle(fmtT)];
    if (sib && sib !== e && sib.im && sib.im.id && !(e.imk === "fmt" && e.im && e.im.id === sib.im.id)) { if (e.im && e.im.id) { delete e.g; delete e.gq; delete e.gk; delete e.imp; } e.im = { ...sib.im }; e.imk = "fmt"; e.ima = now; delete e.ra; stat.byFormat = (stat.byFormat || 0) + 1; }
  }
  // 黑白版：海報、簡介、演員、類別照原版那一筆的認定（自己沒有頁面），不另外用片名搜尋
  if (!io && core.isMono(m.title)) {
    const sib = movies[core.normTitle(core.origTitle(m.title))], kn = sib && sib.im && sib.im.id ? sib.im : known.identOf(core.origTitle(m.title), relY);
    if (kn && kn.id && !(e.im && e.im.id === kn.id)) { delete e.g; delete e.gq; delete e.gk; delete e.imp; e.im = { id: kn.id, name: kn.name, year: kn.year }; e.imk = "mono"; e.ima = now; stat.byMono = (stat.byMono || 0) + 1; }
  }
  // 規則認不出來、人工查證過的（tools/film-hint.json）：海報一週問一次
  const hint = io || !TMDB_TOKEN ? null : hintFor(m.title, m.runtime, relY);
  if (hint) await useHint(e, hint);
  // 還沒認定、但別的階段已經知道是哪一部（即將上映時用開眼代號驗證過、或歷年電影那邊認定過）：直接沿用，不用片名搜尋
  if (TMDB_TOKEN && !(e.im && e.im.id) && !e.imk) {
    const kn = known.identOf(m.title, relY, ["upcoming", "official", "years"]);
    if (kn) { e.im = { id: kn.id, name: kn.name, year: kn.year }; e.imk = kn.src; e.ima = now; delete e.ra; stat.byKnown = (stat.byKnown || 0) + 1; }
  }
  // 還是沒認定、海報來自開眼：開眼的電影代號可能就是 IMDb 編號。拿可能的編號問 TMDB，片名幾乎一樣或年份對得上才採用（一部片只試一次）
  // 片名對不上、但這個編號已經是別的片名確認過的那一部、年份也對得上（官網把《復仇者聯盟：末日崛起》寫成「復仇者聯盟5」，開眼海報的代號一樣）：
  // 兩個來源各自指向同一部才採用。atq 2 = 加了這條規則之後試過
  if (TMDB_TOKEN && !hint && !(e.im && e.im.id) && e.atq !== 2) {
    const code = atCodeOf(e.p);
    if (code) {
      e.atq = 2;
      for (const tt of atCodeCandidates(code)) {
        try {
          const hit = ((await tmdbGet(`/find/${tt}?external_source=imdb_id&language=zh-TW`)).movie_results || [])[0];
          if (!hit) continue;
          const y = Number(String(hit.release_date || "").slice(0, 4)) || 0;
          const alike = core.looseSameFilm(m.title, hit.title) > 0 || core.looseSameFilm(m.title, hit.original_title) > 0 || (m.en && core.looseSameFilm(m.en, hit.original_title) > 0);
          const yy = relY || new Date(now + 8 * HOUR).getUTCFullYear();
          const twin = !alike && y && Math.abs(y - yy) <= 1 && Object.keys(movies).some((k) => movies[k] !== e && movies[k].im && movies[k].im.id === tt && movies[k].seen && now - movies[k].seen < 2 * DAY);
          if (!alike && !twin) continue; // 片名對不上：多半是開眼自己編的號碼剛好撞到別部片
          e.im = { id: tt, name: String(hit.original_title || hit.title || ""), year: y }; e.imk = "at"; e.ima = now; delete e.ra;
          stat.byAtCode = (stat.byAtCode || 0) + 1;
          break;
        } catch (_) { delete e.atq; stat.fail++; break; }
      }
    }
  }
  if (TMDB_TOKEN && !hint && !(io && e.imo) && !(e.imk && e.im && e.im.id) && (recheck || !(e.im && e.im.id)) && (!e.ima || recheck || now - e.ima > (!e.p || /ytimg\.com/.test(e.p) ? 3 : (e.imn || 0) >= 3 ? 60 : 14) * DAY || (!(e.im && e.im.id) && e.imv !== 4))) { // 沒有海報的 3 天問一次（TMDB 常在上映前後才有人補）；imv 4：加了別名比對之後問過的
    e.imv = 4;
    try {
      const who = await tmdbIdentify(m.title, m.en, Number(core.releaseOf(m.title).slice(0, 4)) || 0, m.runtime || 0, m.slot ? 15 : 3, core.releaseOf(m.title));
      e.ima = now;
      e.imn = (e.imn || 0) + 1;
      stat.tmdbAsked = (stat.tmdbAsked || 0) + 1;
      delete e.im; delete e.imp; // 重新確認時先清掉上次的結果
      if (who) {
        if (who.id) e.im = { id: who.id, name: who.name, year: who.year };
        if (who.poster) e.imp = who.poster;
        if (who.g && who.g.length) { e.g = who.g; delete e.gq; } else { delete e.g; e.gq = 1; }
        if (who.runtime && !m.runtime && !e.rt) { e.rt = who.runtime; e.rf = "TMDB"; stat.tmdb = (stat.tmdb || 0) + 1; }
      }
    } catch (_) { stat.fail++; }
  }
  // 類別是後來才加的：已經確認過是哪一部片（有 IMDb 編號）、但還沒有類別的，用編號問 TMDB 一次補上
  // IMDb 編號兩個來源都算：TMDB 確認過的（e.im），或查評分時找到的 IMDb 頁（e.r.imdb.url）。
  // 後者很多是片名跟 TMDB 寫法不完全一樣、所以 TMDB 那邊沒對上的片（演唱會電影、副標不同…），但編號是同一部
  if (e.imk && e.im && e.im.id && e.gq && !e.g && !e.gk) { delete e.gq; e.gk = 1; } // 沿用／驗證來的認定：以前「問過沒有類別」是還沒認定時的結果，照新的編號再問一次
  const gId = (e.im && e.im.id) || (String((e.r && e.r.imdb && e.r.imdb.url) || "").match(/tt\d+/) || [""])[0];
  if (TMDB_TOKEN && gId && !e.g && !e.gq) {
    try {
      const d = await tmdbGet(`/find/${gId}?external_source=imdb_id&language=zh-TW`);
      const hit = (d.movie_results || [])[0];
      const g = (hit && Array.isArray(hit.genre_ids) ? hit.genre_ids.map(Number) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6);
      if (g.length) e.g = g; else e.gq = 1;
    } catch (_) { stat.fail++; }
  }
  // 沒有海報、但知道 IMDb 編號的片（片名跟 TMDB 寫法不同，所以用片名沒對上）：用編號問 TMDB 拿海報，一週問一次
  if (TMDB_TOKEN && gId && !e.p && !e.imp && (!e.ipa || now - e.ipa > 7 * DAY)) {
    try {
      const d = await tmdbGet(`/find/${gId}?external_source=imdb_id&language=zh-TW`);
      const img = ((d.movie_results || [])[0] || {}).poster_path || "";
      e.ipa = now;
      if (/^\/[\w.-]+$/.test(img)) { e.imp = "https://image.tmdb.org/t/p/w500" + img; stat.idPoster = (stat.idPoster || 0) + 1; }
    } catch (_) { stat.fail++; }
  }
  // 以前挑到別部片的預告（標題看得出來）：馬上拿掉重找，不等 3 天
  if (e.tn && !(e.tv && e.tv.k && String(e.t).includes(e.tv.k)) && core.trailerOther(e.tn, m.title)) { console.log(`預告不是這部片，重找：${m.title} ← ${e.tn}`); delete e.t; delete e.tn; delete e.xa; }
  // 海報／預告：都有的 3 天查一次，缺的 6 小時再試
  // RECHECK=1：缺海報或預告的立刻重查（改了比對規則、加了新來源時手動跑一次）
  // RECHECK=1：全部重查（預告的挑選、檢查規則改過時手動跑一次）
  if (!e.xa || recheck || now - e.xa > (e.p && e.tn ? 3 * DAY : 6 * HOUR)) {
    try {
      const x = await core.movieExtras(m.title, m.slug);
      if (x.poster) e.p = x.poster;
      if (x.trailerName) { e.t = x.trailer; e.tn = x.trailerName; }
      else if (recheck && e.tn && !/讀不到|回應 \d|連線失敗/.test(x.err || "")) { delete e.t; delete e.tn; } // 舊規則挑的對不上片名：拿掉，不留錯的
      else if (x.err && noTrailer.length < 8) noTrailer.push(`${m.title}：${x.err}`); // 找不到預告的原因，印幾筆方便查
      e.xa = now;
      stat.extras++;
    } catch (_) { stat.fail++; }
  }
  // 評分：有分數的 1 天查一次，沒有的 12 小時再試；連線出錯就保留舊資料
  // （TMDB 自己的評分在這一段後面另外查，跟著同一個 IMDb 編號）
  if (core.isMono(m.title)) { e.r = {}; e.ra = now; } // 黑白版：各網站評的是原版，不放
  else if (loneHint(hint)) { e.r = {}; e.ra = now; } // 查證過、沒有 IMDb 編號的：不用片名猜評分
  else if (!e.ra || recheck || now - e.ra > (has(e.r) ? DAY : 12 * HOUR)) {
    try {
      const sure = !!(e.im && e.im.id); // TMDB 確認過是哪一部：直接用那一部的編號查，不用猜
      const r = sure ? await core.ratingsOfIdent(e.im) : await core.movieRatings(m.title, m.en, m.slug);
      // 「暫時讀不到」是連線問題，下次再試；其他（例如 IMDb 上沒有這部片）是確定的結果，記下來
      if (!r.err || has(r) || !/暫時讀不到/.test(r.err)) {
        const { err: _e, ...keep } = r;
        if (e.r && e.r.tmdb && !keep.tmdb) keep.tmdb = e.r.tmdb; // TMDB 評分另外查（見下面），重查三大評分時留著
        // 以前有 IMDb 分數、這次確定對不到 IMDb（不是連線問題）：以前那筆是配錯片，連同從 IMDb 拿的海報一起拿掉。
        // 其他情況這次查不到分數時，不蓋掉以前查到的
        // 以前記的 IMDb 是另一部片（跟 TMDB 確認的編號不同）：以前那筆是配錯的，整筆換掉，從 IMDb 拿的海報也不能用
        const oldId = (((e.r || {}).imdb || {}).url || "").match(/tt\d+/);
        const wrong = sure && !!oldId && oldId[0] !== e.im.id;
        if (wrong) {
          delete keep.tmdb; e.r = keep; delete e.tma;
          if (/m\.media-amazon\.com/.test(e.p || "")) { delete e.p; delete e.xa; }
          stat.unmatched = (stat.unmatched || 0) + 1;
          console.log(`配錯片的評分與海報已換掉：${m.title}（${oldId[0]} → ${e.im.id}）`);
        } else if (!sure && oldId && r.err === "IMDb 上找不到這部片") {
          // 沒有認定、以前用片名猜到一部、照現在的規則確定對不到（不是連線問題）：以前那筆核對不了，連同從 IMDb 拿的海報一起拿掉
          e.r = {}; delete e.tma;
          delete e.g; delete e.gq; delete e.gk; // 類別是照那個 IMDb 編號問來的，一起拿掉（之後認定出來會再補）
          if (/m\.media-amazon\.com/.test(e.p || "")) { delete e.p; delete e.xa; }
          stat.unmatched = (stat.unmatched || 0) + 1;
          console.log(`核對不了的評分與海報已拿掉：${m.title}（${oldId[0]}）`);
        } else if (has(keep) || !has(e.r)) e.r = keep; // 這次查不到分數時，不蓋掉以前查到的
        e.ra = now;
        stat.ratings++;
      } else stat.fail++;
    } catch (_) { stat.fail++; }
  }
  // TMDB 評分：認定過是哪一部（有 IMDb 編號）的片，照編號問 TMDB，一天一次。跟三大評分用同一個認定，不用片名猜
  // 演職員還沒問過（peq 記著問的是哪個編號）的片也進來，不用等到明天那一次
  if (TMDB_TOKEN && e.im && e.im.id && e.r && (!e.tma || recheck || now - e.tma > DAY || e.peq !== e.im.id || e.pev !== 2)) {
    try {
      const hit = ((await tmdbGet(`/find/${e.im.id}?external_source=imdb_id&language=zh-TW`)).movie_results || [])[0];
      if (hit && hit.id && Number(hit.vote_count) > 0 && Number(hit.vote_average) > 0) e.r.tmdb = { score: Math.round(Number(hit.vote_average) * 10) / 10, votes: Number(hit.vote_count), url: `https://www.themoviedb.org/movie/${hit.id}` };
      else delete e.r.tmdb;
      e.tma = now;
      stat.tmdbScore = (stat.tmdbScore || 0) + 1;
      // 演職員（導演、演員、監製、編劇和各自的 TMDB 人物編號）：跟著同一個認定，一部片問一次；認定換了（編號不同）就重問
      e.peq = e.im.id;
      if (!hit || !hit.id) delete e.pe; // TMDB 上找不到這個編號的電影：不留別部片的演職員
      // pev = 2：演員整份都收之後問的（之前只收 10 位的要再問一次）
      if (hit && hit.id && !(e.pe && e.pe.id === e.im.id && e.pev === 2)) {
        const cr = creditsOf(await tmdbGet(`/movie/${hit.id}/credits?language=zh-TW`));
        notePeople(fs, cr);
        e.pe = { id: e.im.id, tm: Number(hit.id), ...creditFields(cr) };
        stat.people = (stat.people || 0) + 1;
      }
      e.pev = 2;
    } catch (_) { /* 連線出錯：下一輪再查 */ }
  }
  // 劇情簡介：場次通沒有簡介的片、只在官網場次的片（場次通沒有這一頁）用。跟評分、演職員同一個認定（IMDb 編號），不用片名找。
  // 繁中 → 港繁 → 英文 → 原文（見 tools/intro-text.mjs 的 introAny）；中文的 30 天、外文或沒有的 7 天再問一次（TMDB 之後可能補上中文）
  if (TMDB_TOKEN && introOutPath && e.im && e.im.id) {
    const ov = intros[k];
    if (!ov || ov.id !== e.im.id || recheck || now - (ov.a || 0) > (ov.t && !ov.l ? 30 : 7) * DAY) {
      try {
        const hit = ((await tmdbGet(`/find/${e.im.id}?external_source=imdb_id&language=zh-TW`)).movie_results || [])[0];
        intros[k] = { id: e.im.id, a: now, ...(hit && hit.id ? await introAny(tmdbGet, hit.id, hit.overview, hit.original_language) : {}) };
        stat.intro = (stat.intro || 0) + 1;
      } catch (_) { stat.fail++; }
    }
  }
  // 上映日期：電影頁要顯示；場次通的「即將上映」混著已經上映、只是今天沒場次的片，App 也靠這個分開
  if (m.slug && !core.isChainSlug(m.slug) && (!e.rda || now - e.rda > (e.rd && e.rds !== "up" ? 7 * DAY : DAY))) { // 只在官網場次的片（chain:…）場次通沒有這一頁：不去問
    try {
      const d = await core.twReleaseDate(m.slug);
      if (d) { const fix = known.releaseFix(m.title, d); if (fix) { e.rd0 = d; e.rd = fix; } else { e.rd = d; delete e.rd0; } delete e.rds; delete e.rdn; }
      e.rda = now;
      stat.release++;
    } catch (_) { stat.fail++; }
  }
  // 場次通沒有上映日的片：先用即將上映片單上同一部的（首頁、即將上映寫的就是那一天，兩邊才會一樣），沒有才到開眼查。
  // rds: "up" = 日期從即將上映片單來的，每一輪跟著它改；還沒到上映日就從片單拿掉的（改期）一起拿掉，已經上映的留著
  soonFill(e, m, known);
  // 場次通沒有上映日的片（只在官網來源戲院演的、場次通那一頁沒寫的）：到開眼那部片自己的頁面查。
  // 上映前的特別場、口碑場、海報場有場次但還沒上映，App 靠這個日期不標「上映中」、寫出上映日。
  // 開眼代號只當線索：代號裡的編號要跟認定的 IMDb 編號相同才查；只收還沒到或最近 30 天內的日期（重映老片的舊上映日不收）。
  // 一輪最多查 20 部、每部隔 1.2 秒；查到的 7 天、沒查到的 3 天後再問一次。rds: "at" = 這個日期是開眼來的、rdn = 當時的片名（tools/upcoming.mjs 拿去放進即將上映，場次沒了也還在）
  // 場次通沒有上映日的片：到開眼那部片自己的頁面查（atRel）。代號裡的編號要跟認定的 IMDb 編號相同才查；只收還沒到或最近 30 天內的日期；
  // 一輪最多 20 部、每部隔 1.2 秒；查到的 7 天、沒查到的 3 天後再問。rds: "at" = 開眼來的日期、rdn = 片名（tools/upcoming.mjs 拿去放進即將上映）
  await atRel(e, m.title);
  await oldRun(e, m);
  await idTrailer(e, m.title);
  // 片長：只查來源沒給的
  if (!m.runtime && (!e.rta || now - e.rta > (e.rt ? 7 * DAY : DAY))) {
    try {
      const r = await core.movieRuntime(m.title, m.slug, m.en);
      if (r) { e.rt = r.runtime; e.rf = r.from; }
      e.rta = now;
      stat.runtime++;
    } catch (_) { stat.fail++; }
  }
  // 開眼沒有海報的片，海報網址照樣讀得到，但內容是一張空白的小圖（幾百 bytes）：當成海報的話電影頁就是一塊白的。
  // 開眼的海報各確認一次檔案大小（pok = 確認過是真的圖）；空白的記在 pbl（3 天後再確認一次，開眼可能後來補上），不當海報
  if (e.p && /atmovies\.com\.tw\//.test(e.p) && e.pok !== e.p && !(e.pbl === e.p && e.pba && now - e.pba < 3 * DAY)) {
    try {
      const r = await fetch(e.p, { headers: { "user-agent": "Mozilla/5.0" } });
      if (r.ok) { const n = (await r.arrayBuffer()).byteLength; if (n < 2000) { e.pbl = e.p; e.pba = now; stat.blankPoster = (stat.blankPoster || 0) + 1; } else { e.pok = e.p; delete e.pbl; delete e.pba; } }
    } catch (_) { /* 連線出錯：下一輪再確認 */ }
  }
  if (e.pbl && e.p === e.pbl) delete e.p;
  // 海報：其他來源都沒有（或只有預告縮圖、或是靠猜的 IMDb 圖）而 TMDB 確認過這部片有海報：用 TMDB 那張，一定是同一部片
  // 用預告縮圖暫代的海報：只有它就是「目前這支預告」的縮圖時才留。
  // 預告後來被判定對不上片名而拿掉、或換了一支，舊縮圖就是別的影片的畫面（Juice=Juice 演唱會放成別人的直播畫面），要一起拿掉
  const thumbKey = (String(e.p || "").match(/ytimg\.com\/vi\/([\w-]{11})\//) || [])[1];
  if (thumbKey && !(e.tn && String(e.t || "").indexOf(thumbKey) >= 0)) { delete e.p; stat.thumbDropped = (stat.thumbDropped || 0) + 1; }
  if (e.ipp && io && io.nt) { delete e.imp; e.p = e.ipp; }
  if (e.imp && (!e.p || /ytimg\.com|m\.media-amazon\.com/.test(e.p))) { if (e.p !== e.imp) stat.tmdbPoster = (stat.tmdbPoster || 0) + 1; e.p = e.imp; }
  await twPoster(e, m.title);
}
const queue = todo.slice();
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let m = queue.shift(); m; m = queue.shift()) await refresh(m).catch(() => { stat.fail++; });
}));

// 手動指定的預告（data/trailers.json：片名 → YouTube 網址）：自動挑錯或挑不到時用，優先於其他來源
try {
  const pins = JSON.parse(fs.readFileSync(new URL("../data/trailers.json", import.meta.url), "utf8"));
  for (const [title, url] of Object.entries(pins)) {
    const id = (String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/) || [])[1];
    const e = movies[core.normTitle(title)];
    if (!id || !e) continue; // 網址不對，或這部片不在片單上
    e.t = `https://www.youtube.com/watch?v=${id}`;
    e.tn = "預告片";
    stat.pins = (stat.pins || 0) + 1;
  }
} catch (e) {
  console.log("手動指定的預告讀不到，略過：", String(e.message || e));
}

// 這一輪片單上已經沒有、但還留著的片（場次剛結束，14 天內）：也問開眼的上映日。
// 上映前只排了幾天特別場的片，場次結束後才輪到查，不補就永遠沒有上映日、進不了即將上映
for (const [k, e] of Object.entries(movies)) { // 片單上已經沒有的片：挑到別部片的預告也拿掉，照編號重拿
  if (!e.seen || e.seen === now || e.cb) continue;
  { // 認定跟人工查證的不同（《超人再起》記成 2006 的美國片）：這一筆整個拿掉，App 改用歷年總表和海報表（那兩份照名單更正）
    const y = Number(String(e.rd || "").slice(0, 4)) || 0, h = adminOf(k, y) ? null : hintFor(k, 0, y);
    if (h && h.ry && e.im && e.im.id && e.im.id !== h.id) { console.log(`認定跟人工查證的不同，拿掉：${k}（${e.im.id}）`); delete movies[k]; continue; }
  }
  if (e.tn && !(e.tv && e.tv.k && String(e.t).includes(e.tv.k)) && core.trailerOther(e.tn, k)) { delete e.t; delete e.tn; delete e.xa; }
  await idTrailer(e, k);
}
for (const [k, e] of Object.entries(movies)) if (e.seen && e.seen !== now) await atRel(e, "", k, "atRelOld"); // 另外算 20 部，不跟片單上的片搶；隔多久再問照 atRel 的規則
// 下檔超過 14 天的清掉
for (const [k, e] of Object.entries(movies)) if (!e.seen || now - e.seen > 14 * DAY) delete movies[k];
const sorted = Object.fromEntries(Object.keys(movies).sort().map((k) => [k, movies[k]]));
fs.writeFileSync(outPath, JSON.stringify({ updated: now, ...(comboTodo.length ? { cbTodo: Array.from(new Set(comboTodo)).slice(0, 50) } : {}), movies: sorted }) + "\n");
if (stat.combos || comboTodo.length) console.log(`連映場：這次認定 ${stat.combos || 0} 部；等管理員指定 ${comboTodo.length} 部${comboTodo.length ? "（" + comboTodo.join("、") + "）" : ""}`);
const all = Object.values(sorted);
if (introOutPath) {
  for (const k of Object.keys(intros)) { const e = sorted[k]; if (!e || !e.im || e.im.id !== intros[k].id) delete intros[k]; } // 下檔清掉的、認定換掉的不留
  const f = Object.fromEntries(Object.keys(intros).sort().map((k) => [k, intros[k]]));
  fs.writeFileSync(introOutPath, JSON.stringify({ updated: now, f }) + "\n");
  const v = Object.values(f);
  console.log(`簡介：這次問了 ${stat.intro || 0} 部；共 ${v.length} 部，中文 ${v.filter((x) => x.t && !x.l).length}、外文 ${v.filter((x) => x.l).length}、TMDB 上沒有 ${v.filter((x) => !x.t).length}；檔案 ${Math.round(fs.statSync(introOutPath).size / 1024)}KB`);
  const noZh = Object.keys(f).filter((k) => !f[k].t || f[k].l);
  if (noZh.length) console.log("沒有中文簡介的：" + noZh.slice(0, 40).join("、"));
}
console.log(`片單 ${todo.length} 部；這次查了 海報／預告 ${stat.extras}、評分 ${stat.ratings}、片長 ${stat.runtime}（TMDB 問了 ${stat.tmdbAsked || 0} 部、補到片長 ${stat.tmdb || 0}、海報 ${stat.tmdbPoster || 0}${TMDB_TOKEN ? "" : "，沒有金鑰"}）、上映日期 ${stat.release}、手動指定預告 ${stat.pins || 0}，失敗 ${stat.fail}`);
console.log(`總表 ${all.length} 部：有海報 ${all.filter((e) => e.p).length}、有預告 ${all.filter((e) => e.tn).length}、有評分 ${all.filter((e) => has(e.r)).length}；檔案 ${Math.round(fs.statSync(outPath).size / 1024)}KB`);
if (noTrailer.length) console.log("找不到預告的例子：\n" + noTrailer.join("\n"));
process.exit(0);
