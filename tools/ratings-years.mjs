// 年度票房排行的三大評分（IMDb、番茄指數、爆米花指數）：排行上有七千多部片（2016 年至今），大多已經下檔。
// 一次全部查會對 IMDb、爛番茄造成負擔，也容易被擋，所以「慢慢查」：每小時只查幾十部，一部一部隔開，幾天查完。
// 查過的就固定存下來（data 分支的 ratings-years.json），之後只查新出現的片；近半年上映的片分數還會變，每兩週重查一次。
// 做法：先用 TMDB 確認「這是哪一部片」（中文片名要完全相同，跟 tools/meta.mjs 同一套規則），拿到 IMDb 編號、英文片名、年份，
//       再用 App 自己的查法（src/core.ts 的 ratingsOfIdent）查 IMDb 的公開評分檔和爛番茄的影片頁。
// 連續讀不到（對方擋了或網路有問題）就提早結束這一輪，不硬試。
// 用法：TMDB_TOKEN=… node tools/ratings-years.mjs <上一份 ratings-years.json> <輸出檔>      RATINGS_MAX=一輪查幾部（預設 60）
import fs from "node:fs";
import { buildSync } from "esbuild";
import { DOMParser } from "linkedom";
import { cleanIntro, cleanForeignIntro, creditsOf, creditFields, notePeople, introAny } from "./intro-text.mjs";
import { rtSlugs } from "./wikidata.mjs";
import { FIXES, moveKeys } from "./box-fix.mjs";
import { findFilm, hintOf } from "./find-film.mjs";
import { loadKnown } from "./film-id.mjs";
import { freshRating, freshRun, report, stripRating, tidy, tmdbGet, WEEK } from "./tmdb-fresh.mjs";

const [prevPath, outPath = "ratings-years.json"] = process.argv.slice(2);
const TOKEN = (process.env.TMDB_TOKEN || "").trim();
if (!TOKEN) { console.log("沒有 TMDB 金鑰，略過年度排行的評分"); process.exit(0); }
const MAX = Number(process.env.RATINGS_MAX) || 60;
/** 爛番茄的人數寫法「5,000+ Verified Ratings」「Fewer than 50 Ratings」只留數字那一段（5,000+、<50），省空間 */
const bandOf = (s) => { const t = String(s || ""); const m = t.match(/[\d,]+\+?/); return m ? (/fewer/i.test(t) ? "<" : "") + m[0] : ""; };
const MISS_RULES_DAY = 20816; // 2026-12-29：加了別名比對（以前記的「對不到」各重查一次）
const DAY = 86400e3, now = Date.now(), today = Math.floor(now / DAY);

const mem = {};
const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
core.setPlatform({
  fetchText: async (url, headers, opts) => {
    const r = await fetch(url, { headers, method: opts?.method || "GET", body: opts?.body, signal: AbortSignal.timeout(25000) });
    return { status: r.status, body: await r.text() };
  },
  runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
  loadSettingsJSON: async () => null,
  saveSettingsJSON() {},
  cacheGet: (k) => mem[k] ?? null,
  cacheSet: (k, v) => { mem[k] = v; },
  cachedImage: () => null,
  cacheImage: async () => null,
});
core.setMetaEnabled(false);

const read = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return d; } };
const prev = read(prevPath, {});
/** 片名鍵|上映年 → { id: IMDb 編號, i: IMDb 分數, v: 評分人數, t: 番茄指數, c: 1 = 新鮮認證, p: 爆米花指數, u: 爛番茄網址的片名代稱, a: 查詢日（從 1970 起算的天數） }
 *  查過但沒有任何評分的只有 id 和 a */
const ratings = prev.ratings || {};
/** TMDB 上找不到是哪一部片的：片名鍵|上映年 → 查詢日（60 天後再試） */
const miss = prev.miss || {};
/** 每一筆是哪一天向 TMDB 查的（TMDB 的資料不可以存超過 6 個月，見 tools/tmdb-fresh.mjs），跟分數的更新日 a 分開。還沒有這份檔的時候，用當時的查詢日 */
const TMDB_AT = process.env.TMDB_AT || "", tmSt = (TMDB_AT && read(TMDB_AT, {})) || {};
tmSt.at ||= {};
for (const k of Object.keys(ratings)) if (!tmSt.at[k] && !(tmSt.x || {})[k]) tmSt.at[k] = ratings[k].a || 20780;
const askedNow = (k) => { tmSt.at[k] = today; for (const f of ["t", "x"]) if (tmSt[f]) delete tmSt[f][k]; };
const { years, countries = [] } = JSON.parse(fs.readFileSync(new URL("../dist/boxoffice-years.json", import.meta.url), "utf8"));
export const ratingKey = (name, release) => `${core.normTitle(name)}|${String(release || "").slice(0, 4)}`;

