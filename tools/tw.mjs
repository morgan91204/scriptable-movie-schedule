// 場次通場次總表：把 60 多間連鎖影城的片單抓好，App 一兩個請求就拿到全部，不用一間一間、一天一天各讀一頁
// （「現在有什麼可以看」查一個縣市要讀幾十頁，是它慢的主因）。直接重用 App 的資料層（src/core.ts）。
// 用法：node tools/tw.mjs <上一次的近期檔> <上一次的遠期檔> <近期輸出檔> <遠期輸出檔> [上一次的官網檔] [官網輸出檔] [片單輸出檔] [影城清單輸出檔]      USE_CURL=1：改用 curl 連線
//   官網檔 official.json：誠品、光點、真善美的整份時刻表（光點華山要一部片讀一頁）。
//   近期檔 tw-near.json：今天、明天，每次都重抓。
//   遠期檔 tw-far.json：後天起 5 天，6 小時重抓一次（還新就不輸出，沿用線上的）。
//   場次通連不上時：近期、遠期、片單都不寫（沿用上一份），官網檔照常更新，最後結束代碼 1（tools/keep-prev.sh 會記下來）。
import fs from "node:fs";
import { execFile } from "node:child_process";
import { buildSync } from "esbuild";
import { DOMParser } from "linkedom";
import { aliasFind, hintFilm, hintOf, KANA, twTitle } from "./find-film.mjs";
import { loadKnown } from "./film-id.mjs";
import { cleanIntro, creditsOf } from "./intro-text.mjs";
import { tfai as parseTfai } from "./mac-sites.mjs";
import { KEEP_MS, keepDay } from "./spare.mjs";
import { MIN_CINEMAS } from "./tw-cinemas.mjs";

const [prevNearPath, prevFarPath, nearOut = "tw-near.json", farOut = "tw-far.json", prevOfficialPath = "", officialOut = "official.json", moviesOut = "", cinemasOut = ""] = process.argv.slice(2);
const viaCurl = (url, headers) =>
  new Promise((res, rej) =>
    execFile("curl", ["-sS", "-m", "30", "--retry", "1", ...Object.entries(headers || {}).flatMap(([k, v]) => ["-H", `${k}: ${v}`]), "-w", "\n__CODE__%{http_code}", url], { maxBuffer: 30e6 }, (e, out) => {
      if (e) return rej(e);
      const i = out.lastIndexOf("\n__CODE__");
      res({ status: Number(out.slice(i + 9)), body: out.slice(0, i) });
    }));
const viaFetch = async (url, headers) => {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  return { status: r.status, body: await r.text() };
};
const mem = {};
const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
core.setPlatform({
  // 有些官網（誠品、樂聲）擋 Node 內建的連線方式、用 curl 就讀得到：這幾個網域先照平常的方式，失敗再改用 curl
  fetchText: process.env.USE_CURL ? viaCurl : async (url, headers) => {
    // 樂聲官網只接受台灣的連線：站長的 Mac Mini 讀好傳上來的（MAC_DIR/lux-0.html 場次頁、lux-<片的編號>.html 介紹頁）先用
    const lux = /luxcinema\.com\.tw\/web\/2020(?:\.php\?type=ShowTimes|-movie_item\.php\?film_id=(\d+))/.exec(url);
    if (lux && process.env.MAC_DIR) { try { return { status: 200, body: fs.readFileSync(`${process.env.MAC_DIR}/lux-${lux[1] || 0}.html`, "utf8") }; } catch (_) {} }
    // 誠品官網要先等 Cloudflare 的檢查：站長的 Mac Mini 用一般 Safari 等它過、讀好傳上來的（MAC_DIR/es-0.html）先用；沒有就照下面試一次，再不行由 core 改用開眼
    if (/meet\.eslite\.com\/.*movieschedule/.test(url) && process.env.MAC_DIR) { try { return { status: 200, body: fs.readFileSync(`${process.env.MAC_DIR}/es-0.html`, "utf8") }; } catch (_) {} }
    if (!/eslite\.com|luxcinema\.com\.tw/.test(url)) return viaFetch(url, headers);
    try { const r = await viaFetch(url, headers); if (r.status === 200 || /Just a moment|challenges\.cloudflare\.com/.test(r.body)) return r; } catch (_) {} // 跳出真人驗證就停，不換方式再試
    return viaCurl(url, { "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", "Accept-Language": "zh-TW,zh;q=0.9", ...(headers || {}) });
  },
  runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
  loadSettingsJSON: async () => null,
  saveSettingsJSON() {},
  cacheGet: (k) => mem[k] ?? null,
  cacheSet: (k, v) => { mem[k] = v; },
  cachedImage: () => null,
  cacheImage: async () => null,
});
core.setMetaEnabled(false); // 不讀自己上一次的結果，全部直接讀場次通

