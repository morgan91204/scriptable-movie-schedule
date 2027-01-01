// 給搜尋引擎讀的網頁：每部上映中、即將上映的片和每間影城各一頁（/movie/<IMDb 編號>、/cinema/<代號>），加上三頁清單（/movies、/movies/soon、/cinemas）。
// 不用執行程式就讀得到內容；要看幾點有場再按按鈕進 App。App 裡的畫面不受影響。
//
// 使用者定的（2026-12）：
//   ・不列幾點幾分（搜尋結果常是幾天前的內容，會把人帶錯時間）
//   ・不放片友的貼文、暱稱、照片
//   ・不標星等的結構化資料（IMDb、TMDB 的評分不是片刻自己的）
//   ・影城和特殊廳只用各影城官網讀到的場次（showtimes.json、official.json），不用場次通整理的（tw-near.json）；簡介只用 TMDB 和管理員寫的
//   ・只收認得出 IMDb 編號的片；下檔後網址留著，改寫「已下檔」
// 海報、類別、片長、評分問 App 同一套資料層（跟 tools/og.mjs 一樣），電影頁看到什麼這裡就是什麼。
//
// 用法：node tools/pages.mjs <上一份 pages.json> <輸出資料夾>
//   輸出：m/tt….html、c/<代號>.html、now.html、soon.html、cinemas.html、sitemap.xml、index.json（網頁伺服器用：有哪幾頁）、pages.json（每部片的資料：下檔後改寫用）
// 環境變數：OG_DATA_DIR（這一輪剛產生的資料檔放在哪，沒有就讀 data 分支）
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { buildSync } from "esbuild";
import { joinUp } from "./upcoming-src.mjs";
import { DOMParser } from "linkedom";

const [prevPath, outDir] = process.argv.slice(2);
if (!outDir) { console.error("用法：node tools/pages.mjs <上一份 pages.json> <輸出資料夾>"); process.exit(1); }
const SITE = "https://movietimetw.com";
const RAW = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/";
const ROOT = new URL("..", import.meta.url).pathname;
const IOS_ID = (fs.readFileSync(path.join(ROOT, "src/stores.ts"), "utf8").match(/ios: "(\d*)"/) || [])[1] || ""; // App Store 上架後，iPhone 的 Safari 會顯示系統的下載橫幅
const DAYS = 7; // 「有場次的影城」看今天起幾天

const mem = {};
const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: ROOT + "src", loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
core.setPlatform({
  fetchText: async (url, headers) => { const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) }); return { status: r.status, body: await r.text() }; },
  runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
  loadSettingsJSON: async () => null,
  saveSettingsJSON() {},
  cacheGet: (k) => mem[k] ?? null,
  cacheSet: (k, v) => { mem[k] = v; },
  cachedImage: () => null,
  cacheImage: async () => null,
});
core.setMetaFull(true); // 演職員在完整的 meta.json 裡（手機讀的是瘦身過的那一份）
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const getJson = async (name) => { const local = process.env.OG_DATA_DIR && read(path.join(process.env.OG_DATA_DIR, name)); if (local) return local; try { const r = await fetch(RAW + name + "?t=" + Math.floor(Date.now() / 600e3), { signal: AbortSignal.timeout(30000) }); return r.ok ? await r.json() : null; } catch (_) { return null; } };
const skip = (why) => { console.log(`搜尋頁：${why}，這次不更新`); process.exit(3); };

const prev = read(prevPath) || {};
const today = core.todayTPE(), last = core.addDays(today, DAYS - 1);
const [movies, soonList, cinemas, st, off, intro, up0, upSrc] = await Promise.all([core.loadMovies().catch(() => []), core.loadUpcoming().catch(() => []), core.loadCinemas().catch(() => []), getJson("showtimes.json"), getJson("official.json"), getJson("intro-now.json"), getJson("upcoming.json"), getJson("upcoming-src.json")]);
const up = joinUp(up0, upSrc); // 簡介的出處、另外補的片在資料流程自己的那一份
if (movies.length < 20) skip(`片單太短（${movies.length}）`);
const sched = { ...((st && st.cinemas) || {}), ...((off && off.cinemas) || {}) };
if (Object.keys(sched).length < 40 || cinemas.length < 40) skip(`影城太少（官網 ${Object.keys(sched).length}、清單 ${cinemas.length}）`);