// 這部片是不是已經認定過是哪一部（管理員認定、其他階段的資料流程認定）：見 tools/film-id.mjs。
// 認定過就照那個 IMDb 編號拿資料，不再用片名去猜——同一部片各項資料要出自同一個來源
const known = await loadKnown(core, ["years"]);
const adminOf = (title, year) => known.identOf(title, year, ["admin"]);
console.log(`已經認定過的片：管理員 ${known.sources.admin}、上映中 ${known.sources.meta}、即將上映 ${known.sources.upcoming}`);
const todo = [];
const dropped = []; // 這一輪發現配錯、丟掉重查的（鍵、上映年）
const swapped = []; // 換成另一部、或清成空白的（鍵、上映年）：舊的簡介、演職員要一起換掉
const BLANK = { x: 1, no: 1, gq: 1, mq: 1, yq: 1, o: 3, pq: 2, oq: 1, wk: 1, ax: 1 }; // no = 查證過 TMDB 上沒有這一部（tools/film-hint.json 的 no）：每一樣都不用再問，App 也不用片名猜
const seen = new Set();
const onBox = new Set(Object.values(years).flat().map((x) => ratingKey(x.name, x.release)));
moveKeys([ratings, tmSt.at], onBox, ratingKey); // 票房上映日更正過的（tools/box-fix.json）：評分搬到新的年份。票房還沒換日期時兩個鍵都留
for (const f of FIXES) if (onBox.has(ratingKey(f.name, f.from))) seen.add(ratingKey(f.name, f.to));
for (const y of Object.keys(years).sort().reverse()) { // 新的年份先查
  for (const x of years[y]) {
    const k = ratingKey(x.name, x.release);
    if (seen.has(k)) continue;
    seen.add(k);
    let old = ratings[k];
    // 以前配到「比台灣上映年還晚一年以上」的片：一定是配錯（後來的同名片），丟掉重查，簡介也一起拿掉
    const relYear = Number(String(x.release || "").slice(0, 4)) || 0;
    if (old && old.y && relYear && old.y > relYear + 1) { delete ratings[k]; dropped.push([k, y]); old = undefined; }
    // 管理員認定的編號跟目前記的不一樣（或還沒有紀錄）：照認定的重查，排最前面
    const io = adminOf(x.name, relYear);
    if (io && !(old && old.id === io.id)) { todo.unshift({ k, name: x.name, year: relYear, redo: !!old, ident: io }); continue; }
    if (io && old && old.id === io.id) { // 已經照認定的了：只有近半年的片定期更新分數——照認定的編號查，不用片名重猜
      if (Date.parse(x.release || "") > now - 180 * DAY && today - (old.a || 0) >= 14) todo.push({ k, name: x.name, year: relYear, redo: true, ident: io });
      continue;
    }
    // 人工查證過的（tools/film-hint.json）：還沒有紀錄、或跟名單上的不是同一部，照名單的編號查一次
    const hint = hintOf(core, x.name, 0, relYear), base = { k, name: x.name, year: relYear, release: String(x.release || ""), country: countries[x.c] || "" };
    if (hint && hint.no) { if (!(old && old.no)) { if (process.env.RATINGS_DRY) console.log([k, "blank", "", (old || {}).id || ""].join("\t")); ratings[k] = { a: today, ...BLANK }; delete miss[k]; swapped.push([k, y]); } continue; }
    if (old && old.no) { delete ratings[k]; old = undefined; } // 從名單上拿掉了：重新找
    if (hint && hint.tm && !(old && old.tm === hint.tm)) { todo.unshift({ ...base, redo: !!old }); continue; }
    // 還沒有這部片的編號（沒查過、對不到、TMDB 沒連到 IMDb），但別的階段已經認定過（上映中、即將上映時就知道是哪一部）：直接沿用，不用再搜尋
    const kn = !(old && old.id) && !hint ? known.identOf(x.name, relYear, ["meta", "upcoming", "official"]) : null;
    if (kn && !(old && old.kn === kn.id)) { todo.unshift({ k, name: x.name, year: relYear, redo: !!old, ident: kn }); continue; }
    const fresh = Date.parse(x.release || "") > now - 180 * DAY; // 近半年上映的片分數還在變
    // 爆米花 90% 以上的才可能是「認證熱門」：這個標記是後來才開始記的（x = 1 表示查過），沒查過的補查一次
    const needHot = old && old.p >= 90 && !old.x;
    if (old && !needHot && !(fresh && today - (old.a || 0) >= 14)) continue;
    // 對不到的 60 天後再試。比對規則放寬那天（MISS_RULES_DAY）以前記下的「對不到」不算數，用新規則重查一次
    if (!old && miss[k] && miss[k] >= MISS_RULES_DAY && today - miss[k] < 60 && !process.env.RETRY_MISS) continue; // RETRY_MISS=1：手動重查全部對不到的（改了比對規則時用）
    // 已經有編號的片（定期更新分數、補查認證熱門）：照原本的編號查，不用片名重猜——一部片只認定一次。
    // 以前每 14 天用片名重猜一次，同名的片會被猜成別部（《逃》2026 是管理員認定的 The Run，被猜回 2020 的 Run）
    const keep = old && /^tt\d+$/.test(old.id || "") ? { id: old.id, year: old.y || 0, ...(old.kn === old.id && old.ks ? { src: old.ks } : {}) } : null;
    todo.push({ ...base, redo: !!old, ...(keep ? { ident: keep } : {}) });
  }
}
// 沒查過的優先，重查的排後面
todo.sort((a, b) => Number(a.redo) - Number(b.redo));
console.log(`年度排行共 ${seen.size} 部（不重複）；已有評分紀錄 ${Object.keys(ratings).length}、找不到是哪部片 ${Object.keys(miss).length}；還要查 ${todo.length}，這一輪查 ${Math.min(todo.length, MAX)}`);