const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const prevNear = read(prevNearPath), prevFar = read(prevFarPath);
const today = core.todayTPE();
let twDown = false; // 場次通這次連不上（或只讀到一點點）：後面不再一頁一頁試，場次沿用上一份
const cinemas = (await core.loadCinemas().catch((e) => { console.log("場次通影城清單讀不到：" + ((e && e.message) || e)); return []; })).filter((c) => c.source === "tw");
if (cinemas.length < MIN_CINEMAS) { twDown = true; console.log(`::error::場次通影城清單太短（${cinemas.length}），近期、遠期場次這次不更新`); }
else if (cinemasOut) fs.writeFileSync(cinemasOut, JSON.stringify({ updated: Date.now(), list: cinemas.map(({ source, url, ...c }) => c) }) + "\n");

/** 抓一批：offsets 是「今天起第幾天」。回傳 影城代碼 → 日期 → 片單 */
async function grab(offsets) {
  const days = {};
  let ok = 0, fail = 0, pages = 0;
  const kept = [];
  const queue = cinemas.slice();
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      if (!ok && fail >= 8) return; // 一開始連續 8 間都讀不到：場次通斷線，不用一間一間等到逾時（整輪只有 30 分鐘）
      const mine = {};
      let good = false;
      for (const i of offsets) {
        const date = core.addDays(today, i);
        try {
          const d = await core.twDayLive(c, date);
          pages++;
          good = true;
          if (d && d.date === date) mine[date] = { date: d.date, dates: d.dates, address: d.address, booking: d.booking, movies: d.movies };
        } catch (_) {} // 這一天還沒有片單（或已撤掉）很常見
      }
      if (good) ok++; else fail++;
      // 原本有片、這次變空的那一天（整間都讀不到也算）：沿用上一份，從真的讀到那時起最多 26 小時（kept 記著那個時間）
      for (const i of offsets) {
        const date = core.addDays(today, i);
        if (mine[date]?.movies?.length) continue;
        const old = keepDay([prevNear, prevFar], c.id, date, Date.now());
        if (old) { mine[date] = old; kept.push(`${c.name} ${date.slice(5)}`); }
      }
      if (Object.keys(mine).length) days[c.id] = mine;
    }
  }));
  if (kept.length) console.log(`場次通沒有場次、沿用上一份的 ${kept.length} 天：${kept.slice(0, 20).join("、")}`);
  return { days, ok, fail, pages };
}
const write = (path, r, label) => {
  if (r.ok < cinemas.length * 0.6) return (twDown = true), console.log(`::error::${label}：讀到的太少（${r.ok}/${cinemas.length}），可能是場次通暫時有問題，這次不更新（App 會自己讀）`);
  fs.writeFileSync(path, JSON.stringify({ updated: Date.now(), days: r.days }) + "\n");
  const n = Object.values(r.days).reduce((a, d) => a + Object.keys(d).length, 0);
  console.log(`${label}：影城 ${cinemas.length} 間，讀到 ${r.ok}、失敗 ${r.fail}，共 ${r.pages} 頁；寫出 ${n} 天的片單，檔案 ${Math.round(fs.statSync(path).size / 1024)}KB`);
};