// ── 小工具 ──
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const cut = (s, n) => { const a = Array.from(String(s || "").replace(/\s+/g, " ").trim()); return a.length > n ? a.slice(0, n - 1).join("") + "…" : a.join(""); };
const label = (n) => String(n || "").replace(/_+/g, " ").replace(/\s+/g, " ").trim(); // 跟 App 的 cinemaLabel 一樣
const names = (s, n) => { const l = String(s || "").split("、").map((x) => x.trim()).filter(Boolean); return l.slice(0, n).join("、") + (l.length > n ? "…" : ""); };
const isDay = (d) => /^\d{4}-\d{2}-\d{2}/.test(d || "");
const rel = (d) => (isDay(d) ? core.mdY(d) : "");
const okTt = (s) => /^tt\d{6,10}$/.test(s || "");
/** 海報：跟電影頁同一張；開眼、IMDb 的由網頁伺服器轉一手（/pimg/，跟 web/shim.ts 的 cardSrc 同一套規則） */
const posterSrc = (u) => {
  const s = String(u || "").replace(/image\.tmdb\.org\/t\/p\/w\d+\//, "image.tmdb.org/t/p/w342/");
  const at = /^https:\/\/www\.atmovies\.com\.tw(\/photo\d*\/.+)$/i.exec(s), am = /^https:\/\/m\.media-amazon\.com(\/images\/.+)$/i.exec(s);
  return at ? "/pimg/at" + at[1] : am ? "/pimg/am" + am[1] : /^https:\/\//.test(s) ? s : "";
};
const CITY = ["台北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "台中市", "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣", "台南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣", "台東縣", "澎湖縣", "金門縣", "連江縣"];
const cityNo = (c) => { const i = CITY.indexOf(c); return i < 0 ? 99 : i; };
const FMT = core.FORMATS.filter((f) => f !== "3D");
const fmtSort = (s) => core.FORMATS.filter((f) => s.has(f));

// ── 每部片 ──
const F = {};
const introOf = {};
for (const x of Object.values((intro && intro.f) || {})) if (x && x.t && !x.l && okTt(x.id)) introOf[x.id] = x.t;
const tmdbText = new Set(Object.values((up && up.tmdb) || {}).map((x) => x && x.o).filter(Boolean)); // 即將上映的簡介：只收 TMDB 來的那幾則
// 已經排了場次、片單沒帶上映日的：照認定的編號（或一樣的片名）從即將上映資料補；還是沒有的寫哪一天開始有場次（when）
const upDay = {}, upNear = {};
for (const x of [...((up && up.films) || []), ...Object.values((up && up.extra) || {})]) if (x && isDay(x.release) && x.release >= today) for (const k of [x.tt, core.communityKey(x.title || "")]) if (k) { upDay[k] ||= x.release; if (x.approx) upNear[k] = 1; }
async function addFilm({ title, en, release, runtime, rating, approx, status, tt, text, director, cast, poster }) {
  const me = await core.serverMeta(title, release).catch(() => null);
  const id = okTt(tt) ? tt : me && me.im && okTt(me.im.id) ? me.im.id : "";
  if (!id || F[id] || core.comboIs(title) || core.isMono(title) || core.isAudio(title)) return; // 黑白版跟原版同一個編號，這一頁是原版的
  const ck = upDay[id] ? id : core.communityKey(title);
  if (status === "soon" && !isDay(release)) { release = me && me.rd >= today && isDay(me.rd) ? me.rd : upDay[ck] || ""; if (release && release === upDay[ck] && upNear[ck]) approx = true; }
  const over = core.runtimeOver(title, release), mins = (over && over.rt) || runtime || (me && (me.irt || me.rt)) || 0;
  const r = (me && me.r) || {};
  const old = status === "now" ? core.oldFilm(title, release) : null; // 重映的舊片：寫這一次的上映日
  F[id] = {
    id, title, en: en || (me && me.im && me.im.name) || "", st: status, day: old ? old.d : isDay(release) ? release.slice(0, 10) : "", ...(old ? { old: old.text } : {}), ...(approx ? { ap: 1 } : {}),
    g: (await core.movieGenres(title, release).catch(() => [])).slice(0, 3), rt: mins ? core.runtimeLabel(title, release, mins) : "", rs: core.ratingShort(rating || ""),
    p: posterSrc((await core.serverPoster(title, release).catch(() => "")) || (status === "soon" ? poster : "")),
    ra: [r.imdb && r.imdb.score ? ["IMDb", Number(r.imdb.score).toFixed(1)] : null, r.tmdb && r.tmdb.score ? ["TMDB", Number(r.tmdb.score).toFixed(1)] : null].filter(Boolean),
    d: names((me && me.pe && me.pe.d) || director, 3), c: names((me && me.pe && me.pe.c) || cast, 6),
    t: String((me && me.ab && me.ab.t) || introOf[id] || (tmdbText.has(text) ? text : "") || "").trim(),
  };
}
for (const m of movies) await addFilm({ ...m, status: m.comingSoon ? "soon" : m.pre ? "pre" : "now" });
for (const u of soonList) if (u.release && u.release >= today) await addFilm({ ...u, status: "soon", text: u.il ? "" : u.intro });
const live = Object.values(F);
if (live.filter((f) => f.st === "now").length < 30) skip("認得出編號的片太少");
const prevSoon = Object.values(prev.f || {}).filter((f) => f.st === "soon").length;
if (live.filter((f) => f.st === "soon").length < prevSoon / 2) skip("即將上映的片一下子少了一半以上"); // 多半是資料沒讀到，不要把還在的頁面改成沒有場次
// ── 每間影城這幾天有哪些片（只用官網的場次） ──
const C = new Map(cinemas.map((c) => [c.id, { id: c.id, name: label(c.name), city: c.city || "", addr: c.address || "", films: new Map(), n: 0 }]));
const idMem = new Map();
const plain = (t) => core.sameMovieKey(String(t || "").replace(/^\s*[(（]([^()（）]+)[)）]\s*(.+)$/, "$2 ($1)").replace(/\s*[(（][^()（）]*場[)）]\s*$/, "")); // 跟 App 併清單同一套；寫在最前面的括號（「(INFINITY VISION)片名」）移到後面一起去掉；結尾的「(海報場)」「(聖誕搶先場)」也去掉
const byPlain = {}; // 去掉放映格式、特別場字樣的片名 → 編號；兩部片撞名的不用
for (const f of live) { const k = plain(f.title); if (k) byPlain[k] = byPlain[k] && byPlain[k] !== f.id ? "-" : f.id; }
/** 官網寫的片名 → IMDb 編號：先問資料流程認定好的；只多了放映格式、特別場字樣的跟著片單上那一部；認不出來就不收 */
const idOf = async (title) => {
  if (!idMem.has(title)) {
    const no = core.comboIs(title) || core.isMono(title), me = no ? null : await core.serverMeta(title).catch(() => null);
    const same = no ? "" : byPlain[plain(title)];
    idMem.set(title, me && me.im && okTt(me.im.id) ? me.im.id : same && same !== "-" ? same : "");
  }
  return idMem.get(title);
};
const firstDay = {}; // IMDb 編號 → 最早有場次的那一天
const at = new Map(); // IMDb 編號 → Map(影城代號 → Set(特殊廳))
const nightOnly = new Set(); // 「編號|影城|日期」：那天只有凌晨場，寫實際日期「1/1 凌晨」
const later = new Map(); // 這幾天沒有、之後才有場次的：IMDb 編號 → Map(影城代號 → 第一天)
for (const [cid, v] of Object.entries(sched)) {
  const c = C.get(core.cinemaNowId(cid));
  if (!c) continue;
  const seen = new Set();
  // 凌晨場跟 App 一樣算前一晚的（官網那份 at- 以外的影城記在實際日期）
  const days = (off && off.cinemas && off.cinemas[cid]) || cid.startsWith("at-") ? v.schedules || {} : core.lateHome(v.schedules || {});
  for (const [day, list0] of Object.entries(days)) {
    const list = core.splitMono(list0);
    if (day < today) continue;
    for (const x of list || []) {
      const id = await idOf(x.title);
      if (id && !(firstDay[id] <= day)) firstDay[id] = day;
      if (day > last) {
        if (!id) continue;
        if (!later.has(id)) later.set(id, new Map());
        const l = later.get(id);
        if (!l.has(c.id) || l.get(c.id) > day) { l.set(c.id, day); if ((x.versions || []).every((ver) => ver.times.every(core.isLate))) nightOnly.add(`${id}|${c.id}|${day}`); else nightOnly.delete(`${id}|${c.id}|${day}`); }
        continue;
      }
      seen.add(id || x.title);
      if (!id) continue;
      const f = c.films.get(id) || new Set();
      for (const ver of x.versions || []) for (const k of core.formatsOf(String(ver.label || ""))) f.add(k);
      c.films.set(id, f);
      if (!at.has(id)) at.set(id, new Map());
      at.get(id).set(c.id, f);
    }
  }
  c.n = seen.size;
}
const open = [...C.values()].filter((c) => c.n).sort((a, b) => cityNo(a.city) - cityNo(b.city) || a.name.localeCompare(b.name, "zh-Hant"));
if (open.length < 40) skip(`有場次的影城太少（${open.length}）`);

// 上一輪有、這次沒有的：網址留著，改寫「已下檔」（即將上映的片不見了多半是改期，寫「還沒有場次」）
for (const [id, f] of Object.entries(prev.f || {})) if (!F[id] && okTt(id)) F[id] = { ...f, st: f.st === "soon" || f.st === "gone" ? "gone" : "off" };

// ── 畫面 ──
const CSS = `:root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--fg2:#66666b;--line:rgba(60,60,67,.14);--accent:#0066cc;--ph:#e5e5ea}
@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--fg2:#98989d;--line:rgba(84,84,88,.5);--accent:#409cff;--ph:#2c2c2e}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 -apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;overflow-wrap:anywhere}
a{color:var(--accent);text-decoration:none}h1,h2,p,ul{margin:0}ul{padding:0;list-style:none}
.bar{background:var(--card);border-bottom:1px solid var(--line);padding-top:env(safe-area-inset-top)}.bar div{max-width:720px;margin:0 auto;padding:0 16px;height:52px;display:flex;align-items:center;justify-content:space-between}
.logo{display:flex;align-items:center;gap:8px;height:44px;font-size:17px;font-weight:700;color:var(--fg)}.logo img{width:28px;height:28px;border-radius:7px}.bar nav{display:flex;gap:16px}.bar nav a{display:flex;align-items:center;height:44px;font-size:15px}
main{max-width:720px;margin:0 auto;padding:16px 16px 40px}
.card{background:var(--card);border-radius:14px;overflow:hidden}.top{display:flex;gap:14px;padding:14px;align-items:flex-start}
.po{flex:none;width:104px;height:156px;border-radius:8px;background:var(--ph);object-fit:cover}.sm{width:46px;height:69px;border-radius:6px}
h1{font-size:24px;line-height:1.3}.sub{color:var(--fg2);font-size:14px;word-break:keep-all}.top .sub{margin-top:4px}
.btn{display:flex;align-items:center;justify-content:center;height:50px;border-radius:14px;background:#0066cc;color:#fff;font-size:17px;font-weight:600;margin-top:16px}
h2{font-size:14px;font-weight:600;color:var(--fg2);margin:16px 14px 8px}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:12px 14px;border-top:1px solid var(--line);color:var(--fg)}.row:first-child{border-top:0}.row .sub{text-align:right;flex:none;max-width:55%}.row.f{justify-content:flex-start}.row.f>span{min-width:0}.row.f .sub{display:block;text-align:left;max-width:none}
details{border-top:1px solid var(--line)}details:first-child{border-top:0}summary{display:flex;align-items:center;gap:12px;min-height:48px;padding:12px 14px;cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}summary b{font-weight:600;flex:none}summary .sub{flex:1;text-align:right}
summary::after{content:"";flex:none;width:8px;height:8px;border-right:2px solid var(--fg2);border-bottom:2px solid var(--fg2);transform:translateY(-2px) rotate(45deg)}details[open] summary::after{transform:translateY(2px) rotate(225deg)}
details li{padding:0 14px}details li a{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:8px 0;border-top:1px solid var(--line)}details li .sub{flex:none;max-width:50%;text-align:right}
.tx{padding:14px}.hint{color:var(--fg2);font-size:13px;margin:12px 14px 0}
footer{margin-top:32px;padding:16px 14px 0;border-top:1px solid var(--line);color:var(--fg2);font-size:13px}footer a{display:inline-flex;align-items:center;min-height:44px;margin-right:16px}`;
const BEACON = (/<script type='module' src='https:\/\/static\.cloudflareinsights\.com[^>]*><\/script>/.exec(fs.readFileSync(ROOT + "web/pages/about.html.txt", "utf8")) || [""])[0];
const page = ({ url, title, desc, img, body, noindex }) => `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}｜片刻</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ""}<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="片刻">
<meta property="og:title" content="${esc(title)}｜片刻">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}${img || "/og.jpg?v=13"}">
<meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1c1c1e" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icon-192.png">
${IOS_ID ? `<meta name="apple-itunes-app" content="app-id=${IOS_ID}, app-argument=${SITE}${url}">\n` : ""}<link rel="apple-touch-icon" href="/icon-180.png">
<style>
${CSS}
</style>
</head>
<body>
<header class="bar"><div><a class="logo" href="/"><img src="/icon-192.png" alt="" width="28" height="28">片刻</a><nav><a href="/movies">電影</a><a href="/cinemas">影城</a></nav></div></header>
<main>
${body}
<footer><p>場次讀自各影城官網，以影城公告為準。電影資料來自 TMDB、IMDb 等，見<a href="/about/" style="margin:0 0 0 2px">關於片刻</a></p><a href="/movies">上映中</a><a href="/movies/soon">即將上映</a><a href="/cinemas">全部影城</a><a href="/privacy/">隱私權政策</a></footer>
</main>
${BEACON}
</body>
</html>
`;
const sec = (h, inner, hint) => `<section><h2>${esc(h)}</h2><div class="card">${inner}</div>${hint ? `<p class="hint">${esc(hint)}</p>` : ""}</section>`;
const poster = (f, small) => (f.p ? `<img class="po${small ? " sm" : ""}" src="${esc(small ? f.p.replace("/t/p/w342/", "/t/p/w92/") : f.p)}" alt="${small ? "" : esc(`《${f.title}》海報`)}" width="${small ? 46 : 104}" height="${small ? 69 : 156}"${small ? ' loading="lazy"' : ""}>` : `<span class="po${small ? " sm" : ""}" aria-hidden="true"></span>`);
const when = (f) => { const d = rel(f.day), on = d ? `${d}${f.ap ? " 那週" : ""}上映`.replace(/(\d)上映/, "$1 上映") : ""; return f.st === "now" ? ["上映中", [f.old, on].filter(Boolean).join("｜")] : f.st === "pre" ? [core.PRE_LABEL, on] : f.st === "off" ? ["已下檔", on] : f.st === "gone" ? ["還沒有場次", ""] : [on || (firstDay[f.id] ? `${core.mdY(firstDay[f.id])} 起有場次` : "即將上映"), ""]; };
const meta = (f) => [f.g.join("、"), f.rt].filter(Boolean).join("・");
const filmRow = (f, right) => `<a class="row f" href="/movie/${f.id}">${poster(f, true)}<span>${esc(f.title)}<span class="sub">${esc([right, meta(f)].filter(Boolean).join("・")).replace(/(\d) (分鐘|間)/g, "$1\u00a0$2")}</span></span></a>`;
const appFilm = (f) => `/?m=${encodeURIComponent(f.title)}&amp;i=${f.id}&amp;sp=1`;
const out = new Map(); // 檔名 → 內容
const ogImgs = await getOg();
async function getOg() { try { const r = await fetch(RAW.replace("/data/", "/og/") + "og.json", { signal: AbortSignal.timeout(30000) }); return r.ok ? await r.json() : {}; } catch (_) { return {}; } }
const ogOf = (kind, key) => { const e = (ogImgs[kind] || {})[key]; return e ? `/og/${e.i}` : ""; };
const md = core.mdY(today);

for (const f of Object.values(F)) {
  const where = [...(at.get(f.id) || new Map())].map(([cid, fm]) => ({ c: C.get(cid), fm })).filter((x) => x.c).sort((a, b) => cityNo(a.c.city) - cityNo(b.c.city) || a.c.name.localeCompare(b.c.name, "zh-Hant"));
  const has = where.length && !/^(off|gone)$/.test(f.st), all = new Set(where.flatMap((x) => [...x.fm]));
  const fm = has ? FMT.filter((k) => all.has(k)) : [];
  const [w1, w2] = when(f);
  // 這幾天沒有、之後才有的（專題放映、預售）：寫每一間從哪一天開始
  const next = has || /^(off|gone)$/.test(f.st) ? [] : [...(later.get(f.id) || new Map())].map(([cid, day]) => ({ c: C.get(cid), day, on: nightOnly.has(`${f.id}|${cid}|${day}`) ? core.nightShort(day) : core.mdY(day) })).sort((a, b) => a.day.localeCompare(b.day) || cityNo(a.c.city) - cityNo(b.c.city));
  const li = (x, sub) => `<li><a href="/cinema/${esc(x.c.id)}">${esc(x.c.name)}${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</a></li>`;
  const byCity = new Map();
  if (has) for (const x of where) { if (!byCity.has(x.c.city)) byCity.set(x.c.city, []); byCity.get(x.c.city).push(x); }
  const title = has ? `《${f.title}》哪些影城有演${fm.length ? `、哪裡有 ${fm.slice(0, 2).join("、")}` : ""}` : f.st === "soon" ? `《${f.title}》${w1 === "即將上映" ? "上映日、介紹" : `${w1}・介紹`}` : `《${f.title}》介紹、評分`;
  const desc = [w1, w2, meta(f), has ? `${where.length} 間影城有場次${fm.length ? `，特殊廳有 ${fm.join("、")}` : ""}` : next.length ? `${next[0].c.name} ${next[0].on} 起有場次` : "", ...f.ra.map((x) => x.join(" "))].filter(Boolean).join("・") + "。" + (has ? "看哪幾間有演，再挑時間加入行事曆。" : f.st === "soon" ? "上映日、類別、演員，開放場次時可以通知你。" : "評分、片友的貼文都在片刻。");
  const body = `<div class="card top">${poster(f)}<div><h1>${esc(f.title)}</h1>${f.en && f.en !== f.title ? `<p class="sub">${esc(f.en)}</p>` : ""}${f.g.length ? `<p class="sub">${esc(f.g.join("、"))}</p>` : ""}${f.rt || f.rs ? `<p class="sub">${esc([f.rt, f.rs].filter(Boolean).join("｜"))}</p>` : ""}<p class="sub">${esc([w1, w2].filter(Boolean).join("｜"))}</p></div></div>
<a class="btn" href="${appFilm(f)}">${has || next.length ? "看幾點有場" : "在片刻看這部片"}</a>
${f.ra.length ? sec("評分", f.ra.map((x) => `<div class="row"><span>${x[0]}</span><span>${x[1]}</span></div>`).join("")) : ""}
${fm.length ? sec("特殊廳", fm.map((k) => { const l = where.filter((x) => x.fm.has(k)); return `<details><summary><b>${esc(k)}</b><span class="sub">${l.length} 間</span></summary><ul>${l.map((x) => li(x, x.c.city)).join("")}</ul></details>`; }).join("")) : ""}
${has ? sec(`有場次的影城（${where.length} 間）`, [...byCity].map(([city, l]) => `<details${byCity.size === 1 ? " open" : ""}><summary><b>${esc(city || "其他")}</b><span class="sub">${l.length} 間</span></summary><ul>${l.map((x) => li(x, fmtSort(x.fm).join("、"))).join("")}</ul></details>`).join(""), `${md} 起 ${DAYS} 天內有場次的影城。`) : next.length ? sec("接下來有場次的影城", next.map((x) => `<a class="row" href="/cinema/${esc(x.c.id)}">${esc(x.c.name)}<span class="sub">${x.on} 起</span></a>`).join("")) : f.st === "soon" ? `<p class="hint">還沒開放場次。</p>` : ""}
${f.t ? sec("劇情簡介", `<p class="tx">${esc(f.t)}</p>`) : ""}
${f.d || f.c ? sec("演職員", [["導演", f.d], ["演員", f.c]].filter((x) => x[1]).map((x) => `<div class="tx" style="padding-bottom:${x[0] === "導演" && f.c ? 0 : 14}px"><p class="sub">${x[0]}</p><p>${esc(x[1])}</p></div>`).join("")) : ""}`;
  out.set(`m/${f.id}.html`, page({ url: `/movie/${f.id}`, title, desc: cut(desc, 150), img: ogOf("m", f.id), body, noindex: f.st === "gone" }));
}
for (const c of open) {
  const list = [...c.films].map(([id, fm]) => ({ f: F[id], fm })).filter((x) => x.f).sort((a, b) => (at.get(b.f.id) || new Map()).size - (at.get(a.f.id) || new Map()).size);
  const near = open.filter((x) => x !== c && x.city === c.city).slice(0, 12), fm = fmtSort(new Set(list.flatMap((x) => [...x.fm])));
  const desc = `${[c.city, c.addr].filter(Boolean).join("・")}。${md} 起 ${DAYS} 天放映 ${c.n} 部片：${list.slice(0, 4).map((x) => `《${x.f.title}》`).join("")}${c.n > 4 ? "等" : ""}。${fm.length ? `特殊廳有 ${fm.join("、")}。` : ""}`;
  const body = `<div class="card tx"><h1>${esc(c.name)}</h1><p class="sub" style="margin-top:4px">${esc(c.addr || c.city)}</p>${fm.length ? `<p class="sub" style="margin-top:4px">${esc(fm.join("、"))}</p>` : ""}</div>
<a class="btn" href="/?c=${encodeURIComponent(c.id)}&amp;sp=1">看幾點有場</a>
${list.length ? sec("這幾天放映的片", list.map((x) => filmRow(x.f, fmtSort(x.fm).join("、"))).join(""), `${md} 起 ${DAYS} 天內有場次的片${c.n > list.length ? `，另外 ${c.n - list.length} 部在片刻裡看` : ""}。`) : `<p class="hint">這幾天放映的 ${c.n} 部片在片刻裡看。</p>`}
${near.length ? sec(`${c.city}的其他影城`, near.map((x) => `<a class="row" href="/cinema/${esc(x.id)}">${esc(x.name)}<span class="sub">${x.n} 部片</span></a>`).join("")) : ""}`;
  out.set(`c/${c.id}.html`, page({ url: `/cinema/${c.id}`, title: `${c.name}在演什麼片`, desc: cut(desc, 150), img: ogOf("c", c.id), body }));
}
const head = (h, s) => `<div class="card tx"><h1>${h}</h1><p class="sub" style="margin-top:4px">${s}</p></div>`;
const nCin = (f) => (at.get(f.id) || new Map()).size;
const nowL = live.filter((f) => f.st === "now" || f.st === "pre").sort((a, b) => nCin(b) - nCin(a)), soonL = live.filter((f) => f.st === "soon").sort((a, b) => (a.day || firstDay[a.id] || "9").localeCompare(b.day || firstDay[b.id] || "9"));
out.set("now.html", page({ url: "/movies", title: "上映中的電影", desc: `現在台灣上映中的 ${nowL.length} 部電影：${nowL.slice(0, 5).map((f) => `《${f.title}》`).join("")}等，看哪些影城有演、哪裡有 IMAX、杜比、4DX。`, body: head("上映中的電影", `${nowL.length} 部・${md} 更新`) + sec("照影城數排", nowL.map((f) => filmRow(f, [f.st === "pre" ? core.PRE_LABEL : "", nCin(f) ? `${nCin(f)} 間影城` : ""].filter(Boolean).join("・"))).join("")) }));
out.set("soon.html", page({ url: "/movies/soon", title: "即將上映的電影", desc: `台灣即將上映的 ${soonL.length} 部電影和上映日：${soonL.slice(0, 5).map((f) => `《${f.title}》`).join("")}等。`, body: head("即將上映的電影", `${soonL.length} 部・${md} 更新`) + sec("照日期排", soonL.map((f) => filmRow(f, when(f)[0])).join("")) }));
const cities = [...new Set(open.map((c) => c.city))];
out.set("cinemas.html", page({ url: "/cinemas", title: "全台影城", desc: `全台 ${open.length} 間影城，照縣市排：看每一間在演什麼片、有沒有 IMAX、杜比、4DX。`, body: head("全台影城", `${open.length} 間・照縣市排`) + cities.map((city) => sec(city || "其他", open.filter((c) => c.city === city).map((c) => `<a class="row" href="/cinema/${esc(c.id)}">${esc(c.name)}<span class="sub">${esc(fmtSort(new Set([...c.films.values()].flatMap((s) => [...s]))).filter((k) => k !== "3D").join("、") || `${c.n} 部片`)}</span></a>`).join(""))).join("") }));

// sitemap：lastmod 只在那一頁的內容真的變了才更新（只有日期往後一天的不算）
const hash = {}, mod = {};
for (const [k, v] of out) { hash[k] = crypto.createHash("sha1").update(v.slice(v.indexOf("<main>")).split(md).join("")).digest("hex").slice(0, 10); const old = (prev.p || {})[k]; mod[k] = old && old[0] === hash[k] ? old[1] : today; }
const urlOf = (k) => (k === "now.html" ? "/movies" : k === "soon.html" ? "/movies/soon" : k === "cinemas.html" ? "/cinemas" : "/" + k.replace(/^m\//, "movie/").replace(/^c\//, "cinema/").replace(/\.html$/, ""));
const inMap = [...out.keys()].filter((k) => !(k.startsWith("m/") && F[k.slice(2, -5)].st === "gone"));
out.set("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${inMap.map((k) => `  <url><loc>${SITE}${urlOf(k)}</loc><lastmod>${mod[k]}</lastmod></url>`).join("\n")}\n</urlset>\n`);
out.set("index.json", JSON.stringify({ m: Object.keys(F).sort(), c: open.map((c) => c.id).sort() })); // 網頁伺服器用：有哪幾頁
out.set("pages.json", JSON.stringify({ p: Object.fromEntries(Object.keys(hash).sort().map((k) => [k, [hash[k], mod[k]]])), f: Object.fromEntries(Object.keys(F).sort().map((k) => [k, F[k]])) }));
fs.rmSync(outDir, { recursive: true, force: true });
for (const [k, v] of out) { const p = path.join(outDir, k); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, v); }
const miss = [...idMem].filter((x) => !x[1]).map((x) => x[0]);
console.log(`搜尋頁：上映中 ${nowL.length}、即將上映 ${soonL.length}、下檔或沒場次 ${Object.keys(F).length - live.length}、影城 ${open.length}；沒有簡介 ${live.filter((f) => !f.t).length} 部、沒有海報 ${live.filter((f) => !f.p).length} 部；官網片名認不出編號的 ${miss.length} 個`);
if (process.env.PAGES_DEBUG) console.log(miss.join("\n"));