// RATINGS_DRY=1：只列出這一輪會查哪些、各用什麼方式查（照認定的編號／照原本的編號／用片名搜尋），不上網查、不寫檔（改了規則時試跑用）
if (process.env.RATINGS_DRY) {
  for (const m of todo) console.log([m.k, m.ident ? (m.ident.src === "admin" ? "admin" : m.ident.src ? "known:" + m.ident.src : "keep") : "search", m.ident ? m.ident.id : "", (ratings[m.k] || {}).id || ""].join("\t"));
  process.exit(0);
}

const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
const tmdb = async (path) => {
  const r = await fetch("https://api.themoviedb.org/3" + path, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error("TMDB " + r.status);
  return r.json();
};
/** TMDB 自己的評分（m：滿分 10，一位小數；mn：幾人評）：就在查這部片的同一份回應裡，不用多問。沒有人評過就不記 */
const tmScore = (x) => (x && Number(x.vote_count) > 0 && Number(x.vote_average) > 0 ? { m: Math.round(Number(x.vote_average) * 10) / 10, mn: Number(x.vote_count) } : {});
/** 把 TMDB 編號和評分寫進紀錄（mq = 問過了） */
const putTm = (rec, who) => { if (who.tm) rec.tm = who.tm; if (who.m) { rec.m = who.m; rec.mn = who.mn; } else { delete rec.m; delete rec.mn; } if (!who.old) rec.mq = 1; }; // who.old = 這次沒問到、沿用舊的：下面補問一次
/** 用 TMDB 確認是哪一部片（tools/find-film.mjs 的 findFilm，跟上映中、海報同一套）；找不到、分不出來回傳 null */
async function identify({ name, year: releaseYear, release, country }) {
  let title = name;
  title = core.origTitle(title); // 黑白版照原版找
  const yearOf = (x) => Number(String(x.release_date || "").slice(0, 4)) || 0;
  const detail = async (hit) => {
    const d = await tmdb(`/movie/${hit.id}?language=en-US&append_to_response=external_ids`);
    const id = /^tt\d+$/.test((d.external_ids || {}).imdb_id || "") ? d.external_ids.imdb_id : "";
    // 類別（TMDB 的類別代號，例如 27 恐怖、18 劇情）：同一個回應裡就有，順手記下來
    const g = (Array.isArray(d.genres) ? d.genres.map((x) => Number(x && x.id)) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6);
    // 有些片 TMDB 有建檔、但沒有連到 IMDb（台灣獨立製片、演唱會電影常見）：照樣回傳（id 是空的），類別照記，只是沒有評分可查
    return { id, tm: Number(hit.id) || 0, name: String(d.title || d.original_title || ""), year: yearOf(d) || yearOf(hit), g, ...tmScore(d) };
  };
  const hint = hintOf(core, title, 0, releaseYear);
  if (hint && hint.tm) return { ...(await detail({ id: hint.tm })), year: hint.y };
  const hit = await findFilm(core, tmdb, title, { release, year: releaseYear, country });
  return hit ? detail(hit) : null;
}

/** 管理員認定的片：用 IMDb 編號問 TMDB 拿類別（TMDB 沒有這個編號也沒關係，評分照樣用編號查） */
async function byIdent(io) {
  let hit = null;
  try { hit = ((await tmdb(`/find/${io.id}?external_source=imdb_id&language=zh-TW`)).movie_results || [])[0] || null; } catch (_) {}
  const g = (hit && Array.isArray(hit.genre_ids) ? hit.genre_ids.map(Number) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6);
  return { ...tmScore(hit), id: io.id, tm: hit ? Number(hit.id) || 0 : 0, name: String(io.name || (hit && (hit.title || hit.original_title)) || ""), year: Number(io.year) || Number(String((hit && hit.release_date) || "").slice(0, 4)) || 0, g };
}

// 幾條線同時查（RATINGS_LANES，預設 1）：每條線自己一部一部隔開；連續讀不到太多次就全部停下來
const LANES = Math.max(1, Math.min(4, Number(process.env.RATINGS_LANES) || 1));
const GAP = Number(process.env.RATINGS_GAP_MS) || 2500;
const STOP_AT = now + (Number(process.env.RATINGS_MINUTES) || 15) * 60e3; // 這一輪最多跑多久（留時間發佈）
let done = 0, found = 0, none = 0, unknown = 0, failed = 0, streak = 0, stopped = "", noImdb = 0;
const queue = todo.slice(0, MAX);
await Promise.all(Array.from({ length: LANES }, async (_, lane) => {
  await new Promise((r) => setTimeout(r, lane * (GAP / LANES))); // 各條線錯開
  for (let m = queue.shift(); m; m = queue.shift()) {
    if (streak >= 8) { stopped = "連續 8 部讀不到（可能被擋或網路有問題）"; return; }
    if (Date.now() > STOP_AT) { stopped = "時間到"; return; }
    await new Promise((r) => setTimeout(r, GAP)); // 一部一部隔開，不要一下子打太多
    try {
      const who = m.ident ? await byIdent(m.ident) : await identify(m);
      if (!who) { miss[m.k] = today; if (ratings[m.k]) swapped.push([m.k, String(m.year)]); delete ratings[m.k]; unknown++; done++; continue; }
      // 照原本的編號更新、但這次 TMDB 沒回應：TMDB 編號、類別、TMDB 評分沿用原本的，不要因為一次讀不到就清掉
      const was = ratings[m.k], other = was && (was.id ? was.id !== who.id : !!who.id || was.tm !== who.tm);
      if (other || (!was && !who.id)) swapped.push([m.k, String(m.year)]); // 換成另一部（或第一次認出、但沒有 IMDb 編號，下面的補簡介不會處理）
      if (m.ident && !who.tm && was && was.id === who.id) { who.tm = was.tm || 0; if (!(who.g && who.g.length) && was.g) who.g = was.g; if (was.m) { who.m = was.m; who.mn = was.mn; } who.old = 1; }
      if (!who.id) {
        // TMDB 認得這部片、但沒有 IMDb 編號：記下 TMDB 編號（tm）和類別，沒有評分。App 看到這一筆就知道「查過、沒有評分」，不會再自己用片名去猜
        const rec = { a: today, x: 1, tm: who.tm, ...(who.year ? { y: who.year } : {}) };
        if (who.g && who.g.length) rec.g = who.g; else rec.gq = 1;
        putTm(rec, who);
        ratings[m.k] = rec; delete miss[m.k]; askedNow(m.k); none++; noImdb++; done++; streak = 0;
        continue;
      }
      const r = await core.ratingsOfIdent(who);
      if (r.err && !(r.imdb || r.tomato || r.popcorn)) { failed++; streak++; continue; } // 連線問題：不記，下次再查
      streak = 0;
      const rec = { id: who.id, a: today, x: 1, ...(who.year ? { y: who.year } : {}), ...(m.ident && m.ident.src ? { kn: m.ident.id, ks: m.ident.src } : {}) }; // kn、ks = 沿用哪個階段認定的編號 // y = 這部片原本是哪一年的（重映片看得出來）
      if (who.g && who.g.length) rec.g = who.g; else rec.gq = 1; // g = 類別代號；gq = 問過、TMDB 沒有分類
      if (r.imdb) { rec.i = r.imdb.score; rec.v = r.imdb.votes; }
      if (r.tomato) { rec.t = r.tomato.score; if (r.tomato.certified) rec.c = 1; if (r.tomato.avg) rec.ta = r.tomato.avg; if (r.tomato.count) rec.tn = r.tomato.count; }
      if (r.popcorn) { rec.p = r.popcorn.score; if (r.popcorn.certified) rec.h = 1; if (r.popcorn.avg) rec.pa = r.popcorn.avg; const pn = bandOf(r.popcorn.count); if (pn) rec.pn = pn; }
      rec.ax = 1; // 影評平均、觀眾平均查過了
      putTm(rec, who);
      const u = ((r.tomato || r.popcorn || {}).url || "").match(/rottentomatoes\.com\/m\/([\w-]+)/);
      if (u) rec.u = u[1];
      ratings[m.k] = rec;
      delete miss[m.k];
      if (r.imdb || r.tomato || r.popcorn) found++; else none++;
      done++;
    } catch (_) { failed++; streak++; }
  }
}));
if (stopped) console.log(`這一輪提早結束：${stopped}；剩下的下一輪再查`);
// 補「原本是哪一年的片」（y）和中文簡介：這兩樣是後來才加的。已經知道 IMDb 編號的片只要問 TMDB 一次（不用再查 IMDb、爛番茄），一輪最多補 8 分鐘。
// 簡介不放進評分總表（會讓它變得很大）：每個上映年一個檔（INTRO_DIR 底下的 intro-<年>.json，片名鍵 → 簡介），App 進到那部片的頁面才下載那一年的。
// 導演、演員也一起存在同一個檔：每一筆是 { t: 簡介, d: 導演, c: 演員 }（沒有的那一項就不寫；舊格式是只有簡介的字串）。
// 紀錄裡的 o = 2 表示簡介和導演、演員都問過了（o = 1 是舊的，只問過簡介，要補問導演演員）；yq = 1 表示年份問過、TMDB 沒有
const INTRO_DIR = process.env.INTRO_DIR || "";
const intros = {}; // 年 → { 片名鍵|年 : 簡介 }
const introOf = (year) => (intros[year] ||= (INTRO_DIR ? read(`${INTRO_DIR}/intro-${year}.json`, {}) : {}));
if (INTRO_DIR) for (const f of FIXES) { // 簡介依年份分檔：從原本那一年搬到更正後的那一年
  const a = ratingKey(f.name, f.from), b = ratingKey(f.name, f.to), from = introOf(f.from.slice(0, 4)), to = introOf(f.to.slice(0, 4));
  if (from[a] && !to[b]) to[b] = from[a];
  if (seen.has(b) && !seen.has(a)) delete from[a];
}
// 換成另一部的片：上一部的簡介、演職員先拿掉。有 IMDb 編號的下面會照新的編號補；沒有的（TMDB 沒連到 IMDb）這裡照 TMDB 編號補
if (INTRO_DIR) for (const [k, y] of swapped) {
  delete introOf(y)[k];
  const rec = ratings[k];
  if (!rec || rec.id || !rec.tm) continue;
  try {
    const key = k.split("|")[0], r = await freshRating(tmdbGet(TOKEN), { k, rec, intro: null, admin: false, force: true, origOf: (o, zh) => (o && o !== zh && core.normTitle(o) !== key ? o : "") });
    if (r.how === "gone") continue;
    ratings[k] = r.rec; notePeople(fs, r.cr);
    if (Object.keys(r.intro).length) introOf(y)[k] = r.intro;
  } catch (_) { /* 連線出錯：定期重查時會補 */ }
}
{
  // 類別（g）也是後來才加的：沒有 g、也沒問過（gq）的一起補，同一次 /find 的回應裡就有 genre_ids，不用多問
  const need = Object.keys(ratings).filter((k) => ratings[k].id && ((!ratings[k].y && !ratings[k].yq) || (INTRO_DIR && ratings[k].o !== 3) || (!ratings[k].g && !ratings[k].gq) || !ratings[k].mq));
  const until = Date.now() + 8 * 60e3;
  let years = 0, texts = 0, people = 0, asked = 0, kinds = 0, origs = 0, tms = 0;
  for (const k of need) {
    if (Date.now() > until) break;
    const rec = ratings[k];
    try {
      asked++;
      const d = await tmdb(`/find/${rec.id}?external_source=imdb_id&language=zh-TW`);
      const hit = (d.movie_results || [])[0] || (d.tv_results || [])[0];
      if (!rec.y) {
        const y = hit ? Number(String(hit.release_date || hit.first_air_date || "").slice(0, 4)) || 0 : 0;
        if (y) { rec.y = y; years++; } else rec.yq = 1;
      }
      // TMDB 評分是後來才加的：同一次 /find 的回應裡就有（只認電影，TMDB 歸成影集的不記）
      if (!rec.mq) { const mv = (d.movie_results || [])[0]; putTm(rec, mv ? { tm: Number(mv.id) || 0, ...tmScore(mv) } : {}); tms++; }
      if (!rec.g && !rec.gq) {
        const g = (hit && Array.isArray(hit.genre_ids) ? hit.genre_ids.map(Number) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6);
        if (g.length) { rec.g = g; kinds++; } else rec.gq = 1;
      }
      if (INTRO_DIR && rec.o !== 3) {
        const year = k.split("|").pop();
        // 原文片名（o）：跟簡介放同一個檔，同一次 /find 的回應裡就有，不用多問。跟中文片名一樣的（國片）不存
        const zh = hit ? String(hit.title || hit.name || "") : "";
        const on = hit ? String(hit.original_title || hit.original_name || "").replace(/\s+/g, " ").trim().slice(0, 120) : "";
        const orig = on && on !== zh && core.normTitle(on) !== k.split("|")[0] ? on : "";
        if (rec.o === 2) {
          // 簡介、導演演員之前查過了：只補原文片名
          const v = introOf(year)[k], old = typeof v === "string" ? { t: v } : v || {};
          if (orig) { introOf(year)[k] = { ...old, o: orig }; origs++; }
          rec.o = 3;
          continue;
        }
        delete rec.oq; // 重查了：沒有中文簡介的話，下面再問一次其他語言
        const text = cleanIntro(hit ? hit.overview : ""); // 太短、不是中文、簡體字寫的都不收（見 tools/intro-text.mjs）
        // 導演、演員：電影才有（TMDB 上被歸成影集的不查）
        const isMovie = hit && (d.movie_results || [])[0] === hit;
        const cr = isMovie && hit.id ? creditsOf(await tmdb(`/movie/${hit.id}/credits?language=zh-TW`)) : { director: "", cast: "" };
        notePeople(fs, cr); rec.pq = 2;
        const entry = { ...(text ? { t: text } : {}), ...creditFields(cr), ...(orig ? { o: orig } : {}) };
        if (orig) origs++;
        if (Object.keys(entry).length) { introOf(year)[k] = entry; if (text) texts++; if (cr.director || cr.cast) people++; } else delete introOf(year)[k];
        rec.o = 3;
        if (hit) askedNow(k);
      }
    } catch (_) { /* 連線出錯：下一輪再補 */ }
    await new Promise((r) => setTimeout(r, 40));
  }
  // 演職員的人物編號、監製、編劇、完整的演員名單（pq = 2 表示問過了；pq = 1 是只收 10 位演員那時候問的，要再問一次）：這是後來才加的，知道 TMDB 編號（tm）的片各問一次，一輪最多 10 分鐘
  if (INTRO_DIR) {
    const want = Object.keys(ratings).filter((k) => ratings[k].tm && ratings[k].pq !== 2 && ratings[k].o === 3);
    const stop = Math.min(Date.now() + 10 * 60e3, now + 46 * 60e3); // 整個工作 55 分鐘就會被中止：前面查評分用掉很多時間的那一輪就少補一點
    let got = 0, tried = 0;
    for (const k of want) {
      if (Date.now() > stop) break;
      const rec = ratings[k], year = k.split("|").pop();
      try {
        tried++;
        const cr = creditsOf(await tmdb(`/movie/${rec.tm}/credits?language=zh-TW`));
        notePeople(fs, cr);
        const v = introOf(year)[k], old = typeof v === "string" ? { t: v } : v || {};
        const { d: _d, c: _c, pr: _p, w: _w, i: _i, ...rest } = old;
        const e = { ...rest, ...creditFields(cr) };
        if (Object.keys(e).length) introOf(year)[k] = e;
        rec.pq = 2; if (cr.ids.some((l) => l.length)) got++;
      } catch (_) { /* 連線出錯：下一輪再補 */ }
      await new Promise((r) => setTimeout(r, 40));
    }
    if (want.length) console.log(`補演職員編號：還缺 ${want.length} 部，這一輪問了 ${tried} 部，補上 ${got} 部`);
  }
  // 沒有繁中簡介的片（oq = 1：問過了）：照同一個 TMDB 編號問港繁、英文（見 tools/intro-text.mjs 的 introAny）；英文的 App 附翻譯。一輪最多 5 分鐘
  if (INTRO_DIR) {
    const hasText = (v) => !!v && (typeof v === "string" || !!v.t);
    const want = Object.keys(ratings).filter((k) => ratings[k].tm && ratings[k].o === 3 && !ratings[k].oq && !hasText(introOf(k.split("|").pop())[k]));
    const stop = Math.min(Date.now() + 5 * 60e3, now + 48 * 60e3);
    let zh = 0, fx = 0, tried = 0;
    for (const k of want) {
      if (Date.now() > stop) break;
      const rec = ratings[k], year = k.split("|").pop();
      try {
        tried++;
        const io = await introAny(tmdb, rec.tm, "");
        if (io.t) { const v = introOf(year)[k], old = typeof v === "string" ? {} : v || {}; introOf(year)[k] = { ...old, t: io.t, ...(io.l ? { l: io.l } : {}) }; if (io.l) fx++; else zh++; }
        rec.oq = 1;
      } catch (_) { /* 連線出錯：下一輪再補 */ }
      await new Promise((r) => setTimeout(r, 40));
    }
    if (want.length) console.log(`補其他語言的簡介：還缺 ${want.length} 部，這一輪問了 ${tried} 部，補上港繁 ${zh}、外文 ${fx}`);
  }
  if (need.length) console.log(`補首映年與簡介：還缺 ${need.length} 部，這一輪問了 ${asked} 部；補上年份 ${years}、簡介 ${texts}、導演演員 ${people}、類別 ${kinds}、原文片名 ${origs}、TMDB 評分 ${tms}`);
  // 定期重查 TMDB 的內容（評分、類別、年份、簡介、演職員）：照原本的編號，舊的先，一天幾十部。上面的都不會動到已經查完的片，只有這裡會
  if (INTRO_DIR && TMDB_AT) {
    const nameOf = {}, get = tmdbGet(TOKEN);
    for (const y of Object.keys(years)) for (const x of years[y]) nameOf[ratingKey(x.name, x.release)] ||= x.name;
    const yearOf = (k) => Number(k.split("|").pop()) || 0, admin = (k) => (nameOf[k] ? adminOf(nameOf[k], yearOf(k)) : null);
    // 只管有 TMDB 內容的；管理員認定成 TMDB 沒有的（nt）、認定剛換掉還沒重查的，由上面處理
    const keys = Object.keys(ratings).filter((k) => {
      const r = ratings[k], io = admin(k);
      return seen.has(k) && (r.tm || r.m || r.g || r.y || introOf(yearOf(k))[k] || (tmSt.x || {})[k]) && !(io && (io.nt || io.id !== r.id));
    });
    const atOf = (k) => tmSt.at[k] || ratings[k].a || 20780;
    const out = await freshRun(tmSt, keys, atOf, today, { every: WEEK,
      one: async (k, force) => {
        const y = yearOf(k), key = k.split("|")[0];
        const r = await freshRating(get, { k, rec: ratings[k], intro: introOf(y)[k], admin: !!admin(k), force, origOf: (o, zh) => (o && o !== zh && core.normTitle(o) !== key ? o : "") });
        if (r.how === "gone") return "gone";
        ratings[k] = r.rec; notePeople(fs, r.cr);
        if (Object.keys(r.intro).length) introOf(y)[k] = r.intro; else delete introOf(y)[k];
        return r.how;
      },
      drop: (k) => { stripRating(ratings[k], !!admin(k)); delete introOf(yearOf(k))[k]; },
    });
    report("評分與簡介", tmSt, out);
    fs.writeFileSync(TMDB_AT, JSON.stringify({ ...tidy(tmSt, Object.keys(ratings).filter((k) => seen.has(k))), late: out.late }) + "\n");
  }
  if (INTRO_DIR) {
    fs.mkdirSync(INTRO_DIR, { recursive: true });
    for (const [k, y] of dropped) if (!ratings[k]) delete introOf(y)[k]; // 配錯的片留下的簡介（重查後還是對不到的才拿掉；對到的上面已經換成新的）
    for (const year of Object.keys(intros)) {
      // 已經存著的也重新把關一次（規則改嚴之後，舊的不合格的要拿掉）
      for (const k of Object.keys(intros[year])) {
        const v = intros[year][k], old = typeof v === "string" ? { t: v } : v || {}; // 舊格式（只有簡介的字串）換成新格式
        const t = seen.has(k) ? (old.l ? cleanForeignIntro(old.t) : cleanIntro(old.t)) : ""; // 外文的（l）照外文的規則
        const e = seen.has(k) ? { ...(t ? { t } : {}), ...(t && old.l ? { l: String(old.l).slice(0, 8) } : {}), ...(old.d ? { d: String(old.d).slice(0, 120) } : {}), ...(old.c ? { c: String(old.c).slice(0, 420) } : {}), ...(old.pr ? { pr: String(old.pr).slice(0, 120) } : {}), ...(old.w ? { w: String(old.w).slice(0, 120) } : {}), ...(Array.isArray(old.i) ? { i: old.i } : {}), ...(old.o ? { o: String(old.o).slice(0, 120) } : {}) } : {};
        if (Object.keys(e).length) intros[year][k] = e; else delete intros[year][k];
      }
      fs.writeFileSync(`${INTRO_DIR}/intro-${year}.json`, JSON.stringify(sorted(intros[year])) + "\n");
    }
  }
}
for (const k of Object.keys(miss)) if (!seen.has(k)) delete miss[k];
for (const k of Object.keys(ratings)) if (!seen.has(k)) delete ratings[k];
const all = Object.values(ratings);
// 影評平均、觀眾平均是後來才加的：已經有爛番茄網址（u）、還沒補過（ax）的片，直接讀它的爛番茄頁補上（順便更新百分比和認證）。
// 一部片一個請求，隔開慢慢補；時間到就停，下一輪繼續
{
  const todoAvg = Object.keys(ratings).filter((k) => ratings[k].u && !ratings[k].ax).sort((a, b) => b.slice(-4).localeCompare(a.slice(-4))); // 新的年份先補
  const AVG_MAX = Number(process.env.RATINGS_AVG_MAX) || 900;
  let done2 = 0, ok2 = 0, fail2 = 0, streak2 = 0;
  for (const k of todoAvg.slice(0, AVG_MAX)) {
    if (Date.now() > STOP_AT || streak2 >= 8) break;
    const rec = ratings[k];
    try {
      const s = await core.rtScores(`https://www.rottentomatoes.com/m/${rec.u}`);
      done2++;
      if (!s) { fail2++; streak2++; continue; } // 讀不到：下一輪再試
      streak2 = 0;
      if (s.critics >= 0) { rec.t = s.critics; if (s.certified) rec.c = 1; else delete rec.c; }
      if (s.audience >= 0) { rec.p = s.audience; if (s.hot) rec.h = 1; else delete rec.h; }
      if (s.cavg) rec.ta = s.cavg; if (s.ccount) rec.tn = s.ccount;
      if (s.avg) rec.pa = s.avg; const pn = bandOf(s.count); if (pn) rec.pn = pn;
      rec.ax = 1; ok2++;
    } catch (_) { fail2++; streak2++; }
    await new Promise((r) => setTimeout(r, 700));
  }
  if (todoAvg.length) console.log(`補影評平均、觀眾平均：還缺 ${todoAvg.length} 部，這一輪讀了 ${done2} 部、補上 ${ok2}、讀不到 ${fail2}`);
}
// 爛番茄的頁面改用維基數據的對照表認（IMDb 編號 → 爛番茄頁，見 tools/wikidata.mjs）：片名拼網址會拼到同名的另一部片。
// wk = 1：對照表查過了（有對照而且那一頁有分數就已經換過去；沒有對照、或那一頁沒有分數就維持原本用片名找到的）。
// 一輪最多問 12 批（2400 部）、讀 300 個爛番茄頁；被限速就停，下一輪再繼續
{
  const todoWd = Object.keys(ratings).filter((k) => ratings[k].id && !ratings[k].wk).sort((a, b) => b.slice(-4).localeCompare(a.slice(-4)));
  let asked = 0, mapped = 0, same = 0, switched = 0, kept = 0, pages = 0, limited = false;
  const setRt = (rec, slug, s) => {
    for (const f of ["t", "c", "p", "h", "ta", "tn", "pa", "pn"]) delete rec[f];
    if (s.critics >= 0) { rec.t = s.critics; if (s.certified) rec.c = 1; }
    if (s.audience >= 0) { rec.p = s.audience; if (s.hot) rec.h = 1; }
    if (s.cavg) rec.ta = s.cavg; if (s.ccount) rec.tn = s.ccount;
    if (s.avg) rec.pa = s.avg; const pn = bandOf(s.count); if (pn) rec.pn = pn;
    rec.u = slug; rec.ax = 1;
  };
  const checked = {}; // 同一輪裡同一個編號（首映、重映各一筆）只讀一次爛番茄
  const WD_MAX = Number(process.env.RATINGS_WD_MAX) || 2400, PAGE_MAX = Number(process.env.RATINGS_WD_PAGES) || 300, full = () => pages >= PAGE_MAX || Date.now() > STOP_AT + 6 * 60e3;
  for (let n = 0; n < todoWd.length && n < WD_MAX && !limited && !full() && Date.now() < STOP_AT + 4 * 60e3; n += 200) {
    const keys = todoWd.slice(n, n + 200);
    const got = await rtSlugs(Array.from(new Set(keys.map((k) => ratings[k].id))));
    if (!got) { limited = true; break; }
    asked += keys.length;
    for (const k of keys) {
      const rec = ratings[k], slugs = got[rec.id] || [];
      if (!slugs.length) { rec.wk = 1; continue; }
      mapped++;
      if (rec.u && slugs.indexOf(rec.u) >= 0) { rec.wk = 1; same++; continue; }
      if (full()) continue; // 這一輪讀夠了、或時間快到了：這一筆留到下一輪
      let hit = checked[rec.id];
      if (hit === undefined) {
        hit = null;
        for (const slug of slugs.slice(0, 3)) {
          pages++;
          const s = await core.rtScores(`https://www.rottentomatoes.com/m/${slug}`).catch(() => undefined);
          await new Promise((r) => setTimeout(r, 700));
          if (s === undefined) { hit = undefined; break; } // 連線問題：下一輪再試
          if (s && (s.critics >= 0 || s.audience >= 0)) { hit = { slug, s }; break; }
        }
        if (hit !== undefined) checked[rec.id] = hit;
      }
      if (hit === undefined) continue;
      if (hit) { setRt(rec, hit.slug, hit.s); switched++; } else kept++;
      rec.wk = 1;
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  if (todoWd.length) console.log(`維基數據對照：還沒查 ${todoWd.length} 部，這一輪查了 ${asked} 部${limited ? "（被限速，先停）" : ""}；有對照 ${mapped}、跟原本同一頁 ${same}、換成對照表的頁面 ${switched}、對照的頁面沒有分數所以不換 ${kept}，讀了 ${pages} 個爛番茄頁`);
}
fs.writeFileSync(outPath, JSON.stringify({ total: seen.size, ratings: sorted(ratings), miss: sorted(miss) }) + "\n");
console.log(`這一輪：有評分 ${found}、查到片但沒有評分 ${none}（其中 TMDB 有、但沒有 IMDb 編號 ${noImdb}）、找不到是哪部片 ${unknown}、讀取失敗 ${failed}`);
console.log(`累計：已查 ${all.length + Object.keys(miss).length}／${seen.size} 部；有 IMDb ${all.filter((x) => x.i).length}、有番茄 ${all.filter((x) => x.t !== undefined).length}、有爆米花 ${all.filter((x) => x.p !== undefined).length}；檔案 ${Math.round(fs.statSync(outPath).size / 1024)}KB`);