if (!twDown) write(nearOut, await grab([0, 1]), "近期（今天、明天）");
// 遠期的場次變動少：6 小時抓一次；換日後（上一份的第一天已經變成「明天」）也重抓
const keptOver = Object.values(prevFar?.days || {}).some((ds) => Object.values(ds).some((d) => d?.kept && Date.now() - d.kept >= KEEP_MS)); // 沿用的到期了：重抓一次，不多留
const farFresh = prevFar && Date.now() - prevFar.updated < 6 * 3600e3 && prevFar.from === core.addDays(today, 2) && !keptOver;
if (twDown) console.log("遠期（後天起 5 天）：場次通連不上，這次不重抓");
else if (farFresh && process.env.FORCE !== "1") console.log("遠期（後天起 5 天）：上一份還新，這次不重抓");
else {
  const r = await grab([2, 3, 4, 5, 6]);
  if (r.ok >= cinemas.length * 0.6) {
    fs.writeFileSync(farOut, JSON.stringify({ updated: Date.now(), from: core.addDays(today, 2), days: r.days }) + "\n");
    const n = Object.values(r.days).reduce((a, d) => a + Object.keys(d).length, 0);
    console.log(`遠期（後天起 5 天）：讀到 ${r.ok}、失敗 ${r.fail}，共 ${r.pages} 頁；寫出 ${n} 天的片單，檔案 ${Math.round(fs.statSync(farOut).size / 1024)}KB`);
  } else console.log("遠期：讀到的太少，這次不更新");
}

// 官網來源的影城：讀得到的更新，讀不到的沿用上一份（裡面還有今天以後的場次才留）
// 國家影視聽中心：官網只接受台灣的連線，用站長的 Mac Mini 存的節目日曆（MAC_DIR/tfai-0.html 這個月、tfai-1.html 下個月；超過 6 小時的不會被拿下來）
function tfaiMac() {
  const dir = process.env.MAC_DIR || "";
  const names = dir && fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^tfai-\d+\.html$/.test(f)).sort() : [];
  if (!names.length) throw new Error("Mac Mini 這次沒有傳");
  const schedules = parseTfai(names.map((f) => ({ n: f, html: fs.readFileSync(`${dir}/${f}`, "utf8") })));
  for (const d of Object.keys(schedules)) if (d < today) delete schedules[d];
  for (const list of Object.values(schedules)) for (const x of list) for (const v of x.versions) v.times.sort();
  return { schedules, notice: "" };
}
const prevOfficial = read(prevOfficialPath);
const official = {};
let got = 0;
for (const c of core.EXTRA) {
  try {
    const d = c.source === "tfai" ? tfaiMac() : await core.multiDayLive(c);
    if (d && d.schedules && Object.keys(d.schedules).some((x) => x >= today)) { official[c.id] = { ...d, read: Date.now() }; got++; if (/^場次來自開眼/.test(d.notice || "")) console.log(`官網來源改用開眼：${c.name}`); continue; }
  } catch (e) { console.log(`官網來源讀不到：${c.name}（${(e && e.message) || e}）`); }
  const old = prevOfficial?.cinemas?.[c.id];
  // 沿用最多 26 小時（跟 mac.mjs 的 ST_STALE 一樣）：2026-12 誠品讀不到，十天前的場次因為還有一場在未來就一直被當成有效。
  // 國家影視聽中心手機不能自己讀、節目一次公布一兩個月，照舊沿用
  const read = old?.read || prevOfficial?.updated || 0;
  if (old && (c.source === "tfai" || Date.now() - read < 26 * 3600e3) && Object.keys(old.schedules || {}).some((x) => x >= today)) official[c.id] = { ...old, read };
}
// ── 官網來源的片是哪一部 ──
// 誠品這類官網會同時給中文片名、英文片名和片長，比只有片名的來源更好認：
//   1. 場次通的片單上有（片名相同，或「中文＋英文」拆開後中文相同、而且英文片名或片長對得上）→ 用片單上的片名
//   2. 片單上沒有（還沒上映、已經下檔、只有這間在演）→ 拿英文、中文片名問 TMDB，片名對得上「而且」片長差 3 分鐘以內才算，拿到 IMDb 編號；
//      再用編號回頭找它在即將上映／上映中／歷年資料裡叫什麼（片名、上映日），App 就用那個片名去拿同一份海報、評分、簡介
//   結果記在 official.json 的 ident（原本的片名|片長 → { t 片名, rel 上映日, id IMDb 編號, p TMDB 海報 }），認過的 7 天內不重問
const identOut = {};
try {
  const TMDB_TOKEN = (process.env.TMDB_TOKEN || "").trim();
  const DAY = 86400e3;
  const prevIdent = (prevOfficial && prevOfficial.ident) || {};
  const list = twDown ? [] : await core.loadMovies().catch(() => []);
  const noList = list.length < 20; // 場次通的片單沒讀到：認過的沿用，新的等讀得到再認——照「片單上沒有」去問會認成別的片名，還會記 7 天
  if (noList) console.log("場次通片單沒讀到：官網來源的片沿用上一份的認定");
  const known = await loadKnown(core, ["official"]);
  const boxNames = {}; // 片名鍵|年 → { name, release }
  try { const by = JSON.parse(fs.readFileSync(new URL("../dist/boxoffice-years.json", import.meta.url), "utf8")).years; for (const y of Object.keys(by)) for (const f of by[y]) boxNames[core.yearRatingKey(f.name, f.release)] = { name: f.name, release: f.release }; } catch (_) {}
  const tmdb = async (path) => {
    const v3 = /^[0-9a-f]{32}$/i.test(TMDB_TOKEN);
    const r = await fetch("https://api.themoviedb.org/3" + path + (v3 ? (path.includes("?") ? "&" : "?") + "api_key=" + TMDB_TOKEN : ""), { headers: { accept: "application/json", ...(v3 ? {} : { Authorization: "Bearer " + TMDB_TOKEN }) }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw new Error("TMDB " + r.status);
    return r.json();
  };
  const plain = (t) => String(t || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const CJK = /[\u3400-\u9fff]/;
  const zhName = (x, own) => twTitle(x) || own; // 沒有中文片名的照影城寫的
  /** 片名拆成可能的（中文, 英文）：每個空白都試；整個片名當中文也算一種 */
  const splits = (title) => {
    const t = String(title || "").trim(), out = [];
    for (let i = t.indexOf(" "); i > 0; i = t.indexOf(" ", i + 1)) {
      const left = t.slice(0, i).trim(), right = t.slice(i + 1).trim();
      if (CJK.test(left) && /[A-Za-z]/.test(right) && !/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(right)) out.push({ zh: left, en: right });
    }
    out.push({ zh: t, en: "" });
    return out;
  };
  /** 片名後面的活動字樣（「日光 + QA」「海上花 + 大師講堂」「就是柳柳的他 (搶先場)」）：拆下來另外記，片名只留電影本身。
   *  加號兩邊要有空白才算（「沙丘1+2連映」是片名的一部分） */
  const decoOf = (title) => {
    let t = String(title || "").trim(); const d = []; let m;
    while ((m = t.match(/\s+[+＋]\s+([^+＋]{1,12})$/))) { d.unshift(m[1].trim()); t = t.slice(0, m.index).trim(); }
    if ((m = t.match(/\s*[（(]([^）)]{1,10}場)[）)]\s*$/))) { d.unshift(m[1].trim()); t = t.slice(0, m.index).trim(); }
    // 戲院自己的節目名稱接在片名後面（誠品：「橫山家之味－早安！周日經典電影院」）
    //   後面可能還接著英文片名（「蘇州河（4K修復版）－早安！周日經典電影院 Suzhou River」）：節目名稱拿掉，英文片名留著
    if ((m = t.match(/\s*[－—─–-]\s*([^－—─–-]{2,14}電影院)(\s+[\x20-\x7e]+)?\s*$/))) { d.unshift(m[1].trim()); t = (t.slice(0, m.index).trim() + (m[2] || "")).trim(); }
    return { base: t, deco: d.join("、") };
  };
  const thisYear = new Date().getFullYear();
  /** TMDB 自己的評分（滿分 10）和評分人數：這部片不在上映中、歷年資料裡時，App 的 TMDB 評分靠這裡 */
  const scoreOf = (d) => { const m = Math.round((Number(d.vote_average) || 0) * 10) / 10, mn = Number(d.vote_count) || 0; return m > 0 && mn > 0 ? { m, mn } : {}; };
  /** 管理員已經認定是 IMDb 的哪一部：照那個編號向 TMDB 拿資料，不用片名猜。TMDB 上沒有這個編號回傳 null */
  async function byAdmin(tt, zh) {
    const x = ((await tmdb(`/find/${tt}?external_source=imdb_id&language=zh-TW`)).movie_results || [])[0];
    if (!x || !x.id) return null;
    return filmOf(x, tt, zh);
  }
  /** 人工查證過的片；影集只拿海報 */
  async function byHint(h, zh) {
    const x = await hintFilm(tmdb, h);
    if (!h.tm) return { zh, year: h.y, p: x.poster_path || "" };
    return { ...(await filmOf(x, h.id || "", zh)), zh, year: h.y };
  }
  /** TMDB 的一筆（繁中）→ 官網來源要記的那些欄位 */
  async function filmOf(x, tt, zh) {
    const d = await tmdb(`/movie/${x.id}?language=en-US`);
    const g = (Array.isArray(d.genres) ? d.genres.map((v) => Number(v && v.id)) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6);
    let cr = { director: "", cast: "" };
    try { cr = creditsOf(await tmdb(`/movie/${x.id}/credits?language=zh-TW`)); } catch (_) {}
    return { id: tt, tm: x.id, n: String(d.title || d.original_title || "").slice(0, 120), zh: zhName(x, zh), year: Number(String(x.release_date || "").slice(0, 4)) || 0, p: /^\/[\w.-]+$/.test(x.poster_path || "") ? x.poster_path : "", g, o: cleanIntro(x.overview || ""), dr: cr.director, ca: cr.cast, ...scoreOf(d) };
  }
  async function identify(title, runtime, slack = 3) {
    const pool = [];
    for (const sp of splits(title)) {
      const seen = new Set(), cands = [];
      for (const q of [sp.en, core.baseTitle(core.origTitle(sp.zh))].filter(Boolean)) {
        const res = ((await tmdb(`/search/movie?language=zh-TW&query=${encodeURIComponent(q)}`)).results || []).slice(0, 5);
        for (const x of res) if (x && x.id && !seen.has(x.id)) { seen.add(x.id); cands.push(x); pool.push(x); }
      }
      for (const x of cands) {
        const y = Number(String(x.release_date || "").slice(0, 4)) || 0;
        if (y > thisYear + 1) continue;
        const zhOk = core.looseSameFilm(core.origTitle(sp.zh), x.title) > 0;
        const enOk0 = !!sp.en && (plain(x.original_title) === plain(sp.en) || plain(x.title) === plain(sp.en));
        if (!zhOk && !enOk0 && !sp.en) continue;
        const d = await tmdb(`/movie/${x.id}?language=en-US&append_to_response=external_ids`);
        const enOk = enOk0 || (!!sp.en && plain(d.title) === plain(sp.en));
        const rt = Number(d.runtime) || 0;
        const rtOk = runtime > 0 && rt > 0 && Math.abs(rt - runtime) <= 3;
        // 片名對得上（中文或英文）而且片長對得上；片長沒得比的話，中文、英文片名要兩個都對得上
        if (!((zhOk || enOk) && rtOk) && !(zhOk && enOk)) continue;
        const id = /^tt\d+$/.test((d.external_ids || {}).imdb_id || "") ? d.external_ids.imdb_id : "";
        // 類別、簡介、導演演員也一起拿：這部片如果不在上映中、歷年資料裡（只有這間戲院在演），App 就靠這裡的
        const g = (Array.isArray(d.genres) ? d.genres.map((v) => Number(v && v.id)) : []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6);
        let cr = { director: "", cast: "" };
        try { cr = creditsOf(await tmdb(`/movie/${x.id}/credits?language=zh-TW`)); } catch (_) {}
        return { id, tm: x.id, n: String(d.title || d.original_title || "").slice(0, 120), zh: zhName(x, sp.zh), year: y, p: /^\/[\w.-]+$/.test(x.poster_path || "") ? x.poster_path : "", g, o: cleanIntro(x.overview || ""), dr: cr.director, ca: cr.cast, ...scoreOf(d) };
      }
    }
    // 顯示的片名都對不上：比對別名、各國譯名，片長也要對得上
    const al = runtime > 0 ? await aliasFind(core, tmdb, title, pool, { runtime, slack }) : null;
    if (al) { const ex = await tmdb(`/movie/${al.id}/external_ids`); return filmOf(al, /^tt\d+$/.test(ex.imdb_id || "") ? ex.imdb_id : "", title); }
    return null;
  }
  let asked = 0, byList = 0, byTmdb = 0, none = 0;
  for (const cid of Object.keys(official)) {
    for (const day of Object.keys(official[cid].schedules || {})) {
      for (const m of official[cid].schedules[day]) {
        const key = `${m.title}|${m.runtime || 0}`;
        if (identOut[key]) continue;
        if (noList) { if (prevIdent[key]) identOut[key] = prevIdent[key]; continue; }
        const { base, deco } = decoOf(m.title);
        const tw = core.findListedMovie(list, m.title, m.runtime || 0) || (deco ? core.findListedMovie(list, base, m.runtime || 0) : undefined);
        if (tw) { identOut[key] = { t: tw.title, at: Date.now(), ...(deco ? { d: deco } : {}) }; byList++; continue; }
        const old = prevIdent[key];
        // 管理員認定過這個片名（今年上映的那一部）：照那個編號，舊的認定不是同一部就重查
        const adm = known.identOf(base, thisYear, ["admin"]);
        const hint = adm ? null : hintOf(core, base, m.runtime || 0), admId = adm && !adm.nt ? adm.id : ""; // 人工查證過的（tools/film-hint.json）排在管理員之後
        if (old && old.v === 5 && (!admId || old.id === admId) && (!hint || old.h === (hint.tm || hint.tv)) && !(KANA.test(old.t || "") && !KANA.test(base)) && Date.now() - old.at < (old.id || old.tm ? 7 : 1) * DAY) { identOut[key] = old; continue; } // v = 3：認不出來的也給一個整理過的片名那一版之後查的
        if (!TMDB_TOKEN) continue;
        try {
          asked++;
          const who = hint ? await byHint(hint, base) : (admId ? await byAdmin(admId, base).catch(() => null) : null) || (await identify(base, m.runtime || 0, cid === "tfai" ? 15 : 3));
          if (!who) {
            // 認不出是哪一部：至少把片名整理乾淨（拿掉活動、節目名稱；後面接的英文片名也拿掉，除非是 Part Two 這種續集字樣）
            const sp = splits(base).find((x) => x.en && !/^(part|chapter|vol|episode|season)\b|^\d/i.test(x.en));
            identOut[key] = { at: Date.now(), v: 5, t: sp ? sp.zh : base, ...(deco ? { d: deco } : {}) };
            none++; continue;
          }
          // 用編號找它在 App 裡叫什麼：上映中（場次通片單上的片名）→ 即將上映 → 歷年（官方票房的片名和上映日，取最近一次上映）
          const k = who.id ? known.byImdb(who.id) : { meta: null, upcoming: null, years: [] };
          const listed = k.meta ? list.find((x) => core.normTitle(x.title) === k.meta.key || core.communityKey(x.title) === k.meta.key) : null;
          const yr = k.years.map((yk) => boxNames[yk]).filter(Boolean).sort((a, b) => b.release.localeCompare(a.release))[0];
          const rec = { at: Date.now(), v: 5, ...(hint ? { h: hint.tm || hint.tv } : {}), ...(deco ? { d: deco } : {}), ...(who.g && who.g.length ? { g: who.g } : {}), ...(who.o ? { o: who.o } : {}), ...(who.dr ? { dr: who.dr } : {}), ...(who.ca ? { ca: who.ca } : {}), ...(who.id ? { id: who.id } : {}), ...(who.tm ? { tm: who.tm } : {}), ...(who.n ? { n: who.n } : {}), ...(who.p ? { p: who.p } : {}), ...(who.year ? { y: who.year } : {}), ...(who.m ? { m: who.m, mn: who.mn } : {}) };
          if (listed) rec.t = listed.title;
          else if (k.upcoming && k.upcoming.title) { rec.t = k.upcoming.title; if (k.upcoming.release) rec.rel = k.upcoming.release; }
          else if (yr) { rec.t = yr.name; rec.rel = yr.release; }
          else rec.t = who.zh;
          if (core.isAudio(base)) { rec.t = base; delete rec.rel; } // 口述影像場自己一筆；海報、評分由 App 照原片拿
          if (core.isMono(base)) { rec.t = base; delete rec.rel; delete rec.m; delete rec.mn; } // 黑白版是另一部：片名留著，不放原版的評分
          identOut[key] = rec; byTmdb++;
        } catch (_) { if (old) identOut[key] = old; }
        await new Promise((r) => setTimeout(r, 120));
      }
    }
  }
  console.log(`官網來源的片：片單上對到 ${byList}、問 TMDB ${asked} 次認出 ${byTmdb}、認不出 ${none}；共 ${Object.keys(identOut).length} 筆`);
} catch (e) { console.log("官網來源的片認定這次略過：" + ((e && e.message) || e)); }
if (got) {
  fs.writeFileSync(officialOut, JSON.stringify({ updated: Date.now(), cinemas: official, ident: identOut }) + "\n");
  console.log(`官網來源：${core.EXTRA.length} 間，這次讀到 ${got}、沿用舊的 ${Object.keys(official).length - got}；檔案 ${Math.round(fs.statSync(officialOut).size / 1024)}KB`);
} else console.log("官網來源：這次一間都讀不到，不更新");

// 片單＋每部片的抬頭（片名、簡介、導演、演員、可選日期）存成一份，App 的清單和電影頁先讀這份，
// 就不用每個人各自去場次通讀一次（每讀一次都算網頁伺服器的一次請求）。
if (moviesOut && !twDown) {
  try {
    const list = await core.twMoviesRaw();
    const heads = {};
    const slugs = [...new Set(list.map((m) => m.slug).filter(Boolean))];
    let i = 0;
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (i < slugs.length) {
        const slug = slugs[i++];
        try { heads[slug] = await core.twMovieHeadRaw(slug); } catch (e) { console.log(`片頭讀不到：${slug}：${e.message || e}`); }
      }
    }));
    const n = Object.keys(heads).length;
    if (list.length >= 30 && n >= slugs.length * 0.8) {
      fs.writeFileSync(moviesOut, JSON.stringify({ updated: Date.now(), list, heads }) + "\n");
      console.log(`片單：${list.length} 部、抬頭 ${n}/${slugs.length}；檔案 ${Math.round(fs.statSync(moviesOut).size / 1024)}KB`);
    } else console.log(`片單：${list.length} 部、抬頭 ${n}/${slugs.length}，太少不更新`);
  } catch (e) { console.log(`片單：讀不到（${e.message || e}），不更新`); }
}
process.exit(twDown ? 1 : 0);
